const MEET_SESSION_PREFIX = 'ltvquiz_meet_session_';
const MEET_ANSWERS_PREFIX = 'ltvquiz_meet_answers_';
const STALE_TEMP_PREFIXES = ['ltvquiz_temp_', 'ltvquiz_cache_'];
const MAX_MEET_CACHE_ENTRIES = 10;

/**
 * Cleans up stale temporary/cache localStorage entries on startup
 * without touching user quizzes, attempts, mistakes, attendance, or settings.
 */
export function cleanupStaleLocalCaches(): { removedCount: number } {
  if (typeof localStorage === 'undefined') {
    return { removedCount: 0 };
  }

  let removedCount = 0;
  try {
    const allKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) allKeys.push(k);
    }

    // Remove temporary/cache keys
    for (const key of allKeys) {
      if (STALE_TEMP_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        localStorage.removeItem(key);
        removedCount++;
      }
    }

    // Cap accumulated Meet session/answer caches to avoid storage bloat
    const meetSessionKeys = allKeys.filter((k) => k.startsWith(MEET_SESSION_PREFIX));
    if (meetSessionKeys.length > MAX_MEET_CACHE_ENTRIES) {
      for (const k of meetSessionKeys.slice(0, meetSessionKeys.length - MAX_MEET_CACHE_ENTRIES)) {
        localStorage.removeItem(k);
        removedCount++;
      }
    }

    const meetAnswerKeys = allKeys.filter((k) => k.startsWith(MEET_ANSWERS_PREFIX));
    if (meetAnswerKeys.length > MAX_MEET_CACHE_ENTRIES) {
      for (const k of meetAnswerKeys.slice(0, meetAnswerKeys.length - MAX_MEET_CACHE_ENTRIES)) {
        localStorage.removeItem(k);
        removedCount++;
      }
    }
  } catch {
    // Ignore storage access errors
  }

  return { removedCount };
}
