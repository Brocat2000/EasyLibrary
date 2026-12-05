import {
  MAX_MINUTES,
  MIN_MINUTES,
  OPEN_BEGIN_MINUTES,
  OPEN_END_MINUTES,
  TIME_STEP_MINUTES,
} from "@easylibary/shared";

/** 校验失败原因 */
export type InvalidWindowReason =
  | "invalid"
  | "bad_order"
  | "cross_day"
  | "outside_open"
  | "too_short"
  | "too_long"
  | "bad_step";

export interface WindowValidation {
  valid: boolean;
  reason?: InvalidWindowReason;
}

/**
 * 校验预约时段：时间有效、开始早于结束、均在 07:00–22:15 内、
 * 30–930 分钟、5 分钟粒度。纯函数，不做界面提示；UI 层根据 reason 决定提示文案。
 */
export function validateWindow(begin: Date, end: Date): WindowValidation {
  if (Number.isNaN(begin.getTime()) || Number.isNaN(end.getTime())) {
    return { valid: false, reason: "invalid" };
  }
  if (begin >= end) return { valid: false, reason: "bad_order" };
  if (
    begin.getFullYear() !== end.getFullYear() ||
    begin.getMonth() !== end.getMonth() ||
    begin.getDate() !== end.getDate()
  ) {
    return { valid: false, reason: "cross_day" };
  }

  const beginMinutes = begin.getHours() * 60 + begin.getMinutes();
  const endMinutes = end.getHours() * 60 + end.getMinutes();
  if (
    beginMinutes < OPEN_BEGIN_MINUTES ||
    beginMinutes > OPEN_END_MINUTES ||
    endMinutes < OPEN_BEGIN_MINUTES ||
    endMinutes > OPEN_END_MINUTES
  ) {
    return { valid: false, reason: "outside_open" };
  }

  const minutes = (end.getTime() - begin.getTime()) / 60000;
  if (minutes < MIN_MINUTES) return { valid: false, reason: "too_short" };
  if (minutes > MAX_MINUTES) return { valid: false, reason: "too_long" };

  if (
    begin.getMinutes() % TIME_STEP_MINUTES !== 0 ||
    end.getMinutes() % TIME_STEP_MINUTES !== 0
  ) {
    return { valid: false, reason: "bad_step" };
  }

  return { valid: true };
}
