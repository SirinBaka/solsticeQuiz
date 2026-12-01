import { describe, it, expect } from 'vitest';
import {
  parseContentBlocks,
  convertAiQuestionToLtvQuestion,
  convertAiExamToQuiz,
} from './aiExamAdapter';
import type { AiQuestionRaw } from '@ltvquiz/shared';

describe('aiExamAdapter', () => {
  describe('parseContentBlocks', () => {
    it('splits pure text correctly', () => {
      const blocks = parseContentBlocks('Văn bản thuần túy không chứa toán.');
      expect(blocks).toEqual([{ type: 'text', content: 'Văn bản thuần túy không chứa toán.' }]);
    });

    it('identifies inline LaTeX math expressions', () => {
      const blocks = parseContentBlocks('Cho hàm số $f(x) = x^2$ trên đoạn $[0; 1]$.');
      expect(blocks).toHaveLength(5);
      expect(blocks[0]).toEqual({ type: 'text', content: 'Cho hàm số ' });
      expect(blocks[1]).toEqual({ type: 'math', content: 'f(x) = x^2' });
      expect(blocks[2]).toEqual({ type: 'text', content: ' trên đoạn ' });
      expect(blocks[3]).toEqual({ type: 'math', content: '[0; 1]' });
      expect(blocks[4]).toEqual({ type: 'text', content: '.' });
    });
  });

  describe('convertAiQuestionToLtvQuestion', () => {
    const raw: AiQuestionRaw = {
      questionId: 'q_test_1',
      question: 'Tính đạo hàm của $y = x^2$.',
      options: ['$2x$', '$x$', '$3x^2$', '$0$'],
      correctIndex: 0,
      explanation: 'Đạo hàm của $x^2$ là $2x$.',
      evidence: 'Bảng công thức đạo hàm.',
      sourceChunkIds: ['chunk_1'],
      topicId: 'topic_1',
      cognitiveLevel: 'nhan_biet',
      difficulty: 'easy',
      validationStatus: 'valid',
    };

    it('transforms to solsticeQuiz Question format with 4 options and correct answer array', () => {
      const q = convertAiQuestionToLtvQuestion(raw, 0);
      expect(q.id).toBe('q_test_1');
      expect(q.type).toBe('multiple_choice');
      expect(q.options).toHaveLength(4);
      expect(q.options[0].id).toBe('opt_1');
      expect(q.options[0].label).toBe('A');
      expect(q.correctAnswer).toEqual(['opt_1']);
      expect(q.points).toBe(0.25);
    });
  });

  describe('convertAiExamToQuiz', () => {
    it('creates a standard Quiz object compatible with storage and runner', () => {
      const quiz = convertAiExamToQuiz({
        title: 'Đề thi thử Toán 12',
        questions: [],
      });
      expect(quiz.id).toBeDefined();
      expect(quiz.title).toBe('Đề thi thử Toán 12');
      expect(quiz.settings.timeLimit).toBe(45);
      expect(quiz.status).toBe('draft');
    });
  });
});
