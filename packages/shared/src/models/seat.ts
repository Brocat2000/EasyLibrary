import type { ReservationInterval, ReservationRecord } from "./reservation";

/** 座位在目标时段的状态 */
export type SeatState = "free" | "busy" | "reserved" | "off";

/** 平面图坐标（百分比） */
export interface Coordinate {
  left: number;
  top: number;
}

/** 座位对象（字段对齐外部 /reserve 返回） */
export interface Seat {
  devId: string;
  devName: string;
  roomId: string;
  roomName?: string;
  /** 0 表示不可选 */
  openState: number;
  /** 位运算属性，&2 表示可预约 */
  devProp: number;
  onlyView?: boolean;
  /** 原始坐标字符串 "left,top" */
  coordinate?: string;
  resvInfo?: ReservationRecord[];
  resvInfos?: ReservationRecord[];
}

/** analyze 输出，对齐现有 app.js analyze 返回结构 */
export interface SeatAnalysis {
  state: SeatState;
  hit: ReservationInterval | null;
  nowOcc: ReservationInterval | null;
  nowUsing: boolean;
}
