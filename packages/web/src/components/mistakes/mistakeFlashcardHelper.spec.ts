import { describe, expect, it } from 'vitest';
import type { MistakeRecord } from '@ltvquiz/shared';
import {
  extractFlashcardData,
  shuffleFlashcardDeck,
} from './mistakeFlashcardHelper';

const sampleRecord: MistakeRecord = {
  fingerprint: 'fp_1',
  sourceExamId: 'quiz_1',
  sourceTitle: 'Đề ôn Toán 12',
  wrongCount: 2,
  firstWrongAt: '2026-12-01T08:00:00.000Z',
  lastWrongAt: '2026-12-01T09:00:00.000Z',
  status: 'pending',
  attemptIds: ['a1'],
  questionSnapshot: {
    id: 'q1',
    type: 'multiple_choice',
    question: [{ type: 'text', content: 'Đạo hàm của $x^2$ là gì?' }],
    options: [
      { id: 'o1', label: 'A', content: [{ type: 'text', content: '2x' }] },
      { id: 'o2', label: 'B', content: [{ type: 'text', content: 'x' }] },
    ],
    correctAnswer: ['o1'],
    explanation: 'Áp dụng công thức $(x^n)\' = n x^{n-1}$.',
    points: 1,
    validation: { status: 'valid', warnings: [] },
  },
};

describe('mistakeFlashcardHelper', () => {
  it('extracts front question and back correct answer + explanation', () => {
    const card = extractFlashcardData(sampleRecord);
    expect(card.questionText).toBe('Đạo hàm của $x^2$ là gì?');
    expect(card.options).toHaveLength(2);
    expect(card.correctSummary).toEqual(['A. 2x']);
    expect(card.explanation).toContain('x^{n-1}');
  });

  it('extracts true/false multiple statement answers cleanly', () => {
    const tfRecord: MistakeRecord = {
      ...sampleRecord,
      fingerprint: 'fp_tf',
      questionSnapshot: {
        ...sampleRecord.questionSnapshot,
        type: 'true_false_multiple',
        options: [
          { id: 't1', label: 'a', content: [{ type: 'text', content: 'Ý a' }] },
          { id: 't2', label: 'b', content: [{ type: 'text', content: 'Ý b' }] },
        ],
        correctAnswer: ['t1'],
      },
    };
    const card = extractFlashcardData(tfRecord);
    expect(card.correctSummary).toEqual(['a: Đúng', 'b: Sai']);
  });

  it('shuffles deck without losing or mutating original items', () => {
    const orig = [1, 2, 3, 4, 5];
    const shuffled = shuffleFlashcardDeck(orig);
    expect(shuffled).toHaveLength(5);
    expect(shuffled.sort()).toEqual([1, 2, 3, 4, 5]);
    expect(orig).toEqual([1, 2, 3, 4, 5]);
  });
});
