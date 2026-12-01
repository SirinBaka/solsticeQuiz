import React, { useEffect, useMemo, useState } from 'react';
import type { Question, Quiz } from '@ltvquiz/shared';
import { CheckCircle2, ChevronRight, ListChecks } from 'lucide-react';
import { StorageService } from '../../../services/storageService';
import { buildWrongQueue, type WrongQueueItem } from './wrongQueueHelper';

interface WrongQueueSidebarProps {
  activeQuestionId?: string;
  onSelectQuestion: (payload: {
    question: Question;
    index: number;
    examTitle: string;
    examId: string;
    total: number;
  }) => void;
}

export const WrongQueueSidebar: React.FC<WrongQueueSidebarProps> = ({
  activeQuestionId,
  onSelectQuestion,
}) => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const list = StorageService.getQuizzes().filter((q) => q.questions.length > 0);
    setQuizzes(list);
    if (list[0] && !selectedQuizId) {
      setSelectedQuizId(list[0].id);
    }
  }, [selectedQuizId]);

  const selectedQuiz = useMemo(
    () => quizzes.find((q) => q.id === selectedQuizId) || null,
    [quizzes, selectedQuizId]
  );

  const queue: WrongQueueItem[] = useMemo(() => {
    if (!selectedQuiz) return [];
    const attempts = StorageService.getAttemptsForQuiz(selectedQuiz.id);
    return buildWrongQueue(selectedQuiz, attempts);
  }, [selectedQuiz]);

  const toggleResolved = (qId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setResolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const handleNextUnresolved = () => {
    if (!selectedQuiz || queue.length === 0) return;
    const currentIdx = queue.findIndex((item) => item.question.id === activeQuestionId);
    const ordered =
      currentIdx >= 0
        ? [...queue.slice(currentIdx + 1), ...queue.slice(0, currentIdx + 1)]
        : queue;
    const nextItem = ordered.find((item) => !resolvedIds.has(item.question.id)) || queue[0];
    if (nextItem) {
      onSelectQuestion({
        question: nextItem.question,
        index: nextItem.index,
        examTitle: selectedQuiz.title,
        examId: selectedQuiz.id,
        total: selectedQuiz.questions.length,
      });
    }
  };

  return (
    <aside className="w-full lg:w-72 shrink-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col overflow-hidden max-h-[320px] lg:max-h-full">
      <div className="px-3.5 py-3 border-b border-[var(--color-border)] space-y-2 bg-[var(--color-background)]/50">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text)]">
            <ListChecks size={15} className="text-[var(--color-primary-text)]" />
            <span>Câu cần chữa</span>
          </div>
          {queue.length > 0 && (
            <button
              type="button"
              onClick={handleNextUnresolved}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer"
            >
              <span>Câu tiếp theo</span>
              <ChevronRight size={12} />
            </button>
          )}
        </div>

        <select
          aria-label="Chọn đề thi để chữa"
          value={selectedQuizId}
          onChange={(e) => setSelectedQuizId(e.target.value)}
          className="w-full h-8 px-2.5 text-xs font-medium rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] cursor-pointer"
        >
          {quizzes.length === 0 ? (
            <option value="">Chưa có đề thi</option>
          ) : (
            quizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title} ({q.questions.length} câu)
              </option>
            ))
          )}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {queue.length === 0 ? (
          <div className="p-4 text-center text-xs text-[var(--color-text-secondary)]">
            Chọn một đề thi để xem danh sách câu cần chữa.
          </div>
        ) : (
          queue.map((item) => {
            const isActive = item.question.id === activeQuestionId;
            const isResolved = resolvedIds.has(item.question.id);
            return (
              <div
                key={item.question.id}
                role="button"
                tabIndex={0}
                onClick={() =>
                  selectedQuiz &&
                  onSelectQuestion({
                    question: item.question,
                    index: item.index,
                    examTitle: selectedQuiz.title,
                    examId: selectedQuiz.id,
                    total: selectedQuiz.questions.length,
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && selectedQuiz) {
                    onSelectQuestion({
                      question: item.question,
                      index: item.index,
                      examTitle: selectedQuiz.title,
                      examId: selectedQuiz.id,
                      total: selectedQuiz.questions.length,
                    });
                  }
                }}
                className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  isActive
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                    : isResolved
                      ? 'border-transparent bg-[var(--color-background)]/50 opacity-60 hover:opacity-90'
                      : 'border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--color-text)]">
                      Câu {item.index + 1}
                    </span>
                    {item.totalAttempts > 0 && (
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          item.wrongPercent >= 50
                            ? 'text-rose-500'
                            : item.wrongPercent > 0
                              ? 'text-amber-500'
                              : 'text-emerald-500'
                        }`}
                      >
                        {item.wrongPercent}% sai
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--color-text-secondary)] truncate mt-0.5">
                    {item.topDistractorLabel
                      ? `Nhiễu nhiều nhất: ${item.topDistractorLabel} (${item.topDistractorPercent}%)`
                      : item.totalAttempts === 0
                        ? 'Chưa có lượt làm bài'
                        : 'Đa số làm đúng'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => toggleResolved(item.question.id, e)}
                  title={isResolved ? 'Bỏ đánh dấu đã chữa' : 'Đánh dấu đã chữa xong'}
                  aria-label="Đánh dấu đã chữa xong"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isResolved
                      ? 'text-emerald-500 bg-emerald-500/15'
                      : 'text-[var(--color-text-secondary)] hover:text-emerald-500 hover:bg-emerald-500/10'
                  }`}
                >
                  <CheckCircle2 size={15} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
