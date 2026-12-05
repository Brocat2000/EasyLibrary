import type { PlugValue, Seat } from "@easylibary/shared";
import { analyze } from "./analyze";

export interface RoomSeatStats {
  total: number;
  freeCount: number;
  /** 当前窗口内可约且 plug_tags.plug=1 的座位数 */
  freePlugCount: number;
}

/**
 * 统计单个房间在指定日期、时段内的可约座位与可约带插座座位。
 * 状态判定与主界面、一键选座共用 analyze，避免楼层条使用独立口径。
 */
export function summarizeRoomSeats(
  seats: Seat[],
  plugTags: Record<string, PlugValue>,
  begin: Date,
  end: Date,
  now: Date = new Date(),
): RoomSeatStats {
  let freeCount = 0;
  let freePlugCount = 0;

  for (const seat of seats) {
    if (analyze(seat, { begin, end }, now).state !== "free") continue;
    freeCount += 1;
    if (plugTags[String(seat.devId)] === 1) freePlugCount += 1;
  }

  return {
    total: seats.length,
    freeCount,
    freePlugCount,
  };
}
