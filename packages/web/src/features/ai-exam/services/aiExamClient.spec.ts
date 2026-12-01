import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AiExamClient } from './aiExamClient';

describe('AiExamClient', () => {
  let client: AiExamClient;

  beforeEach(() => {
    client = new AiExamClient();
    vi.restoreAllMocks();
  });

  it('checks status correctly', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ready: true }),
    } as any);

    const status = await client.checkStatus();
    expect(status.ready).toBe(true);
  });

  it('handles server offline status gracefully', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const status = await client.checkStatus();
    expect(status.ready).toBe(false);
  });

  it('posts analysis request with correct body', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ documentTitle: 'Bài 1: Khảo sát hàm số' }),
    } as any);

    const res = await client.analyzeDocument('Nội dung tài liệu học', 'Tiêu đề');
    expect(res.documentTitle).toBe('Bài 1: Khảo sát hàm số');
    expect(fetch).toHaveBeenCalledWith(
      '/api/ai-exam/analyze',
      expect.objectContaining({
        method: 'POST',
      })
    );
  });
});
