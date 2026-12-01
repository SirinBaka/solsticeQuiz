import React, { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, Maximize2, Share2, X } from 'lucide-react';
import { Button } from '../../../components/Button';

interface MeetInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomCode: string;
  roomName: string;
}

export const MeetInviteModal: React.FC<MeetInviteModalProps> = ({
  isOpen,
  onClose,
  roomCode,
  roomName,
}) => {
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [fullscreenQr, setFullscreenQr] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const joinUrl = `${window.location.origin}/meet/${roomCode}`;
  const canNativeShare = typeof navigator !== 'undefined' && Boolean(navigator.share);

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadPng = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `solsticequiz-meet-${roomCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `Meet: ${roomName}`,
        text: `Tham gia phòng học "${roomName}" (Mã: ${roomCode})`,
        url: joinUrl,
      });
    } catch {
      // Cancelled
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="meet-invite-title"
      >
        <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden animate-stage-enter">
          <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
            <div className="min-w-0">
              <h2
                id="meet-invite-title"
                className="text-base font-bold text-[var(--color-text)]"
              >
                Mời tham gia Meet
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] truncate">
                {roomName}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-2 rounded-xl text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Mã phòng
                </div>
                <div className="text-2xl font-mono font-black tracking-wider text-[var(--color-primary-text)]">
                  {roomCode}
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={() => copyText(roomCode, 'code')}>
                {copiedType === 'code' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedType === 'code' ? 'Đã chép' : 'Chép mã'}</span>
              </Button>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Đường dẫn tham gia trực tiếp
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={joinUrl}
                  className="flex-1 h-9 px-3 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] select-all"
                />
                <Button variant="secondary" size="sm" onClick={() => copyText(joinUrl, 'link')}>
                  {copiedType === 'link' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedType === 'link' ? 'Đã chép' : 'Chép link'}</span>
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 pt-1">
              <div
                ref={qrContainerRef}
                className="p-3.5 bg-white rounded-2xl border border-[var(--color-border)] shadow-xs"
              >
                <QRCodeCanvas value={joinUrl} size={180} level="M" includeMargin />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleDownloadPng}>
                  <Download size={14} />
                  <span>Tải QR (.png)</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setFullscreenQr(true)}>
                  <Maximize2 size={14} />
                  <span>Phóng to QR</span>
                </Button>
                {canNativeShare && (
                  <Button variant="primary" size="sm" onClick={handleNativeShare}>
                    <Share2 size={14} />
                    <span>Chia sẻ</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {fullscreenQr && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex flex-col items-center justify-center p-6 gap-5"
          onClick={() => setFullscreenQr(false)}
        >
          <div className="text-white text-center space-y-1">
            <div className="text-sm opacity-80">{roomName}</div>
            <div className="text-3xl sm:text-4xl font-mono font-black tracking-wider">
              {roomCode}
            </div>
          </div>
          <div
            className="p-5 bg-white rounded-3xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <QRCodeCanvas value={joinUrl} size={320} level="M" includeMargin />
          </div>
          <Button variant="secondary" size="md" onClick={() => setFullscreenQr(false)}>
            Đóng toàn màn hình
          </Button>
        </div>
      )}
    </>
  );
};
