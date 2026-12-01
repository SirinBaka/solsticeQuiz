import { describe, expect, it } from 'vitest';
import type { MeetParticipant } from '@ltvquiz/shared';
import {
  computeRoomEmptyStatus,
  countActiveParticipants,
  EMPTY_ROOM_DELETE_AFTER_MS,
} from './meetEmptyRoomHelper';

describe('meetEmptyRoomHelper', () => {
  it('counts only joined participants with recent heartbeats as active', () => {
    const now = new Date('2026-12-01T12:00:00.000Z').getTime();
    const participants: Record<string, MeetParticipant> = {
      p1: {
        id: 'p1',
        roomId: 'r1',
        displayName: 'Host',
        role: 'host',
        status: 'joined',
        handRaised: false,
        joinedAt: '2026-12-01T11:30:00.000Z',
        lastSeenAt: '2026-12-01T11:59:30.000Z',
      },
      p2: {
        id: 'p2',
        roomId: 'r1',
        displayName: 'Left Student',
        role: 'member',
        status: 'left',
        handRaised: false,
        joinedAt: '2026-12-01T11:30:00.000Z',
        lastSeenAt: '2026-12-01T11:59:45.000Z',
      },
      p3: {
        id: 'p3',
        roomId: 'r1',
        displayName: 'Stale Tab',
        role: 'member',
        status: 'joined',
        handRaised: false,
        joinedAt: '2026-12-01T11:30:00.000Z',
        lastSeenAt: '2026-12-01T11:55:00.000Z',
      },
    };

    expect(countActiveParticipants(participants, now)).toBe(1);
  });

  it('marks room deletable only after 15 minutes with zero active participants', () => {
    const emptySince = '2026-12-01T12:00:00.000Z';
    const room = {
      createdAt: '2026-12-01T11:00:00.000Z',
      emptySince,
    };

    const at10Min = computeRoomEmptyStatus(
      room,
      {},
      new Date(emptySince).getTime() + 10 * 60 * 1000
    );
    expect(at10Min.participantCount).toBe(0);
    expect(at10Min.canDelete).toBe(false);

    const at15Min = computeRoomEmptyStatus(
      room,
      {},
      new Date(emptySince).getTime() + EMPTY_ROOM_DELETE_AFTER_MS
    );
    expect(at15Min.participantCount).toBe(0);
    expect(at15Min.canDelete).toBe(true);
  });
});
