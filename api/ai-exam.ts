import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleAiExamHttpRequest } from '../packages/api/src/ai-exam/aiExamHandler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const endpoint = req.query.endpoint;
  const path = typeof endpoint === 'string' ? endpoint : '';
  req.url = `/api/ai-exam/${path}`;
  const handled = await handleAiExamHttpRequest(req as any, res as any);
  if (!handled) res.status(404).json({ error: 'Endpoint not found' });
}
