import type { Result, ScheduledJob, SchedulerPort } from "@easylibary/shared";
import { parseJobTime } from "@easylibary/shared";

/** 到点触发的执行回调（由主进程组装时注入实际选座用例） */
export type TriggerHandler = (job: ScheduledJob) => void | Promise<void>;

/** setTimeout 允许的最大延时（约 24.8 天），超过必须分段 */
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * Electron 主进程版 SchedulerPort：用 Node 定时器在应用存活期间精确触发，
 * 跨平台、不依赖操作系统计划任务；应用退出即失效（与 Android WorkManager 思路一致）。
 */
export class MainProcessSchedulerAdapter implements SchedulerPort {
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly jobs = new Map<string, ScheduledJob>();

  constructor(private readonly onTrigger?: TriggerHandler) {}

  async schedule(job: ScheduledJob): Promise<Result<{ taskName: string }>> {
    const taskName = job.taskName ?? `job-${Date.now()}`;
    await this.cancel(taskName);

    const when = parseJobTime(job.runDate, job.runTime);
    if (!when) {
      return { code: -1, message: "执行时间格式不正确", data: { taskName } };
    }
    const delay = when.getTime() - Date.now();
    if (delay <= 0) {
      return {
        code: -1,
        message: "执行时间必须晚于当前时间",
        data: { taskName },
      };
    }

    this.arm(taskName, job);
    this.jobs.set(taskName, job);
    return { code: 0, message: "", data: { taskName } };
  }

  /**
   * 分段挂载定时器：Node setTimeout 的 delay 超过 2^31-1 ms（约 24.8 天）会被截断成立即触发，
   * 因此按最大步长分段，每段落点重新计算剩余时间，避免远期任务被误触发。
   */
  private arm(taskName: string, job: ScheduledJob): void {
    const when = parseJobTime(job.runDate, job.runTime);
    if (!when) return;
    const remaining = when.getTime() - Date.now();

    if (remaining <= 0) {
      this.timers.delete(taskName);
      this.jobs.delete(taskName);
      if (this.onTrigger) void this.onTrigger(job);
      return;
    }

    const step = Math.min(remaining, MAX_TIMEOUT_MS);
    const timer = setTimeout(() => {
      this.timers.delete(taskName);
      this.arm(taskName, job);
    }, step);
    this.timers.set(taskName, timer);
  }

  async cancel(taskName: string): Promise<void> {
    const timer = this.timers.get(taskName);
    if (timer) clearTimeout(timer);
    this.timers.delete(taskName);
    this.jobs.delete(taskName);
  }

  async exists(taskName: string): Promise<boolean> {
    return this.timers.has(taskName);
  }

  /** 应用退出前清理全部定时器 */
  dispose(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    this.jobs.clear();
  }
}
