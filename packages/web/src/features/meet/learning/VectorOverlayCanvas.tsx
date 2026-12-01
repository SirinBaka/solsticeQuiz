import React, { useEffect, useRef, useState } from 'react';
import type { VectorOverlayStroke, VectorOverlayTool } from '@ltvquiz/shared';
import { Eraser, Highlighter, Pen, Sparkles, Trash2 } from 'lucide-react';
import {
  buildSvgPathD,
  findHitStrokeId,
  normalizePoint,
  type NormPoint,
} from './vectorOverlayHelper';

interface LaserPoint {
  x: number;
  y: number;
  at: number;
}

interface VectorOverlayCanvasProps {
  canDraw: boolean;
  strokes: VectorOverlayStroke[];
  laserPoint: LaserPoint | null;
  onEmitStroke: (stroke: VectorOverlayStroke) => void;
  onEraseStroke: (strokeId: string) => void;
  onClearStrokes: () => void;
  onEmitLaser: (x: number, y: number) => void;
}

export const VectorOverlayCanvas: React.FC<VectorOverlayCanvasProps> = ({
  canDraw,
  strokes,
  laserPoint,
  onEmitStroke,
  onEraseStroke,
  onClearStrokes,
  onEmitLaser,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 500 });
  const [tool, setTool] = useState<VectorOverlayTool>('red_pen');
  const [draftPoints, setDraftPoints] = useState<NormPoint[] | null>(null);
  const isDrawingRef = useRef(false);
  const lastLaserSentRef = useRef(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Auto-fade laser after 1.5s
  useEffect(() => {
    if (!laserPoint) return;
    setNowMs(Date.now());
    const timer = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now - laserPoint.at > 1600) {
        clearInterval(timer);
      }
    }, 80);
    return () => clearInterval(timer);
  }, [laserPoint]);

  const getNormPoint = (e: React.PointerEvent<SVGSVGElement>): NormPoint | null => {
    const el = containerRef.current;
    if (!el) return null;
    return normalizePoint(e.clientX, e.clientY, el.getBoundingClientRect());
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canDraw) return;
    const pt = getNormPoint(e);
    if (!pt) return;

    if (tool === 'eraser') {
      isDrawingRef.current = true;
      const hitId = findHitStrokeId(strokes, pt);
      if (hitId) onEraseStroke(hitId);
      return;
    }

    if (tool === 'laser') {
      isDrawingRef.current = true;
      onEmitLaser(pt.x, pt.y);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    setDraftPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canDraw || !isDrawingRef.current) return;
    const pt = getNormPoint(e);
    if (!pt) return;

    if (tool === 'eraser') {
      const hitId = findHitStrokeId(strokes, pt);
      if (hitId) onEraseStroke(hitId);
      return;
    }

    if (tool === 'laser') {
      const now = Date.now();
      if (now - lastLaserSentRef.current >= 40) {
        lastLaserSentRef.current = now;
        onEmitLaser(pt.x, pt.y);
      }
      return;
    }

    setDraftPoints((prev) => (prev ? [...prev, pt] : [pt]));
  };

  const handlePointerUp = () => {
    if (!canDraw || !isDrawingRef.current) return;
    isDrawingRef.current = false;

    if ((tool === 'red_pen' || tool === 'highlighter') && draftPoints && draftPoints.length > 0) {
      onEmitStroke({
        id: `vs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tool,
        points: draftPoints,
        createdAt: Date.now(),
      });
    }
    setDraftPoints(null);
  };

  const laserAge = laserPoint ? nowMs - laserPoint.at : 9999;
  const laserOpacity = laserPoint && laserAge < 1500 ? Math.max(0, 1 - laserAge / 1500) : 0;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-10 pointer-events-none select-none"
    >
      {/* Minimalist Teacher Floating Toolbar */}
      {canDraw && (
        <div className="pointer-events-auto absolute top-2.5 right-2.5 z-20 flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md px-2 py-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTool('red_pen')}
            title="Bút đỏ"
            aria-label="Bút đỏ"
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              tool === 'red_pen'
                ? 'bg-red-500 text-white'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <Pen size={13} />
          </button>
          <button
            type="button"
            onClick={() => setTool('highlighter')}
            title="Bút dạ quang"
            aria-label="Bút dạ quang"
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              tool === 'highlighter'
                ? 'bg-amber-400 text-slate-900'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <Highlighter size={13} />
          </button>
          <button
            type="button"
            onClick={() => setTool('laser')}
            title="Tia laser chỉ điểm"
            aria-label="Tia laser"
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              tool === 'laser'
                ? 'bg-rose-500 text-white'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <Sparkles size={13} />
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            title="Tẩy nét"
            aria-label="Tẩy nét"
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              tool === 'eraser'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <Eraser size={13} />
          </button>
          <div className="h-4 w-px bg-[var(--color-border)] mx-0.5" />
          <button
            type="button"
            onClick={onClearStrokes}
            title="Xóa toàn bộ nét vẽ"
            aria-label="Xóa toàn bộ"
            className="p-1.5 rounded-full text-[var(--color-text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Vector SVG Layer */}
      <svg
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`w-full h-full ${
          canDraw ? 'pointer-events-auto touch-none cursor-crosshair' : 'pointer-events-none'
        }`}
      >
        {strokes.map((s) => (
          <path
            key={s.id}
            d={buildSvgPathD(s.points, size.width, size.height)}
            fill="none"
            stroke={s.tool === 'highlighter' ? 'rgba(250, 204, 21, 0.42)' : '#ef4444'}
            strokeWidth={s.tool === 'highlighter' ? 18 : 3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {draftPoints && (tool === 'red_pen' || tool === 'highlighter') && (
          <path
            d={buildSvgPathD(draftPoints, size.width, size.height)}
            fill="none"
            stroke={tool === 'highlighter' ? 'rgba(250, 204, 21, 0.42)' : '#ef4444'}
            strokeWidth={tool === 'highlighter' ? 18 : 3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {laserPoint && laserOpacity > 0 && (
          <g opacity={laserOpacity}>
            <circle
              cx={laserPoint.x * size.width}
              cy={laserPoint.y * size.height}
              r={14}
              fill="rgba(239, 68, 68, 0.22)"
            />
            <circle
              cx={laserPoint.x * size.width}
              cy={laserPoint.y * size.height}
              r={5}
              fill="#ef4444"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
