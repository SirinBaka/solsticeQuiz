import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { MistakeRecord, RetestSessionState } from '@ltvquiz/shared';
import { BookX, Play, RotateCcw, CheckCircle2, Trash2, Layers } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { MistakeStorageService } from '../services/mistakeStorageService';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { RichText } from '../components/RichText';
import { MistakeRetestView } from '../components/mistakes/MistakeRetestView';
import { MistakeFlashcardView } from '../components/mistakes/MistakeFlashcardView';

export const MistakeDashboardPage: React.FC = () => {
  useDocumentTitle('solsticeQuiz - Sổ tay câu sai');
  const [searchParams, setSearchParams] = useSearchParams();
  const [records, setRecords] = useState<MistakeRecord[]>(() =>
    MistakeStorageService.getAll()
  );
  const [session, setSession] = useState<RetestSessionState | null>(() =>
    MistakeStorageService.getSession()
  );
  const [activeRetest, setActiveRetest] = useState(false);
  const [activeFlashcard, setActiveFlashcard] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'resolved' | 'all'>('pending');

  useEffect(() => {
    MistakeStorageService.hydrateFromIndexedDbIfNeeded().then(setRecords);
    return MistakeStorageService.subscribe(() => {
      setRecords(MistakeStorageService.getAll());
      setSession(MistakeStorageService.getSession());
    });
  }, []);

  // Auto-start if navigated from Result Page with ?attemptId=...&autoStart=1
  useEffect(() => {
    const attemptId = searchParams.get('attemptId');
    const autoStart = searchParams.get('autoStart');
    if (autoStart === '1' && attemptId) {
      const started = MistakeStorageService.startSession('attempt', attemptId);
      setSession(started);
      setActiveRetest(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const pendingCount = useMemo(
    () => records.filter((r) => r.status === 'pending').length,
    [records]
  );
  const resolvedCount = useMemo(
    () => records.filter((r) => r.status === 'resolved').length,
    [records]
  );

  const filteredRecords = useMemo(() => {
    return records
      .filter((r) => filter === 'all' || r.status === filter)
      .sort(
        (a, b) =>
          new Date(b.lastWrongAt).getTime() - new Date(a.lastWrongAt).getTime()
      );
  }, [records, filter]);

  const handleStartAll = () => {
    const started = MistakeStorageService.startSession('all');
    setSession(started);
    setActiveRetest(true);
  };

  const handleResume = () => {
    if (session && session.queueFingerprints.length > 0) {
      setActiveRetest(true);
    } else {
      handleStartAll();
    }
  };

  if (activeRetest && session) {
    return (
      <div className="w-full pb-10">
        <MistakeRetestView
          session={session}
          onExit={() => setActiveRetest(false)}
          onSessionChange={setSession}
        />
      </div>
    );
  }

  if (activeFlashcard) {
    const deckRecords = filteredRecords.length > 0 ? filteredRecords : records;
    return (
      <div className="w-full pb-10">
        <MistakeFlashcardView
          records={deckRecords}
          onExit={() => setActiveFlashcard(false)}
        />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 pb-10 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] tracking-tight">
            Sổ tay câu sai
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
            Hệ thống tự động ghi nhận câu sai khi thi và tạo vòng lặp ôn tập cho đến khi bạn trả lời đúng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="md"
            onClick={() => setActiveFlashcard(true)}
            disabled={records.length === 0}
          >
            <Layers size={15} />
            <span>Học Flashcard ({filteredRecords.length > 0 ? filteredRecords.length : records.length})</span>
          </Button>
          {session && session.queueFingerprints.length > 0 ? (
            <>
              <Button variant="secondary" size="md" onClick={handleStartAll}>
                <RotateCcw size={15} />
                <span>Ôn lại từ đầu</span>
              </Button>
              <Button variant="primary" size="md" onClick={handleResume}>
                <Play size={15} />
                <span>Tiếp tục ({session.queueFingerprints.length} câu)</span>
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="md"
              onClick={handleStartAll}
              disabled={pendingCount === 0}
            >
              <Play size={15} />
              <span>Bắt đầu ôn tập ({pendingCount})</span>
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-xs text-[var(--color-text-secondary)]">Cần ôn tập</div>
          <div className="text-2xl font-bold text-amber-500 mt-1 tabular-nums">
            {pendingCount}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--color-text-secondary)]">Đã sửa đúng</div>
          <div className="text-2xl font-bold text-emerald-500 mt-1 tabular-nums">
            {resolvedCount}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--color-text-secondary)]">Tổng đã ghi nhận</div>
          <div className="text-2xl font-bold text-[var(--color-text)] mt-1 tabular-nums">
            {records.length}
          </div>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {(
          [
            { key: 'pending', label: `Cần ôn (${pendingCount})` },
            { key: 'resolved', label: `Đã sửa (${resolvedCount})` },
            { key: 'all', label: `Tất cả (${records.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              filter === tab.key
                ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mistake List */}
      {filteredRecords.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <BookX size={28} className="mx-auto text-[var(--color-text-muted)]" />
          <div className="text-sm font-semibold text-[var(--color-text)]">
            Không có câu hỏi nào trong mục này
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Khi bạn làm bài thi có câu trả lời sai hoặc bỏ trống, hệ thống sẽ tự động lưu vào đây.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredRecords.map((rec) => {
            const qText = rec.questionSnapshot.question
              .filter((b) => b.type === 'text' || b.type === 'math')
              .map((b) => b.content)
              .join(' ');
            return (
              <Card key={rec.fingerprint} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge status={rec.status === 'pending' ? 'warning' : 'success'}>
                      {rec.status === 'pending' ? 'Cần ôn' : (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 size={11} /> Đã sửa
                        </span>
                      )}
                    </Badge>
                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                      {rec.sourceTitle}
                    </span>
                    <span className="text-[11px] text-rose-500 font-semibold">
                      Sai {rec.wrongCount} lần
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-[var(--color-text)] line-clamp-2">
                    <RichText content={qText} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => MistakeStorageService.deleteMistake(rec.fingerprint)}
                  aria-label="Xóa khỏi sổ tay"
                  className="p-2 rounded-lg text-[var(--color-text-secondary)] hover:text-red-500 hover:bg-red-500/10 self-end sm:self-center cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
