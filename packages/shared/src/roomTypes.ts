import type { Question, QuizSettings } from './types';

export type RoomMode = 'exam_only' | 'video';
export type RoomStatus = 'waiting' | 'running' | 'ended';
export type ParticipantRole = 'host' | 'student';
export type ParticipantStatus = 'waiting' | 'taking' | 'submitted';

export interface RoomSettings {
  mode: RoomMode;
  durationMinutes: number;
  maxParticipants: number;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  allowChat: boolean;
  allowScreenShare: boolean;
}

export interface ExamRoom {
  id: string;
  code: string;
  title: string;
  hostId: string;
  hostName: string;
  examSnapshotId: string;
  status: RoomStatus;
  settings: RoomSettings;
  createdAt: string;
  startedAt?: string;
  deadlineAt?: string;
  endedAt?: string;
  expiresAt: string;
}

export interface RoomParticipant {
  id: string;
  roomId: string;
  displayName: string;
  role: ParticipantRole;
  status: ParticipantStatus;
  handRaised: boolean;
  joinedAt: string;
  lastSeenAt: string;
  score?: number;
  totalPoints?: number;
  submittedAt?: string;
}

export interface RoomSubmission {
  roomId: string;
  participantId: string;
  answers: Record<string, string | Record<string, boolean>>;
  submittedAt: string;
  score: number;
  totalPoints: number;
}

export interface RoomExamSnapshot {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  quizSettings?: Partial<QuizSettings>;
}

export interface RoomPublicExamSnapshot {
  id: string;
  title: string;
  description: string;
  questions: Array<Omit<Question, 'correctAnswer' | 'explanation'>>;
}

export interface RoomStatePayload {
  room: ExamRoom;
  participants: RoomParticipant[];
  me: RoomParticipant;
  mySubmission?: RoomSubmission;
}
