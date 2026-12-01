import React, { useEffect, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  Hand,
  MessageSquare,
  Users,
  LayoutGrid,
  MoreVertical,
  PhoneOff,
  Maximize2,
} from 'lucide-react';
import type { SilentPulseType } from '@ltvquiz/shared';
import type { MeetLayoutMode } from './MeetVideoGrid';

interface MeetControlBarProps {
  hasMedia: boolean;
  micOn: boolean;
  camOn: boolean;
  screenOn: boolean;
  handRaised: boolean;
  canScreenShare: boolean;
  canChat: boolean;
  canRaiseHand: boolean;
  unreadChatCount: number;
  chatOpen: boolean;
  participantsOpen: boolean;
  layout: MeetLayoutMode;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreen: () => void;
  onToggleHand: () => void;
  onToggleChat: () => void;
  onToggleParticipants: () => void;
  onCycleLayout: () => void;
  onLeave: () => void;
  onSendPulse?: (pulse: SilentPulseType) => void;
}

export const MeetControlBar: React.FC<MeetControlBarProps> = ({
  hasMedia,
  micOn,
  camOn,
  screenOn,
  handRaised,
  canScreenShare,
  canChat,
  canRaiseHand,
  unreadChatCount,
  chatOpen,
  participantsOpen,
  layout,
  onToggleMic,
  onToggleCam,
  onToggleScreen,
  onToggleHand,
  onToggleChat,
  onToggleParticipants,
  onCycleLayout,
  onLeave,
  onSendPulse,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);

  const screenShareSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getDisplayMedia);

  // Keyboard shortcuts (disabled while typing in inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'm' && hasMedia) {
        onToggleMic();
      } else if (e.key.toLowerCase() === 'v' && hasMedia) {
        onToggleCam();
      } else if (e.key.toLowerCase() === 'h' && canRaiseHand) {
        onToggleHand();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasMedia, canRaiseHand, onToggleMic, onToggleCam, onToggleHand]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
    setMoreOpen(false);
  };

  return (
    <div className="relative flex items-center justify-center gap-1.5 sm:gap-2.5 px-3 sm:px-4 py-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg">
      {hasMedia && (
        <>
          <button
            type="button"
            onClick={onToggleMic}
            title={`${micOn ? 'Tắt micro' : 'Bật micro'} (M)`}
            aria-label={micOn ? 'Tắt micro' : 'Bật micro'}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              micOn
                ? 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-500'
            }`}
          >
            {micOn ? <Mic size={18} /> : <MicOff size={18} />}
          </button>

          <button
            type="button"
            onClick={onToggleCam}
            title={`${camOn ? 'Tắt camera' : 'Bật camera'} (V)`}
            aria-label={camOn ? 'Tắt camera' : 'Bật camera'}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              camOn
                ? 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-500'
            }`}
          >
            {camOn ? <Video size={18} /> : <VideoOff size={18} />}
          </button>

          <button
            type="button"
            disabled={!canScreenShare || !screenShareSupported}
            onClick={onToggleScreen}
            title={
              !screenShareSupported
                ? 'Trình duyệt không hỗ trợ chia sẻ màn hình'
                : !canScreenShare
                  ? 'Chủ phòng đã tắt chia sẻ màn hình'
                  : 'Chia sẻ màn hình'
            }
            aria-label="Chia sẻ màn hình"
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
              !canScreenShare || !screenShareSupported
                ? 'opacity-40 cursor-not-allowed border-[var(--color-border)]'
                : screenOn
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white cursor-pointer'
                  : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] cursor-pointer'
            }`}
          >
            <MonitorUp size={18} />
          </button>
        </>
      )}

      <button
        type="button"
        disabled={!canRaiseHand}
        onClick={onToggleHand}
        title="Giơ tay (H)"
        aria-label="Giơ tay"
        className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
          !canRaiseHand
            ? 'opacity-40 cursor-not-allowed border-[var(--color-border)]'
            : handRaised
              ? 'border-amber-500 bg-amber-500/20 text-amber-500 cursor-pointer'
              : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] cursor-pointer'
        }`}
      >
        <Hand size={18} />
      </button>

      {hasMedia && (
        <button
          type="button"
          disabled={!canChat}
          onClick={onToggleChat}
          title={canChat ? 'Tin nhắn' : 'Chat đã bị tắt'}
          aria-label="Tin nhắn"
          className={`relative w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
            !canChat
              ? 'opacity-40 cursor-not-allowed border-[var(--color-border)]'
              : chatOpen
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white cursor-pointer'
                : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] cursor-pointer'
          }`}
        >
          <MessageSquare size={18} />
          {unreadChatCount > 0 && !chatOpen && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadChatCount > 9 ? '9+' : unreadChatCount}
            </span>
          )}
        </button>
      )}

      <button
        type="button"
        onClick={onToggleParticipants}
        title="Người tham gia"
        aria-label="Người tham gia"
        className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
          participantsOpen
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
            : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]'
        }`}
      >
        <Users size={18} />
      </button>

      {hasMedia && (
        <button
          type="button"
          onClick={onCycleLayout}
          title={`Bố cục: ${layout}`}
          aria-label="Đổi bố cục"
          className="hidden sm:flex w-10 h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] items-center justify-center cursor-pointer"
        >
          <LayoutGrid size={18} />
        </button>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          title="Tùy chọn khác"
          aria-label="Tùy chọn khác"
          className="w-10 h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] flex items-center justify-center cursor-pointer"
        >
          <MoreVertical size={18} />
        </button>

        {moreOpen && (
          <div className="absolute bottom-12 right-0 w-48 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl p-1.5 z-40 text-xs">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="w-full px-3 py-2 rounded-lg hover:bg-[var(--color-surface-hover)] flex items-center gap-2 text-[var(--color-text)] cursor-pointer"
            >
              <Maximize2 size={14} />
              <span>Toàn màn hình</span>
            </button>
            {hasMedia && (
              <button
                type="button"
                onClick={() => {
                  onCycleLayout();
                  setMoreOpen(false);
                }}
                className="w-full px-3 py-2 rounded-lg hover:bg-[var(--color-surface-hover)] flex items-center gap-2 text-[var(--color-text)] cursor-pointer"
              >
                <LayoutGrid size={14} />
                <span>Đổi bố cục ({layout})</span>
              </button>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onLeave}
        title="Rời phòng"
        aria-label="Rời phòng"
        className="px-3.5 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
      >
        <PhoneOff size={16} />
        <span className="hidden sm:inline">Rời phòng</span>
      </button>

      {onSendPulse && (
        <div className="flex items-center gap-1 pl-1 sm:pl-2 border-l border-[var(--color-border)]">
          <button
            type="button"
            onClick={() => onSendPulse('understood')}
            title="Đã hiểu"
            className="px-2.5 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 text-[11px] font-semibold text-[var(--color-text)] cursor-pointer transition-colors"
          >
            Đã hiểu
          </button>
          <button
            type="button"
            onClick={() => onSendPulse('slow_down')}
            title="Giảng chậm lại"
            className="px-2.5 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-400 text-[11px] font-semibold text-[var(--color-text)] cursor-pointer transition-colors"
          >
            Giảng chậm lại
          </button>
          <button
            type="button"
            onClick={() => onSendPulse('confused')}
            title="Chưa rõ chỗ này"
            className="px-2.5 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-400 text-[11px] font-semibold text-[var(--color-text)] cursor-pointer transition-colors"
          >
            Chưa rõ chỗ này
          </button>
        </div>
      )}
    </div>
  );
};
