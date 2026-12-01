import React, { useEffect, useState } from 'react';
import type { MeetRoom } from '@ltvquiz/shared';
import { Share2, Users, Wifi, WifiOff, Square } from 'lucide-react';
import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { ThemeToggle } from '../../../components/theme/ThemeToggle';

export type MeetConnectionState =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'exam_only';

interface MeetHeaderProps {
  room: MeetRoom;
  participantCount: number;
  connectionState: MeetConnectionState;
  isHost: boolean;
  onOpenInvite: () => void;
  onEndMeeting: () => void;
}

export const MeetHeader: React.FC<MeetHeaderProps> = ({
  room,
  participantCount,
  connectionState,
  isHost,
  onOpenInvite,
  onEndMeeting,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(room.createdAt).getTime()) / 1000))
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - new Date(room.createdAt).getTime()) / 1000))
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [room.createdAt]);

  const formatDuration = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <header className="px-3 sm:px-4 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-2 min-w-0">
        <Badge status="primary">{room.code}</Badge>
        <h1 className="text-xs sm:text-sm font-bold text-[var(--color-text)] truncate max-w-[160px] sm:max-w-xs">
          {room.name}
        </h1>
        {room.purpose && (
          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--color-background)] border border-[var(--color-border)] text-[var(--color-text-secondary)] truncate max-w-[180px]">
            {room.purpose}
          </span>
        )}
        <span className="hidden sm:inline-flex text-[11px] font-mono text-[var(--color-text-secondary)] tabular-nums">
          {formatDuration(elapsedSeconds)}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
            connectionState === 'connected'
              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
              : connectionState === 'reconnecting' || connectionState === 'connecting'
                ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
                : 'text-[var(--color-text-secondary)] bg-[var(--color-background)]'
          }`}
        >
          {connectionState === 'disconnected' ? <WifiOff size={12} /> : <Wifi size={12} />}
          <span className="hidden sm:inline">
            {connectionState === 'connected'
              ? 'Đã kết nối'
              : connectionState === 'reconnecting'
                ? 'Đang kết nối lại...'
                : connectionState === 'connecting'
                  ? 'Đang kết nối...'
                  : connectionState === 'exam_only'
                    ? 'Không video'
                    : 'Mất kết nối'}
          </span>
        </span>

        <span
          className="inline-flex items-center gap-1 text-xs text-[var(--color-text-secondary)] px-1.5"
          title={`Số người tham gia: ${participantCount}/${room.maxParticipants}`}
        >
          <Users size={13} />
          <span className="tabular-nums font-semibold">
            {participantCount}/{room.maxParticipants}
          </span>
        </span>

        <Button variant="secondary" size="sm" onClick={onOpenInvite}>
          <Share2 size={13} />
          <span className="hidden sm:inline">Mời</span>
        </Button>

        {isHost && room.status !== 'ended' && (
          <Button variant="danger" size="sm" onClick={onEndMeeting}>
            <Square size={12} />
            <span className="hidden sm:inline">Kết thúc</span>
          </Button>
        )}

        <ThemeToggle />
      </div>
    </header>
  );
};
