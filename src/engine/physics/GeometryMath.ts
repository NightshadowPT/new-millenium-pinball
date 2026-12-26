import type { Vec2 } from '../../types/physics';

export interface ClosestPointResult {
  px: number;
  py: number;
  t: number;
  distSq: number;
  dist: number;
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function closestPointOnSegment(
  x: number,
  y: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): ClosestPointResult {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 1e-8) {
    t = clamp(((x - x1) * dx + (y - y1) * dy) / lenSq, 0, 1);
  }
  const px = x1 + t * dx;
  const py = y1 + t * dy;
  const ex = x - px;
  const ey = y - py;
  const distSq = ex * ex + ey * ey;
  return { px, py, t, distSq, dist: Math.sqrt(distSq) };
}

export interface PolylineMetrics {
  segmentLengths: number[];
  cumulative: number[];
  totalLength: number;
}

export function computePolylineMetrics(points: Vec2[]): PolylineMetrics {
  const segmentLengths: number[] = [];
  const cumulative: number[] = [0];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    const len = Math.hypot(dx, dy);
    segmentLengths.push(len);
    total += len;
    cumulative.push(total);
  }
  return { segmentLengths, cumulative, totalLength: total };
}

export interface PolylineSample {
  x: number;
  y: number;
  tx: number;
  ty: number;
  segmentIndex: number;
}

export function samplePolyline(
  points: Vec2[],
  metrics: PolylineMetrics,
  distance: number
): PolylineSample {
  const d = clamp(distance, 0, metrics.totalLength);
  let seg = 0;
  for (let i = 0; i < metrics.segmentLengths.length; i++) {
    if (d <= metrics.cumulative[i + 1] || i === metrics.segmentLengths.length - 1) {
      seg = i;
      break;
    }
  }
  const segLen = Math.max(1e-6, metrics.segmentLengths[seg]);
  const localT = clamp((d - metrics.cumulative[seg]) / segLen, 0, 1);
  const p0 = points[seg];
  const p1 = points[seg + 1];
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  return {
    x: p0.x + dx * localT,
    y: p0.y + dy * localT,
    tx: dx / segLen,
    ty: dy / segLen,
    segmentIndex: seg
  };
}
