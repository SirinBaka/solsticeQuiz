import React, { useState } from 'react';
import type { Question, VectorOverlayStroke } from '@ltvquiz/shared';
import { BookmarkPlus, Check, CheckCircle2, Eye, EyeOff, Presentation } from 'lucide-react';
import { Badge } from '../../../components/Badge';
import { RichText } from '../../../components/RichText';
import { MistakeStorageService } from '../../../services/mistakeStorageService';
import { VectorOverlayCanvas } from './VectorOverlayCanvas';

interface InteractiveReviewStageProps {
  isModerator: boolean;
  question: Question | null;
  questionIndex: number;
  totalQuestions: number;
  examTitle: string;
  examId?: string;
  strokes: VectorOverlayStroke[];
  laserPoint: { x: number; y: number; at: number } | null;
  onEmitStroke: (stroke: VectorOverlayStroke) => void;
  onEraseStroke: (strokeId: string) => void;
  onClearStrokes: () => void;
  onEmitLaser: (x: number, y: number) => void;
}

export const InteractiveReviewStage: React.FC<InteractiveReviewStageProps> = ({
  isModerator,
  question,
  questionIndex,
  totalQuestions,
  examTitle,
  examId,
  strokes,
  laserPoint,
  onEmitStroke,
  onEraseStroke,
  onClearStrokes,
  onEmitLaser,
}) => {
  const [showAnswer, setShowAnswer] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  if (!question) {
    return (
      <div className="flex-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 flex flex-col items-center justify-center text-center gap-2.5">
        <Presentation size={28} className="text-[var(--color-primary-text)] opacity-80" />
        <p className="text-sm font-semibold text-[var(--color-text)]">
          Sân khấu chữa bài đồng bộ
        </p>
        <p className="text-xs text-[var(--color-text-secondary)] max-w-sm">
          {isModerator
            ? 'Chọn một câu hỏi từ Hàng chờ "Câu cần chữa" bên cạnh để chiếu lên màn hình cả lớp.'
            : 'Đang chờ giáo viên chiếu câu hỏi cần chữa lên màn hình.'}
        </p>
      </div>
    );
  }

  const handleSaveToMistakes = () => {
    MistakeStorageService.captureSingleMistakeWithNotes({
      question,
      sourceExamId: examId || 'meet_review',
      sourceTitle: examTitle || 'Chữa bài Meet',
      teacherNoteStrokes: strokes,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
      {/* Minimalist Top Bar */}
      <div className="px-4 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-background)]/60 flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Badge status="primary">
            Câu {questionIndex + 1}/{totalQuestions}
          </Badge>
          <span className="text-xs font-semibold text-[var(--color-text)] truncate">
            {examTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isModerator && (
            <button
              type="button"
              onClick={() => setShowAnswer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text)] cursor-pointer"
            >
              {showAnswer ? <EyeOff size={13} /> : <Eye size={13} />}
              <span>{showAnswer ? 'Ẩn đáp án' : 'Hiện đáp án'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveToMistakes}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              savedToast
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text)]'
            }`}
          >
            {savedToast ? <Check size={13} /> : <BookmarkPlus size={13} />}
            <span>{savedToast ? 'Đã lưu vào lỗi sai' : 'Lưu vào lỗi sai'}</span>
          </button>
        </div>
      </div>

      {/* Synced Question Content + Transparent Vector Overlay */}
      <div className="relative flex-1 min-h-0 overflow-y-auto p-5 sm:p-8">
        <div className="max-w-2xl mx-auto space-y-5 pb-6">
          <div className="text-sm sm:text-base font-medium leading-relaxed text-[var(--color-text)] space-y-2">
            {question.question.map((part, idx) =>
              part.type === 'text' ? (
                <RichText key={idx} content={part.content} />
              ) : (
                <img
                  key={idx}
                  src={part.content}
                  alt=""
                  className="max-h-56 rounded-xl border border-[var(--color-border)]"
                />
              )
            )}
          </div>

          <div className="space-y-2.5">
            {question.options.map((opt) => {
              const isCorrect = question.correctAnswer.includes(opt.id);
              return (
                <div
                  key={opt.id}
                  className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 transition-colors ${
                    showAnswer && isCorrect
                      ? 'border-emerald-500 bg-emerald-500/10 text-[var(--color-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]'
                  }`}
                >
                  <span className="font-bold shrink-0 text-[var(--color-primary-text)]">
                    {opt.label}.
                  </span>
                  <div className="flex-1 min-w-0">
                    {opt.content.map((c, cIdx) =>
                      c.type === 'text' ? (
                        <RichText key={cIdx} content={c.content} />
                      ) : (
                        <img key={cIdx} src={c.content} alt="" className="max-h-36 rounded-lg mt-1" />
                      )
                    )}
                  </div>
                  {showAnswer && isCorrect && (
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                  )}
                </div>
              );
            })}
          </div>

          {showAnswer && question.explanation && (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-xs text-[var(--color-text-secondary)] leading-relaxed">
              <div className="font-bold text-[var(--color-text)] mb-1">Lời giải tham khảo:</div>
              <RichText content={question.explanation} />
            </div>
          )}
        </div>

        {/* Transparent Vector Overlay */}
        <VectorOverlayCanvas
          canDraw={isModerator}
          strokes={strokes}
          laserPoint={laserPoint}
          onEmitStroke={onEmitStroke}
          onEraseStroke={onEraseStroke}
          onClearStrokes={onClearStrokes}
          onEmitLaser={onEmitLaser}
        />
      </div>
    </div>
  );
};
