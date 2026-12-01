import { describe, expect, it } from 'vitest';
import {
  buildSvgPathD,
  findHitStrokeId,
  normalizePoint,
} from './vectorOverlayHelper';

describe('vectorOverlayHelper', () => {
  it('normalizes client coordinates into [0, 1] range', () => {
    const rect = { left: 100, top: 50, width: 400, height: 200 };
    expect(normalizePoint(300, 150, rect)).toEqual({ x: 0.5, y: 0.5 });
    expect(normalizePoint(0, 0, rect)).toEqual({ x: 0, y: 0 });
    expect(normalizePoint(600, 300, rect)).toEqual({ x: 1, y: 1 });
  });

  it('builds valid SVG path strings scaled to container dimensions', () => {
    const d = buildSvgPathD(
      [
        { x: 0.1, y: 0.2 },
        { x: 0.5, y: 0.8 },
      ],
      1000,
      500
    );
    expect(d).toBe('M 100.0 100.0 L 500.0 400.0');
  });

  it('detects hit strokes for eraser within tolerance', () => {
    const strokes = [
      {
        id: 's1',
        tool: 'red_pen' as const,
        points: [
          { x: 0.1, y: 0.1 },
          { x: 0.5, y: 0.1 },
        ],
        createdAt: 1,
      },
      {
        id: 's2',
        tool: 'highlighter' as const,
        points: [
          { x: 0.2, y: 0.8 },
          { x: 0.6, y: 0.8 },
        ],
        createdAt: 2,
      },
    ];
    expect(findHitStrokeId(strokes, { x: 0.3, y: 0.105 })).toBe('s1');
    expect(findHitStrokeId(strokes, { x: 0.4, y: 0.79 })).toBe('s2');
    expect(findHitStrokeId(strokes, { x: 0.5, y: 0.5 })).toBeNull();
  });
});
