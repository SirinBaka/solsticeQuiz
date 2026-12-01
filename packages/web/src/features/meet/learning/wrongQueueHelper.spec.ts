import { describe, expect, it } from 'vitest';
import type { Attempt, Quiz } from '@ltvquiz/shared';
import { buildWrongQueue } from './wrongQueueHelper';

const quiz: Quiz = {
  id: 'q_test',
  title: 'Đề kiểm tra',
  description: '',
  status: 'published',
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  settings: {
    timeLimit: 45,
    shuffleQuestions: false,
    shuffleOptions: false,
    showResults: 'immediately',
    allowReview: true,
    maxAttempts: 1,
  },
  questions: [
    {
      id: 'q1',
      type: 'multiple_choice',
      question: [{ type: 'text', content: 'Q1' }],
      options: [
        { id: 'a1', label: 'A', content: [{ type: 'text', content: '1' }] },
        { id: 'b1', label: 'B', content: [{ type: 'text', content: '2' }] },
      ],
      correctAnswer: ['a1'],
      points: 1,
      validation: { status: 'valid', warnings: [] },
    },
    {
      id: 'q2',
      type: 'multiple_choice',
      question: [{ type: 'text', content: 'Q2' }],
      options: [
        { id: 'a2', label: 'A', content: [{ type: 'text', content: '1' }] },
        { id: 'b2', label: 'B', content: [{ type: 'text', content: '2' }] },
        { id: 'c2', label: 'C', content: [{ type: 'text', content: '3' }] },
      ],
      correctAnswer: ['a2'],
      points: 1,
      validation: { status: 'valid', warnings: [] },
    },
  ],
};

const attempts: Attempt[] = [
  {
    id: 'at1',
    quizId: 'q_test',
    studentName: 'HS 1',
    answers: { q1: 'a1', q2: 'b2' },
    score: 1,
    totalPoints: 2,
    timeSpent: 60,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'at2',
    quizId: 'q_test',
    studentName: 'HS 2',
    answers: { q1: 'a1', q2: 'b2' },
    score: 1,
    totalPoints: 2,
    timeSpent: 60,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'at3',
    quizId: 'q_test',
    studentName: 'HS 3',
    answers: { q1: 'b1', q2: 'c2' },
    score: 0,
    totalPoints: 2,
    timeSpent: 60,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
];

describe('wrongQueueHelper', () => {
  it('sorts questions by wrongPercent descending and identifies top distractor', () => {
    const queue = buildWrongQueue(quiz, attempts);
    expect(queue).toHaveLength(2);
    expect(queue[0].question.id).toBe('q2');
    expect(queue[0].wrongPercent).toBe(100);
    expect(queue[0].topDistractorLabel).toBe('B');
    expect(queue[0].topDistractorPercent).toBe(67);

    expect(queue[1].question.id).toBe('q1');
    expect(queue[1].wrongPercent).toBe(33);
    expect(queue[1].topDistractorLabel).toBe('B');
  });
});
