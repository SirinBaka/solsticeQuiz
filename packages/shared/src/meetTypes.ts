import type { Question } from './types';

export type MeetMode = 'meeting' | 'study' | 'exam';
export type MeetRoomStatus = 'waiting' | 'active' | 'ended';
export type MeetAccessType = 'link' | 'password' | 'approval';
export type MeetRole = 'host' | 'cohost' | 'member';
export type MeetParticipantStatus = 'waiting' | 'joined' | 'left' | 'removed';

export interface MeetRoomSettings {
  allowChat: boolean;
  allowScreenShare: boolean;
  allowRaiseHand: boolean;
  allowWhiteboard: boolean;
  whiteboardCollaborative: boolean;
  waitingRoom: boolean;
  roomLocked: boolean;
  maxDurationMinutes: number;
  muteOnJoin?: boolean;
}

export interface MeetRoom {
  id: string;
  code: string;
  name: string;
  purpose?: string;
  notes?: string;
  hostId: string;
  hostName: string;
  mode: MeetMode;
  status: MeetRoomStatus;
  maxParticipants: number;
  accessType: MeetAccessType;
  settings: MeetRoomSettings;
  examSnapshotId?: string;
  createdAt: string;
  expiresAt: string;
  endedAt?: string;
  emptySince?: string;
}

export interface MeetParticipant {
  id: string;
  roomId: string;
  displayName: string;
  role: MeetRole;
  status: MeetParticipantStatus;
  handRaised: boolean;
  handRaisedAt?: string;
  joinedAt: string;
  lastSeenAt: string;
  examStatus?: 'waiting' | 'taking' | 'submitted';
  score?: number;
  totalPoints?: number;
}

export interface MeetStudySession {
  id: string;
  roomId: string;
  examSnapshotId: string;
  examTitle: string;
  mode: 'self-paced' | 'teacher-paced';
  currentQuestionIndex: number;
  currentQuestionId: string;
  revealAnswer: boolean;
  revealExplanation: boolean;
  revision: number;
}

export interface MeetLiveQuizSession {
  id: string;
  roomId: string;
  questionId: string;
  question: Omit<Question, 'correctAnswer' | 'explanation'>;
  status: 'open' | 'closed' | 'revealed';
  startedAt: string;
  deadlineAt?: string;
  submissionCount: number;
  distribution?: Record<string, number>;
  correctAnswer?: string[];
  explanation?: string;
  revision: number;
}

export interface MeetExamSession {
  id: string;
  roomId: string;
  examSnapshotId: string;
  examTitle: string;
  status: 'waiting' | 'running' | 'ended';
  startedAt?: string;
  deadlineAt?: string;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
}

export interface MeetSubmission {
  roomId: string;
  participantId: string;
  answers: Record<string, string | Record<string, boolean>>;
  submittedAt: string;
  score: number;
  totalPoints: number;
}

export interface MeetStatePayload {
  room: MeetRoom;
  participants: MeetParticipant[];
  me: MeetParticipant;
  studySession?: MeetStudySession;
  liveQuiz?: MeetLiveQuizSession;
  examSession?: MeetExamSession;
  mySubmission?: MeetSubmission;
}

export interface MeetChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: string;
}

export interface WhiteboardStroke {
  id: string;
  authorId: string;
  tool: 'pen' | 'eraser' | 'line' | 'rect' | 'circle' | 'text';
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
  text?: string;
  revision: number;
}

export type VectorOverlayTool = 'red_pen' | 'highlighter' | 'laser' | 'eraser';

export interface VectorOverlayStroke {
  id: string;
  tool: 'red_pen' | 'highlighter';
  points: Array<{ x: number; y: number }>;
  createdAt: number;
}

export type QuickPollOption = 'A' | 'B' | 'C' | 'D';

export interface QuickPollState {
  pollId: string;
  correctOption: QuickPollOption;
  durationSec: number;
  startedAt: string;
  ended: boolean;
  votes: Record<string, QuickPollOption>;
}

export type SilentPulseType = 'understood' | 'slow_down' | 'confused';

export interface SilentPulseItem {
  id: string;
  pulse: SilentPulseType;
  at: number;
  participantId?: string;
  displayName?: string;
}

export interface MeetAttendanceRecord {
  participantId: string;
  displayName: string;
  role: MeetRole;
  joinedAt: string;
  leftAt?: string;
  onlineMinutes: number;
  pollInteractions: number;
  bonusPoints?: number;
}

export type InteractiveMeetEvent =
  | {
      type: 'stage_question';
      question: Question;
      index: number;
      examTitle: string;
      total: number;
    }
  | { type: 'vector_stroke'; questionId: string; stroke: VectorOverlayStroke }
  | { type: 'vector_erase'; questionId: string; strokeId: string }
  | { type: 'vector_clear'; questionId: string }
  | { type: 'laser_pointer'; questionId: string; x: number; y: number; at: number }
  | {
      type: 'quick_poll_start';
      pollId: string;
      correctOption: QuickPollOption;
      durationSec: number;
      startedAt: string;
    }
  | {
      type: 'quick_poll_vote';
      pollId: string;
      participantId: string;
      option: QuickPollOption;
    }
  | { type: 'quick_poll_end'; pollId: string }
  | {
      type: 'silent_pulse';
      pulse: SilentPulseType;
      id: string;
      at: number;
      participantId?: string;
      displayName?: string;
    }
  | { type: 'silent_pulse_clear'; id?: string; participantId?: string }
  | {
      type: 'pomodoro_sync';
      phase: 'focus' | 'break';
      running: boolean;
      secondsLeft: number;
      updatedAt: number;
    };
