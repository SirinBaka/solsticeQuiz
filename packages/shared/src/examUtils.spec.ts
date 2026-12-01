import { describe, it, expect } from 'vitest';
import type { Question } from './types';
import {
  questionFingerprint,
  deduplicateQuestions,
  shuffleAnswers,
  sampleQuestions,
  fisherYatesShuffle,
  createSeededRng,
} from './examUtils';

function makeQuestion(overrides: Partial<Question> = {}): Question {
  return {
    id: 'q1',
    type: 'multiple_choice',
    question: [{ type: 'text', content: '2 + 2 bằng bao nhiêu?' }],
    options: [
      { id: 'o1', label: 'A', content: [{ type: 'text', content: '3' }] },
      { id: 'o2', label: 'B', content: [{ type: 'text', content: '4' }] },
      { id: 'o3', label: 'C', content: [{ type: 'text', content: '5' }] },
      { id: 'o4', label: 'D', content: [{ type: 'text', content: '6' }] },
    ],
    correctAnswer: ['o2'],
    points: 1,
    validation: { status: 'valid', warnings: [] },
    ...overrides,
  };
}

describe('examUtils', () => {
  it('computes identical fingerprint regardless of option order or IDs', () => {
    const q1 = makeQuestion();
    const q2 = makeQuestion({
      id: 'q_other',
      options: [
        { id: 'x4', label: 'A', content: [{ type: 'text', content: '6' }] },
        { id: 'x2', label: 'B', content: [{ type: 'text', content: '4' }] },
        { id: 'x1', label: 'C', content: [{ type: 'text', content: '3' }] },
        { id: 'x3', label: 'D', content: [{ type: 'text', content: '5' }] },
      ],
      correctAnswer: ['x2'],
    });
    expect(questionFingerprint(q1)).toBe(questionFingerprint(q2));
  });

  it('preserves LaTeX math differences in fingerprint', () => {
    const q1 = makeQuestion({
      question: [{ type: 'math', content: 'x^2 + 1 = 0' }],
    });
    const q2 = makeQuestion({
      question: [{ type: 'math', content: 'x^3 + 1 = 0' }],
    });
    expect(questionFingerprint(q1)).not.toBe(questionFingerprint(q2));
  });

  it('deduplicates questions and detects answer key conflicts', () => {
    const q1 = makeQuestion({ id: 'q1', correctAnswer: ['o2'] });
    const q2 = makeQuestion({ id: 'q2', correctAnswer: ['o2'] });
    const qConflict = makeQuestion({ id: 'q3', correctAnswer: ['o3'] });

    const res = deduplicateQuestions([q1, q2, qConflict]);
    expect(res.uniqueQuestions).toHaveLength(1);
    expect(res.duplicateCount).toBe(2);
    expect(res.conflicts).toHaveLength(1);
    expect(res.conflicts[0].questionIds).toEqual(['q1', 'q2', 'q3']);
  });

  it('pins "Tất cả đều đúng" at the end and preserves correctAnswer ID', () => {
    const q = makeQuestion({
      options: [
        { id: 'o1', label: 'A', content: [{ type: 'text', content: 'Đáp án 1' }] },
        { id: 'o2', label: 'B', content: [{ type: 'text', content: 'Đáp án 2' }] },
        { id: 'o3', label: 'C', content: [{ type: 'text', content: 'Đáp án 3' }] },
        { id: 'o4', label: 'D', content: [{ type: 'text', content: 'Tất cả đều đúng' }] },
      ],
      correctAnswer: ['o4'],
    });

    const rng = createSeededRng(42);
    const res = shuffleAnswers(q, rng);
    expect(res.locked).toBe(false);
    expect(res.question.options[3].id).toBe('o4');
    expect(res.question.options[3].label).toBe('D');
    expect(res.question.correctAnswer).toEqual(['o4']);
    // Original question must not be mutated
    expect(q.options.map((o) => o.id)).toEqual(['o1', 'o2', 'o3', 'o4']);
  });

  it('locks all options when positional reference like "Cả A và B" is present', () => {
    const q = makeQuestion({
      options: [
        { id: 'o1', label: 'A', content: [{ type: 'text', content: 'Ý 1' }] },
        { id: 'o2', label: 'B', content: [{ type: 'text', content: 'Ý 2' }] },
        { id: 'o3', label: 'C', content: [{ type: 'text', content: 'Cả A và B đều đúng' }] },
        { id: 'o4', label: 'D', content: [{ type: 'text', content: 'Ý 4' }] },
      ],
      correctAnswer: ['o3'],
    });

    const res = shuffleAnswers(q, createSeededRng(99));
    expect(res.locked).toBe(true);
    expect(res.question.options.map((o) => o.id)).toEqual(['o1', 'o2', 'o3', 'o4']);
  });

  it('avoids repeating previousOptionOrderIds when safe', () => {
    const q = makeQuestion();
    const prevOrder = q.options.map((o) => o.id);
    const res = shuffleAnswers(q, createSeededRng(1), prevOrder);
    expect(res.locked).toBe(false);
    expect(res.question.options.map((o) => o.id)).not.toEqual(prevOrder);
  });

  it('samples without replacement', () => {
    const qs = [
      makeQuestion({ id: 'q1' }),
      makeQuestion({ id: 'q2' }),
      makeQuestion({ id: 'q3' }),
      makeQuestion({ id: 'q4' }),
    ];
    const sampled = sampleQuestions(qs, 3, 'random', createSeededRng(7));
    expect(sampled).toHaveLength(3);
    const ids = new Set(sampled.map((q) => q.id));
    expect(ids.size).toBe(3);
  });

  it('fisherYatesShuffle is deterministic with seeded rng', () => {
    const arr = [1, 2, 3, 4, 5, 6];
    const s1 = fisherYatesShuffle(arr, createSeededRng(123));
    const s2 = fisherYatesShuffle(arr, createSeededRng(123));
    expect(s1).toEqual(s2);
    expect(arr).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
