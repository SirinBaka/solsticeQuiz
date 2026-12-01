import type { Attempt, Question, Quiz } from '@ltvquiz/shared';
import { evaluateQuestionAnswer } from '../../../services/studentExportHelper';

export interface WrongQueueItem {
  question: Question;
  index: number;
  wrongCount: number;
  totalAttempts: number;
  wrongPercent: number;
  topDistractorLabel: string | null;
  topDistractorPercent: number;
}

export function buildWrongQueue(quiz: Quiz, attempts: Attempt[]): WrongQueueItem[] {
  const totalAttempts = attempts.length;

  const items: WrongQueueItem[] = quiz.questions.map((question, index) => {
    if (totalAttempts === 0) {
      return {
        question,
        index,
        wrongCount: 0,
        totalAttempts: 0,
        wrongPercent: 0,
        topDistractorLabel: null,
        topDistractorPercent: 0,
      };
    }

    let wrongCount = 0;
    const distractorCounts = new Map<string, number>();

    for (const attempt of attempts) {
      const ans = attempt.answers?.[question.id];
      const evalRes = evaluateQuestionAnswer(question, ans);
      if (!evalRes.isCorrect) {
        wrongCount++;
        if (typeof ans === 'string' && ans) {
          const opt = question.options.find((o) => o.id === ans);
          if (opt && !question.correctAnswer.includes(opt.id)) {
            distractorCounts.set(opt.label, (distractorCounts.get(opt.label) ?? 0) + 1);
          }
        }
      }
    }

    let topDistractorLabel: string | null = null;
    let topDistractorCount = 0;
    for (const [label, count] of distractorCounts.entries()) {
      if (count > topDistractorCount) {
        topDistractorCount = count;
        topDistractorLabel = label;
      }
    }

    return {
      question,
      index,
      wrongCount,
      totalAttempts,
      wrongPercent: Math.round((wrongCount / totalAttempts) * 100),
      topDistractorLabel,
      topDistractorPercent:
        totalAttempts > 0 ? Math.round((topDistractorCount / totalAttempts) * 100) : 0,
    };
  });

  return items.sort((a, b) => b.wrongPercent - a.wrongPercent || a.index - b.index);
}
