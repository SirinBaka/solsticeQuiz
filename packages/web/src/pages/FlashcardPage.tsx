import React, { useMemo, useState } from 'react';
import type { MistakeRecord, Question } from '@ltvquiz/shared';
import { BookX, FileText, Layers, Play } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { MistakeStorageService } from '../services/mistakeStorageService';
import { StorageService } from '../services/storageService';
import { LibraryStorageService } from '../services/libraryStorageService';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { MistakeFlashcardView } from '../components/mistakes/MistakeFlashcardView';

interface DeckOption {
  id: string;
  title: string;
  subtitle: string;
  records: MistakeRecord[];
  persistMastered: boolean;
}

function questionsToFlashcardRecords(
  questions: Question[],
  sourceId: string,
  sourceTitle: string
): MistakeRecord[] {
  const now = new Date().toISOString();
  return questions.map((q, idx) => ({
    fingerprint: `${sourceId}_${q.id || idx}`,
    questionSnapshot: q,
    sourceExamId: sourceId,
    sourceTitle,
    wrongCount: 0,
    firstWrongAt: now,
    lastWrongAt: now,
    status: 'pending',
    attemptIds: [],
  }));
}

export const FlashcardPage: React.FC = () => {
  useDocumentTitle('solsticeQuiz - Flashcard');
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);

  const decks: DeckOption[] = useMemo(() => {
    const list: DeckOption[] = [];

    const mistakes = MistakeStorageService.getAll().filter((r) => r.status === 'pending');
    if (mistakes.length > 0) {
      list.push({
        id: 'mistakes_pending',
        title: 'Sổ tay câu sai (Cần ôn)',
        subtitle: `${mistakes.length} thẻ từ các câu làm sai gần đây`,
        records: mistakes,
        persistMastered: true,
      });
    }

    const quizzes = StorageService.getQuizzes().filter((q) => q.questions.length > 0);
    for (const q of quizzes) {
      list.push({
        id: `quiz_${q.id}`,
        title: q.title,
        subtitle: `${q.questions.length} thẻ • Đề thi`,
        records: questionsToFlashcardRecords(q.questions, q.id, q.title),
        persistMastered: false,
      });
    }

    const resources = LibraryStorageService.getResources(undefined as any, false);
    for (const r of resources) {
      if (r.resourceType === 'question_set' && r.questions && r.questions.length > 0) {
        list.push({
          id: `lib_${r.id}`,
          title: r.displayName,
          subtitle: `${r.questions.length} thẻ • Kho đề`,
          records: questionsToFlashcardRecords(r.questions, r.id, r.displayName),
          persistMastered: false,
        });
      }
    }

    return list;
  }, []);

  const activeDeck = decks.find((d) => d.id === activeDeckId) || null;

  if (activeDeck) {
    return (
      <div className="w-full pb-10">
        <MistakeFlashcardView
          records={activeDeck.records}
          persistMastered={activeDeck.persistMastered}
          onExit={() => setActiveDeckId(null)}
        />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 pb-10 animate-fade-in">
      <div className="pb-4 border-b border-[var(--color-border)]">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] tracking-tight">
          Học Flashcard
        </h1>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
          Lật thẻ ôn tập nhanh câu hỏi, công thức và đáp án từ Sổ tay câu sai hoặc bất kỳ bộ đề nào.
        </p>
      </div>

      {decks.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Layers size={28} className="mx-auto text-[var(--color-text-muted)]" />
          <div className="text-sm font-semibold text-[var(--color-text)]">
            Chưa có bộ thẻ nào
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Hãy tạo đề thi hoặc làm bài để hệ thống tự động tạo bộ thẻ Flashcard cho bạn.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck, idx) => (
            <Card
              key={deck.id}
              hoverable
              motionVariant="spring"
              style={{ animationDelay: `${Math.min(idx * 55, 420)}ms` }}
              className="p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge status={deck.persistMastered ? 'warning' : 'primary'}>
                    {deck.persistMastered ? (
                      <span className="inline-flex items-center gap-1">
                        <BookX size={11} /> Câu sai
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <FileText size={11} /> Bộ đề
                      </span>
                    )}
                  </Badge>
                  <span className="text-xs font-bold text-[var(--color-text-secondary)] tabular-nums">
                    {deck.records.length} thẻ
                  </span>
                </div>
                <h2 className="text-sm font-bold text-[var(--color-text)] line-clamp-2">
                  {deck.title}
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {deck.subtitle}
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setActiveDeckId(deck.id)}
                className="w-full"
              >
                <Play size={13} />
                <span>Bắt đầu học thẻ</span>
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
