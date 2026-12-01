import React, { useEffect, useMemo, useState } from 'react';
import {
  shuffleAnswers,
  type MistakeRecord,
  type Question,
  type RetestSessionState,
} from '@ltvquiz/shared';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Lightbulb,
  RotateCw,
  ArrowRight,
  Trophy,
  Pause,
} from 'lucide-react';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { RichText } from '../RichText';
import { MistakeStorageService } from '../../services/mistakeStorageService';
import { checkQuestionEvaluation } from '../../pages/StudentQuizPage';

interface MistakeRetestViewProps {
  session: RetestSessionState;
  onExit: () => void;
  onSessionChange: (session: RetestSessionState | null) => void;
}

function applySavedOptionOrder(q: Question, savedOrderIds?: string[]): Question {
  if (!savedOrderIds || savedOrderIds.length !== q.options.length) {
    return q;
  }
  const byId = new Map(q.options.map((o) => [o.id, o]));
  const ordered = savedOrderIds.map((id) => byId.get(id)).filter(Boolean);
  if (ordered.length !== q.options.length) return q;
  const isLower = q.type === 'true_false_multiple';
  const labels = isLower
    ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    : ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  return {
    ...q,
    options: ordered.map((opt, idx) => ({
      ...opt!,
      label: labels[idx] || String.fromCharCode((isLower ? 97 : 65) + idx),
    })),
  };
}

export const MistakeRetestView: React.FC<MistakeRetestViewProps> = ({
  session,
  onExit,
  onSessionChange,
}) => {
  const [records, setRecords] = useState<MistakeRecord[]>(() =>
    MistakeStorageService.getAll()
  );
  const [selectedAnswer, setSelectedAnswer] = useState<any>(null);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    submitted: boolean;
  } | null>(null);

  useEffect(() => {
    return MistakeStorageService.subscribe(() => {
      setRecords(MistakeStorageService.getAll());
    });
  }, []);

  const recordMap = useMemo(() => {
    const m = new Map<string, MistakeRecord>();
    records.forEach((r) => m.set(r.fingerprint, r));
    return m;
  }, [records]);

  const currentFingerprint = session.queueFingerprints[0] || null;
  const currentRecord = currentFingerprint
    ? recordMap.get(currentFingerprint) || null
    : null;

  const displayQuestion = useMemo(() => {
    if (!currentRecord || !currentFingerprint) return null;
    const savedOrder = session.currentOptionOrders[currentFingerprint];
    if (savedOrder) {
      return applySavedOptionOrder(currentRecord.questionSnapshot, savedOrder);
    }
    const prevOrder = session.lastOptionOrders[currentFingerprint];
    return shuffleAnswers(currentRecord.questionSnapshot, Math.random, prevOrder)
      .question;
  }, [currentRecord, currentFingerprint, session.currentOptionOrders, session.lastOptionOrders]);

  // Ensure currentOptionOrders is persisted for the active question so refresh keeps exact order
  useEffect(() => {
    if (!currentFingerprint || !displayQuestion) return;
    if (!session.currentOptionOrders[currentFingerprint]) {
      const updated: RetestSessionState = {
        ...session,
        currentOptionOrders: {
          ...session.currentOptionOrders,
          [currentFingerprint]: displayQuestion.options.map((o) => o.id),
        },
        updatedAt: new Date().toISOString(),
      };
      MistakeStorageService.saveSession(updated);
      onSessionChange(updated);
    }
  }, [currentFingerprint, displayQuestion, session, onSessionChange]);

  const handleSubmitAnswer = () => {
    if (!displayQuestion || !currentFingerprint || selectedAnswer === null) return;
    const ev = checkQuestionEvaluation(displayQuestion, selectedAnswer);
    if (!ev.isAnswered) return;

    if (ev.isCorrect) {
      MistakeStorageService.markResolved(currentFingerprint);
      const remaining = session.queueFingerprints.slice(1);
      const nextFp = remaining[0];
      const nextOrders = { ...session.currentOptionOrders };
      const lastOrders = {
        ...session.lastOptionOrders,
        [currentFingerprint]: displayQuestion.options.map((o) => o.id),
      };
      delete nextOrders[currentFingerprint];

      if (nextFp && !nextOrders[nextFp]) {
        const nextRec = recordMap.get(nextFp);
        if (nextRec) {
          const shuffled = shuffleAnswers(
            nextRec.questionSnapshot,
            Math.random,
            lastOrders[nextFp]
          );
          nextOrders[nextFp] = shuffled.question.options.map((o) => o.id);
        }
      }

      const nextSession: RetestSessionState = {
        ...session,
        queueFingerprints: remaining,
        currentOptionOrders: nextOrders,
        lastOptionOrders: lastOrders,
        resolvedInSession: session.resolvedInSession + 1,
        updatedAt: new Date().toISOString(),
      };
      MistakeStorageService.saveSession(nextSession);
      onSessionChange(nextSession);
      setSelectedAnswer(null);
      setFeedback(null);
    } else {
      MistakeStorageService.recordWrongAgain(currentFingerprint);
      setFeedback({ isCorrect: false, submitted: true });
    }
  };

  const handleContinueAfterWrong = () => {
    if (!currentFingerprint || !displayQuestion) return;
    // Push current question to the end of the queue
    const rest = session.queueFingerprints.slice(1);
    const remaining = [...rest, currentFingerprint];
    const lastOrders = {
      ...session.lastOptionOrders,
      [currentFingerprint]: displayQuestion.options.map((o) => o.id),
    };
    const nextOrders = { ...session.currentOptionOrders };
    delete nextOrders[currentFingerprint];

    const nextFp = remaining[0];
    if (nextFp) {
      const nextRec = recordMap.get(nextFp);
      if (nextRec) {
        const shuffled = shuffleAnswers(
          nextRec.questionSnapshot,
          Math.random,
          lastOrders[nextFp]
        );
        nextOrders[nextFp] = shuffled.question.options.map((o) => o.id);
      }
    }

    const nextSession: RetestSessionState = {
      ...session,
      queueFingerprints: remaining,
      currentOptionOrders: nextOrders,
      lastOptionOrders: lastOrders,
      updatedAt: new Date().toISOString(),
    };
    MistakeStorageService.saveSession(nextSession);
    onSessionChange(nextSession);
    setSelectedAnswer(null);
    setFeedback(null);
  };

  // Completion Summary
  if (session.queueFingerprints.length === 0 || !displayQuestion || !currentRecord) {
    return (
      <div className="max-w-xl mx-auto py-8 px-4 animate-stage-enter">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto">
            <Trophy size={32} />
          </div>
          <h2 className="text-xl font-bold text-[var(--color-text)]">
            Hoàn thành luyện tập câu sai!
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Bạn đã trả lời đúng toàn bộ{' '}
            <strong className="text-[var(--color-text)]">
              {session.resolvedInSession}
            </strong>{' '}
            câu hỏi trong phiên ôn tập này.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                MistakeStorageService.saveSession(null);
                onSessionChange(null);
                onExit();
              }}
            >
              <ArrowLeft size={15} />
              <span>Quay lại Sổ tay câu sai</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const qText = displayQuestion.question
    .filter((b) => b.type === 'text' || b.type === 'math')
    .map((b) => b.content)
    .join(' ');
  const qImages = displayQuestion.question.filter((b) => b.type === 'image');
  const progressPct =
    session.totalInitialCount > 0
      ? Math.round((session.resolvedInSession / session.totalInitialCount) * 100)
      : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-fade-in">
      {/* Top Progress Bar */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text)] cursor-pointer"
          >
            <Pause size={14} />
            <span>Tạm dừng (đã lưu tiến độ)</span>
          </button>
          <div className="flex items-center gap-2">
            <Badge status="warning">
              Còn {session.queueFingerprints.length} câu
            </Badge>
            <Badge status="success">
              Đã sửa {session.resolvedInSession}/{session.totalInitialCount}
            </Badge>
          </div>
        </div>
        <div className="w-full h-2 rounded-full bg-[var(--color-background)] overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Badge status="primary">Luyện lại câu sai</Badge>
            <span className="text-xs text-[var(--color-text-secondary)]">
              Nguồn: {currentRecord.sourceTitle}
            </span>
          </div>
          <span className="text-xs font-medium text-rose-500">
            Đã sai {currentRecord.wrongCount} lần
          </span>
        </div>

        <div className="text-sm sm:text-base font-medium text-[var(--color-text)] leading-relaxed">
          <RichText content={qText} />
        </div>

        {qImages.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {qImages.map((img, i) => (
              <img
                key={i}
                src={img.content}
                alt={img.alt || 'Hình minh họa'}
                className="max-h-60 rounded-xl border border-[var(--color-border)] object-contain"
              />
            ))}
          </div>
        )}

        {/* Options */}
        {displayQuestion.type === 'true_false_multiple' ? (
          <div className="space-y-2.5">
            {displayQuestion.options.map((opt) => {
              const ansMap =
                typeof selectedAnswer === 'object' && selectedAnswer !== null
                  ? selectedAnswer
                  : {};
              const val = ansMap[opt.id];
              const isExpectedTrue = displayQuestion.correctAnswer.includes(opt.id);
              const optText = opt.content
                .filter((b) => b.type === 'text' || b.type === 'math')
                .map((b) => b.content)
                .join(' ');
              return (
                <div
                  key={opt.id}
                  className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2 text-xs sm:text-sm text-[var(--color-text)]">
                    <span className="font-bold shrink-0">{opt.label}.</span>
                    <RichText content={optText} />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(feedback?.submitted)}
                      onClick={() =>
                        setSelectedAnswer({ ...ansMap, [opt.id]: true })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        val === true
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                      }`}
                    >
                      Đúng
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(feedback?.submitted)}
                      onClick={() =>
                        setSelectedAnswer({ ...ansMap, [opt.id]: false })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        val === false
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                      }`}
                    >
                      Sai
                    </button>
                    {feedback?.submitted && (
                      <span className="text-xs font-bold text-emerald-500">
                        ({isExpectedTrue ? 'Đúng' : 'Sai'})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayQuestion.options.map((opt) => {
              const isSelected = selectedAnswer === opt.id;
              const isCorrectOpt = displayQuestion.correctAnswer.includes(opt.id);
              const optText = opt.content
                .filter((b) => b.type === 'text' || b.type === 'math')
                .map((b) => b.content)
                .join(' ');

              let styleClass =
                'border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-surface-hover)]';
              if (feedback?.submitted) {
                if (isCorrectOpt) {
                  styleClass =
                    'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
                } else if (isSelected) {
                  styleClass =
                    'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300';
                }
              } else if (isSelected) {
                styleClass =
                  'border-[var(--color-primary)] bg-[var(--color-primary)]/10';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(feedback?.submitted)}
                  onClick={() => setSelectedAnswer(opt.id)}
                  className={`w-full text-left p-3.5 rounded-xl border-2 flex items-center justify-between gap-3 transition-colors cursor-pointer ${styleClass}`}
                >
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <span className="font-bold shrink-0">{opt.label}.</span>
                    <RichText content={optText} />
                  </div>
                  {feedback?.submitted && isCorrectOpt && (
                    <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                  )}
                  {feedback?.submitted && isSelected && !isCorrectOpt && (
                    <XCircle size={18} className="text-red-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Wrong Feedback & Explanation */}
        {feedback?.submitted && !feedback.isCorrect && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-500">
              <RotateCw size={14} />
              <span>
                Chưa chính xác! Câu hỏi sẽ được đưa xuống cuối hàng đợi để bạn luyện lại.
              </span>
            </div>
            {displayQuestion.explanation && (
              <div className="pt-2 border-t border-rose-500/20 text-xs text-[var(--color-text)] flex items-start gap-2">
                <Lightbulb size={15} className="text-amber-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="font-semibold mb-0.5">Giải thích:</div>
                  <RichText content={displayQuestion.explanation} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Footer */}
        <div className="flex justify-end pt-2">
          {!feedback?.submitted ? (
            <Button
              variant="primary"
              size="md"
              onClick={handleSubmitAnswer}
              disabled={selectedAnswer === null}
            >
              <span>Kiểm tra đáp án</span>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              onClick={handleContinueAfterWrong}
            >
              <span>Đã hiểu, tiếp tục</span>
              <ArrowRight size={15} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
