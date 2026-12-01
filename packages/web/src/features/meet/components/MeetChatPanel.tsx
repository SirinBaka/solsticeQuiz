import React, { useEffect, useRef, useState } from 'react';
import type { MeetChatMessage } from '@ltvquiz/shared';
import { Send, X } from 'lucide-react';

interface MeetChatPanelProps {
  messages: MeetChatMessage[];
  canChat: boolean;
  onSend: (text: string) => void;
  onClose: () => void;
}

const URL_REGEX = /(https?:\/\/[^\s<]+)/g;

function renderSafeMessageText(text: string): React.ReactNode {
  const parts = text.split(URL_REGEX);
  return parts.map((part, i) => {
    if (part.startsWith('http://') || part.startsWith('https://')) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--color-primary-text)] underline break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const MeetChatPanel: React.FC<MeetChatPanelProps> = ({
  messages,
  canChat,
  onSend,
  onClose,
}) => {
  const [text, setText] = useState('');
  const [rateWarning, setRateWarning] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastSentAtRef = useRef<number>(0);
  const isNearBottomRef = useRef(true);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    isNearBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el && isNearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim().slice(0, 500);
    if (!cleaned || !canChat) return;

    const now = Date.now();
    if (now - lastSentAtRef.current < 800) {
      setRateWarning('Bạn gửi quá nhanh, vui lòng đợi giây lát.');
      return;
    }
    lastSentAtRef.current = now;
    setRateWarning(null);
    onSend(cleaned);
    setText('');
  };

  return (
    <div className="motion-slide-left w-full sm:w-80 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col h-[420px] sm:h-full overflow-hidden shrink-0">
      <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-[var(--color-text)]">Trò chuyện</h3>
          <p className="text-[10px] text-[var(--color-text-secondary)]">
            Tin nhắn tạm thời (không lưu khi tải lại trang)
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chat"
          className="p-1 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-3 space-y-2.5"
      >
        {messages.length === 0 ? (
          <div className="text-xs text-[var(--color-text-secondary)] text-center py-8">
            Chưa có tin nhắn nào.
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-2.5 text-xs space-y-0.5"
            >
              <div className="flex items-center justify-between text-[11px] text-[var(--color-text-secondary)]">
                <span className="font-semibold text-[var(--color-text)]">
                  {m.senderName}
                </span>
                <span>
                  {new Date(m.sentAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="text-[var(--color-text)] break-words leading-relaxed">
                {renderSafeMessageText(m.text)}
              </p>
            </div>
          ))
        )}
      </div>

      {rateWarning && (
        <div className="px-3 py-1 text-[11px] text-amber-500">{rateWarning}</div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-2.5 border-t border-[var(--color-border)] flex items-center gap-2"
      >
        <input
          type="text"
          maxLength={500}
          value={text}
          disabled={!canChat}
          onChange={(e) => setText(e.target.value)}
          placeholder={canChat ? 'Nhập tin nhắn...' : 'Chat đã bị tắt'}
          className="flex-1 h-9 px-3 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!canChat || !text.trim()}
          aria-label="Gửi tin nhắn"
          className="w-9 h-9 rounded-xl bg-[var(--color-primary)] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
};
