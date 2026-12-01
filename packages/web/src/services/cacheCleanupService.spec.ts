import { beforeEach, describe, expect, it } from 'vitest';
import { cleanupStaleLocalCaches } from './cacheCleanupService';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    key: (idx: number) => Array.from(store.keys())[idx] ?? null,
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
}

describe('cacheCleanupService', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
  });

  it('removes temporary/cache keys while preserving user data', () => {
    localStorage.setItem('ltvquiz_quizzes', '[]');
    localStorage.setItem('ltvquiz_daily_attendance_v1', '["2026-12-01"]');
    localStorage.setItem('ltvquiz_temp_draft', 'stale');
    localStorage.setItem('ltvquiz_cache_preview', 'stale');

    const { removedCount } = cleanupStaleLocalCaches();
    expect(removedCount).toBe(2);
    expect(localStorage.getItem('ltvquiz_quizzes')).toBe('[]');
    expect(localStorage.getItem('ltvquiz_daily_attendance_v1')).toBe('["2026-12-01"]');
    expect(localStorage.getItem('ltvquiz_temp_draft')).toBeNull();
    expect(localStorage.getItem('ltvquiz_cache_preview')).toBeNull();
  });
});
