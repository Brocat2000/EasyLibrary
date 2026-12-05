/** 外部接口返回的单条预约原始记录 */
export interface ReservationRecord {
  startTime?: string | number;
  resvBeginTime?: string | number;
  endTime?: string | number;
  resvEndTime?: string | number;
  /** 状态位，&4 表示已签到 */
  resvStatus: number;
  uuid?: string;
  [k: string]: unknown;
}

/** 解析后的预约区间 */
export interface ReservationInterval {
  sb: Date;
  se: Date;
  checked: boolean;
  raw: ReservationRecord;
}

/** 我的预约在界面侧的状态 */
export type MyReservationState =
  | "cancelled"
  | "ended"
  | "pending"
  | "using";

/** 归一化后的"我的预约" */
export interface MyReservation {
  uuid: string;
  resvId?: string;
  devName: string;
  roomName?: string;
  devId?: string;
  roomId?: string;
  begin: string;
  end: string;
  beginMs: number;
  endMs: number;
  state: MyReservationState;
}
