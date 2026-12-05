/** 定时任务状态 */
export type JobStatus = "pending" | "done" | "cancelled" | "failed";

/** 定时选座任务（对齐 scheduled_jobs 表） */
export interface ScheduledJob {
  id?: number;
  taskName?: string;
  /** 执行日期 YYYYMMDD */
  runDate: string;
  /** 执行时间 HH:MM */
  runTime: string;
  beginTime: string;
  endTime: string;
  status: JobStatus;
  seatName?: string;
  message?: string;
  notified?: 0 | 1;
  createdAt?: string;
  updatedAt?: string;
}
