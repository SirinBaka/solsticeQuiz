import type { MeetParticipant, MeetRoom } from '@ltvquiz/shared';

export const EMPTY_ROOM_DELETE_AFTER_MS = 15 * 60 * 1000; // 15 minutes
export const PARTICIPANT_INACTIVE_MS = 2 * 60 * 1000; // 2 minutes without heartbeat

export interface MeetRoomEmptyStatus {
  participantCount: number;
  emptySince?: string;
  emptyDurationMs: number;
  canDelete: boolean;
}

export function countActiveParticipants(
  participantsMap: Record<string, MeetParticipant>,
  nowMs: number = Date.now()
): number {
  let count = 0;
  for (const p of Object.values(participantsMap)) {
    if (p.status !== 'joined') continue;
    const lastMs = new Date(p.lastSeenAt || p.joinedAt).getTime();
    if (Number.isFinite(lastMs) && nowMs - lastMs <= PARTICIPANT_INACTIVE_MS) {
      count++;
    }
  }
  return count;
}

export function computeRoomEmptyStatus(
  room: Pick<MeetRoom, 'createdAt' | 'emptySince'>,
  participantsMap: Record<string, MeetParticipant>,
  nowMs: number = Date.now()
): MeetRoomEmptyStatus {
  const participantCount = countActiveParticipants(participantsMap, nowMs);
  if (participantCount > 0) {
    return {
      participantCount,
      emptySince: undefined,
      emptyDurationMs: 0,
      canDelete: false,
    };
  }

  let effectiveEmptySince = room.emptySince;
  if (!effectiveEmptySince) {
    let latestActivityMs = new Date(room.createdAt).getTime();
    for (const p of Object.values(participantsMap)) {
      const pMs = new Date(p.lastSeenAt || p.joinedAt).getTime();
      if (Number.isFinite(pMs) && pMs > latestActivityMs) {
        latestActivityMs = pMs;
      }
    }
    effectiveEmptySince = new Date(
      Number.isFinite(latestActivityMs) ? Math.min(latestActivityMs, nowMs) : nowMs
    ).toISOString();
  }

  const emptySinceMs = new Date(effectiveEmptySince).getTime();
  const emptyDurationMs = Number.isFinite(emptySinceMs) ? Math.max(0, nowMs - emptySinceMs) : 0;

  return {
    participantCount: 0,
    emptySince: effectiveEmptySince,
    emptyDurationMs,
    canDelete: emptyDurationMs >= EMPTY_ROOM_DELETE_AFTER_MS,
  };
}
