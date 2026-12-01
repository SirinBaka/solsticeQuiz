import React, { useEffect, useMemo, useState } from 'react';
import type { Question } from '@ltvquiz/shared';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
  WifiOff,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../Button';
import { RichText } from '../RichText';

type PublicQuestion = Omit<Question, 'correctAnswer' | 'explanation'> & {
  correctAnswer?: string[];
  explanation?: string;
};

interface ExamPanelProps {
  title: string;
  questions: PublicQuestion[];
  answers: Record<string, any>;
  deadlineAt?: string;
  isOffline: boolean;
  isSubmitting: boolean;
  isReadOnly?: boolean;
  onChangeAnswer: (questionId: string, val: any) => void;
  onSubmit: () => void;
}

export const ExamPanel: React.FC<ExamPanelProps> = ({
  title,
  questions,
  answers,
  deadlineAt,
  isOffline,
  isSubmitting,
  isReadOnly = false,
  onChangeAnswer,
  onSubmit,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!deadlineAt) return -1;
    return Math.max(0, Math.floor((new Date(deadlineAt).getTime() - Date.now()) / 1000));
  });

  useEffect(() => {
    if (!deadlineAt) return;
    const update = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(deadlineAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [deadlineAt]);

  const answeredCount = useMemo(() => {
    return questions.filter((q) => {
      const a = answers[q.id];
      if (q.type === 'true_false_multiple') {
        return typeof a === 'object' && a !== null && Object.keys(a).length > 0;
      }
      return typeof a === 'string' && a.length > 0;
    }).length;
  }, [questions, answers]);

  const currentQ = questions[currentIdx];
  if (!currentQ) return null;

  const formatSecs = (secs: number) => {
    if (secs < 0) return '--:--';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const qText = currentQ.question
    .filter((b) => b.type === 'text' || b.type === 'math')
    .map((b) => b.content)
    .join(' ');
  const qImages = currentQ.question.filter((b) => b.type === 'image');

  return (
    <div className="flex flex-col h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-background)] flex items-center justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[var(--color-text)] truncate">
            {title}
          </div>
          <div className="text-[11px] text-[var(--color-text-secondary)]">
            Đã làm {answeredCount}/{questions.length} câu
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isOffline && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-500 text-[11px] font-semibold">
              <WifiOff size={12} />
              <span>Ngoại tuyến</span>
            </span>
          )}

          {secondsLeft >= 0 && (
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold tabular-nums ${
                secondsLeft < 120
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
              }`}
            >
              <Clock size={13} />
              <span>{formatSecs(secondsLeft)}</span>
            </div>
          )}

          {!isReadOnly && (
            <Button
              variant="primary"
              size="sm"
              onClick={onSubmit}
              disabled={isSubmitting}
            >
              <Send size={13} />
              <span>Nộp bài</span>
            </Button>
          )}
        </div>
      </div>

      {/* Question Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--color-primary-text)]">
            Câu {currentIdx + 1} / {questions.length}
          </span>
          {currentQ.sectionTitle && (
            <span className="text-[11px] text-[var(--color-text-secondary)]">
              {currentQ.sectionTitle}
            </span>
          )}
        </div>

        <div className="text-sm sm:text-base font-medium text-[var(--color-text)] leading-relaxed">
          <RichText content={qText} />
        </div>

        {qImages.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {qImages.map((img, i) => (
              <img
                key={i}
                src={img.content}
                alt={img.alt || 'Hình minh họa'}
                className="max-h-52 rounded-xl border border-[var(--color-border)] object-contain"
              />
            ))}
          </div>
        )}

        {/* Options */}
        {currentQ.type === 'true_false_multiple' ? (
          <div className="space-y-2">
            {currentQ.options.map((opt) => {
              const ansMap =
                typeof answers[currentQ.id] === 'object' &&
                answers[currentQ.id] !== null
                  ? answers[currentQ.id]
                  : {};
              const val = ansMap[opt.id];
              const optText = opt.content
                .filter((b) => b.type === 'text' || b.type === 'math')
                .map((b) => b.content)
                .join(' ');
              return (
                <div
                  key={opt.id}
                  className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2 text-xs sm:text-sm text-[var(--color-text)]">
                    <span className="font-bold shrink-0">{opt.label}.</span>
                    <RichText content={optText} />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() =>
                        onChangeAnswer(currentQ.id, { ...ansMap, [opt.id]: true })
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        val === true
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                      }`}
                    >
                      Đúng
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() =>
                        onChangeAnswer(currentQ.id, { ...ansMap, [opt.id]: false })
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        val === false
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                      }`}
                    >
                      Sai
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            {currentQ.options.map((opt) => {
              const isSelected = answers[currentQ.id] === opt.id;
              const optText = opt.content
                .filter((b) => b.type === 'text' || b.type === 'math')
                .map((b) => b.content)
                .join(' ');
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => onChangeAnswer(currentQ.id, opt.id)}
                  className={`w-full text-left p-3 rounded-xl border-2 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text)]'
                  }`}
                >
                  <div className="flex items-start gap-2 text-xs sm:text-sm">
                    <span className="font-bold shrink-0">{opt.label}.</span>
                    <RichText content={optText} />
                  </div>
                  {isSelected && (
                    <CheckCircle2
                      size={16}
                      className="text-[var(--color-primary-text)] shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Navigator */}
      <div className="px-4 py-3 border-t border-[var(--color-border)] bg-[var(--color-background)] space-y-2.5">
        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            disabled={currentIdx === 0}
          >
            <ChevronLeft size={14} />
            <span>Câu trước</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
            disabled={currentIdx === questions.length - 1}
          >
            <span>Câu tiếp</span>
            <ChevronRight size={14} />
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
          {questions.map((q, idx) => {
            const a = answers[q.id];
            const isAns =
              q.type === 'true_false_multiple'
                ? typeof a === 'object' && a !== null && Object.keys(a).length > 0
                : Boolean(a);
            const isCur = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`w-7 h-7 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  isCur
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : isAns
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
