import type { Attempt, Quiz, QuizSettings } from '@ltvquiz/shared';

export interface ExamScheduleState {
  status: 'before_open' | 'open' | 'closed';
  openAtMs: number | null;
  closeAtMs: number | null;
  remainingToOpenMs: number;
}

export function getExamScheduleState(
  settings: Partial<QuizSettings> | undefined,
  nowMs: number = Date.now()
): ExamScheduleState {
  const openAtMs = settings?.openAt ? new Date(settings.openAt).getTime() : null;
  const closeAtMs = settings?.closeAt ? new Date(settings.closeAt).getTime() : null;

  if (openAtMs && Number.isFinite(openAtMs) && nowMs < openAtMs) {
    return {
      status: 'before_open',
      openAtMs,
      closeAtMs: closeAtMs && Number.isFinite(closeAtMs) ? closeAtMs : null,
      remainingToOpenMs: openAtMs - nowMs,
    };
  }

  if (closeAtMs && Number.isFinite(closeAtMs) && nowMs > closeAtMs) {
    return {
      status: 'closed',
      openAtMs: openAtMs && Number.isFinite(openAtMs) ? openAtMs : null,
      closeAtMs,
      remainingToOpenMs: 0,
    };
  }

  return {
    status: 'open',
    openAtMs: openAtMs && Number.isFinite(openAtMs) ? openAtMs : null,
    closeAtMs: closeAtMs && Number.isFinite(closeAtMs) ? closeAtMs : null,
    remainingToOpenMs: 0,
  };
}

export function hasExceededMaxAttempts(
  quiz: Pick<Quiz, 'settings'>,
  attempts: Attempt[],
  studentName: string,
  studentClass: string
): { exceeded: boolean; usedCount: number; maxAttempts: number } {
  const maxAttempts = quiz.settings.maxAttempts ?? 0;
  if (!maxAttempts || maxAttempts <= 0) {
    return { exceeded: false, usedCount: 0, maxAttempts: 0 };
  }

  const normName = studentName.trim().toLowerCase();
  const normClass = studentClass.trim().toLowerCase();
  if (!normName || normName === 'thí sinh tự do') {
    return { exceeded: false, usedCount: 0, maxAttempts };
  }

  const usedCount = attempts.filter((a) => {
    const aName = (a.studentName || '').trim().toLowerCase();
    const aClass = (a.studentClass || '').trim().toLowerCase();
    return aName === normName && (!normClass || !aClass || aClass === normClass);
  }).length;

  return {
    exceeded: usedCount >= maxAttempts,
    usedCount,
    maxAttempts,
  };
}
