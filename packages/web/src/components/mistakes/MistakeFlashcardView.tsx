import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { MistakeRecord } from '@ltvquiz/shared';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Lightbulb,
  RotateCw,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { RichText } from '../RichText';
import { MistakeStorageService } from '../../services/mistakeStorageService';
import {
  extractFlashcardData,
  shuffleFlashcardDeck,
} from './mistakeFlashcardHelper';

interface MistakeFlashcardViewProps {
  records: MistakeRecord[];
  onExit: () => void;
  persistMastered?: boolean;
}

export const MistakeFlashcardView: React.FC<MistakeFlashcardViewProps> = ({
  records,
  onExit,
  persistMastered = true,
}) => {
  const [deck, setDeck] = useState<MistakeRecord[]>(() => records);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredCount, setMasteredCount] = useState(0);
  const [totalInitial] = useState(records.length);

  const currentRecord = deck[currentIndex];
  const card = useMemo(
    () => (currentRecord ? extractFlashcardData(currentRecord) : null),
    [currentRecord]
  );

  const handleNeedReview = useCallback(() => {
    if (!currentRecord) return;
    setIsFlipped(false);
    setDeck((prev) => {
      if (prev.length <= 1) return prev;
      const next = [...prev];
      const [removed] = next.splice(currentIndex, 1);
      next.push(removed);
      return next;
    });
    setCurrentIndex((idx) => (idx >= deck.length - 1 ? 0 : idx));
  }, [currentRecord, currentIndex, deck.length]);

  const handleMastered = useCallback(() => {
    if (!currentRecord) return;
    if (persistMastered) {
      MistakeStorageService.markResolved(currentRecord.fingerprint);
    }
    setMasteredCount((c) => c + 1);
    setIsFlipped(false);
    setDeck((prev) => prev.filter((_, i) => i !== currentIndex));
    setCurrentIndex((idx) => (idx >= deck.length - 1 ? 0 : idx));
  }, [currentRecord, currentIndex, deck.length, persistMastered]);

  const handleShuffle = () => {
    setDeck((prev) => shuffleFlashcardDeck(prev));
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === 'ArrowRight' && deck.length > 0) {
        setIsFlipped(false);
        setCurrentIndex((i) => (i + 1) % deck.length);
      } else if (e.key === 'ArrowLeft' && deck.length > 0) {
        setIsFlipped(false);
        setCurrentIndex((i) => (i - 1 + deck.length) % deck.length);
      } else if (e.key === '1' && isFlipped) {
        handleNeedReview();
      } else if (e.key === '2' && isFlipped) {
        handleMastered();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deck.length, isFlipped, handleNeedReview, handleMastered]);

  if (!card || deck.length === 0) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center space-y-4 animate-stage-enter">
        <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
          <Trophy size={28} />
        </div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">
          Hoàn thành bộ Flashcard!
        </h2>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
          Bạn đã ôn thuộc toàn bộ {totalInitial} thẻ câu sai trong phiên học này.
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Button variant="primary" size="md" onClick={onExit}>
            Quay lại sổ tay câu sai
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fade-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text)] cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>Quay lại sổ tay</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
            <Layers size={14} className="text-[var(--color-primary-text)]" />
            Thẻ {currentIndex + 1}/{deck.length} · Đã thuộc {masteredCount}/{totalInitial}
          </span>
          <button
            type="button"
            onClick={handleShuffle}
            title="Trộn ngẫu nhiên thẻ"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-xs font-semibold text-[var(--color-text)] cursor-pointer"
          >
            <Shuffle size={12} />
            <span>Trộn thẻ</span>
          </button>
        </div>
      </div>

      {/* Progress Bar (GPU scaleX 60fps) */}
      <div className="h-1.5 w-full rounded-full bg-[var(--color-border)] overflow-hidden">
        <div
          className="h-full bg-emerald-500 motion-progress-fill"
          style={{
            transform: `scaleX(${totalInitial > 0 ? masteredCount / totalInitial : 0})`,
          }}
        />
      </div>

      {/* Flashcard Surface */}
      <div
        key={`${currentRecord?.fingerprint ?? currentIndex}-${isFlipped ? 'back' : 'front'}`}
        role="button"
        tabIndex={0}
        onClick={() => setIsFlipped((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') setIsFlipped((v) => !v);
        }}
        className="motion-pop-in motion-press touch-manipulation min-h-[320px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between gap-6 select-none"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Badge status={isFlipped ? 'success' : 'primary'}>
              {isFlipped ? 'Mặt sau • Đáp án' : 'Mặt trước • Câu hỏi'}
            </Badge>
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {card.sourceTitle}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-rose-500">
            Sai {card.wrongCount} lần
          </span>
        </div>

        {!isFlipped ? (
          <div className="space-y-4 my-auto">
            <div className="text-sm sm:text-base font-medium leading-relaxed text-[var(--color-text)]">
              <RichText content={card.questionText} />
            </div>

            {card.questionImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {card.questionImages.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt=""
                    className="max-h-44 rounded-xl border border-[var(--color-border)]"
                  />
                ))}
              </div>
            )}

            {card.options.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {card.options.map((opt) => (
                  <div
                    key={opt.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-xs text-[var(--color-text)] flex items-start gap-1.5"
                  >
                    <span className="font-bold shrink-0">{opt.label}.</span>
                    <RichText content={opt.text} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4 my-auto">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-1.5">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Đáp án đúng:
              </div>
              {card.correctSummary.map((line, i) => (
                <div
                  key={i}
                  className="text-sm font-semibold text-[var(--color-text)]"
                >
                  <RichText content={line} />
                </div>
              ))}
            </div>

            {card.explanation ? (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-xs text-[var(--color-text)] flex items-start gap-2 leading-relaxed">
                <Lightbulb size={15} className="text-amber-500 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="font-bold mb-1">Lời giải chi tiết:</div>
                  <RichText content={card.explanation} />
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--color-text-secondary)]">
                Câu hỏi này chưa có lời giải chi tiết đính kèm.
              </p>
            )}
          </div>
        )}

        <div className="text-center text-[11px] text-[var(--color-text-secondary)] pt-2 border-t border-[var(--color-border)]">
          Nhấn vào thẻ hoặc phím <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-background)] border border-[var(--color-border)] font-mono">Space</kbd> để lật thẻ
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsFlipped(false);
              setCurrentIndex((i) => (i - 1 + deck.length) % deck.length);
            }}
            aria-label="Thẻ trước"
            className="w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] flex items-center justify-center text-[var(--color-text)] cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsFlipped(false);
              setCurrentIndex((i) => (i + 1) % deck.length);
            }}
            aria-label="Thẻ sau"
            className="w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] flex items-center justify-center text-[var(--color-text)] cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="md" onClick={handleNeedReview}>
            <RotateCw size={14} />
            <span>Cần ôn lại</span>
          </Button>
          <Button variant="primary" size="md" onClick={handleMastered}>
            <CheckCircle2 size={14} />
            <span>Đã thuộc</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
