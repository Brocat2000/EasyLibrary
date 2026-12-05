import {
  analyze,
  parseReservations,
} from "@easylibary/core";
import type {
  PlugValue,
  Room,
  Seat,
  SeatState,
} from "@easylibary/shared";
import { hm } from "../utils/dom";

export const LABEL: Record<SeatState, string> = {
  free: "空闲",
  busy: "正在使用",
  reserved: "已被预约",
  off: "不可选",
};

export type TagKind = "yes" | "no" | "unknown";

export function tagOf(
  tags: Record<string, PlugValue>,
  devId: string,
): TagKind {
  const t = tags[String(devId)];
  return t === 1 ? "yes" : t === 0 ? "no" : "unknown";
}

export function currentRoomName(rooms: Room[], seat: Seat): string {
  const r = rooms.find((x) => x.roomId === seat.roomId);
  return r ? r.name : "";
}

/** 判定座位在目标窗口的状态 */
export function analyzeSeat(
  seat: Seat,
  begin: Date,
  end: Date,
  now: Date = new Date(),
) {
  return analyze(seat, { begin, end }, now);
}

/** 座位悬停提示：列出当天所有预约段 */
export function seatTooltip(seat: Seat): string {
  const list = parseReservations(seat);
  if (!list.length) return `${seat.devName || seat.devId}：这一天没有预约`;
  const now = new Date();
  const segs = list.map((i) => {
    const flag =
      i.sb <= now && now < i.se
        ? i.checked
          ? "使用中"
          : "占用中"
        : i.checked
          ? "已签到"
          : "已预约";
    return `${hm(i.sb)}–${hm(i.se)} ${flag}`;
  });
  return `${seat.devName || seat.devId}｜` + segs.join(" ／ ");
}
