import type { MeetAttendanceRecord, MeetParticipant } from '@ltvquiz/shared';
import { downloadBlob } from '../../../services/exportService';
import { escapeCsvCell } from '../../../services/studentExportHelper';

export function buildAttendanceRecords(
  existing: Record<string, MeetAttendanceRecord>,
  participants: MeetParticipant[],
  pollInteractionsByParticipant: Record<string, number>,
  nowIso: string = new Date().toISOString(),
  bonusPointsByParticipant: Record<string, number> = {}
): Record<string, MeetAttendanceRecord> {
  const next: Record<string, MeetAttendanceRecord> = { ...existing };
  const nowMs = new Date(nowIso).getTime();

  for (const p of participants) {
    if (p.status === 'waiting') continue;
    const prev = next[p.id];
    const joinedAt = prev?.joinedAt || p.joinedAt || nowIso;
    const leftAt =
      p.status === 'left' || p.status === 'removed'
        ? prev?.leftAt || p.lastSeenAt || nowIso
        : undefined;
    const endMs = leftAt ? new Date(leftAt).getTime() : nowMs;
    const startMs = new Date(joinedAt).getTime();
    const onlineMinutes = Math.max(0, Math.round((endMs - startMs) / 60000));

    next[p.id] = {
      participantId: p.id,
      displayName: p.displayName,
      role: p.role,
      joinedAt,
      leftAt,
      onlineMinutes,
      pollInteractions: pollInteractionsByParticipant[p.id] ?? prev?.pollInteractions ?? 0,
      bonusPoints: bonusPointsByParticipant[p.id] ?? prev?.bonusPoints ?? 0,
    };
  }

  return next;
}

export function buildAttendanceCsv(records: MeetAttendanceRecord[]): string {
  const headers = [
    'ID',
    'Tên thành viên',
    'Vai trò',
    'Giờ tham gia',
    'Giờ rời phòng',
    'Tổng thời gian online (phút)',
    'Số lần tương tác Quick Poll',
    'Điểm cộng phát biểu',
  ];

  const rows = records.map((r) =>
    [
      escapeCsvCell(r.participantId),
      escapeCsvCell(r.displayName),
      escapeCsvCell(r.role === 'host' ? 'Giáo viên' : r.role === 'cohost' ? 'Trợ giảng' : 'Học sinh'),
      escapeCsvCell(new Date(r.joinedAt).toLocaleString('vi-VN')),
      escapeCsvCell(r.leftAt ? new Date(r.leftAt).toLocaleString('vi-VN') : 'Đang trong phòng'),
      escapeCsvCell(r.onlineMinutes),
      escapeCsvCell(r.pollInteractions),
      escapeCsvCell(r.bonusPoints ?? 0),
    ].join(',')
  );

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function exportAttendanceCsv(
  roomName: string,
  records: MeetAttendanceRecord[]
): void {
  const csv = buildAttendanceCsv(records);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const cleanName = (roomName || 'Meet').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `Diem_danh_${cleanName}_${dateStr}.csv`);
}
