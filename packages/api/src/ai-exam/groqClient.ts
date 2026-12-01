export interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GroqCompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

export interface GroqTokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface GroqResponse {
  content: string;
  model: string;
  usage?: GroqTokenUsage;
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const DEFAULT_GROQ_MODELS = {
  fast: process.env.GROQ_MODEL_FAST || 'openai/gpt-oss-20b',
  quality: process.env.GROQ_MODEL_QUALITY || 'openai/gpt-oss-120b',
};

class RateLimitTracker {
  remainingRequests = Infinity;
  remainingTokens = Infinity;
  resetRequestsSec = 0;
  resetTokensSec = 0;

  updateFromHeaders(headers: Headers): void {
    const remReq = headers.get('x-ratelimit-remaining-requests');
    if (remReq) this.remainingRequests = parseInt(remReq, 10);

    const remTok = headers.get('x-ratelimit-remaining-tokens');
    if (remTok) this.remainingTokens = parseInt(remTok, 10);

    const resetReq = headers.get('x-ratelimit-reset-requests');
    if (resetReq) this.resetRequestsSec = parseFloat(resetReq);

    const resetTok = headers.get('x-ratelimit-reset-tokens');
    if (resetTok) this.resetTokensSec = parseFloat(resetTok);
  }
}

export const rateLimitTracker = new RateLimitTracker();

function getEnvApiKey(): string {
  if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim().length > 0) {
    return process.env.GROQ_API_KEY.trim();
  }

  try {
    // Dynamic load to be safe across environments
    const fs = require('fs');
    const path = require('path');
    const candidatePaths = [
      path.resolve(process.cwd(), '.env'),
      path.resolve(process.cwd(), '../../.env'),
      path.resolve(process.cwd(), 'packages/web/.env'),
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, '../../../../.env') : null,
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, '../../../.env') : null,
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, '../../.env') : null,
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, '../.env') : null,
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, './.env') : null,
    ].filter(Boolean) as string[];

    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        const content = fs.readFileSync(p, 'utf-8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const eqIdx = trimmed.indexOf('=');
          if (eqIdx > 0) {
            const key = trimmed.substring(0, eqIdx).trim();
            const val = trimmed.substring(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
            if (!process.env[key]) {
              process.env[key] = val;
            }
          }
        }
        if (process.env.GROQ_API_KEY) {
          return process.env.GROQ_API_KEY.trim();
        }
      }
    }
  } catch {
    // Ignore fallback errors in non-fs runtimes
  }

  return process.env.GROQ_API_KEY || '';
}

export class GroqClient {
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || getEnvApiKey();
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async complete(
    messages: GroqMessage[],
    options: GroqCompletionOptions = {}
  ): Promise<GroqResponse> {
    if (!this.isConfigured()) {
      throw new Error(
        'GROQ_API_KEY chưa được cấu hình. Vui lòng thiết lập biến môi trường GROQ_API_KEY trên server.'
      );
    }

    const model = options.model || DEFAULT_GROQ_MODELS.fast;
    const temperature = options.temperature ?? 0.2;
    const maxTokens = options.maxTokens ?? 3500;
    const timeoutMs = options.timeoutMs ?? 45000;

    const payload: Record<string, any> = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    };

    if (options.jsonMode) {
      payload.response_format = { type: 'json_object' };
    }

    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      attempts++;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(GROQ_API_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timer);
        rateLimitTracker.updateFromHeaders(response.headers);

        if (response.status === 429) {
          const retryHeader = response.headers.get('retry-after');
          const waitSec = retryHeader ? parseFloat(retryHeader) : Math.pow(2, attempts);
          if (attempts < maxAttempts) {
            await new Promise((resolve) => setTimeout(resolve, Math.min(waitSec * 1000, 15000)));
            continue;
          }
          throw new Error('Groq API đạt giới hạn tốc độ (Rate Limit 429). Vui lòng thử lại sau giây lát.');
        }

        if (response.status === 404 && payload.model !== 'openai/gpt-oss-20b') {
          payload.model = 'openai/gpt-oss-20b';
          continue;
        }

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Groq API error (${response.status}): ${errText}`);
        }

        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content || '';
        const usage: GroqTokenUsage | undefined = data?.usage
          ? {
              promptTokens: data.usage.prompt_tokens || 0,
              completionTokens: data.usage.completion_tokens || 0,
              totalTokens: data.usage.total_tokens || 0,
            }
          : undefined;

        return {
          content,
          model,
          usage,
        };
      } catch (err: any) {
        clearTimeout(timer);
        if (err.name === 'AbortError') {
          throw new Error(`Groq API vượt quá thời gian phản hồi (${timeoutMs / 1000}s).`);
        }
        if (attempts >= maxAttempts) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempts));
      }
    }

    throw new Error('Không thể kết nối đến Groq API sau nhiều lần thử.');
  }
}
