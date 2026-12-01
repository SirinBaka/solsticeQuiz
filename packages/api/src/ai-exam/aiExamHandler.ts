import type { IncomingMessage, ServerResponse } from 'http';
import { AiExamService } from './aiExamService';
import { rateLimitTracker, DEFAULT_GROQ_MODELS } from './groqClient';

const aiExamService = new AiExamService();

function parseJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      // 10 MB payload limit guardrail
      if (data.length > 10 * 1024 * 1024) {
        reject(new Error('Kích thước payload vượt quá 10MB.'));
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        reject(new Error('Định dạng body JSON không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, data: any): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export async function handleAiExamHttpRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const url = req.url || '';
  if (!url.startsWith('/api/ai-exam')) {
    return false;
  }

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }

  const path = url.split('?')[0].replace(/\/+$/, '');

  try {
    if (req.method === 'GET' && path === '/api/ai-exam/status') {
      sendJson(res, 200, {
        ready: aiExamService.isReady(),
        defaultModels: DEFAULT_GROQ_MODELS,
        rateLimits: {
          remainingRequests: rateLimitTracker.remainingRequests,
          remainingTokens: rateLimitTracker.remainingTokens,
        },
      });
      return true;
    }

    if (req.method === 'POST' && path === '/api/ai-exam/analyze') {
      const body = await parseJsonBody(req);
      if (!body.text || typeof body.text !== 'string') {
        sendJson(res, 400, { error: 'Tham số "text" là bắt buộc và phải là chuỗi văn bản.' });
        return true;
      }

      const analysis = await aiExamService.analyzeDocument(body.text, body.title);
      sendJson(res, 200, analysis);
      return true;
    }

    if (req.method === 'POST' && path === '/api/ai-exam/generate') {
      const body = await parseJsonBody(req);
      if (!body.documentText || !body.config) {
        sendJson(res, 400, { error: 'Tham số "documentText" và "config" là bắt buộc.' });
        return true;
      }

      const result = await aiExamService.generateExam(body.documentText, body.config);
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === 'POST' && path === '/api/ai-exam/generate-stream') {
      const body = await parseJsonBody(req);
      if (!body.documentText || !body.config) {
        sendJson(res, 400, { error: 'Tham số "documentText" và "config" là bắt buộc.' });
        return true;
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      });

      try {
        const result = await aiExamService.generateExam(
          body.documentText,
          body.config,
          undefined,
          (question) => {
            res.write(`data: ${JSON.stringify({ type: 'question', question })}\n\n`);
          }
        );
        res.write(`data: ${JSON.stringify({ type: 'done', result })}\n\n`);
      } catch (err: any) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: err.message || 'Lỗi sinh câu hỏi' })}\n\n`);
      } finally {
        res.end();
      }
      return true;
    }

    if (req.method === 'POST' && path === '/api/ai-exam/regenerate-question') {
      const body = await parseJsonBody(req);
      if (!body.documentText || !body.topicId) {
        sendJson(res, 400, { error: 'Thiếu dữ liệu để tái tạo câu hỏi.' });
        return true;
      }

      const question = await aiExamService.regenerateQuestion(body);
      sendJson(res, 200, question);
      return true;
    }

    if (req.method === 'POST' && path === '/api/ai-exam/refine') {
      const body = await parseJsonBody(req);
      if (!body.instruction || !body.currentQuestions) {
        sendJson(res, 400, { error: 'Thiếu instruction hoặc currentQuestions.' });
        return true;
      }

      const questions = await aiExamService.refineExam(body);
      sendJson(res, 200, { questions });
      return true;
    }

    sendJson(res, 404, { error: `Endpoint ${url} không tồn tại.` });
    return true;
  } catch (err: any) {
    sendJson(res, 500, {
      error: err.message || 'Lỗi xử lý nội bộ tại AI Exam Generator.',
    });
    return true;
  }
}
