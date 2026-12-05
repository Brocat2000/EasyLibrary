import type { Coordinate } from "../models/seat";

/**
 * 解析座位原始 coordinate 字符串 "left,top"（百分比）。
 * 字段缺失或非法时返回 null。
 */
export function parseCoordinate(raw: string | undefined): Coordinate | null {
  const parts = String(raw ?? "").split(",");
  if (parts.length < 2) return null;
  const left = Number.parseFloat(parts[0]);
  const top = Number.parseFloat(parts[1]);
  if (Number.isNaN(left) || Number.isNaN(top)) return null;
  return { left, top };
}
