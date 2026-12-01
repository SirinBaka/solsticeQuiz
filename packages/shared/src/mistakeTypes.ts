import type { Question } from './types';
import type { VectorOverlayStroke } from './meetTypes';

export type MistakeStatus = 'pending' | 'resolved';

export interface MistakeRecord {
  fingerprint: string;
  questionSnapshot: Question;
  sourceExamId: string;
  sourceTitle: string;
  wrongCount: number;
  firstWrongAt: string;
  lastWrongAt: string;
  status: MistakeStatus;
  resolvedAt?: string;
  attemptIds: string[];
  teacherNoteStrokes?: VectorOverlayStroke[];
}

export interface RetestSessionState {
  id: string;
  scope: 'all' | 'attempt';
  queueFingerprints: string[];
  currentIndex: number;
  /** Maps question fingerprint -> option IDs in the exact order currently displayed */
  currentOptionOrders: Record<string, string[]>;
  /** Maps question fingerprint -> previous option IDs order to avoid immediate repeat */
  lastOptionOrders: Record<string, string[]>;
  totalInitialCount: number;
  resolvedInSession: number;
  startedAt: string;
  updatedAt: string;
}
