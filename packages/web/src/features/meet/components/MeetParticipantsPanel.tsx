import React, { useEffect, useState } from 'react';
import type {
  MeetParticipant,
  MeetRoom,
  MeetRoomSettings,
  SilentPulseItem,
} from '@ltvquiz/shared';
import {
  Check,
  Gauge,
  Hand,
  HelpCircle,
  Lock,
  MicOff,
  Shield,
  Unlock,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { Badge } from '../../../components/Badge';
import { PULSE_TTL_MS } from './SilentPulseBar';

interface MeetParticipantsPanelProps {
  room: MeetRoom;
  participants: MeetParticipant[];
  me: MeetParticipant;
  onApprove: (id?: string, all?: boolean) => void;
  onReject: (id: string) => void;
  onModerate: (
    action: 'remove' | 'ban' | 'assign_cohost' | 'remove_cohost' | 'lower_hand' | 'mute',
    targetId: string
  ) => void;
  onUpdateSettings: (patch: Partial<MeetRoomSettings>) => void;
  onExportAttendance?: () => void;
  bonusPointsByParticipant?: Record<string, number>;
  onAddBonusPoint?: (participantId: string) => void;
  pulses?: SilentPulseItem[];
  onDismissPulse?: (pulseId: string, participantId?: string) => void;
  onClose: () => void;
}

export const MeetParticipantsPanel: React.FC<MeetParticipantsPanelProps> = ({
  room,
  participants,
  me,
  onApprove,
  onReject,
  onModerate,
  onUpdateSettings,
  onExportAttendance,
  bonusPointsByParticipant,
  onAddBonusPoint,
  pulses = [],
  onDismissPulse,
  onClose,
}) => {
  const isMod = me.role === 'host' || me.role === 'cohost';
  const isMainHost = me.role === 'host';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (pulses.length === 0) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pulses.length]);

  const activePulses = pulses.filter((p) => nowMs - p.at <= PULSE_TTL_MS);
  const pulseByParticipantId = new Map<string, SilentPulseItem>();
  for (const p of activePulses) {
    if (p.participantId) {
      pulseByParticipantId.set(p.participantId, p);
    }
  }

  const waitingList = participants.filter((p) => p.status === 'waiting');
  const joinedList = participants.filter((p) => p.status === 'joined');
  const raisedHands = joinedList
    .filter((p) => p.handRaised)
    .sort(
      (a, b) =>
        new Date(a.handRaisedAt || 0).getTime() -
        new Date(b.handRaisedAt || 0).getTime()
    );

  return (
    <div className="motion-slide-left w-full sm:w-80 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col h-[420px] sm:h-full overflow-hidden shrink-0">
      <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
        <span className="text-xs font-bold text-[var(--color-text)]">
          Người tham gia ({joinedList.length})
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng danh sách"
          className="p-1 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      {/* Host Room Controls */}
      {isMod && (
        <div className="px-3 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-background)] flex flex-wrap gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => onUpdateSettings({ roomLocked: !room.settings.roomLocked })}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
          >
            {room.settings.roomLocked ? <Lock size={11} /> : <Unlock size={11} />}
            <span>{room.settings.roomLocked ? 'Đã khóa phòng' : 'Khóa phòng'}</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ allowChat: !room.settings.allowChat })}
            className="px-2 py-1 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
          >
            Chat: {room.settings.allowChat ? 'Bật' : 'Tắt'}
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ allowScreenShare: !room.settings.allowScreenShare })
            }
            className="px-2 py-1 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
          >
            Share: {room.settings.allowScreenShare ? 'Bật' : 'Tắt'}
          </button>
          {onExportAttendance && (
            <button
              type="button"
              onClick={onExportAttendance}
              className="px-2 py-1 rounded-lg border border-[var(--color-primary)]/40 text-[var(--color-primary-text)] hover:bg-[var(--color-primary)]/10 font-semibold cursor-pointer"
            >
              Xuất điểm danh (.CSV)
            </button>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Waiting Room */}
        {isMod && waitingList.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">
                Phòng chờ ({waitingList.length})
              </span>
              <button
                type="button"
                onClick={() => onApprove(undefined, true)}
                className="text-[11px] font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer"
              >
                Duyệt tất cả
              </button>
            </div>
            <div className="space-y-1.5">
              {waitingList.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[var(--color-text)] truncate">
                    {p.displayName}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onApprove(p.id)}
                      title="Duyệt vào phòng"
                      className="p-1 rounded-md bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      <Check size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReject(p.id)}
                      title="Từ chối"
                      className="p-1 rounded-md bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Raised Hands Queue */}
        {raisedHands.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
              Đang giơ tay ({raisedHands.length})
            </span>
            <div className="space-y-1.5">
              {raisedHands.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Hand size={13} className="text-amber-500 shrink-0" />
                    <span className="truncate font-medium text-[var(--color-text)]">
                      {p.displayName}
                    </span>
                  </div>
                  {isMod && (
                    <button
                      type="button"
                      onClick={() => onModerate('lower_hand', p.id)}
                      className="text-[11px] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] cursor-pointer"
                    >
                      Hạ tay
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pulse / Status Queue (Giảng chậm lại, Chưa rõ, Đã hiểu) */}
        {activePulses.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
              Phản hồi nhịp độ ({activePulses.length})
            </span>
            <div className="space-y-1.5">
              {activePulses.map((item) => {
                const matchedParticipant = item.participantId
                  ? participants.find((pt) => pt.id === item.participantId)
                  : undefined;
                const senderName =
                  item.displayName || matchedParticipant?.displayName || 'Học sinh';
                const label =
                  item.pulse === 'slow_down'
                    ? 'Giảng chậm lại'
                    : item.pulse === 'confused'
                      ? 'Chưa rõ'
                      : 'Đã hiểu';
                const Icon =
                  item.pulse === 'slow_down'
                    ? Gauge
                    : item.pulse === 'confused'
                      ? HelpCircle
                      : Check;
                const iconColor =
                  item.pulse === 'slow_down'
                    ? 'text-amber-500'
                    : item.pulse === 'confused'
                      ? 'text-rose-500'
                      : 'text-emerald-500';

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon size={13} className={`${iconColor} shrink-0`} />
                      <span className="truncate font-medium text-[var(--color-text)]">
                        {senderName}
                      </span>
                      <span className={`text-[11px] font-semibold shrink-0 ${iconColor}`}>
                        · {label}
                      </span>
                    </div>
                    {isMod && onDismissPulse && (
                      <button
                        type="button"
                        onClick={() => onDismissPulse(item.id, item.participantId)}
                        title="Đã ghi nhận"
                        className="p-1 rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Joined Participants */}
        <div className="space-y-1.5">
          {joinedList.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-[var(--color-text)] truncate flex items-center gap-1.5">
                  <span>{p.displayName}</span>
                  {p.id === me.id && (
                    <span className="text-[10px] text-[var(--color-text-secondary)]">(Bạn)</span>
                  )}
                  {p.role === 'host' && <Badge status="purple">Host</Badge>}
                  {p.role === 'cohost' && <Badge status="info">Co-host</Badge>}
                  {(bonusPointsByParticipant?.[p.id] ?? 0) > 0 && (
                    <Badge status="success">+{bonusPointsByParticipant?.[p.id]}đ</Badge>
                  )}
                  {pulseByParticipantId.get(p.id)?.pulse === 'slow_down' && (
                    <Badge status="warning">Chậm lại</Badge>
                  )}
                  {pulseByParticipantId.get(p.id)?.pulse === 'confused' && (
                    <Badge status="danger">Chưa rõ</Badge>
                  )}
                </div>
              </div>

              {isMod && p.id !== me.id && p.role !== 'host' && (
                <div className="flex items-center gap-1 shrink-0">
                  {onAddBonusPoint && (
                    <button
                      type="button"
                      onClick={() => onAddBonusPoint(p.id)}
                      title="Cộng 1 điểm phát biểu"
                      className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 font-bold text-[10px] cursor-pointer"
                    >
                      +1
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onModerate('mute', p.id)}
                    title="Tắt mic người này"
                    className="p-1 rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                  >
                    <MicOff size={13} />
                  </button>
                  {isMainHost && (
                    <button
                      type="button"
                      onClick={() =>
                        onModerate(
                          p.role === 'cohost' ? 'remove_cohost' : 'assign_cohost',
                          p.id
                        )
                      }
                      title={p.role === 'cohost' ? 'Gỡ Co-host' : 'Chỉ định Co-host'}
                      className="p-1 rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                    >
                      {p.role === 'cohost' ? <UserCheck size={13} /> : <Shield size={13} />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onModerate('ban', p.id)}
                    title="Mời ra & chặn khỏi phòng"
                    className="p-1 rounded-md text-[var(--color-text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <UserX size={13} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
