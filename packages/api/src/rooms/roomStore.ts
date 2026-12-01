import type {
  ExamRoom,
  RoomExamSnapshot,
  RoomParticipant,
  RoomSubmission,
} from '@ltvquiz/shared';

const DEFAULT_TTL_SECONDS = 6 * 60 * 60; // 6 hours

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memoryStore = new Map<string, MemoryEntry>();

function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

async function redisCommand<T = any>(args: (string | number)[]): Promise<T | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis error: ${res.status}`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) {
    throw new Error(`Upstash Redis command error: ${data.error}`);
  }
  return data.result;
}

function cleanupMemoryIfExpired(key: string): MemoryEntry | null {
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  return entry;
}

export async function storeGetJson<T>(key: string): Promise<T | null> {
  if (isRedisConfigured()) {
    try {
      const raw = await redisCommand<string | null>(['GET', key]);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      // Fallback to memory if Redis is temporarily unavailable
    }
  }
  const entry = cleanupMemoryIfExpired(key);
  return entry ? (JSON.parse(entry.value) as T) : null;
}

export async function storeSetJson(
  key: string,
  value: unknown,
  ttlSeconds = DEFAULT_TTL_SECONDS
): Promise<void> {
  const serialized = JSON.stringify(value);
  if (isRedisConfigured()) {
    try {
      await redisCommand(['SET', key, serialized, 'EX', ttlSeconds]);
      return;
    } catch {
      // Fallback to memory if Redis is unavailable
    }
  }
  memoryStore.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function storeDelete(key: string): Promise<void> {
  if (isRedisConfigured()) {
    try {
      await redisCommand(['DEL', key]);
    } catch {
      // Fallback to memory cleanup below
    }
  }
  memoryStore.delete(key);
}

export async function storeSetNxJson(
  key: string,
  value: unknown,
  ttlSeconds = DEFAULT_TTL_SECONDS
): Promise<boolean> {
  const serialized = JSON.stringify(value);
  if (isRedisConfigured()) {
    try {
      const res = await redisCommand<string | null>([
        'SET',
        key,
        serialized,
        'EX',
        ttlSeconds,
        'NX',
      ]);
      return res === 'OK';
    } catch {
      // Fallback to memory
    }
  }
  const existing = cleanupMemoryIfExpired(key);
  if (existing) return false;
  memoryStore.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
  return true;
}

export async function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<boolean> {
  const key = `ratelimit:${bucketKey}`;
  if (isRedisConfigured()) {
    try {
      const count = await redisCommand<number>(['INCR', key]);
      if (count === 1) {
        await redisCommand(['EXPIRE', key, windowSeconds]);
      }
      return (count ?? 0) <= maxRequests;
    } catch {
      return true;
    }
  }

  const entry = cleanupMemoryIfExpired(key);
  const current = entry ? Number(entry.value) : 0;
  if (current >= maxRequests) return false;
  memoryStore.set(key, {
    value: String(current + 1),
    expiresAt: entry ? entry.expiresAt : Date.now() + windowSeconds * 1000,
  });
  return true;
}

export interface RoomSessionTokenData {
  roomId: string;
  participantId: string;
  role: 'host' | 'student';
}

export const RoomKeys = {
  room: (roomId: string) => `room:byId:${roomId}`,
  code: (code: string) => `room:code:${code.toUpperCase()}`,
  exam: (snapshotId: string) => `room:exam:${snapshotId}`,
  participants: (roomId: string) => `room:participants:${roomId}`,
  submissions: (roomId: string) => `room:submissions:${roomId}`,
  checkpoint: (roomId: string, participantId: string) =>
    `room:checkpoint:${roomId}:${participantId}`,
  token: (token: string) => `room:token:${token}`,
};

export type RoomParticipantsMap = Record<string, RoomParticipant>;
export type RoomSubmissionsMap = Record<string, RoomSubmission>;

export async function getRoomById(roomId: string): Promise<ExamRoom | null> {
  return storeGetJson<ExamRoom>(RoomKeys.room(roomId));
}

export async function getExamSnapshot(
  snapshotId: string
): Promise<RoomExamSnapshot | null> {
  return storeGetJson<RoomExamSnapshot>(RoomKeys.exam(snapshotId));
}
