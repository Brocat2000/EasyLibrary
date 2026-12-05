import type { Seat, SeatAnalysis } from "@easylibary/shared";
import { parseReservations } from "./parseResv";

/** 目标判定窗口 */
export interface AnalyzeWindow {
  begin: Date;
  end: Date;
}

/**
 * 判定座位在目标窗口的状态，与现有 app.js analyze 对齐：
 * - off：不可选（openState=0、不可预约属性或仅展示）
 * - busy：窗口冲突记录已签到且此刻在其时间段内（正在使用）
 * - reserved：窗口有预约但未签到
 * - free：窗口无任何预约
 * now 可注入以便测试，默认当前时间。
 */
export function analyze(
  seat: Seat,
  window: AnalyzeWindow,
  now: Date = new Date(),
): SeatAnalysis {
  if (seat.openState === 0) {
    return { state: "off", hit: null, nowOcc: null, nowUsing: false };
  }
  if (((seat.devProp || 0) & 2) === 0 || seat.onlyView) {
    return { state: "off", hit: null, nowOcc: null, nowUsing: false };
  }

  const items = parseReservations(seat);
  const nowOcc = items.find((i) => i.sb <= now && now < i.se) ?? null;
  const hit =
    items.find((i) => i.sb < window.end && i.se > window.begin) ?? null;

  let state: SeatAnalysis["state"] = "free";
  if (hit) {
    state = hit.checked && hit.sb <= now && now < hit.se ? "busy" : "reserved";
  }

  return {
    state,
    hit,
    nowOcc,
    nowUsing: !!(nowOcc && nowOcc.checked),
  };
}
