import { describe, expect, it } from "vitest";
import { normalizePlanPoints, type PlanLayoutPoint } from "../src/utils/planLayout";

const size = { width: 1000, height: 1000 };

function point(
  id: string,
  name: string | undefined,
  left: number,
  top: number,
): PlanLayoutPoint {
  return { id, name, left, top };
}

function anchored(point: PlanLayoutPoint): PlanLayoutPoint {
  return { ...point, left: point.left + 1.05, top: point.top + 0.55 };
}

describe("normalizePlanPoints", () => {
  it("将带轻微抖动的四人桌修正为对称 2×2 点位", () => {
    const points = [
      point("1", "A001", 29.5, 20),
      point("2", "A002", 34, 20.5),
      point("3", "A003", 30.5, 24),
      point("4", "A004", 34, 23.5),
    ];
    const result = normalizePlanPoints(points, size);
    expect(result.get("1")).toMatchObject({ left: 31.05, top: 20.8 });
    expect(result.get("2")).toMatchObject({ left: 35.05, top: 20.8 });
    expect(result.get("3")).toMatchObject({ left: 31.05, top: 24.3 });
    expect(result.get("4")).toMatchObject({ left: 35.05, top: 24.3 });
  });

  it("同一行的四个点不会被误判为四人桌", () => {
    const points = [
      point("1", "A001", 20, 40),
      point("2", "A002", 40, 40),
      point("3", "A003", 60, 40),
      point("4", "A004", 80, 40),
    ];
    const result = normalizePlanPoints(points, size);
    for (const point of points) expect(result.get(point.id)).toEqual(anchored(point));
  });

  it("三人组不强制归一化，保留原始坐标", () => {
    const points = [
      point("1", "A001", 30, 20),
      point("2", "A002", 60, 20),
      point("3", "A003", 30, 50),
    ];
    const result = normalizePlanPoints(points, size);
    for (const point of points) expect(result.get(point.id)).toEqual(anchored(point));
  });

  it("没有明确编号分组时不靠几何形状猜测桌组，避免吸附到邻桌", () => {
    const points = [
      point("1", "a", 30, 20),
      point("2", "b", 34, 20),
      point("3", "c", 30, 24),
      point("4", "d", 34, 24),
    ];
    const result = normalizePlanPoints(points, size);
    for (const point of points) expect(result.get(point.id)).toEqual(anchored(point));
  });

  it("相邻桌组独立校准，不跨桌吸附到同一根轴线", () => {
    const points = [
      point("1", "A001", 20, 20),
      point("2", "A002", 24, 20),
      point("3", "A003", 20, 24),
      point("4", "A004", 24, 24),
      point("5", "B001", 40, 20.4),
      point("6", "B002", 44, 20.4),
      point("7", "B003", 40, 24.4),
      point("8", "B004", 44, 24.4),
    ];
    const result = normalizePlanPoints(points, size);
    expect(result.get("1")?.top).toBe(20.55);
    expect(result.get("5")?.top).toBe(20.95);
    expect(result.get("3")?.top).toBe(24.55);
    expect(result.get("7")?.top).toBe(24.95);
  });

  it("无效背景尺寸时安全返回原始坐标", () => {
    const points = [point("1", "A001", 30, 20)];
    const result = normalizePlanPoints(points, { width: 0, height: 100 });
    expect(result.get("1")).toEqual(points[0]);
  });
});
