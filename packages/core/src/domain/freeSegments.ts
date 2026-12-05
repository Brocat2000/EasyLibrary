import type { Seat } from "@easylibary/shared";
import { parseReservations } from "./parseResv";

/** 一个时间区间（半开区间 [begin, end)） */
export interface Segment {
  begin: Date;
  end: Date;
}

/** 开放区间 */
export interface OpenWindow {
  begin: Date;
  end: Date;
}

/**
 * 计算座位在开放时间内的全部空闲段，基于已解析预约、不重新请求。
 * 与现有 app.js freeSegments 对齐：先裁剪/合并占用区间，再反推出空闲区间。
 */
export function freeSegments(seat: Seat, open: OpenWindow): Segment[] {
  const busy = parseReservations(seat)
    .map((i) => ({
      begin: i.sb < open.begin ? open.begin : i.sb,
      end: i.se > open.end ? open.end : i.se,
    }))
    .filter((i) => i.begin < open.end && i.end > open.begin)
    .sort((a, b) => a.begin.getTime() - b.begin.getTime());

  const merged: Segment[] = [];
  for (const i of busy) {
    const last = merged[merged.length - 1];
    if (last && i.begin <= last.end) {
      last.end = new Date(Math.max(last.end.getTime(), i.end.getTime()));
    } else {
      merged.push({ begin: i.begin, end: i.end });
    }
  }

  const free: Segment[] = [];
  let cursor = open.begin;
  for (const m of merged) {
    if (m.begin > cursor) free.push({ begin: cursor, end: m.begin });
    cursor = new Date(Math.max(cursor.getTime(), m.end.getTime()));
  }
  if (cursor < open.end) free.push({ begin: cursor, end: open.end });
  return free;
}
