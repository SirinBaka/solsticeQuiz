import {
  cloneQuestion,
  questionFingerprint,
  shuffleAnswers,
  type MistakeRecord,
  type Question,
  type RetestSessionState,
  type VectorOverlayStroke,
} from '@ltvquiz/shared';
import { StorageService } from './storageService';

const MISTAKES_STORAGE_KEY = 'ltvquiz_mistakes_v1';
const RETEST_SESSION_KEY = 'ltvquiz_retest_session_v1';
const IDB_MISTAKES_KEY = 'ltvquiz_mistakes_idb_backup';
const SYNC_CHANNEL = 'ltvquiz_mistakes_sync';

function broadcastSync(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL);
      ch.postMessage({ type: 'updated', at: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore if BroadcastChannel is unavailable
  }
}

export class MistakeStorageService {
  static subscribe(onChange: () => void): () => void {
    const onStorage = (e: StorageEvent) => {
      if (e.key === MISTAKES_STORAGE_KEY || e.key === RETEST_SESSION_KEY) {
        onChange();
      }
    };
    window.addEventListener('storage', onStorage);

    let ch: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel(SYNC_CHANNEL);
        ch.onmessage = () => onChange();
      }
    } catch {
      ch = null;
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      ch?.close();
    };
  }

  static getAll(): MistakeRecord[] {
    try {
      const raw = localStorage.getItem(MISTAKES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  static async hydrateFromIndexedDbIfNeeded(): Promise<MistakeRecord[]> {
    const local = this.getAll();
    if (local.length > 0) return local;
    try {
      const backupFile = await StorageService.getFile(IDB_MISTAKES_KEY);
      if (backupFile && typeof backupFile.text === 'function') {
        const parsed = JSON.parse(await backupFile.text());
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.saveAll(parsed);
          return parsed;
        }
      }
    } catch {
      // Ignore IDB fallback errors
    }
    return local;
  }

  static saveAll(records: MistakeRecord[]): void {
    const json = JSON.stringify(records);
    const backupFile = new File([json], 'mistakes.json', { type: 'application/json' });
    try {
      localStorage.setItem(MISTAKES_STORAGE_KEY, json);
    } catch {
      // QuotaExceededError fallback: store in IndexedDB without losing data
      StorageService.saveFile(IDB_MISTAKES_KEY, backupFile).catch(() => {});
    }
    // Always mirror to IndexedDB asynchronously for durability
    StorageService.saveFile(IDB_MISTAKES_KEY, backupFile).catch(() => {});
    broadcastSync();
  }

  /**
   * Captures wrong or unanswered questions from an exam submission.
   * Uses `attemptId` for strict idempotency.
   */
  static captureMistakes(params: {
    attemptId: string;
    quizId: string;
    quizTitle: string;
    wrongQuestions: Question[];
  }): number {
    const { attemptId, quizId, quizTitle, wrongQuestions } = params;
    if (!wrongQuestions.length) return 0;

    const existing = this.getAll();
    const byFp = new Map<string, MistakeRecord>();
    for (const rec of existing) {
      byFp.set(rec.fingerprint, rec);
    }

    const now = new Date().toISOString();
    let capturedCount = 0;

    for (const q of wrongQuestions) {
      const fp = questionFingerprint(q);
      const prev = byFp.get(fp);

      if (prev) {
        if (prev.attemptIds.includes(attemptId)) {
          // Idempotent: already captured for this attempt
          continue;
        }
        prev.wrongCount += 1;
        prev.lastWrongAt = now;
        prev.status = 'pending';
        prev.resolvedAt = undefined;
        prev.questionSnapshot = cloneQuestion(q);
        prev.sourceExamId = quizId;
        prev.sourceTitle = quizTitle;
        prev.attemptIds = [...prev.attemptIds, attemptId];
        capturedCount++;
      } else {
        byFp.set(fp, {
          fingerprint: fp,
          questionSnapshot: cloneQuestion(q),
          sourceExamId: quizId,
          sourceTitle: quizTitle,
          wrongCount: 1,
          firstWrongAt: now,
          lastWrongAt: now,
          status: 'pending',
          attemptIds: [attemptId],
        });
        capturedCount++;
      }
    }

    if (capturedCount > 0) {
      this.saveAll(Array.from(byFp.values()));
    }
    return capturedCount;
  }

  /**
   * Captures a single question from Interactive Meet review stage
   * along with teacher's vector overlay note strokes.
   */
  static captureSingleMistakeWithNotes(params: {
    question: Question;
    sourceExamId: string;
    sourceTitle: string;
    teacherNoteStrokes?: VectorOverlayStroke[];
  }): void {
    const { question, sourceExamId, sourceTitle, teacherNoteStrokes } = params;
    const existing = this.getAll();
    const byFp = new Map<string, MistakeRecord>();
    for (const rec of existing) {
      byFp.set(rec.fingerprint, rec);
    }

    const fp = questionFingerprint(question);
    const now = new Date().toISOString();
    const prev = byFp.get(fp);
    const clonedStrokes =
      teacherNoteStrokes && teacherNoteStrokes.length > 0
        ? teacherNoteStrokes.map((s) => ({
            ...s,
            points: s.points.map((p) => ({ ...p })),
          }))
        : undefined;

    if (prev) {
      prev.wrongCount += 1;
      prev.lastWrongAt = now;
      prev.status = 'pending';
      prev.resolvedAt = undefined;
      prev.questionSnapshot = cloneQuestion(question);
      prev.sourceExamId = sourceExamId;
      prev.sourceTitle = sourceTitle;
      if (clonedStrokes) {
        prev.teacherNoteStrokes = clonedStrokes;
      }
    } else {
      byFp.set(fp, {
        fingerprint: fp,
        questionSnapshot: cloneQuestion(question),
        sourceExamId,
        sourceTitle,
        wrongCount: 1,
        firstWrongAt: now,
        lastWrongAt: now,
        status: 'pending',
        attemptIds: [`meet_${Date.now()}`],
        teacherNoteStrokes: clonedStrokes,
      });
    }

    this.saveAll(Array.from(byFp.values()));
  }

  static markResolved(fingerprint: string): void {
    const records = this.getAll();
    const now = new Date().toISOString();
    const updated = records.map((r) =>
      r.fingerprint === fingerprint
        ? { ...r, status: 'resolved' as const, resolvedAt: now }
        : r
    );
    this.saveAll(updated);
  }

  static recordWrongAgain(fingerprint: string): void {
    const records = this.getAll();
    const now = new Date().toISOString();
    const updated = records.map((r) =>
      r.fingerprint === fingerprint
        ? {
            ...r,
            wrongCount: r.wrongCount + 1,
            lastWrongAt: now,
            status: 'pending' as const,
            resolvedAt: undefined,
          }
        : r
    );
    this.saveAll(updated);
  }

  static deleteMistake(fingerprint: string): void {
    const updated = this.getAll().filter((r) => r.fingerprint !== fingerprint);
    this.saveAll(updated);
  }

  static getSession(): RetestSessionState | null {
    try {
      const raw = localStorage.getItem(RETEST_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  static saveSession(session: RetestSessionState | null): void {
    try {
      if (!session) {
        localStorage.removeItem(RETEST_SESSION_KEY);
      } else {
        localStorage.setItem(RETEST_SESSION_KEY, JSON.stringify(session));
      }
      broadcastSync();
    } catch {
      // Ignore storage error
    }
  }

  /**
   * Creates or resumes a retest session.
   */
  static startSession(scope: 'all' | 'attempt', attemptId?: string): RetestSessionState {
    const all = this.getAll();
    const pending = all.filter((r) => {
      if (r.status !== 'pending') return false;
      if (scope === 'attempt' && attemptId) {
        return r.attemptIds.includes(attemptId);
      }
      return true;
    });

    const queue = pending.map((r) => r.fingerprint);
    const currentOptionOrders: Record<string, string[]> = {};
    if (queue.length > 0) {
      const firstRec = pending[0];
      const shuffled = shuffleAnswers(firstRec.questionSnapshot);
      currentOptionOrders[firstRec.fingerprint] = shuffled.question.options.map((o) => o.id);
    }

    const now = new Date().toISOString();
    const session: RetestSessionState = {
      id: 'retest_' + Math.random().toString(36).slice(2, 10),
      scope,
      queueFingerprints: queue,
      currentIndex: 0,
      currentOptionOrders,
      lastOptionOrders: {},
      totalInitialCount: queue.length,
      resolvedInSession: 0,
      startedAt: now,
      updatedAt: now,
    };

    this.saveSession(session);
    return session;
  }
}
