/**
 * 平面图展示坐标归一化。
 *
 * 输入为原始百分比坐标，函数内部按背景图自然尺寸换算为像素，识别“左右各两个座位”
 * 的四人桌，并将同一桌的四个点修正为对称的 2×2 结构。只处理编号明确的同桌四座，
 * 不跨桌做全局吸附，也不根据几何形状猜测归属。该函数只影响展示坐标，
 * 不改变座位状态、业务编号或预约口径。
 */
export interface PlanLayoutPoint {
  id: string;
  name?: string;
  left: number;
  top: number;
}

export interface PlanLayoutSize {
  width: number;
  height: number;
}

interface PixelPoint extends PlanLayoutPoint {
  x: number;
  y: number;
}

interface LayoutBlock {
  seats: PixelPoint[];
}

const PIXEL_TOLERANCE = 10;
const MIN_SIDE = 20;
const MAX_SIDE = 70;
// 原始 coordinate 对应旧版座位块左上角；换算成当前格点中心所需的统一自然像素补偿。
const SOURCE_ANCHOR_OFFSET_X = 10.5;
const SOURCE_ANCHOR_OFFSET_Y = 5.5;

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function cluster1d(values: number[], tolerance: number = PIXEL_TOLERANCE): number[][] {
  const sorted = [...values].sort((a, b) => a - b);
  const clusters: number[][] = [];
  for (const value of sorted) {
    const last = clusters[clusters.length - 1];
    if (!last || value - last[last.length - 1] > tolerance) clusters.push([value]);
    else last.push(value);
  }
  return clusters;
}

function clusterCenters(values: number[]): number[] {
  return cluster1d(values).map(mean).sort((a, b) => a - b);
}

function tableGroupKey(name: string | undefined): string | null {
  if (!name) return null;
  const match = name.match(/^(.*?)(\d+)$/);
  if (!match) return null;
  const number = Number(match[2]);
  return `${match[1]}:${Math.floor((number - 1) / 4)}`;
}

function isBlock(seats: PixelPoint[]): boolean {
  if (seats.length !== 4) return false;
  const xs = seats.map((seat) => seat.x);
  const ys = seats.map((seat) => seat.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  return (
    cluster1d(xs).length === 2 &&
    cluster1d(ys).length === 2 &&
    width >= MIN_SIDE &&
    width <= MAX_SIDE &&
    height >= MIN_SIDE &&
    height <= MAX_SIDE
  );
}

function normalizeBlock(seats: PixelPoint[], size: PlanLayoutSize): PlanLayoutPoint[] {
  const xCenters = clusterCenters(seats.map((seat) => seat.x));
  const yCenters = clusterCenters(seats.map((seat) => seat.y));
  return seats.map((seat) => {
    const x = xCenters.reduce((best, center) =>
      Math.abs(center - seat.x) < Math.abs(best - seat.x) ? center : best,
    );
    const y = yCenters.reduce((best, center) =>
      Math.abs(center - seat.y) < Math.abs(best - seat.y) ? center : best,
    );
    return {
      id: seat.id,
      name: seat.name,
      left: Math.min(100, Math.max(0, (x / size.width) * 100)),
      top: Math.min(100, Math.max(0, (y / size.height) * 100)),
    };
  });
}

export function normalizePlanPoints(
  points: PlanLayoutPoint[],
  size: PlanLayoutSize,
): Map<string, PlanLayoutPoint> {
  if (!Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
    return new Map(points.map((point) => [point.id, point]));
  }

  const pixelPoints: PixelPoint[] = points.map((point) => ({
    ...point,
    x: (point.left / 100) * size.width,
    y: (point.top / 100) * size.height,
  }));

  const nameGroups = new Map<string, PixelPoint[]>();
  for (const point of pixelPoints) {
    const key = tableGroupKey(point.name);
    if (!key) continue;
    if (!nameGroups.has(key)) nameGroups.set(key, []);
    nameGroups.get(key)!.push(point);
  }

  const selectedBlocks: LayoutBlock[] = [];
  for (const seats of nameGroups.values()) {
    if (isBlock(seats)) selectedBlocks.push({ seats });
  }

  const result = new Map<string, PlanLayoutPoint>(
    points.map((point) => [point.id, { ...point }]),
  );
  for (const block of selectedBlocks) {
    for (const normalized of normalizeBlock(block.seats, size)) {
      result.set(normalized.id, normalized);
    }
  }
  return new Map([...result.values()].map((point) => [point.id, {
    ...point,
    left: Math.min(100, Math.max(0, point.left + (SOURCE_ANCHOR_OFFSET_X / size.width) * 100)),
    top: Math.min(100, Math.max(0, point.top + (SOURCE_ANCHOR_OFFSET_Y / size.height) * 100)),
  }]));
}
