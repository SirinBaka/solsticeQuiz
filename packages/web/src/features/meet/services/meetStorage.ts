import type { MeetMode, MeetRole } from '@ltvquiz/shared';

const DEVICE_PREFS_KEY = 'ltvquiz_meet_device_prefs_v1';
const HISTORY_KEY = 'ltvquiz_meet_history_v1';
const SESSION_PREFIX = 'ltvquiz_meet_session_';
const ANSWERS_PREFIX = 'ltvquiz_meet_answers_';

export interface MeetDevicePrefs {
  displayName?: string;
  audioInputId?: string;
  videoInputId?: string;
  audioOutputId?: string;
}

export interface MeetHistoryEntry {
  code: string;
  name: string;
  mode: MeetMode;
  role: MeetRole;
  joinedAt: string;
}

export interface StoredMeetSession {
  roomId: string;
  code: string;
  participantId: string;
  role: MeetRole;
  displayName: string;
  sessionToken: string;
}

export const meetStorage = {
  getDevicePrefs(): MeetDevicePrefs {
    try {
      const raw = localStorage.getItem(DEVICE_PREFS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  saveDevicePrefs(prefs: MeetDevicePrefs): void {
    try {
      const current = this.getDevicePrefs();
      localStorage.setItem(DEVICE_PREFS_KEY, JSON.stringify({ ...current, ...prefs }));
    } catch {
      // Ignore quota error
    }
  },

  getHistory(): MeetHistoryEntry[] {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  addHistory(entry: MeetHistoryEntry): void {
    try {
      const list = this.getHistory().filter(
        (item) => item.code.toUpperCase() !== entry.code.toUpperCase()
      );
      const updated = [entry, ...list].slice(0, 15);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  },

  removeHistory(code: string): void {
    try {
      const updated = this.getHistory().filter(
        (item) => item.code.toUpperCase() !== code.toUpperCase()
      );
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  },

  getSession(code: string): StoredMeetSession | null {
    try {
      const raw = localStorage.getItem(`${SESSION_PREFIX}${code.toUpperCase()}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  saveSession(session: StoredMeetSession): void {
    try {
      localStorage.setItem(
        `${SESSION_PREFIX}${session.code.toUpperCase()}`,
        JSON.stringify(session)
      );
    } catch {
      // Ignore
    }
  },

  clearSession(code: string): void {
    try {
      localStorage.removeItem(`${SESSION_PREFIX}${code.toUpperCase()}`);
    } catch {
      // Ignore
    }
  },

  getLocalAnswers(roomId: string, participantId: string): Record<string, any> {
    try {
      const raw = localStorage.getItem(`${ANSWERS_PREFIX}${roomId}_${participantId}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  saveLocalAnswers(
    roomId: string,
    participantId: string,
    answers: Record<string, any>
  ): void {
    try {
      localStorage.setItem(
        `${ANSWERS_PREFIX}${roomId}_${participantId}`,
        JSON.stringify(answers)
      );
    } catch {
      // Ignore
    }
  },
};
