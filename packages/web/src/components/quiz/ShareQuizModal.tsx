import React, { useState, useEffect } from 'react';
import { X, Copy, Check, ExternalLink, Share2, Download, Link2, QrCode, FileText, Loader2 } from 'lucide-react';
import { generateQrCodeDataUrl, formatQrFileName, downloadQrCodeImage } from '../../lib/qrHelper';

type ShareQuizModalProps = {
  isOpen: boolean;
  onClose: () => void;
  quizTitle: string;
  quizId: string;
};

export const ShareQuizModal: React.FC<ShareQuizModalProps> = ({
  isOpen,
  onClose,
  quizTitle,
  quizId,
}) => {
  const [activeTab, setActiveTab] = useState<'link' | 'qr'>('link');
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isQrLoading, setIsQrLoading] = useState(false);
  const [qrDownloaded, setQrDownloaded] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/test/${quizId}` : `/test/${quizId}`;

  // Keyboard accessibility: Escape to dismiss
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Generate QR Code cleanly
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setIsQrLoading(true);

    generateQrCodeDataUrl(shareUrl, { width: 360, margin: 2 })
      .then((data) => {
        if (isMounted) {
          setQrDataUrl(data);
          setIsQrLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setIsQrLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenLink = () => {
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: quizTitle || 'Bài kiểm tra',
          text: `Làm bài kiểm tra: ${quizTitle || 'Bài kiểm tra'}`,
          url: shareUrl,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          handleCopy();
        }
      }
    } else {
      handleCopy();
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const fileName = formatQrFileName(quizTitle || 'bai-thi', 'ma-qr');
    downloadQrCodeImage(qrDataUrl, fileName);
    setQrDownloaded(true);
    setTimeout(() => setQrDownloaded(false), 2000);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-quiz-title"
    >
      <div 
        className="w-full max-w-[420px] bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] shadow-2xl overflow-hidden animate-fade-in-up text-[var(--color-text)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: Apple-style compact bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <h3 id="share-quiz-title" className="text-[15px] font-semibold text-[var(--color-text)]">
            Chia sẻ bài kiểm tra
          </h3>
          <button 
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-[var(--color-border)]/50 hover:bg-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] flex items-center justify-center transition-colors"
            aria-label="Đóng"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body content */}
        <div className="p-5 space-y-4">
          {/* Target Quiz Summary Row */}
          <div className="flex items-center gap-3 p-3 bg-[var(--color-background)] rounded-xl border border-[var(--color-border)]">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-sm text-[var(--color-text)] truncate" title={quizTitle}>
                {quizTitle || 'Bài kiểm tra'}
              </div>
              <div className="text-xs text-[var(--color-text-muted)] font-mono truncate">
                Mã đề: {quizId}
              </div>
            </div>
          </div>

          {/* Segmented Control */}
          <div className="grid grid-cols-2 p-1 bg-[var(--color-background)] rounded-xl border border-[var(--color-border)] text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('link')}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'link'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs font-semibold'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <Link2 size={14} />
              <span>Liên kết</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'qr'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs font-semibold'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <QrCode size={14} />
              <span>Mã QR</span>
            </button>
          </div>

          {/* Tab 1: Liên kết */}
          {activeTab === 'link' && (
            <div className="space-y-3.5">
              {/* Apple-style Link Input Group */}
              <div className="p-1 pl-3 bg-[var(--color-background)] rounded-xl border border-[var(--color-border)] flex items-center gap-2 focus-within:border-[var(--color-primary)] transition-colors">
                <input 
                  type="text" 
                  readOnly 
                  value={shareUrl}
                  className="flex-1 bg-transparent text-xs font-mono text-[var(--color-text)] select-all outline-none truncate"
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-8 px-3 rounded-lg text-xs font-medium bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white flex items-center gap-1.5 transition-all active:scale-95 shrink-0"
                >
                  {copied ? (
                    <>
                      <Check size={13} />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
              </div>

              {/* Action Buttons Row */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleOpenLink}
                  className="h-9 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors active:scale-98"
                >
                  <ExternalLink size={13} className="text-[var(--color-text-secondary)]" />
                  <span>Mở làm thử</span>
                </button>

                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="h-9 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors active:scale-98"
                >
                  <Share2 size={13} className="text-[var(--color-text-secondary)]" />
                  <span>Chia sẻ...</span>
                </button>
              </div>

              <p className="text-[11px] text-[var(--color-text-muted)] text-center leading-normal">
                Học sinh truy cập trực tiếp trên điện thoại hoặc máy tính để làm bài.
              </p>
            </div>
          )}

          {/* Tab 2: Mã QR */}
          {activeTab === 'qr' && (
            <div className="space-y-3.5">
              <div className="p-4 bg-white rounded-xl border border-[var(--color-border)] flex items-center justify-center w-44 h-44 mx-auto shadow-xs">
                {isQrLoading ? (
                  <div className="flex flex-col items-center gap-2 text-xs text-neutral-500">
                    <Loader2 size={20} className="animate-spin text-neutral-600" />
                    <span>Đang tạo QR...</span>
                  </div>
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Mã QR bài kiểm tra"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-xs text-red-500">Không thể tạo mã QR</div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  disabled={!qrDataUrl || isQrLoading}
                  className="h-9 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors active:scale-98 disabled:opacity-50"
                >
                  {qrDownloaded ? (
                    <>
                      <Check size={13} className="text-emerald-500" />
                      <span>Đã lưu ảnh</span>
                    </>
                  ) : (
                    <>
                      <Download size={13} className="text-[var(--color-text-secondary)]" />
                      <span>Lưu ảnh QR</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-9 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors active:scale-98"
                >
                  {copied ? (
                    <>
                      <Check size={13} className="text-emerald-500" />
                      <span>Đã chép link</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} className="text-[var(--color-text-secondary)]" />
                      <span>Sao chép link</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[var(--color-text-muted)] text-center leading-normal">
                Học sinh dùng camera quét mã để vào làm bài ngay.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
