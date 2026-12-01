import type {
  MeetAccessType,
  MeetExamSession,
  MeetLiveQuizSession,
  MeetMode,
  MeetParticipant,
  MeetRoom,
  MeetRoomSettings,
  MeetStatePayload,
  MeetStudySession,
  MeetSubmission,
  Question,
} from '@ltvquiz/shared';

async function meetFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api/meet${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Lỗi kết nối Meet (${res.status})`);
  }
  return data as T;
}

export interface MeetRoomPreview {
  id: string;
  code: string;
  name: string;
  purpose?: string;
  notes?: string;
  mode: MeetMode;
  accessType: MeetAccessType;
  maxParticipants?: number;
  participantCount?: number;
  emptySince?: string;
  emptyMinutes?: number;
  canDelete?: boolean;
  waitingRoom: boolean;
  roomLocked: boolean;
  muteOnJoin?: boolean;
}

export const meetClient = {
  createRoom(payload: {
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
    return meetFetch<{
      room: MeetRoom;
      participant: MeetParticipant;
      sessionToken: string;
    }>('/create', { method: 'POST', body: JSON.stringify(payload) });
  },

  previewRoom(code: string) {
    return meetFetch<MeetRoomPreview>(
      `/preview?code=${encodeURIComponent(code.trim().toUpperCase())}`,
      { method: 'GET' }
    );
  },

  joinRoom(payload: { code: string; displayName: string; password?: string }) {
    return meetFetch<{
      room: MeetRoom;
      participant: MeetParticipant;
      sessionToken: string;
    }>('/join', { method: 'POST', body: JSON.stringify(payload) });
  },

  requestToken(token: string) {
    return meetFetch<{
      available: boolean;
      token?: string;
      url?: string;
      reason?: string;
    }>('/token', { method: 'POST', body: '{}' }, token);
  },

  getState(token: string) {
    return meetFetch<MeetStatePayload>('/state', { method: 'GET' }, token);
  },

  approveParticipant(token: string, participantId?: string, all = false) {
    return meetFetch<{ ok: boolean }>(
      '/approve',
      { method: 'POST', body: JSON.stringify({ participantId, all }) },
      token
    );
  },

  rejectParticipant(token: string, participantId: string) {
    return meetFetch<{ ok: boolean }>(
      '/reject',
      { method: 'POST', body: JSON.stringify({ participantId }) },
      token
    );
  },

  moderate(
    token: string,
    payload: {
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
    return meetFetch<{ ok: boolean; handRaised?: boolean }>(
      '/moderate',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateSettings(token: string, patch: Partial<MeetRoomSettings>) {
    return meetFetch<{ room: MeetRoom }>(
      '/settings',
      { method: 'POST', body: JSON.stringify(patch) },
      token
    );
  },

  leaveRoom(token: string) {
    return meetFetch<{ ok: boolean }>('/leave', { method: 'POST', body: '{}' }, token);
  },

  endRoom(token: string) {
    return meetFetch<{ room: MeetRoom }>('/end', { method: 'POST', body: '{}' }, token);
  },

  deleteEmptyRoom(code: string) {
    return meetFetch<{ deleted: boolean; code: string }>('/delete', {
      method: 'POST',
      body: JSON.stringify({ code: code.trim().toUpperCase() }),
    });
  },

  // Study & Teaching
  startStudyQuiz(
    token: string,
    exam: { title: string; description?: string; questions: Question[] }
  ) {
    return meetFetch<{ study: MeetStudySession }>(
      '/study/start',
      { method: 'POST', body: JSON.stringify({ exam }) },
      token
    );
  },

  updateStudy(
    token: string,
    patch: Partial<
      Pick<
        MeetStudySession,
        'mode' | 'currentQuestionIndex' | 'revealAnswer' | 'revealExplanation'
      >
    >
  ) {
    return meetFetch<{ study: MeetStudySession }>(
      '/study/update',
      { method: 'POST', body: JSON.stringify(patch) },
      token
    );
  },

  getStudyQuestions(token: string) {
    return meetFetch<{
      questions: Array<
        Omit<Question, 'correctAnswer' | 'explanation'> & {
          correctAnswer?: string[];
          explanation?: string;
        }
      >;
      study: MeetStudySession | null;
    }>('/study/questions', { method: 'GET' }, token);
  },

  // Live Quiz
  openLiveQuiz(token: string, questionId: string, durationSeconds = 45) {
    return meetFetch<{ liveQuiz: MeetLiveQuizSession }>(
      '/quiz/open',
      { method: 'POST', body: JSON.stringify({ questionId, durationSeconds }) },
      token
    );
  },

  answerLiveQuiz(token: string, quizId: string, optionId: string) {
    return meetFetch<{ ok: boolean; submissionCount: number }>(
      '/quiz/answer',
      { method: 'POST', body: JSON.stringify({ quizId, optionId }) },
      token
    );
  },

  closeLiveQuiz(token: string, status: 'closed' | 'revealed') {
    return meetFetch<{ liveQuiz: MeetLiveQuizSession }>(
      '/quiz/close',
      { method: 'POST', body: JSON.stringify({ status }) },
      token
    );
  },

  // Exam
  startExam(
    token: string,
    config: {
      durationMinutes?: number;
      shuffleQuestions?: boolean;
      shuffleAnswers?: boolean;
    }
  ) {
    return meetFetch<{ examSession: MeetExamSession }>(
      '/exam/start',
      { method: 'POST', body: JSON.stringify(config) },
      token
    );
  },

  getExamQuestions(token: string) {
    return meetFetch<{
      title: string;
      questions: Array<Omit<Question, 'correctAnswer' | 'explanation'>>;
      checkpoint: Record<string, any>;
      canSeeKeys: boolean;
    }>('/exam/questions', { method: 'GET' }, token);
  },

  saveExamCheckpoint(token: string, answers: Record<string, any>) {
    return meetFetch<{ ok: boolean }>(
      '/exam/checkpoint',
      { method: 'POST', body: JSON.stringify({ answers }) },
      token
    );
  },

  submitExam(token: string, answers: Record<string, any>) {
    return meetFetch<{ submission: MeetSubmission; alreadySubmitted: boolean }>(
      '/exam/submit',
      { method: 'POST', body: JSON.stringify({ answers }) },
      token
    );
  },
};
