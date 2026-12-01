import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleMeetHttpRequest } from '../packages/api/src/meet/meetHandler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const endpoint = req.query.endpoint;
  const path = typeof endpoint === 'string' ? endpoint : '';
  const query = new URLSearchParams(req.query as Record<string, string>);
  query.delete('endpoint');
  req.url = `/api/meet/${path}${query.size ? `?${query}` : ''}`;
  const handled = await handleMeetHttpRequest(req as any, res as any);
  if (!handled) res.status(404).json({ error: 'Endpoint not found' });
}
