import type { IncomingMessage, ServerResponse } from 'node:http';
import { checkRateLimit } from '../rooms/roomStore';
import {
  MeetApiError,
  approveOrRejectParticipant,
  closeOrRevealLiveQuiz,
  createMeetRoom,
  deleteEmptyMeetRoom,
  endMeetRoom,
  getMeetExamQuestions,
  getMeetRoomPreview,
  getMeetState,
  getStudyQuestions,
  joinMeetRoom,
  leaveMeetRoom,
  mintMeetToken,
  moderateParticipant,
  openLiveQuiz,
  saveMeetExamCheckpoint,
  startMeetExam,
  startOrSelectStudyQuiz,
  submitLiveQuizAnswer,
  submitMeetExam,
  updateMeetSettings,
  updateStudySession,
} from './meetService';

async function parseJsonBody(req: IncomingMessage): Promise<any> {
  const preParsed = (req as any).body;
  if (preParsed && typeof preParsed === 'object') {
    return preParsed;
  }
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 5 * 1024 * 1024) {
        reject(new MeetApiError(413, 'Kích thước dữ liệu vượt quá 5MB.'));
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new MeetApiError(400, 'Định dạng JSON không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function getBearerToken(req: IncomingMessage): string | undefined {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return undefined;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : undefined;
}

function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export async function handleMeetHttpRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const url = req.url || '';
  if (!url.startsWith('/api/meet')) {
    return false;
  }

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }

  const [rawPath, queryStr] = url.split('?');
  const path = rawPath.replace(/\/+$/, '');
  const query = new URLSearchParams(queryStr || '');
  const ip = getClientIp(req);
  const token = getBearerToken(req);

  try {
    if (req.method === 'POST' && path === '/api/meet/create') {
      const allowed = await checkRateLimit(`meet_create:${ip}`, 15, 60);
      if (!allowed) throw new MeetApiError(429, 'Tạo phòng quá nhanh, vui lòng đợi 1 phút.');
      const body = await parseJsonBody(req);
      sendJson(res, 200, await createMeetRoom(body));
      return true;
    }

    if (req.method === 'GET' && path === '/api/meet/preview') {
      const code = query.get('code') || '';
      sendJson(res, 200, await getMeetRoomPreview(code));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/join') {
      const allowed = await checkRateLimit(`meet_join:${ip}`, 30, 60);
      if (!allowed) throw new MeetApiError(429, 'Quá nhiều yêu cầu tham gia, vui lòng đợi.');
      const body = await parseJsonBody(req);
      sendJson(res, 200, await joinMeetRoom({ ...body, ip }));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/token') {
      const allowed = await checkRateLimit(`meet_tok:${ip}`, 30, 60);
      if (!allowed) throw new MeetApiError(429, 'Quá nhiều yêu cầu token.');
      sendJson(res, 200, await mintMeetToken(token));
      return true;
    }

    if (req.method === 'GET' && path === '/api/meet/state') {
      sendJson(res, 200, await getMeetState(token));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/approve') {
      const body = await parseJsonBody(req);
      sendJson(
        res,
        200,
        await approveOrRejectParticipant(
          token,
          body.all ? 'approve_all' : 'approve',
          body.participantId
        )
      );
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/reject') {
      const body = await parseJsonBody(req);
      sendJson(
        res,
        200,
        await approveOrRejectParticipant(token, 'reject', body.participantId)
      );
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/moderate') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await moderateParticipant(token, body));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/settings') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await updateMeetSettings(token, body));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/leave') {
      sendJson(res, 200, await leaveMeetRoom(token));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/end') {
      sendJson(res, 200, await endMeetRoom(token));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/delete') {
      const allowed = await checkRateLimit(`meet_del:${ip}`, 20, 60);
      if (!allowed) throw new MeetApiError(429, 'Quá nhiều yêu cầu xoá phòng.');
      const body = await parseJsonBody(req);
      sendJson(res, 200, await deleteEmptyMeetRoom(body.code || ''));
      return true;
    }

    // Study & Teaching Mode
    if (req.method === 'POST' && path === '/api/meet/study/start') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await startOrSelectStudyQuiz(token, body.exam));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/study/update') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await updateStudySession(token, body));
      return true;
    }

    if (req.method === 'GET' && path === '/api/meet/study/questions') {
      sendJson(res, 200, await getStudyQuestions(token));
      return true;
    }

    // Live Quiz
    if (req.method === 'POST' && path === '/api/meet/quiz/open') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await openLiveQuiz(token, body));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/quiz/answer') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await submitLiveQuizAnswer(token, body));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/quiz/close') {
      const body = await parseJsonBody(req);
      sendJson(
        res,
        200,
        await closeOrRevealLiveQuiz(token, body.status === 'closed' ? 'closed' : 'revealed')
      );
      return true;
    }

    // Exam Mode
    if (req.method === 'POST' && path === '/api/meet/exam/start') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await startMeetExam(token, body));
      return true;
    }

    if (req.method === 'GET' && path === '/api/meet/exam/questions') {
      sendJson(res, 200, await getMeetExamQuestions(token));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/exam/checkpoint') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await saveMeetExamCheckpoint(token, body.answers || {}));
      return true;
    }

    if (req.method === 'POST' && path === '/api/meet/exam/submit') {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await submitMeetExam(token, body.answers || {}));
      return true;
    }

    return false;
  } catch (err: any) {
    if (err instanceof MeetApiError) {
      sendJson(res, err.status, { error: err.message });
      return true;
    }
    sendJson(res, 500, {
      error: err?.message || 'Lỗi máy chủ Meet.',
    });
    return true;
  }
}
