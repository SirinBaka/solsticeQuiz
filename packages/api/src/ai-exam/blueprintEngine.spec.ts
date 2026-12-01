import { describe, it, expect } from 'vitest';
import {
  allocateIntegerDistribution,
  generateExamBlueprint,
} from './blueprintEngine';
import type { AiTopic } from '@ltvquiz/shared';

describe('blueprintEngine', () => {
  describe('allocateIntegerDistribution', () => {
    it('distributes total exactly without rounding loss', () => {
      const weights = [0.4, 0.3, 0.2, 0.1];
      const result = allocateIntegerDistribution(10, weights);
      const sum = result.reduce((a, b) => a + b, 0);
      expect(sum).toBe(10);
      expect(result).toEqual([4, 3, 2, 1]);
    });

    it('handles non-divisible totals using largest remainder', () => {
      const weights = [1, 1, 1];
      const result = allocateIntegerDistribution(10, weights);
      const sum = result.reduce((a, b) => a + b, 0);
      expect(sum).toBe(10);
      expect(result).toEqual([4, 3, 3]);
    });

    it('returns zeroes when total is zero', () => {
      const weights = [1, 2];
      expect(allocateIntegerDistribution(0, weights)).toEqual([0, 0]);
    });
  });

  describe('generateExamBlueprint', () => {
    const mockTopics: AiTopic[] = [
      {
        id: 't1',
        name: 'Đạo hàm',
        description: 'Các quy tắc đạo hàm',
        keyConcepts: ['Bảng đạo hàm', 'Đạo hàm hàm hợp'],
        importanceScore: 4,
        sourceChunkIds: ['chunk_1'],
      },
      {
        id: 't2',
        name: 'Tích phân',
        description: 'Tích phân xác định',
        keyConcepts: ['Nguyên hàm', 'Đổi biến số'],
        importanceScore: 5,
        sourceChunkIds: ['chunk_2'],
      },
    ];

    it('generates blueprint whose item counts sum exactly to requested total', () => {
      const blueprint = generateExamBlueprint({
        title: 'Đề kiểm tra Giải tích 12',
        totalQuestions: 15,
        selectedTopics: mockTopics,
        cognitiveLevels: ['nhan_biet', 'thong_hieu', 'van_dung'],
      });

      expect(blueprint.title).toBe('Đề kiểm tra Giải tích 12');
      expect(blueprint.totalQuestions).toBe(15);
      const actualSum = blueprint.items.reduce((acc, it) => acc + it.count, 0);
      expect(actualSum).toBe(15);
    });

    it('handles single topic gracefully', () => {
      const blueprint = generateExamBlueprint({
        totalQuestions: 8,
        selectedTopics: [mockTopics[0]],
      });

      const actualSum = blueprint.items.reduce((acc, it) => acc + it.count, 0);
      expect(actualSum).toBe(8);
      expect(blueprint.items.every((it) => it.topicId === 't1')).toBe(true);
    });
  });
});
