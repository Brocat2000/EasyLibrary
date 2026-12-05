import type {
  Result,
  ScheduledJob,
  SchedulerPort,
} from "@easylibary/shared";

/**
 * 浏览器页面级 SchedulerPort：仅在页面存活时用定时器等待，
 * 关闭/休眠即失效，不保证精确触发；系统级定时在 M3 由 Electron 提供。
 */
export class BrowserSchedulerAdapter implements SchedulerPort {
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  async schedule(job: ScheduledJob): Promise<Result<{ taskName: string }>> {
    const taskName = job.taskName ?? `job-${Date.now()}`;
    const runAt = new Date(
      `${job.runDate.replace(/-/g, "/")} ${job.runTime}:00`,
    ).getTime();
    const delay = runAt - Date.now();
    if (delay > 0) {
      const timer = setTimeout(() => this.timers.delete(taskName), delay);
      this.timers.set(taskName, timer);
    }
    return { code: 0, message: "", data: { taskName } };
  }

  async cancel(taskName: string): Promise<void> {
    const timer = this.timers.get(taskName);
    if (timer) clearTimeout(timer);
    this.timers.delete(taskName);
  }

  async exists(taskName: string): Promise<boolean> {
    return this.timers.has(taskName);
  }
}
