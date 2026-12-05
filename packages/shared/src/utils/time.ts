import {
  CLOSED_NOTICE_END_MINUTES,
  OPEN_END_MINUTES,
} from "../constants";

/** 数字补零到两位 */
export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * 解析时间字段：兼容秒/毫秒时间戳与字符串，与现有 app.js parseTime 对齐。
 * 无法解析时返回 null。
 */
export function parseTime(v: string | number | null | undefined): Date | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number" || /^\d{11,14}$/.test(String(v))) {
    const n = Number(v);
    return new Date(n < 1e12 ? n * 1000 : n);
  }
  const d = new Date(String(v).replace(/-/g, "/"));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → YYYYMMDD */
export function ymd(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/**
 * 解析定时任务的执行时刻：runDate 兼容 YYYYMMDD 紧凑格式与 YYYY-MM-DD，
 * runTime 为 HH:MM。紧凑日期不能直接交给 Date 解析，须先补分隔符。
 */
export function parseJobTime(runDate: string, runTime: string): Date | null {
  if (!/^\d{4}-?\d{2}-?\d{2}$/.test(runDate)) return null;
  if (!/^\d{1,2}:\d{2}$/.test(runTime)) return null;
  const dashed = runDate.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1/$2/$3");
  return parseTime(`${dashed} ${runTime}:00`);
}

/** Date → YYYY-MM-DD */
export function ymdDash(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Date → HH:MM */
export function hm(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Date → "YYYY-MM-DD HH:MM:SS" */
export function formatFull(d: Date): string {
  return `${ymdDash(d)} ${hm(d)}:00`;
}

/**
 * 是否处于闭馆提示时段：22:15（含）至次日 06:00（不含）。
 * 仅决定进入主界面时是否提示，不修改预约查询或登录逻辑。
 */
export function isLibraryClosed(now: Date): boolean {
  if (Number.isNaN(now.getTime())) return false;
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= OPEN_END_MINUTES || minutes < CLOSED_NOTICE_END_MINUTES;
}
