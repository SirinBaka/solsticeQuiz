import { describe, expect, it } from 'vitest';
import type { MeetParticipant } from '@ltvquiz/shared';
import { buildAttendanceCsv, buildAttendanceRecords } from './attendanceService';

describe('attendanceService', () => {
  it('computes online minutes and poll interactions accurately', () => {
    const participants: MeetParticipant[] = [
      {
        id: 'p1',
        roomId: 'r1',
        displayName: 'Nguyễn Văn A',
        role: 'member',
        status: 'joined',
        handRaised: false,
        joinedAt: '2026-12-01T10:00:00.000Z',
        lastSeenAt: '2026-12-01T10:15:00.000Z',
      },
      {
        id: 'p2',
        roomId: 'r1',
        displayName: 'Trần Thị B',
        role: 'member',
        status: 'left',
        handRaised: false,
        joinedAt: '2026-12-01T10:00:00.000Z',
        lastSeenAt: '2026-12-01T10:10:00.000Z',
      },
    ];

    const records = buildAttendanceRecords(
      {},
      participants,
      { p1: 3, p2: 1 },
      '2026-12-01T10:25:00.000Z',
      { p1: 2 }
    );

    expect(records.p1.onlineMinutes).toBe(25);
    expect(records.p1.pollInteractions).toBe(3);
    expect(records.p1.bonusPoints).toBe(2);
    expect(records.p1.leftAt).toBeUndefined();

    expect(records.p2.onlineMinutes).toBe(10);
    expect(records.p2.pollInteractions).toBe(1);
    expect(records.p2.leftAt).toBe('2026-12-01T10:10:00.000Z');
  });

  it('builds UTF-8 BOM CSV with attendance columns', () => {
    const csv = buildAttendanceCsv([
      {
        participantId: 'p1',
        displayName: 'Nguyễn Văn A',
        role: 'member',
        joinedAt: '2026-12-01T10:00:00.000Z',
        onlineMinutes: 25,
        pollInteractions: 3,
      },
    ]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Tên thành viên');
    expect(csv).toContain('Tổng thời gian online (phút)');
    expect(csv).toContain('Số lần tương tác Quick Poll');
    expect(csv).toContain('Nguyễn Văn A');
  });
});
