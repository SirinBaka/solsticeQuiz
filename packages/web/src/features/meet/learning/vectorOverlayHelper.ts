import type { VectorOverlayStroke } from '@ltvquiz/shared';

export interface NormPoint {
  x: number;
  y: number;
}

export function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

export function normalizePoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number }
): NormPoint {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: clamp01((clientX - rect.left) / rect.width),
    y: clamp01((clientY - rect.top) / rect.height),
  };
}

export function buildSvgPathD(points: NormPoint[], width: number, height: number): string {
  if (points.length === 0 || width <= 0 || height <= 0) return '';
  if (points.length === 1) {
    const x = (points[0].x * width).toFixed(1);
    const y = (points[0].y * height).toFixed(1);
    return `M ${x} ${y} L ${x} ${y}`;
  }
  return points
    .map((pt, idx) => {
      const cmd = idx === 0 ? 'M' : 'L';
      return `${cmd} ${(pt.x * width).toFixed(1)} ${(pt.y * height).toFixed(1)}`;
    })
    .join(' ');
}

function distPointToSegment(p: NormPoint, a: NormPoint, b: NormPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function findHitStrokeId(
  strokes: VectorOverlayStroke[],
  point: NormPoint,
  tolerance = 0.025
): string | null {
  for (let i = strokes.length - 1; i >= 0; i--) {
    const stroke = strokes[i];
    const pts = stroke.points;
    if (pts.length === 0) continue;
    if (pts.length === 1) {
      if (Math.hypot(point.x - pts[0].x, point.y - pts[0].y) <= tolerance) {
        return stroke.id;
      }
      continue;
    }
    for (let j = 1; j < pts.length; j++) {
      if (distPointToSegment(point, pts[j - 1], pts[j]) <= tolerance) {
        return stroke.id;
      }
    }
  }
  return null;
}
