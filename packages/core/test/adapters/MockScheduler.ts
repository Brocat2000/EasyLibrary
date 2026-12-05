import type {
  Result,
  ScheduledJob,
  SchedulerPort,
} from "@easylibary/shared";

/** 内存版 SchedulerPort，记录计划任务 */
export class MockScheduler implements SchedulerPort {
  readonly tasks = new Map<string, ScheduledJob>();

  async schedule(job: ScheduledJob): Promise<Result<{ taskName: string }>> {
    const taskName = job.taskName ?? `job-${this.tasks.size + 1}`;
    this.tasks.set(taskName, job);
    return { code: 0, message: "", data: { taskName } };
  }

  async cancel(taskName: string): Promise<void> {
    this.tasks.delete(taskName);
  }

  async exists(taskName: string): Promise<boolean> {
    return this.tasks.has(taskName);
  }
}
