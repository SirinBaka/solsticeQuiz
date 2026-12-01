import crypto from 'node:crypto';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import {
  createSeededRng,
  fisherYatesShuffle,
  fnv1aHash,
  shuffleAnswers,
  type MeetAccessType,
  type MeetExamSession,
  type MeetLiveQuizSession,
  type MeetMode,
  type MeetParticipant,
  type MeetRoom,
  type MeetRoomSettings,
  type MeetStudySession,
  type MeetSubmission,
  type Question,
  type RoomExamSnapshot,
} from '@ltvquiz/shared';
import {
  checkRateLimit,
  storeDelete,
  storeGetJson,
  storeSetJson,
  storeSetNxJson,
} from '../rooms/roomStore';
import {
  computeRoomEmptyStatus,
  countActiveParticipants,
} from './meetEmptyRoomHelper';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MEET_TTL_SECONDS = 8 * 60 * 60; // 8 hours

export class MeetApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const MeetKeys = {
  room: (roomId: string) => `meet:room:${roomId}`,
  code: (code: string) => `meet:code:${code.toUpperCase()}`,
  secret: (roomId: string) => `meet:secret:${roomId}`,
  participants: (roomId: string) => `meet:participants:${roomId}`,
  banned: (roomId: string) => `meet:banned:${roomId}`,
  token: (token: string) => `meet:token:${token}`,
  exam: (snapshotId: string) => `meet:exam:${snapshotId}`,
  study: (roomId: string) => `meet:study:${roomId}`,
  liveQuiz: (roomId: string) => `meet:livequiz:${roomId}`,
  liveQuizAnswers: (quizId: string) => `meet:livequiz:ans:${quizId}`,
  examSession: (roomId: string) => `meet:examsess:${roomId}`,
  examSubmissions: (roomId: string) => `meet:examsubs:${roomId}`,
  examCheckpoint: (roomId: string, pid: string) => `meet:examchk:${roomId}:${pid}`,
};

interface MeetTokenData {
  roomId: string;
  participantId: string;
}

interface MeetPasswordRecord {
  salt: string;
  hash: string;
}

function sanitizeText(input: string, maxLen = 60): string {
  return (input || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

function randomToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

function generateMeetCode(): string {
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `LTV-${suffix}`;
}

async function allocateMeetCode(roomId: string): Promise<string> {
  for (let i = 0; i < 12; i++) {
    const code = generateMeetCode();
    const ok = await storeSetNxJson(MeetKeys.code(code), roomId, MEET_TTL_SECONDS);
    if (ok) return code;
  }
  throw new MeetApiError(503, 'Không thể cấp mã phòng duy nhất, vui lòng thử lại.');
}

function hashPassword(password: string): MeetPasswordRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, record: MeetPasswordRecord): boolean {
  const derived = crypto.scryptSync(password, record.salt, 32);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function getLiveKitAdminClient(): RoomServiceClient | null {
  const url = process.env.VITE_LIVEKIT_URL;
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) return null;
  const httpUrl = url.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://');
  return new RoomServiceClient(httpUrl, key, secret);
}

function isModerator(p: MeetParticipant): boolean {
  return p.role === 'host' || p.role === 'cohost';
}

async function requireMeetAuth(token: string | undefined): Promise<{
  room: MeetRoom;
  participants: Record<string, MeetParticipant>;
  me: MeetParticipant;
}> {
  if (!token) {
    throw new MeetApiError(401, 'Thiếu token xác thực.');
  }
  const auth = await storeGetJson<MeetTokenData>(MeetKeys.token(token));
  if (!auth) {
    throw new MeetApiError(401, 'Phiên làm việc không hợp lệ hoặc đã hết hạn.');
  }
  const room = await storeGetJson<MeetRoom>(MeetKeys.room(auth.roomId));
  if (!room) {
    throw new MeetApiError(404, 'Phòng học không tồn tại hoặc đã hết hạn.');
  }
  if (Date.now() > new Date(room.expiresAt).getTime()) {
    throw new MeetApiError(410, 'Phòng học đã hết hạn.');
  }
  const participants =
    (await storeGetJson<Record<string, MeetParticipant>>(MeetKeys.participants(room.id))) ||
    {};
  const me = participants[auth.participantId];
  if (!me || me.status === 'removed') {
    throw new MeetApiError(403, 'Bạn đã bị mời khỏi phòng học này.');
  }
  return { room, participants, me };
}

function gradeAnswers(
  questions: Question[],
  answers: Record<string, string | Record<string, boolean>>
): { score: number; totalPoints: number } {
  let score = 0;
  let totalPoints = 0;
  for (const q of questions) {
    const pts = q.points || 1;
    totalPoints += pts;
    const ans = answers[q.id];
    if (q.type === 'true_false_multiple') {
      const ansMap = typeof ans === 'object' && ans !== null ? ans : {};
      const totalOpts = q.options.length || 1;
      let correctCount = 0;
      for (const opt of q.options) {
        if (Boolean(ansMap[opt.id]) === q.correctAnswer.includes(opt.id)) {
          correctCount++;
        }
      }
      score += Number(((correctCount / totalOpts) * pts).toFixed(2));
    } else {
      const ansId = typeof ans === 'string' ? ans : '';
      if (ansId && ansId === (q.correctAnswer?.[0] || '')) {
        score += pts;
      }
    }
  }
  return {
    score: Number(score.toFixed(2)),
    totalPoints: Number(totalPoints.toFixed(2)),
  };
}

export async function createMeetRoom(input: {
  name?: string;
  purpose?: string;
  notes?: string;
  hostName?: string;
  mode?: MeetMode;
  maxParticipants?: number;
  accessType?: MeetAccessType;
  password?: string;
  settings?: Partial<MeetRoomSettings>;
  exam?: { title: string; description?: string; questions: Question[] };
}) {
  const cleanRoomName = sanitizeText(input.name || '', 120);
  if (cleanRoomName.length < 2) {
    throw new MeetApiError(400, 'Vui lòng nhập tên phòng (tối thiểu 2 ký tự).');
  }
  const cleanPurpose = sanitizeText(input.purpose || '', 120);
  const cleanNotes = sanitizeText(input.notes || '', 240);

  const mode: MeetMode =
    input.mode === 'study' || input.mode === 'exam' ? input.mode : 'meeting';
  const accessType: MeetAccessType =
    input.accessType === 'password' || input.accessType === 'approval'
      ? input.accessType
      : 'link';

  if (accessType === 'password' && (!input.password || input.password.trim().length < 3)) {
    throw new MeetApiError(400, 'Mật khẩu phòng phải có ít nhất 3 ký tự.');
  }
  if (mode === 'exam' && (!input.exam?.questions || input.exam.questions.length === 0)) {
    throw new MeetApiError(400, 'Phòng thi cần chọn bộ đề có ít nhất 1 câu hỏi.');
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + MEET_TTL_SECONDS * 1000).toISOString();
  const roomId = randomId('meet');
  const hostId = randomId('host');
  const code = await allocateMeetCode(roomId);

  const settings: MeetRoomSettings = {
    allowChat: input.settings?.allowChat !== false,
    allowScreenShare: input.settings?.allowScreenShare !== false,
    allowRaiseHand: input.settings?.allowRaiseHand !== false,
    allowWhiteboard: input.settings?.allowWhiteboard !== false,
    whiteboardCollaborative: Boolean(input.settings?.whiteboardCollaborative),
    waitingRoom: accessType === 'approval' || Boolean(input.settings?.waitingRoom),
    roomLocked: false,
    maxDurationMinutes: Math.max(
      5,
      Math.min(300, Number(input.settings?.maxDurationMinutes) || 90)
    ),
    muteOnJoin: Boolean(input.settings?.muteOnJoin),
  };

  let examSnapshotId: string | undefined;
  if (input.exam?.questions && input.exam.questions.length > 0) {
    examSnapshotId = randomId('snap');
    const snapshot: RoomExamSnapshot = {
      id: examSnapshotId,
      title: sanitizeText(input.exam.title || 'Bộ đề học tập', 120),
      description: input.exam.description || '',
      questions: input.exam.questions,
    };
    await storeSetJson(MeetKeys.exam(examSnapshotId), snapshot, MEET_TTL_SECONDS);

    if (mode === 'study') {
      const study: MeetStudySession = {
        id: randomId('study'),
        roomId,
        examSnapshotId,
        examTitle: snapshot.title,
        mode: 'teacher-paced',
        currentQuestionIndex: 0,
        currentQuestionId: snapshot.questions[0].id,
        revealAnswer: false,
        revealExplanation: false,
        revision: 1,
      };
      await storeSetJson(MeetKeys.study(roomId), study, MEET_TTL_SECONDS);
    } else if (mode === 'exam') {
      const examSess: MeetExamSession = {
        id: randomId('exsess'),
        roomId,
        examSnapshotId,
        examTitle: snapshot.title,
        status: 'waiting',
        shuffleQuestions: true,
        shuffleAnswers: true,
      };
      await storeSetJson(MeetKeys.examSession(roomId), examSess, MEET_TTL_SECONDS);
    }
  }

  const room: MeetRoom = {
    id: roomId,
    code,
    name: cleanRoomName,
    purpose: cleanPurpose || undefined,
    notes: cleanNotes || undefined,
    hostId,
    hostName: sanitizeText(input.hostName || 'Giáo viên', 60),
    mode,
    status: 'active',
    maxParticipants: Math.max(2, Math.min(100, Number(input.maxParticipants) || 50)),
    accessType,
    settings,
    examSnapshotId,
    createdAt: now.toISOString(),
    expiresAt,
  };

  const hostParticipant: MeetParticipant = {
    id: hostId,
    roomId,
    displayName: room.hostName,
    role: 'host',
    status: 'joined',
    handRaised: false,
    joinedAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
  };

  const sessionToken = randomToken();
  const tasks: Promise<any>[] = [
    storeSetJson(MeetKeys.room(roomId), room, MEET_TTL_SECONDS),
    storeSetJson(MeetKeys.participants(roomId), { [hostId]: hostParticipant }, MEET_TTL_SECONDS),
    storeSetJson(
      MeetKeys.token(sessionToken),
      { roomId, participantId: hostId } satisfies MeetTokenData,
      MEET_TTL_SECONDS
    ),
  ];

  if (accessType === 'password' && input.password) {
    tasks.push(
      storeSetJson(MeetKeys.secret(roomId), hashPassword(input.password.trim()), MEET_TTL_SECONDS)
    );
  }

  await Promise.all(tasks);
  return { room, participant: hostParticipant, sessionToken };
}

export async function getMeetRoomPreview(code: string) {
  const cleanCode = sanitizeText(code, 20).toUpperCase();
  const roomId = await storeGetJson<string>(MeetKeys.code(cleanCode));
  if (!roomId) {
    throw new MeetApiError(404, 'Không tìm thấy phòng với mã này.');
  }
  const room = await storeGetJson<MeetRoom>(MeetKeys.room(roomId));
  if (!room || Date.now() > new Date(room.expiresAt).getTime()) {
    throw new MeetApiError(404, 'Phòng học không tồn tại hoặc đã hết hạn.');
  }
  if (room.status === 'ended') {
    throw new MeetApiError(410, 'Cuộc họp đã kết thúc.');
  }
  const participantsMap =
    (await storeGetJson<Record<string, MeetParticipant>>(MeetKeys.participants(roomId))) || {};
  const emptyStatus = computeRoomEmptyStatus(room, participantsMap, Date.now());
  if (emptyStatus.participantCount === 0 && !room.emptySince && emptyStatus.emptySince) {
    room.emptySince = emptyStatus.emptySince;
    await storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS);
  }

  return {
    id: room.id,
    code: room.code,
    name: room.name,
    purpose: room.purpose,
    notes: room.notes,
    mode: room.mode,
    accessType: room.accessType,
    maxParticipants: room.maxParticipants,
    participantCount: emptyStatus.participantCount,
    emptySince: emptyStatus.emptySince,
    emptyMinutes: Math.floor(emptyStatus.emptyDurationMs / 60000),
    canDelete: emptyStatus.canDelete,
    waitingRoom: room.settings.waitingRoom,
    roomLocked: room.settings.roomLocked,
    muteOnJoin: Boolean(room.settings.muteOnJoin),
  };
}

export async function joinMeetRoom(input: {
  code: string;
  displayName: string;
  password?: string;
  ip?: string;
}) {
  const cleanCode = sanitizeText(input.code, 20).toUpperCase();
  const cleanName = sanitizeText(input.displayName, 60);
  if (!cleanCode) throw new MeetApiError(400, 'Vui lòng nhập mã phòng.');
  if (!cleanName) throw new MeetApiError(400, 'Vui lòng nhập tên hiển thị.');

  const roomId = await storeGetJson<string>(MeetKeys.code(cleanCode));
  if (!roomId) throw new MeetApiError(404, 'Không tìm thấy phòng học.');

  const room = await storeGetJson<MeetRoom>(MeetKeys.room(roomId));
  if (!room || Date.now() > new Date(room.expiresAt).getTime()) {
    throw new MeetApiError(410, 'Phòng học đã hết hạn.');
  }
  if (room.status === 'ended') {
    throw new MeetApiError(410, 'Cuộc họp đã kết thúc.');
  }
  if (room.settings.roomLocked) {
    throw new MeetApiError(423, 'Phòng học hiện đang bị khóa bởi chủ phòng.');
  }

  if (room.accessType === 'password') {
    const allowed = await checkRateLimit(`meet_pw:${room.id}:${input.ip || 'unknown'}`, 8, 60);
    if (!allowed) {
      throw new MeetApiError(429, 'Thử mật khẩu quá nhiều lần. Vui lòng đợi 1 phút.');
    }
    const secret = await storeGetJson<MeetPasswordRecord>(MeetKeys.secret(room.id));
    if (!secret || !input.password || !verifyPassword(input.password.trim(), secret)) {
      throw new MeetApiError(403, 'Mật khẩu phòng không chính xác.');
    }
  }

  const participants =
    (await storeGetJson<Record<string, MeetParticipant>>(MeetKeys.participants(room.id))) ||
    {};
  const activeCount = Object.values(participants).filter(
    (p) => p.status === 'joined' || p.status === 'waiting'
  ).length;

  if (activeCount >= room.maxParticipants) {
    throw new MeetApiError(409, 'Phòng học đã đạt số lượng người tham gia tối đa.');
  }

  const now = new Date().toISOString();
  const participantId = randomId('mem');
  const needsApproval = room.accessType === 'approval' || room.settings.waitingRoom;

  const participant: MeetParticipant = {
    id: participantId,
    roomId: room.id,
    displayName: cleanName,
    role: 'member',
    status: needsApproval ? 'waiting' : 'joined',
    handRaised: false,
    joinedAt: now,
    lastSeenAt: now,
    examStatus: room.mode === 'exam' ? 'waiting' : undefined,
  };

  participants[participantId] = participant;
  const sessionToken = randomToken();

  if (room.emptySince) {
    room.emptySince = undefined;
    await storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS);
  }

  await Promise.all([
    storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS),
    storeSetJson(
      MeetKeys.token(sessionToken),
      { roomId: room.id, participantId } satisfies MeetTokenData,
      MEET_TTL_SECONDS
    ),
  ]);

  return { room, participant, sessionToken };
}

export async function mintMeetToken(token: string | undefined) {
  const { room, me } = await requireMeetAuth(token);
  if (room.status === 'ended') {
    throw new MeetApiError(410, 'Cuộc họp đã kết thúc.');
  }
  if (me.status !== 'joined') {
    throw new MeetApiError(403, 'Bạn đang ở phòng chờ, chưa được phép kết nối media.');
  }

  const banned = (await storeGetJson<string[]>(MeetKeys.banned(room.id))) || [];
  if (banned.includes(me.id)) {
    throw new MeetApiError(403, 'Bạn đã bị chặn khỏi phòng học này.');
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const livekitUrl = process.env.VITE_LIVEKIT_URL;

  if (!apiKey || !apiSecret || !livekitUrl) {
    return {
      available: false,
      reason: 'LiveKit chưa được cấu hình. Phòng hoạt động ở chế độ không video.',
    };
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: me.id,
    name: me.displayName,
    ttl: '4h',
  });

  at.addGrant({
    roomJoin: true,
    room: room.id,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  return {
    available: true,
    token: await at.toJwt(),
    url: livekitUrl,
  };
}

export async function getMeetState(token: string | undefined) {
  const { room, participants, me } = await requireMeetAuth(token);
  me.lastSeenAt = new Date().toISOString();
  participants[me.id] = me;
  await storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS);
  if (room.emptySince) {
    room.emptySince = undefined;
    await storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS);
  }

  const visibleParticipants = Object.values(participants).filter((p) => {
    if (p.status === 'removed' || p.status === 'left') return false;
    if (p.status === 'waiting' && !isModerator(me) && p.id !== me.id) return false;
    return true;
  });

  const [studySession, liveQuiz, examSession, submissions] = await Promise.all([
    room.mode === 'study'
      ? storeGetJson<MeetStudySession>(MeetKeys.study(room.id))
      : Promise.resolve(null),
    room.mode === 'study'
      ? storeGetJson<MeetLiveQuizSession>(MeetKeys.liveQuiz(room.id))
      : Promise.resolve(null),
    room.mode === 'exam'
      ? storeGetJson<MeetExamSession>(MeetKeys.examSession(room.id))
      : Promise.resolve(null),
    room.mode === 'exam'
      ? storeGetJson<Record<string, MeetSubmission>>(MeetKeys.examSubmissions(room.id))
      : Promise.resolve(null),
  ]);

  if (
    examSession &&
    examSession.status === 'running' &&
    examSession.deadlineAt &&
    Date.now() > new Date(examSession.deadlineAt).getTime()
  ) {
    examSession.status = 'ended';
    await storeSetJson(MeetKeys.examSession(room.id), examSession, MEET_TTL_SECONDS);
  }

  let safeLiveQuiz = liveQuiz || undefined;
  if (safeLiveQuiz && safeLiveQuiz.status !== 'revealed' && !isModerator(me)) {
    const { correctAnswer: _c, explanation: _e, ...rest } = safeLiveQuiz;
    safeLiveQuiz = rest;
  }

  return {
    room,
    participants: visibleParticipants,
    me,
    studySession: studySession || undefined,
    liveQuiz: safeLiveQuiz,
    examSession: examSession || undefined,
    mySubmission: submissions?.[me.id],
  };
}

export async function approveOrRejectParticipant(
  token: string | undefined,
  action: 'approve' | 'reject' | 'approve_all',
  targetParticipantId?: string
) {
  const { room, participants, me } = await requireMeetAuth(token);
  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Chỉ Host hoặc Co-host mới có quyền phê duyệt.');
  }

  if (action === 'approve_all') {
    for (const p of Object.values(participants)) {
      if (p.status === 'waiting') p.status = 'joined';
    }
  } else if (targetParticipantId && participants[targetParticipantId]) {
    participants[targetParticipantId].status =
      action === 'approve' ? 'joined' : 'removed';
  }

  await storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS);
  return { ok: true };
}

export async function moderateParticipant(
  token: string | undefined,
  body: {
    action:
      | 'remove'
      | 'ban'
      | 'assign_cohost'
      | 'remove_cohost'
      | 'lower_hand'
      | 'toggle_hand'
      | 'mute';
    targetParticipantId?: string;
    handRaised?: boolean;
  }
) {
  const { room, participants, me } = await requireMeetAuth(token);

  if (body.action === 'toggle_hand') {
    me.handRaised = Boolean(body.handRaised);
    me.handRaisedAt = me.handRaised ? new Date().toISOString() : undefined;
    participants[me.id] = me;
    await storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS);
    return { ok: true, handRaised: me.handRaised };
  }

  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Không có quyền thực hiện thao tác quản trị.');
  }

  const targetId = body.targetParticipantId;
  if (!targetId || !participants[targetId]) {
    throw new MeetApiError(404, 'Không tìm thấy người tham gia.');
  }
  const target = participants[targetId];

  if (
    (body.action === 'assign_cohost' || body.action === 'remove_cohost') &&
    me.role !== 'host'
  ) {
    throw new MeetApiError(403, 'Chỉ Host chính mới có quyền chỉ định Co-host.');
  }

  if (target.role === 'host' && body.action !== 'lower_hand') {
    throw new MeetApiError(400, 'Không thể thực hiện thao tác này lên Host.');
  }

  if (body.action === 'assign_cohost') {
    target.role = 'cohost';
  } else if (body.action === 'remove_cohost') {
    target.role = 'member';
  } else if (body.action === 'lower_hand') {
    target.handRaised = false;
    target.handRaisedAt = undefined;
  } else if (body.action === 'remove' || body.action === 'ban') {
    target.status = 'removed';
    if (body.action === 'ban') {
      const banned = (await storeGetJson<string[]>(MeetKeys.banned(room.id))) || [];
      if (!banned.includes(target.id)) {
        await storeSetJson(MeetKeys.banned(room.id), [...banned, target.id], MEET_TTL_SECONDS);
      }
    }
    const lkAdmin = getLiveKitAdminClient();
    if (lkAdmin) {
      await lkAdmin.removeParticipant(room.id, target.id).catch(() => {});
    }
  } else if (body.action === 'mute') {
    const lkAdmin = getLiveKitAdminClient();
    if (lkAdmin) {
      const info = await lkAdmin.getParticipant(room.id, target.id).catch(() => null);
      for (const track of info?.tracks || []) {
        if (track.type === 0 /* AUDIO */ && !track.muted) {
          await lkAdmin.mutePublishedTrack(room.id, target.id, track.sid, true).catch(() => {});
        }
      }
    }
  }

  participants[targetId] = target;
  await storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS);
  if (
    (body.action === 'remove' || body.action === 'ban') &&
    countActiveParticipants(participants, Date.now()) === 0
  ) {
    room.emptySince = new Date().toISOString();
    await storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS);
  }
  return { ok: true };
}

export async function updateMeetSettings(
  token: string | undefined,
  patch: Partial<MeetRoomSettings>
) {
  const { room, me } = await requireMeetAuth(token);
  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Chỉ Host hoặc Co-host mới có quyền thay đổi cài đặt.');
  }
  room.settings = { ...room.settings, ...patch };
  await storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS);
  return { room };
}

export async function leaveMeetRoom(token: string | undefined) {
  const { room, participants, me } = await requireMeetAuth(token);
  me.status = 'left';
  me.lastSeenAt = new Date().toISOString();
  participants[me.id] = me;
  await storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS);
  if (countActiveParticipants(participants, Date.now()) === 0) {
    room.emptySince = new Date().toISOString();
    await storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS);
  }
  return { ok: true };
}

export async function endMeetRoom(token: string | undefined) {
  const { room, me } = await requireMeetAuth(token);
  if (me.role !== 'host') {
    throw new MeetApiError(403, 'Chỉ Host chính mới có quyền kết thúc cuộc họp.');
  }
  room.status = 'ended';
  room.endedAt = new Date().toISOString();
  await storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS);

  const lkAdmin = getLiveKitAdminClient();
  if (lkAdmin) {
    await lkAdmin.deleteRoom(room.id).catch(() => {});
  }
  return { room };
}

export async function deleteEmptyMeetRoom(code: string) {
  const cleanCode = sanitizeText(code, 20).toUpperCase();
  if (!cleanCode) {
    throw new MeetApiError(400, 'Thiếu mã phòng.');
  }
  const roomId = await storeGetJson<string>(MeetKeys.code(cleanCode));
  if (!roomId) {
    throw new MeetApiError(404, 'Không tìm thấy phòng với mã này.');
  }
  const room = await storeGetJson<MeetRoom>(MeetKeys.room(roomId));
  if (!room) {
    await storeDelete(MeetKeys.code(cleanCode));
    throw new MeetApiError(404, 'Phòng học không tồn tại hoặc đã bị xóa.');
  }

  const participantsMap =
    (await storeGetJson<Record<string, MeetParticipant>>(MeetKeys.participants(room.id))) || {};
  const emptyStatus = computeRoomEmptyStatus(room, participantsMap, Date.now());
  if (emptyStatus.participantCount > 0) {
    throw new MeetApiError(409, 'Không thể xoá phòng vì vẫn còn người đang tham gia.');
  }
  if (!emptyStatus.canDelete) {
    const mins = Math.floor(emptyStatus.emptyDurationMs / 60000);
    throw new MeetApiError(
      400,
      `Phòng chỉ có thể xoá sau 15 phút không có ai (hiện trống ${mins}/15 phút).`
    );
  }

  const keysToDelete = [
    MeetKeys.room(room.id),
    MeetKeys.code(room.code),
    MeetKeys.secret(room.id),
    MeetKeys.participants(room.id),
    MeetKeys.banned(room.id),
    MeetKeys.study(room.id),
    MeetKeys.liveQuiz(room.id),
    MeetKeys.examSession(room.id),
    MeetKeys.examSubmissions(room.id),
  ];
  if (room.examSnapshotId) {
    keysToDelete.push(MeetKeys.exam(room.examSnapshotId));
  }
  await Promise.all(keysToDelete.map((k) => storeDelete(k)));

  const lkAdmin = getLiveKitAdminClient();
  if (lkAdmin) {
    await lkAdmin.deleteRoom(room.id).catch(() => {});
  }
  return { deleted: true, code: room.code };
}

// --- Study Mode & Shared Quiz ---
export async function startOrSelectStudyQuiz(
  token: string | undefined,
  exam: { title: string; description?: string; questions: Question[] }
) {
  const { room, me } = await requireMeetAuth(token);
  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Chỉ Host hoặc Co-host mới có quyền chọn bộ đề.');
  }
  if (!exam?.questions?.length) {
    throw new MeetApiError(400, 'Bộ đề phải có ít nhất 1 câu hỏi.');
  }

  const snapshotId = randomId('snap');
  const snapshot: RoomExamSnapshot = {
    id: snapshotId,
    title: sanitizeText(exam.title, 120),
    description: exam.description || '',
    questions: exam.questions,
  };
  await storeSetJson(MeetKeys.exam(snapshotId), snapshot, MEET_TTL_SECONDS);

  room.examSnapshotId = snapshotId;
  const study: MeetStudySession = {
    id: randomId('study'),
    roomId: room.id,
    examSnapshotId: snapshotId,
    examTitle: snapshot.title,
    mode: 'teacher-paced',
    currentQuestionIndex: 0,
    currentQuestionId: snapshot.questions[0].id,
    revealAnswer: false,
    revealExplanation: false,
    revision: 1,
  };

  await Promise.all([
    storeSetJson(MeetKeys.room(room.id), room, MEET_TTL_SECONDS),
    storeSetJson(MeetKeys.study(room.id), study, MEET_TTL_SECONDS),
  ]);
  return { study };
}

export async function updateStudySession(
  token: string | undefined,
  patch: Partial<Pick<MeetStudySession, 'mode' | 'currentQuestionIndex' | 'revealAnswer' | 'revealExplanation'>>
) {
  const { room, me } = await requireMeetAuth(token);
  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Chỉ Host hoặc Co-host mới có quyền điều khiển giảng bài.');
  }
  const study = await storeGetJson<MeetStudySession>(MeetKeys.study(room.id));
  if (!study) throw new MeetApiError(404, 'Chưa có bộ đề học tập trong phòng.');
  const snapshot = await storeGetJson<RoomExamSnapshot>(MeetKeys.exam(study.examSnapshotId));
  if (!snapshot) throw new MeetApiError(404, 'Không tìm thấy bộ đề.');

  const idx =
    typeof patch.currentQuestionIndex === 'number'
      ? Math.max(0, Math.min(snapshot.questions.length - 1, patch.currentQuestionIndex))
      : study.currentQuestionIndex;

  const updated: MeetStudySession = {
    ...study,
    mode: patch.mode ?? study.mode,
    currentQuestionIndex: idx,
    currentQuestionId: snapshot.questions[idx].id,
    revealAnswer: patch.revealAnswer ?? study.revealAnswer,
    revealExplanation: patch.revealExplanation ?? study.revealExplanation,
    revision: study.revision + 1,
  };
  await storeSetJson(MeetKeys.study(room.id), updated, MEET_TTL_SECONDS);
  return { study: updated };
}

export async function getStudyQuestions(token: string | undefined) {
  const { room, me } = await requireMeetAuth(token);
  const study = await storeGetJson<MeetStudySession>(MeetKeys.study(room.id));
  if (!study) return { questions: [], study: null };
  const snapshot = await storeGetJson<RoomExamSnapshot>(MeetKeys.exam(study.examSnapshotId));
  if (!snapshot) return { questions: [], study };

  const questions = snapshot.questions.map((q) => {
    const canSeeAnswer =
      isModerator(me) ||
      study.mode === 'self-paced' ||
      (q.id === study.currentQuestionId && study.revealAnswer);
    const canSeeExplanation =
      isModerator(me) ||
      study.mode === 'self-paced' ||
      (q.id === study.currentQuestionId && study.revealExplanation);
    return {
      ...q,
      correctAnswer: canSeeAnswer ? q.correctAnswer : undefined,
      explanation: canSeeExplanation ? q.explanation : undefined,
    };
  });

  return { questions, study };
}

// --- Live Quiz ---
export async function openLiveQuiz(
  token: string | undefined,
  input: { questionId: string; durationSeconds?: number }
) {
  const { room, me } = await requireMeetAuth(token);
  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Chỉ Host hoặc Co-host mới có quyền mở Live Quiz.');
  }
  if (!room.examSnapshotId) {
    throw new MeetApiError(400, 'Vui lòng chọn bộ đề trước khi mở Live Quiz.');
  }
  const snapshot = await storeGetJson<RoomExamSnapshot>(MeetKeys.exam(room.examSnapshotId));
  const q = snapshot?.questions.find((item) => item.id === input.questionId);
  if (!q) throw new MeetApiError(404, 'Không tìm thấy câu hỏi.');

  const { correctAnswer: _c, explanation: _e, ...publicQ } = q;
  const now = new Date();
  const duration = Math.max(10, Math.min(300, Number(input.durationSeconds) || 45));
  const liveQuiz: MeetLiveQuizSession = {
    id: randomId('lq'),
    roomId: room.id,
    questionId: q.id,
    question: publicQ,
    status: 'open',
    startedAt: now.toISOString(),
    deadlineAt: new Date(now.getTime() + duration * 1000).toISOString(),
    submissionCount: 0,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    revision: 1,
  };

  await Promise.all([
    storeSetJson(MeetKeys.liveQuiz(room.id), liveQuiz, MEET_TTL_SECONDS),
    storeSetJson(MeetKeys.liveQuizAnswers(liveQuiz.id), {}, MEET_TTL_SECONDS),
  ]);
  return { liveQuiz };
}

export async function submitLiveQuizAnswer(
  token: string | undefined,
  input: { quizId: string; optionId: string }
) {
  const { room, me } = await requireMeetAuth(token);
  const liveQuiz = await storeGetJson<MeetLiveQuizSession>(MeetKeys.liveQuiz(room.id));
  if (!liveQuiz || liveQuiz.id !== input.quizId) {
    throw new MeetApiError(404, 'Phiên Live Quiz không tồn tại.');
  }
  if (liveQuiz.status !== 'open') {
    throw new MeetApiError(409, 'Câu hỏi Live Quiz đã đóng.');
  }
  if (liveQuiz.deadlineAt && Date.now() > new Date(liveQuiz.deadlineAt).getTime() + 3000) {
    throw new MeetApiError(403, 'Đã hết thời gian trả lời.');
  }

  const ansMap =
    (await storeGetJson<Record<string, string>>(MeetKeys.liveQuizAnswers(liveQuiz.id))) ||
    {};
  if (ansMap[me.id]) {
    throw new MeetApiError(409, 'Bạn đã gửi câu trả lời cho câu hỏi này.');
  }

  ansMap[me.id] = input.optionId;
  liveQuiz.submissionCount = Object.keys(ansMap).length;
  liveQuiz.revision += 1;

  await Promise.all([
    storeSetJson(MeetKeys.liveQuizAnswers(liveQuiz.id), ansMap, MEET_TTL_SECONDS),
    storeSetJson(MeetKeys.liveQuiz(room.id), liveQuiz, MEET_TTL_SECONDS),
  ]);
  return { ok: true, submissionCount: liveQuiz.submissionCount };
}

export async function closeOrRevealLiveQuiz(
  token: string | undefined,
  status: 'closed' | 'revealed'
) {
  const { room, me } = await requireMeetAuth(token);
  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Chỉ Host hoặc Co-host mới có quyền đóng/công bố Live Quiz.');
  }
  const liveQuiz = await storeGetJson<MeetLiveQuizSession>(MeetKeys.liveQuiz(room.id));
  if (!liveQuiz) throw new MeetApiError(404, 'Không có Live Quiz đang mở.');

  const ansMap =
    (await storeGetJson<Record<string, string>>(MeetKeys.liveQuizAnswers(liveQuiz.id))) ||
    {};
  const distribution: Record<string, number> = {};
  for (const opt of liveQuiz.question.options) {
    distribution[opt.id] = 0;
  }
  for (const chosen of Object.values(ansMap)) {
    distribution[chosen] = (distribution[chosen] || 0) + 1;
  }

  liveQuiz.status = status;
  liveQuiz.submissionCount = Object.keys(ansMap).length;
  liveQuiz.distribution = distribution;
  liveQuiz.revision += 1;

  await storeSetJson(MeetKeys.liveQuiz(room.id), liveQuiz, MEET_TTL_SECONDS);
  return { liveQuiz };
}

// --- Exam Mode inside Meet ---
export async function startMeetExam(
  token: string | undefined,
  input: {
    durationMinutes?: number;
    shuffleQuestions?: boolean;
    shuffleAnswers?: boolean;
  }
) {
  const { room, participants, me } = await requireMeetAuth(token);
  if (!isModerator(me)) {
    throw new MeetApiError(403, 'Chỉ Host hoặc Co-host mới có quyền bắt đầu bài thi.');
  }
  const examSess = await storeGetJson<MeetExamSession>(MeetKeys.examSession(room.id));
  if (!examSess) throw new MeetApiError(400, 'Phòng này chưa gắn bộ đề thi.');

  const duration = Math.max(1, Math.min(240, Number(input.durationMinutes) || 45));
  const now = new Date();
  examSess.status = 'running';
  examSess.startedAt = now.toISOString();
  examSess.deadlineAt = new Date(now.getTime() + duration * 60 * 1000).toISOString();
  examSess.shuffleQuestions = input.shuffleQuestions ?? examSess.shuffleQuestions;
  examSess.shuffleAnswers = input.shuffleAnswers ?? examSess.shuffleAnswers;

  for (const p of Object.values(participants)) {
    if (p.role === 'member') p.examStatus = 'taking';
  }

  await Promise.all([
    storeSetJson(MeetKeys.examSession(room.id), examSess, MEET_TTL_SECONDS),
    storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS),
  ]);
  return { examSession: examSess };
}

export async function getMeetExamQuestions(token: string | undefined) {
  const { room, me } = await requireMeetAuth(token);
  const examSess = await storeGetJson<MeetExamSession>(MeetKeys.examSession(room.id));
  if (!examSess) throw new MeetApiError(404, 'Không có bài thi trong phòng.');
  if (me.role === 'member' && examSess.status === 'waiting') {
    throw new MeetApiError(403, 'Bài thi chưa bắt đầu.');
  }

  const snapshot = await storeGetJson<RoomExamSnapshot>(MeetKeys.exam(examSess.examSnapshotId));
  if (!snapshot) throw new MeetApiError(404, 'Không tìm thấy đề thi.');

  const seed = parseInt(fnv1aHash(`${room.id}:${me.id}`), 16);
  const rng = createSeededRng(seed);
  let questions = snapshot.questions.map((q) => ({ ...q }));
  if (examSess.shuffleQuestions) {
    questions = fisherYatesShuffle(questions, rng);
  }
  if (examSess.shuffleAnswers) {
    questions = questions.map((q) => shuffleAnswers(q, rng).question);
  }

  const checkpoint =
    (await storeGetJson<Record<string, any>>(MeetKeys.examCheckpoint(room.id, me.id))) ||
    {};

  const canSeeKeys = isModerator(me) || examSess.status === 'ended';
  if (canSeeKeys) {
    return { title: snapshot.title, questions, checkpoint, canSeeKeys: true };
  }
  return {
    title: snapshot.title,
    questions: questions.map(({ correctAnswer: _c, explanation: _e, ...rest }) => rest),
    checkpoint,
    canSeeKeys: false,
  };
}

export async function saveMeetExamCheckpoint(
  token: string | undefined,
  answers: Record<string, any>
) {
  const { room, me } = await requireMeetAuth(token);
  const examSess = await storeGetJson<MeetExamSession>(MeetKeys.examSession(room.id));
  if (!examSess || examSess.status !== 'running') {
    throw new MeetApiError(409, 'Bài thi không ở trạng thái đang diễn ra.');
  }
  if (examSess.deadlineAt && Date.now() > new Date(examSess.deadlineAt).getTime() + 5000) {
    throw new MeetApiError(403, 'Đã hết thời gian làm bài.');
  }
  await storeSetJson(MeetKeys.examCheckpoint(room.id, me.id), answers || {}, MEET_TTL_SECONDS);
  return { ok: true };
}

export async function submitMeetExam(
  token: string | undefined,
  answers: Record<string, any>
) {
  const { room, participants, me } = await requireMeetAuth(token);
  const examSess = await storeGetJson<MeetExamSession>(MeetKeys.examSession(room.id));
  if (!examSess || examSess.status === 'waiting') {
    throw new MeetApiError(409, 'Bài thi chưa bắt đầu.');
  }

  const submissions =
    (await storeGetJson<Record<string, MeetSubmission>>(MeetKeys.examSubmissions(room.id))) ||
    {};
  if (submissions[me.id]) {
    return { submission: submissions[me.id], alreadySubmitted: true };
  }
  if (examSess.deadlineAt && Date.now() > new Date(examSess.deadlineAt).getTime() + 10_000) {
    throw new MeetApiError(403, 'Đã quá thời hạn nộp bài.');
  }

  const snapshot = await storeGetJson<RoomExamSnapshot>(MeetKeys.exam(examSess.examSnapshotId));
  if (!snapshot) throw new MeetApiError(404, 'Không tìm thấy đề thi.');

  const { score, totalPoints } = gradeAnswers(snapshot.questions, answers || {});
  const now = new Date().toISOString();
  const submission: MeetSubmission = {
    roomId: room.id,
    participantId: me.id,
    answers: answers || {},
    submittedAt: now,
    score,
    totalPoints,
  };

  submissions[me.id] = submission;
  me.examStatus = 'submitted';
  me.score = score;
  me.totalPoints = totalPoints;
  participants[me.id] = me;

  await Promise.all([
    storeSetJson(MeetKeys.examSubmissions(room.id), submissions, MEET_TTL_SECONDS),
    storeSetJson(MeetKeys.participants(room.id), participants, MEET_TTL_SECONDS),
  ]);
  return { submission, alreadySubmitted: false };
}
