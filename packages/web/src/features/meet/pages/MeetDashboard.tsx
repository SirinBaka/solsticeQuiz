import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Video,
  Plus,
  ArrowRight,
  Clock,
  SlidersHorizontal,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { Badge } from '../../../components/Badge';
import { meetClient, type MeetRoomPreview } from '../services/meetClient';
import { meetStorage, type MeetHistoryEntry } from '../services/meetStorage';
import { CreateMeetModal } from '../components/CreateMeetModal';

function extractMeetCode(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/meet\/([A-Za-z0-9-]+)/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  return trimmed.toUpperCase();
}

export const MeetDashboard: React.FC = () => {
  useDocumentTitle('solsticeQuiz - Meet');
  const navigate = useNavigate();

  const [joinInput, setJoinInput] = useState('');
  const [isQuickCreating, setIsQuickCreating] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<MeetHistoryEntry[]>(() => meetStorage.getHistory());
  const [roomStatuses, setRoomStatuses] = useState<
    Record<string, { state: 'live'; preview: MeetRoomPreview } | { state: 'gone' }>
  >({});
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  const refreshRoomStatuses = useCallback(async (entries: MeetHistoryEntry[]) => {
    if (entries.length === 0) return;
    const results = await Promise.all(
      entries.map(async (entry) => {
        try {
          const preview = await meetClient.previewRoom(entry.code);
          return [entry.code.toUpperCase(), { state: 'live' as const, preview }] as const;
        } catch {
          return [entry.code.toUpperCase(), { state: 'gone' as const }] as const;
        }
      })
    );
    setRoomStatuses(Object.fromEntries(results));
  }, []);

  useEffect(() => {
    refreshRoomStatuses(history);
    const timer = setInterval(() => {
      refreshRoomStatuses(history);
    }, 30000);
    return () => clearInterval(timer);
  }, [history, refreshRoomStatuses]);

  const handleDeleteRoom = async (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    const status = roomStatuses[code.toUpperCase()];
    if (status?.state === 'gone') {
      meetStorage.removeHistory(code);
      setHistory(meetStorage.getHistory());
      return;
    }
    setDeletingCode(code);
    setErrorMsg(null);
    try {
      await meetClient.deleteEmptyRoom(code);
      meetStorage.clearSession(code);
      meetStorage.removeHistory(code);
      setHistory(meetStorage.getHistory());
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể xoá phòng.');
    } finally {
      setDeletingCode(null);
    }
  };

  const handleQuickMeeting = async () => {
    setIsQuickCreating(true);
    setErrorMsg(null);
    try {
      const hostName = meetStorage.getDevicePrefs().displayName || 'Giáo viên';
      const res = await meetClient.createRoom({
        hostName,
        mode: 'meeting',
        accessType: 'link',
      });
      meetStorage.saveSession({
        roomId: res.room.id,
        code: res.room.code,
        participantId: res.participant.id,
        role: res.participant.role,
        displayName: res.participant.displayName,
        sessionToken: res.sessionToken,
      });
      meetStorage.addHistory({
        code: res.room.code,
        name: res.room.name,
        mode: res.room.mode,
        role: res.participant.role,
        joinedAt: new Date().toISOString(),
      });
      navigate(`/meet/${res.room.code}?invite=1`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo cuộc họp nhanh.');
    } finally {
      setIsQuickCreating(false);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractMeetCode(joinInput);
    if (!code) return;
    navigate(`/meet/${code}`);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-10 animate-fade-in">
      <div className="pb-4 border-b border-[var(--color-border)]">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] tracking-tight">
          Meet
        </h1>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
          Phòng học trực tuyến, gọi video, giảng bài, chữa đề và tổ chức thi.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500 font-medium">
          {errorMsg}
        </div>
      )}

      {/* Two Primary Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary-text)] flex items-center justify-center">
              <Video size={22} />
            </div>
            <h2 className="text-base font-bold text-[var(--color-text)]">
              Cuộc họp & Lớp học mới
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              Tạo phòng họp nhanh chỉ với 1 lần bấm hoặc tùy chỉnh chế độ Study Room / Exam Room.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              onClick={handleQuickMeeting}
              disabled={isQuickCreating}
            >
              {isQuickCreating ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Plus size={15} />
              )}
              <span>Tạo phòng nhanh</span>
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setIsCreateOpen(true)}
            >
              <SlidersHorizontal size={15} />
              <span>Tùy chỉnh nâng cao</span>
            </Button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <h2 className="text-base font-bold text-[var(--color-text)]">
              Tham gia phòng bằng mã hoặc liên kết
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              Nhập mã phòng (VD: <span className="font-mono">LTV-8K2M</span>) hoặc dán trực tiếp đường dẫn mời.
            </p>
          </div>

          <form onSubmit={handleJoinSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              placeholder="Nhập mã phòng hoặc link..."
              className="flex-1 h-10 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={!joinInput.trim()}
            >
              <span>Tham gia</span>
              <ArrowRight size={15} />
            </Button>
          </form>
        </Card>
      </div>

      {/* Room History */}
      {history.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
            <Clock size={13} />
            <span>Phòng gần đây</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.map((item) => {
              const st = roomStatuses[item.code.toUpperCase()];
              const isGone = st?.state === 'gone';
              const preview = st?.state === 'live' ? st.preview : null;
              const participantCount = preview?.participantCount ?? 0;
              const emptyMinutes = preview?.emptyMinutes ?? 0;
              const canDeleteRoom = Boolean(preview?.canDelete);

              return (
                <Card
                  key={item.code}
                  hoverable
                  className="p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                  onClick={() => navigate(`/meet/${item.code}`)}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--color-text)] truncate">
                      {item.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[11px] font-mono text-[var(--color-primary-text)] font-bold">
                        {item.code}
                      </span>
                      <Badge status="default" variant="outline">
                        {item.mode}
                      </Badge>
                      {preview && participantCount > 0 && (
                        <Badge status="success">{participantCount} người</Badge>
                      )}
                      {preview && participantCount === 0 && !canDeleteRoom && (
                        <Badge status="warning">Trống {emptyMinutes}/15p</Badge>
                      )}
                      {preview && canDeleteRoom && (
                        <Badge status="danger">Trống ≥ 15p · Có thể xoá</Badge>
                      )}
                      {isGone && <Badge status="default">Đã kết thúc</Badge>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(canDeleteRoom || isGone) && (
                      <button
                        type="button"
                        onClick={(e) => handleDeleteRoom(e, item.code)}
                        disabled={deletingCode === item.code}
                        title={isGone ? 'Xoá khỏi lịch sử' : 'Xoá phòng trống'}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {deletingCode === item.code ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    )}
                    <ArrowRight size={15} className="text-[var(--color-text-secondary)] shrink-0" />
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <CreateMeetModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(room) => navigate(`/meet/${room.code}?invite=1`)}
      />
    </div>
  );
};
