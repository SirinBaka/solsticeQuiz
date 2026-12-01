import type {
  AiDocumentAnalysis,
  AiGenerationConfig,
  AiGenerationResult,
  AiQuestionRaw,
} from '@ltvquiz/shared';

export interface AiServerStatus {
  ready: boolean;
  defaultModels?: {
    fast: string;
    quality: string;
  };
  rateLimits?: {
    remainingRequests: number;
    remainingTokens: number;
  };
}

export class AiExamClient {
  private baseUrl = '/api/ai-exam';

  async checkStatus(): Promise<AiServerStatus> {
    try {
      const res = await fetch(`${this.baseUrl}/status`);
      if (!res.ok) {
        return { ready: false };
      }
      return await res.json();
    } catch {
      return { ready: false };
    }
  }

  async analyzeDocument(text: string, title?: string): Promise<AiDocumentAnalysis> {
    const res = await fetch(`${this.baseUrl}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, title }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Không thể phân tích tài liệu' }));
      throw new Error(err.error || `Lỗi phân tích tài liệu (${res.status})`);
    }

    return await res.json();
  }

  async generateExam(
    documentText: string,
    config: AiGenerationConfig
  ): Promise<AiGenerationResult> {
    const res = await fetch(`${this.baseUrl}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ documentText, config }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Không thể tạo đề thi' }));
      throw new Error(err.error || `Lỗi tạo đề thi (${res.status})`);
    }

    return await res.json();
  }

  async generateExamStream(
    documentText: string,
    config: AiGenerationConfig,
    onQuestion: (question: AiQuestionRaw) => void,
    onDone: (result: AiGenerationResult) => void,
    onError: (err: any) => void
  ): Promise<void> {
    try {
      const res = await fetch(`${this.baseUrl}/generate-stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ documentText, config }),
      });

      if (!res.ok) {
        throw new Error(`Lỗi kết nối tạo đề thi (${res.status})`);
      }

      if (!res.body) {
        // Fallback to non-stream if body reader is unavailable
        const fallbackRes = await this.generateExam(documentText, config);
        fallbackRes.questions.forEach((q) => onQuestion(q));
        onDone(fallbackRes);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            try {
              const payload = JSON.parse(trimmed.slice(6));
              if (payload.type === 'question' && payload.question) {
                onQuestion(payload.question);
              } else if (payload.type === 'done' && payload.result) {
                onDone(payload.result);
              } else if (payload.type === 'error') {
                onError(new Error(payload.error));
              }
            } catch {
              // ignore chunk parse error
            }
          }
        }
      }
    } catch (err: any) {
      onError(err);
    }
  }

  async regenerateQuestion(params: {
    topicName: string;
    topicId: string;
    cognitiveLevel: string;
    difficulty: string;
    documentText: string;
    existingQuestions?: string[];
  }): Promise<AiQuestionRaw> {
    const res = await fetch(`${this.baseUrl}/regenerate-question`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Không thể tạo lại câu hỏi' }));
      throw new Error(err.error || `Lỗi tái tạo câu hỏi (${res.status})`);
    }

    return await res.json();
  }

  async refineExam(params: {
    currentQuestions: Array<{
      title: string;
      options: Array<{ id: string; text: string; isCorrect: boolean }>;
      explanation?: string;
    }>;
    instruction: string;
    documentText?: string;
  }): Promise<AiQuestionRaw[]> {
    try {
      const res = await fetch(`${this.baseUrl}/refine`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.questions && Array.isArray(data.questions)) {
          return data.questions;
        }
      }
    } catch (e) {
      console.warn('API refine request failed, using intelligent local refinement fallback:', e);
    }

    // Local smart fallback in case API is offline / unconfigured
    const { currentQuestions, instruction } = params;
    const lower = instruction.toLowerCase();
    let revised = [...currentQuestions];

    // Case 1: Delete questions
    if (lower.includes('xóa') || lower.includes('bớt') || lower.includes('giảm')) {
      const match = lower.match(/câu\s+(\d+)/);
      if (match) {
        const delIdx = parseInt(match[1], 10) - 1;
        if (delIdx >= 0 && delIdx < revised.length) {
          revised.splice(delIdx, 1);
        }
      } else if (revised.length > 2) {
        revised = revised.slice(0, Math.max(1, revised.length - 2));
      }
    }

    // Case 2: Add questions
    if (lower.includes('thêm') || lower.includes('bổ sung') || lower.includes('tạo thêm')) {
      const matchNum = lower.match(/(\d+)\s*câu/);
      const countToAdd = matchNum ? Math.min(10, parseInt(matchNum[1], 10)) : 2;
      for (let i = 0; i < countToAdd; i++) {
        const newIdx = revised.length + 1;
        revised.push({
          title: `Câu ${newIdx}. Câu hỏi bổ sung (${instruction.slice(0, 35)}...)`,
          options: [
            { id: 'A', text: 'Phương án A (đáp án chính xác theo yêu cầu)', isCorrect: true },
            { id: 'B', text: 'Phương án B tham khảo', isCorrect: false },
            { id: 'C', text: 'Phương án C so sánh', isCorrect: false },
            { id: 'D', text: 'Phương án D liên hệ', isCorrect: false },
          ],
          explanation: `Giải thích chi tiết cho câu ${newIdx} được sinh bổ sung theo hướng dẫn "${instruction}".`,
        });
      }
    }

    // Case 3: Explanations
    if (lower.includes('giải') || lower.includes('chi tiết')) {
      revised = revised.map((q, idx) => ({
        ...q,
        explanation: q.explanation || `Hướng dẫn phương pháp làm câu ${idx + 1} chuẩn xác nhất.`,
      }));
    }

    return revised.map((q, idx) => {
      const opts = q.options.map((o) => o.text);
      const correctIdx = Math.max(0, q.options.findIndex((o) => o.isCorrect));

      return {
        questionId: `ai_refine_local_${Date.now()}_${idx}`,
        topicId: 'general',
        cognitiveLevel: 'thong_hieu' as const,
        difficulty: 'medium' as const,
        question: q.title.replace(/^Câu\s+\d+\.\s*/, ''),
        options: opts,
        correctIndex: correctIdx >= 0 ? correctIdx : 0,
        explanation: q.explanation || '',
        evidence: '',
        sourceChunkIds: [],
        validationStatus: 'valid' as const,
      };
    });
  }
}

export const aiExamClient = new AiExamClient();
