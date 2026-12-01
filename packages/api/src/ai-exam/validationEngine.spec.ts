import { describe, it, expect } from 'vitest';
import {
  validateQuestion,
  validateQuestionSchema,
  validateLaTeXSyntax,
  calculateJaccardSimilarity,
  detectDuplicates,
} from './validationEngine';

describe('validationEngine', () => {
  const validQuestion = {
    question: 'Hàm số nào sau đây đồng biến trên khoảng $(0; +\\infty)$?',
    options: ['$y = x^2$', '$y = -x$', '$y = \\frac{1}{x}$', '$y = -x^3$'],
    correctIndex: 0,
    explanation: 'Hàm số $y = x^2$ có đạo hàm $y\' = 2x > 0$ với mọi $x > 0$.',
    evidence: 'Định lý đồng biến trên khoảng.',
    sourceChunkIds: ['chunk_1'],
    topicId: 'topic_1',
    cognitiveLevel: 'thong_hieu',
    difficulty: 'medium',
  };

  describe('validateQuestionSchema', () => {
    it('accepts perfectly structured multiple-choice questions', () => {
      const issues = validateQuestionSchema(validQuestion);
      expect(issues).toHaveLength(0);
    });

    it('rejects question with missing or extra options', () => {
      const bad = { ...validQuestion, options: ['A', 'B', 'C'] };
      const issues = validateQuestionSchema(bad);
      expect(issues.some((i) => i.includes('4 phương án'))).toBe(true);
    });

    it('rejects duplicate options', () => {
      const bad = { ...validQuestion, options: ['Option 1', 'Option 2', 'Option 1', 'Option 4'] };
      const issues = validateQuestionSchema(bad);
      expect(issues.some((i) => i.includes('trùng lặp'))).toBe(true);
    });

    it('rejects out of bounds correctIndex', () => {
      const bad = { ...validQuestion, correctIndex: 4 };
      const issues = validateQuestionSchema(bad);
      expect(issues.some((i) => i.includes('correctIndex'))).toBe(true);
    });
  });

  describe('validateLaTeXSyntax', () => {
    it('detects unclosed dollar sign', () => {
      const text = 'Biểu thức $f(x) = x^2 có giá trị là 4.';
      const issues = validateLaTeXSyntax(text);
      expect(issues.length).toBeGreaterThan(0);
    });

    it('passes balanced formulas', () => {
      const text = 'Biểu thức $f(x) = x^2$ có giá trị là $4$.';
      const issues = validateLaTeXSyntax(text);
      expect(issues).toHaveLength(0);
    });
  });

  describe('detectDuplicates', () => {
    it('detects high similarity duplicate questions', () => {
      const q1 = 'Hàm số nào sau đây đồng biến trên tập xác định của nó?';
      const q2 = 'Hàm số nào sau đây đồng biến trên toàn bộ tập xác định của nó?';
      expect(calculateJaccardSimilarity(q1, q2)).toBeGreaterThan(0.7);
      expect(detectDuplicates(q1, [q2])).toBe(true);
    });

    it('allows different questions on the same subject', () => {
      const q1 = 'Tìm đạo hàm của hàm số $y = x^3$.';
      const q2 = 'Tính nguyên hàm của hàm số $y = \\cos(x)$.';
      expect(detectDuplicates(q1, [q2])).toBe(false);
    });
  });

  describe('validateQuestion combined', () => {
    it('marks fully valid question as valid', () => {
      const result = validateQuestion(validQuestion, {
        chunks: [{ chunkId: 'chunk_1', content: 'Nội dung', tokenEstimate: 10, wordCount: 5 }],
      });
      expect(result.isValid).toBe(true);
      expect(result.status).toBe('valid');
      expect(result.issues).toHaveLength(0);
    });
  });
});
