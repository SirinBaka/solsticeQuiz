import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Loader2, Video } from 'lucide-react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { Button } from '../../../components/Button';
import { ThemeToggle } from '../../../components/theme/ThemeToggle';
import { meetClient } from '../services/meetClient';

function extractMeetCode(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/meet\/([A-Za-z0-9-]+)/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  return trimmed.toUpperCase();
}

export const MeetJoinCodePage: React.FC = () => {
  useDocumentTitle('Meet - Nhập mã phòng');
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractMeetCode(codeInput);
    if (!code) return;

    setIsChecking(true);
    setErrorMsg(null);
    try {
      await meetClient.previewRoom(code);
      navigate(`/meet/${code}`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không tìm thấy phòng học với mã này.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--color-background)] text-[var(--color-text)] flex flex-col">
      <header className="px-4 sm:px-6 py-3 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <Link
          to="/meet"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        >
          <ArrowLeft size={16} />
          <span>Meet</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 space-y-5 shadow-lg animate-stage-enter"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
              <Video size={22} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--color-text)]">
                Tham gia bằng mã Meet
              </h1>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Nhập mã phòng (VD: <span className="font-mono">LTV-8K2M</span>) hoặc dán liên kết mời
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500 font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="meet-code-input"
              className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
            >
              Mã phòng hoặc đường dẫn
            </label>
            <input
              id="meet-code-input"
              type="text"
              required
              autoFocus
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="LTV-XXXX"
              className="w-full h-12 px-4 text-center font-mono text-lg tracking-widest uppercase rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={!codeInput.trim() || isChecking}
            className="w-full"
          >
            {isChecking ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ArrowRight size={16} />
            )}
            <span>{isChecking ? 'Đang kiểm tra mã phòng...' : 'Vào phòng ngay'}</span>
          </Button>
        </form>
      </main>
    </div>
  );
};
