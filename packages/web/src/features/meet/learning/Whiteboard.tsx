import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { WhiteboardStroke } from '@ltvquiz/shared';
import {
  Download,
  Eraser,
  Minus,
  Pen,
  Redo2,
  Square,
  Circle,
  Trash2,
  Undo2,
} from 'lucide-react';

interface WhiteboardProps {
  canDraw: boolean;
  strokes: WhiteboardStroke[];
  authorId: string;
  onEmitStroke: (stroke: WhiteboardStroke) => void;
  onClearBoard: () => void;
}

const COLORS = ['#2563eb', '#ef4444', '#10b981', '#f59e0b', '#ffffff', '#0f172a'];

export const Whiteboard: React.FC<WhiteboardProps> = ({
  canDraw,
  strokes,
  authorId,
  onEmitStroke,
  onClearBoard,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<'pen' | 'eraser' | 'line' | 'rect' | 'circle'>('pen');
  const [color, setColor] = useState('#2563eb');
  const [lineWidth, setLineWidth] = useState(3);
  const [hiddenStrokeIds, setHiddenStrokeIds] = useState<Set<string>>(new Set());
  const [redoStack, setRedoStack] = useState<string[]>([]);

  const activeStrokeRef = useRef<WhiteboardStroke | null>(null);
  const isDrawingRef = useRef(false);

  const renderCanvas = useCallback(
    (extraStroke?: WhiteboardStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const all = extraStroke
        ? [...strokes, extraStroke]
        : strokes;

      for (const s of all) {
        if (hiddenStrokeIds.has(s.id) || s.points.length === 0) continue;
        ctx.save();
        ctx.strokeStyle = s.tool === 'eraser' ? '#ffffff' : s.color;
        ctx.lineWidth = s.tool === 'eraser' ? s.width * 3 : s.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const p0 = s.points[0];
        const pLast = s.points[s.points.length - 1];

        if (s.tool === 'pen' || s.tool === 'eraser') {
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          for (let i = 1; i < s.points.length; i++) {
            ctx.lineTo(s.points[i].x, s.points[i].y);
          }
          ctx.stroke();
        } else if (s.tool === 'line') {
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(pLast.x, pLast.y);
          ctx.stroke();
        } else if (s.tool === 'rect') {
          ctx.strokeRect(p0.x, p0.y, pLast.x - p0.x, pLast.y - p0.y);
        } else if (s.tool === 'circle') {
          const rx = Math.abs(pLast.x - p0.x) / 2;
          const ry = Math.abs(pLast.y - p0.y) / 2;
          const cx = (p0.x + pLast.x) / 2;
          const cy = (p0.y + pLast.y) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    },
    [strokes, hiddenStrokeIds]
  );

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return;
    isDrawingRef.current = true;
    const pt = getCoords(e);
    activeStrokeRef.current = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorId,
      tool,
      color,
      width: lineWidth,
      points: [pt],
      revision: strokes.length + 1,
    };
    renderCanvas(activeStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const pt = getCoords(e);
    if (tool === 'pen' || tool === 'eraser') {
      activeStrokeRef.current.points.push(pt);
    } else {
      activeStrokeRef.current.points = [activeStrokeRef.current.points[0], pt];
    }
    renderCanvas(activeStrokeRef.current);
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    onEmitStroke(completed);
  };

  const handleUndo = () => {
    const myVisible = strokes.filter(
      (s) => s.authorId === authorId && !hiddenStrokeIds.has(s.id)
    );
    const last = myVisible[myVisible.length - 1];
    if (!last) return;
    setHiddenStrokeIds((prev) => new Set(prev).add(last.id));
    setRedoStack((prev) => [...prev, last.id]);
  };

  const handleRedo = () => {
    const lastId = redoStack[redoStack.length - 1];
    if (!lastId) return;
    setRedoStack((prev) => prev.slice(0, -1));
    setHiddenStrokeIds((prev) => {
      const next = new Set(prev);
      next.delete(lastId);
      return next;
    });
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `solsticequiz-whiteboard-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="px-3 py-2 border-b border-[var(--color-border)] bg-[var(--color-background)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          {canDraw ? (
            <>
              {(
                [
                  { k: 'pen', icon: <Pen size={14} />, title: 'Bút vẽ' },
                  { k: 'eraser', icon: <Eraser size={14} />, title: 'Tẩy' },
                  { k: 'line', icon: <Minus size={14} />, title: 'Đường thẳng' },
                  { k: 'rect', icon: <Square size={14} />, title: 'Hình chữ nhật' },
                  { k: 'circle', icon: <Circle size={14} />, title: 'Hình tròn' },
                ] as const
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  title={t.title}
                  onClick={() => setTool(t.k)}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    tool === t.k
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'border-[var(--color-border)] text-[var(--color-text)]'
                  }`}
                >
                  {t.icon}
                </button>
              ))}

              <div className="flex items-center gap-1 mx-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-4 h-4 rounded-full border cursor-pointer ${
                      color === c ? 'ring-2 ring-[var(--color-primary)]' : 'border-zinc-400'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <input
                type="range"
                min={1}
                max={10}
                value={lineWidth}
                onChange={(e) => setLineWidth(Number(e.target.value))}
                className="w-16"
                title="Độ dày nét"
              />
            </>
          ) : (
            <span className="text-xs text-[var(--color-text-secondary)]">
              Chế độ chỉ xem (Chủ phòng đang trình bày)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {canDraw && (
            <>
              <button
                type="button"
                onClick={handleUndo}
                title="Hoàn tác"
                className="p-1.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text)] cursor-pointer"
              >
                <Undo2 size={14} />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                title="Làm lại"
                className="p-1.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text)] cursor-pointer"
              >
                <Redo2 size={14} />
              </button>
              <button
                type="button"
                onClick={onClearBoard}
                title="Xóa bảng"
                className="p-1.5 rounded-lg border border-[var(--color-border)] text-rose-500 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleExportPng}
            title="Xuất ảnh PNG"
            className="p-1.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text)] cursor-pointer"
          >
            <Download size={14} />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 bg-zinc-100 dark:bg-zinc-900 p-2 flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`w-full h-full max-h-full object-contain rounded-xl border border-[var(--color-border)] bg-white touch-none ${
            canDraw ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />
      </div>
    </div>
  );
};
