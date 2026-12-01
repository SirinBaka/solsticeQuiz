import { beforeEach, describe, expect, it } from 'vitest';
import { createBackupPayload, restoreFromBackupJson } from './backupService';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    clear: () => store.clear(),
  };
}

describe('backupService', () => {
  beforeEach(() => {
    const mockStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: mockStorage,
      configurable: true,
      writable: true,
    });
  });

  it('exports and restores ltvquiz keys cleanly', () => {
    localStorage.setItem('ltvquiz_quizzes', JSON.stringify([{ id: 'q1' }]));
    localStorage.setItem('ltvquiz_mistakes_v1', JSON.stringify([{ key: 'm1' }]));

    const payload = createBackupPayload();
    expect(payload.version).toBe(1);
    expect(payload.data.ltvquiz_quizzes).toBe(JSON.stringify([{ id: 'q1' }]));

    localStorage.clear();
    expect(localStorage.getItem('ltvquiz_quizzes')).toBeNull();

    const { restoredKeys } = restoreFromBackupJson(JSON.stringify(payload));
    expect(restoredKeys).toBe(2);
    expect(localStorage.getItem('ltvquiz_quizzes')).toBe(JSON.stringify([{ id: 'q1' }]));
    expect(localStorage.getItem('ltvquiz_mistakes_v1')).toBe(JSON.stringify([{ key: 'm1' }]));
  });

  it('rejects invalid backup JSON', () => {
    expect(() => restoreFromBackupJson('{"version": 99}')).toThrow();
  });
});
