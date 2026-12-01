import { describe, expect, it } from 'vitest';
import type { Question } from '@ltvquiz/shared';
import { computeLongestCorrectStreak } from './streakHelper';

const q = (id: string, correct: string): Question => ({
  id,
  type: 'multiple_choice',
  question: [],
  options: [
    { id: 'A', label: 'A', content: [] },
    { id: 'B', label: 'B', content: [] },
  ],
  correctAnswer: [correct],
  points: 1,
  validation: { status: 'valid', warnings: [] },
});

const isMcqCorrect = (question: Question, ans: any) =>
  Array.isArray(question.correctAnswer) && question.correctAnswer.includes(ans);

describe('streakHelper', () => {
  it('computes the longest consecutive correct answer streak', () => {
    const questions = [q('1', 'A'), q('2', 'A'), q('3', 'B'), q('4', 'A'), q('5', 'A'), q('6', 'A')];
    const answers = {
      '1': 'A', // +1 (run 1)
      '2': 'A', // +1 (run 2)
      '3': 'A', // wrong -> reset
      '4': 'A', // +1 (run 1)
      '5': 'A', // +1 (run 2)
      '6': 'A', // +1 (run 3)
    };
    expect(computeLongestCorrectStreak(questions, answers, isMcqCorrect)).toBe(3);
  });

  it('returns 0 when no questions are answered correctly', () => {
    const questions = [q('1', 'A'), q('2', 'B')];
    expect(computeLongestCorrectStreak(questions, { '1': 'B', '2': 'A' }, isMcqCorrect)).toBe(0);
  });
});
