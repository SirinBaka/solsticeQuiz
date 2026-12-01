import type { Question } from '@ltvquiz/shared';

/**
 * Computes the longest consecutive streak of correctly answered questions
 * for a completed exam/quiz attempt.
 */
export function computeLongestCorrectStreak(
  questions: Question[],
  answers: Record<string, any>,
  isCorrectFn: (question: Question, answer: any) => boolean
): number {
  let current = 0;
  let maxStreak = 0;

  for (const q of questions) {
    if (isCorrectFn(q, answers[q.id])) {
      current += 1;
      if (current > maxStreak) {
        maxStreak = current;
      }
    } else {
      current = 0;
    }
  }

  return maxStreak;
}
