import type { Result } from "../models/common";
import type { ScheduledJob } from "../models/scheduledJob";

/** 定时/后台任务端口 */
export interface SchedulerPort {
  schedule(job: ScheduledJob): Promise<Result<{ taskName: string }>>;
  cancel(taskName: string): Promise<void>;
  exists(taskName: string): Promise<boolean>;
}
