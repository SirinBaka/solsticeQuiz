import type { QuizSettings } from "@ltvquiz/shared";

export const DEFAULT_RESULT_DELAY_MINUTES = 15;

export interface ResultVisibilityState {
  canShowResults: boolean;
  mode: QuizSettings["showResults"];
  delayMinutes: number;
  remainingMs: number;
  unlockAtMs: number | null;
}

export function getResultDelayMinutes(settings?: Partial<QuizSettings>): number {
  const raw = settings?.resultDelayMinutes;
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw);
  }
  return DEFAULT_RESULT_DELAY_MINUTES;
}

export function getResultVisibilityState(
  settings: Partial<QuizSettings> | undefined,
  submittedAtIso: string,
  nowMs: number = Date.now(),
): ResultVisibilityState {
  const mode = settings?.showResults ?? "immediately";
  const delayMinutes = getResultDelayMinutes(settings);

  if (mode === "never") {
    return {
      canShowResults: false,
      mode,
      delayMinutes,
      remainingMs: 0,
      unlockAtMs: null,
    };
  }

  if (mode === "after_delay") {
    const submittedMs = new Date(submittedAtIso).getTime();
    if (!Number.isFinite(submittedMs)) {
      return {
        canShowResults: false,
        mode,
        delayMinutes,
        remainingMs: delayMinutes * 60 * 1000,
        unlockAtMs: null,
      };
    }
    const unlockAtMs = submittedMs + delayMinutes * 60 * 1000;
    const remainingMs = Math.max(0, unlockAtMs - nowMs);
    return {
      canShowResults: remainingMs === 0,
      mode,
      delayMinutes,
      remainingMs,
      unlockAtMs,
    };
  }

  return {
    canShowResults: true,
    mode,
    delayMinutes,
    remainingMs: 0,
    unlockAtMs: null,
  };
}

export function formatRemainingDelay(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}
