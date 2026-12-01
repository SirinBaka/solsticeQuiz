import React, { useEffect, useState } from 'react';
import type {
  MeetLiveQuizSession,
  MeetStudySession,
  Question,
  Quiz,
} from '@ltvquiz/shared';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  Zap,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { Button } from '../../../components/Button';
import { Badge } from '../../../components/Badge';
import { RichText } from '../../../components/RichText';
import { StorageService } from '../../../services/storageService';
import { meetClient } from '../services/meetClient';

type StudyQuestion = Omit<Question, 'correctAnswer' | 'explanation'> & {
  correctAnswer?: string[];
  explanation?: string;
};

interface StudyPanelProps {
  sessionToken: string;
  isModerator: boolean;
  studySession?: MeetStudySession;
  liveQuiz?: MeetLiveQuizSession;
  onRefreshState: () => void;
}

export const StudyPanel: React.FC<StudyPanelProps> = ({
  sessionToken,
  isModerator,
  studySession,
  liveQuiz,
  onRefreshState,
}) => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [questions, setQuestions] = useState<StudyQuestion[]>([]);
  const [localIdx, setLocalIdx] = useState(0);
  const [followTeacher, setFollowTeacher] = useState(true);
  const [liveQuizChoice, setLiveQuizChoice] = useState<string | null>(null);
  const [liveQuizSubmitted, setLiveQuizSubmitted] = useState(false);
  const [liveSecondsLeft, setLiveSecondsLeft] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isModerator && !studySession) {
      const list = StorageService.getQuizzes().filter((q) => q.questions.length > 0);
      setQuizzes(list);
      if (list[0] && !selectedQuizId) setSelectedQuizId(list[0].id);
    }
  }, [isModerator, studySession, selectedQuizId]);

  useEffect(() => {
    if (!studySession) return;
    let cancelled = false;
    meetClient
      .getStudyQuestions(sessionToken)
      .then((res) => {
        if (!cancelled) {
          setQuestions(res.questions);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    sessionToken,
    studySession?.examSnapshotId,
    studySession?.revision,
  ]);

  useEffect(() => {
    if (
      studySession &&
      (studySession.mode === 'teacher-paced' && followTeacher)
    ) {
      setLocalIdx(studySession.currentQuestionIndex);
    }
  }, [studySession, followTeacher]);

  // Reset live quiz local state when a new live quiz opens
  useEffect(() => {
    setLiveQuizChoice(null);
    setLiveQuizSubmitted(false);
  }, [liveQuiz?.id]);

  // Countdown for Live Quiz
  useEffect(() => {
    if (!liveQuiz?.deadlineAt || liveQuiz.status !== 'open') {
      setLiveSecondsLeft(0);
      return;
    }
    const tick = () => {
      setLiveSecondsLeft(
        Math.max(0, Math.floor((new Date(liveQuiz.deadlineAt!).getTime() - Date.now()) / 1000))
      );
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [liveQuiz?.id, liveQuiz?.deadlineAt, liveQuiz?.status]);

  const handleSelectQuiz = async () => {
    const q = quizzes.find((item) => item.id === selectedQuizId);
    if (!q) return;
    setErrorMsg(null);
    try {
      await meetClient.startStudyQuiz(sessionToken, {
        title: q.title,
        description: q.description,
        questions: q.questions,
      });
      onRefreshState();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể mở bộ đề.');
    }
  };

  if (!studySession) {
    return (
      <div className="h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-col items-center justify-center text-center gap-4">
        <BookOpen size={28} className="text-[var(--color-primary-text)]" />
        <div className="space-y-1 max-w-sm">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            Chưa có bộ đề trong Study Room
          </h3>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {isModerator
              ? 'Chọn một bộ đề có sẵn để cùng giảng bài, chữa đề và mở Live Quiz.'
              : 'Đang chờ giáo viên chọn bộ đề học tập.'}
          </p>
        </div>
        {isModerator && quizzes.length > 0 && (
          <div className="w-full max-w-sm flex items-center gap-2">
            <select
              value={selectedQuizId}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              className="flex-1 h-9 px-3 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]"
            >
              {quizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title} ({q.questions.length} câu)
                </option>
              ))}
            </select>
            <Button variant="primary" size="sm" onClick={handleSelectQuiz}>
              Mở đề
            </Button>
          </div>
        )}
        {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}
      </div>
    );
  }

  const activeIdx =
    studySession.mode === 'teacher-paced' && (isModerator || followTeacher)
      ? studySession.currentQuestionIndex
      : localIdx;
  const currentQ = questions[activeIdx];

  return (
    <div className="h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-background)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Badge status="purple">
            {studySession.mode === 'teacher-paced' ? 'Giảng bài đồng bộ' : 'Tự luyện'}
          </Badge>
          <span className="text-xs font-bold text-[var(--color-text)] truncate">
            {studySession.examTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!isModerator && studySession.mode === 'teacher-paced' && (
            <button
              type="button"
              onClick={() => setFollowTeacher((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                followTeacher
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary-text)]'
                  : 'border-[var(--color-border)] text-[var(--color-text-secondary)]'
              }`}
            >
              {followTeacher ? 'Đang theo giáo viên' : 'Tự do xem'}
            </button>
          )}
          {isModerator && (
            <button
              type="button"
              onClick={() =>
                meetClient
                  .updateStudy(sessionToken, {
                    mode:
                      studySession.mode === 'teacher-paced'
                        ? 'self-paced'
                        : 'teacher-paced',
                  })
                  .then(onRefreshState)
              }
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
            >
              Đổi sang {studySession.mode === 'teacher-paced' ? 'Tự luyện' : 'Đồng bộ'}
            </button>
          )}
        </div>
      </div>

      {/* Live Quiz Overlay Banner if active */}
      {liveQuiz && (
        <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-primary)]/5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Badge status={liveQuiz.status === 'open' ? 'warning' : 'success'}>
                <Zap size={11} className="mr-1" />
                Live Quiz {liveQuiz.status === 'open' ? `• ${liveSecondsLeft}s` : '• Đã đóng'}
              </Badge>
              <span className="text-xs text-[var(--color-text-secondary)]">
                {liveQuiz.submissionCount} câu trả lời
              </span>
            </div>
            {isModerator && (
              <div className="flex items-center gap-1.5">
                {liveQuiz.status === 'open' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      meetClient.closeLiveQuiz(sessionToken, 'revealed').then(onRefreshState)
                    }
                  >
                    Công bố đáp án
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {liveQuiz.question.options.map((opt) => {
              const isChosen = liveQuizChoice === opt.id;
              const isCorrect =
                liveQuiz.status === 'revealed' &&
                liveQuiz.correctAnswer?.includes(opt.id);
              const count = liveQuiz.distribution?.[opt.id] || 0;
              const pct =
                liveQuiz.submissionCount > 0
                  ? Math.round((count / liveQuiz.submissionCount) * 100)
                  : 0;
              const optText = opt.content
                .filter((b) => b.type === 'text' || b.type === 'math')
                .map((b) => b.content)
                .join(' ');

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={liveQuiz.status !== 'open' || liveQuizSubmitted || isModerator}
                  onClick={async () => {
                    setLiveQuizChoice(opt.id);
                    try {
                      await meetClient.answerLiveQuiz(sessionToken, liveQuiz.id, opt.id);
                      setLiveQuizSubmitted(true);
                      onRefreshState();
                    } catch {
                      // Already submitted or closed
                    }
                  }}
                  className={`relative p-2.5 rounded-xl border text-left text-xs overflow-hidden cursor-pointer ${
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : isChosen
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                  }`}
                >
                  {liveQuiz.status === 'revealed' && (
                    <div
                      className="absolute inset-y-0 left-0 bg-[var(--color-primary)]/10 pointer-events-none"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                  <div className="relative flex items-center justify-between gap-2">
                    <span className="truncate">
                      <strong>{opt.label}.</strong> <RichText content={optText} />
                    </span>
                    {liveQuiz.status === 'revealed' && (
                      <span className="font-mono font-bold shrink-0">{pct}%</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Question */}
      {currentQ && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--color-primary-text)]">
              Câu {activeIdx + 1} / {questions.length}
            </span>
          </div>

          <div className="text-sm sm:text-base font-medium text-[var(--color-text)] leading-relaxed">
            <RichText
              content={currentQ.question
                .filter((b) => b.type === 'text' || b.type === 'math')
                .map((b) => b.content)
                .join(' ')}
            />
          </div>

          <div className="space-y-2">
            {currentQ.options.map((opt) => {
              const isCorrect = currentQ.correctAnswer?.includes(opt.id);
              const optText = opt.content
                .filter((b) => b.type === 'text' || b.type === 'math')
                .map((b) => b.content)
                .join(' ');
              return (
                <div
                  key={opt.id}
                  className={`p-3 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2 ${
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium'
                      : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="font-bold shrink-0">{opt.label}.</span>
                    <RichText content={optText} />
                  </div>
                  {isCorrect && <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />}
                </div>
              );
            })}
          </div>

          {currentQ.explanation && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs flex items-start gap-2">
              <Lightbulb size={15} className="text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="font-bold mb-0.5">Giải thích:</div>
                <RichText content={currentQ.explanation} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer Controls */}
      <div className="px-4 py-3 border-t border-[var(--color-border)] bg-[var(--color-background)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={activeIdx <= 0}
            onClick={() => {
              const next = Math.max(0, activeIdx - 1);
              if (isModerator && studySession.mode === 'teacher-paced') {
                meetClient
                  .updateStudy(sessionToken, {
                    currentQuestionIndex: next,
                    revealAnswer: false,
                    revealExplanation: false,
                  })
                  .then(onRefreshState);
              } else {
                setLocalIdx(next);
              }
            }}
          >
            <ChevronLeft size={14} />
            <span>Trước</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={activeIdx >= questions.length - 1}
            onClick={() => {
              const next = Math.min(questions.length - 1, activeIdx + 1);
              if (isModerator && studySession.mode === 'teacher-paced') {
                meetClient
                  .updateStudy(sessionToken, {
                    currentQuestionIndex: next,
                    revealAnswer: false,
                    revealExplanation: false,
                  })
                  .then(onRefreshState);
              } else {
                setLocalIdx(next);
              }
            }}
          >
            <span>Tiếp</span>
            <ChevronRight size={14} />
          </Button>
        </div>

        {isModerator && currentQ && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                meetClient
                  .updateStudy(sessionToken, {
                    revealAnswer: !studySession.revealAnswer,
                  })
                  .then(onRefreshState)
              }
            >
              <Eye size={13} />
              <span>{studySession.revealAnswer ? 'Ẩn đáp án' : 'Hiện đáp án'}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                meetClient
                  .updateStudy(sessionToken, {
                    revealExplanation: !studySession.revealExplanation,
                  })
                  .then(onRefreshState)
              }
            >
              <Lightbulb size={13} />
              <span>Giải thích</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                meetClient.openLiveQuiz(sessionToken, currentQ.id, 45).then(onRefreshState)
              }
            >
              <Zap size={13} />
              <span>Mở Live Quiz</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
