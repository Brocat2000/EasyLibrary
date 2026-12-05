import {
  createNullLogger,
  ok,
  type LoggerPort,
  type Result,
  type ScheduledJob,
  type SchedulerPort,
  type StoragePort,
} from "@easylibary/shared";

/** 定时选座应用服务：组合本地记录与系统调度端口 */
export class ScheduledService {
  private readonly logger: LoggerPort;

  constructor(
    private readonly storage: StoragePort,
    private readonly scheduler: SchedulerPort,
    logger?: LoggerPort,
  ) {
    this.logger = logger ?? createNullLogger();
  }

  get(): Promise<ScheduledJob | null> {
    return this.storage.getScheduledJob();
  }

  /** 先落本地记录，再注册系统定时任务 */
  async create(job: ScheduledJob): Promise<Result<ScheduledJob>> {
    this.logger.info("创建定时任务", {
      runDate: job.runDate, runTime: job.runTime,
      beginTime: job.beginTime, endTime: job.endTime,
    });
    const stored = await this.storage.createScheduledJob(job);
    const scheduled = await this.scheduler.schedule(stored);
    if (scheduled.code !== 0) {
      this.logger.error("定时任务注册失败", { message: scheduled.message });
      await this.storage.updateScheduledJob(stored.id!, {
        status: "failed",
        message: scheduled.message,
      });
      return { code: scheduled.code, message: scheduled.message, data: stored };
    }
    const taskName = scheduled.data.taskName;
    await this.storage.updateScheduledJob(stored.id!, { taskName });
    this.logger.info("定时任务注册成功", { taskName });
    return ok({ ...stored, taskName });
  }

  /** 取消系统任务并把本地记录标记为 cancelled */
  async cancel(): Promise<void> {
    const job = await this.storage.getScheduledJob();
    this.logger.info("取消定时任务", { taskName: job?.taskName });
    if (job?.taskName) await this.scheduler.cancel(job.taskName);
    if (job?.id) {
      await this.storage.updateScheduledJob(job.id, { status: "cancelled" });
    }
  }

  /** 到点执行后回写结果：成功 done / 失败 failed，记录座位与消息 */
  async markResult(
    jobId: number,
    result: { success: boolean; seatName?: string; message: string },
  ): Promise<void> {
    this.logger.info("回写定时任务执行结果", {
      jobId, success: result.success, seatName: result.seatName,
    });
    await this.storage.updateScheduledJob(jobId, {
      status: result.success ? "done" : "failed",
      seatName: result.seatName,
      message: result.message,
    });
  }

  clearHistory(): Promise<void> {
    this.logger.info("清空定时任务历史");
    return this.storage.clearScheduledJobHistory();
  }
}
