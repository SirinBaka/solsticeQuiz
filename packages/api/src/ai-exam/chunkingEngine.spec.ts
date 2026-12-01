import { describe, it, expect } from 'vitest';
import {
  normalizeDocumentText,
  estimateTokenCount,
  splitIntoStructureChunks,
} from './chunkingEngine';

describe('chunkingEngine', () => {
  describe('normalizeDocumentText', () => {
    it('normalizes carriage returns and multiple spaces', () => {
      const raw = '  Chương 1:   Hàm số  \r\n\r\n\r\n\r\nĐịnh nghĩa: $f(x) = x^2$   ';
      const clean = normalizeDocumentText(raw);
      expect(clean).toBe('Chương 1: Hàm số\n\nĐịnh nghĩa: $f(x) = x^2$');
    });

    it('preserves Vietnamese unicode NFC characters and formulas', () => {
      const vietnamese = 'Khảo sát sự biến thiên của hàm số bậc ba: $y = ax^3 + bx^2 + cx + d$.';
      const normalized = normalizeDocumentText(vietnamese);
      expect(normalized).toBe(vietnamese);
    });
  });

  describe('estimateTokenCount', () => {
    it('returns 0 for empty string', () => {
      expect(estimateTokenCount('')).toBe(0);
    });

    it('estimates tokens based on character count', () => {
      const str = 'Toán học lớp 12';
      expect(estimateTokenCount(str)).toBeGreaterThan(0);
    });
  });

  describe('splitIntoStructureChunks', () => {
    it('returns single chunk for short document', () => {
      const text = 'Chương 1: Khảo sát hàm số. Hàm số đồng biến khi đạo hàm dương.';
      const chunks = splitIntoStructureChunks(text);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].chunkId).toBe('chunk_1');
      expect(chunks[0].content).toContain('Khảo sát hàm số');
    });

    it('splits large document by headings into numbered chunks', () => {
      const longText = `
Chương 1: Đạo hàm
${'Nội dung phần đạo hàm và các quy tắc tính đạo hàm cơ bản với nhiều ví dụ minh họa chi tiết.\n\n'.repeat(120)}

Chương 2: Tích phân
${'Nội dung phần nguyên hàm và tích phân từng phần với nhiều dạng bài tập tính tích phân.\n\n'.repeat(120)}
      `;
      const chunks = splitIntoStructureChunks(longText);
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0].chunkId).toBe('chunk_1');
      expect(chunks.some((c) => c.content.includes('Chương 2'))).toBe(true);
    });
  });
});
