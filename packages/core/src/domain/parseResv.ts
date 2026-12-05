import type {
  ReservationInterval,
  ReservationRecord,
} from "@easylibary/shared";
import { parseTime } from "@easylibary/shared";
import type { Seat } from "@easylibary/shared";

/** 取座位上的预约原始列表（兼容 resvInfo / resvInfos） */
export function reservationList(seat: Seat): ReservationRecord[] {
  const raw = seat.resvInfo ?? seat.resvInfos ?? [];
  return Array.isArray(raw) ? raw : [raw];
}

/**
 * 把座位预约记录解析为区间列表，丢弃无法解析时间的项。
 * 与现有 app.js parseResv 对齐。
 */
export function parseReservations(seat: Seat): ReservationInterval[] {
  return reservationList(seat)
    .map((it) => {
      const sb = parseTime(it.startTime ?? it.resvBeginTime);
      const se = parseTime(it.endTime ?? it.resvEndTime);
      if (!sb || !se) return null;
      return {
        sb,
        se,
        checked: (it.resvStatus & 4) !== 0,
        raw: it,
      } satisfies ReservationInterval;
    })
    .filter((v): v is ReservationInterval => v !== null);
}
