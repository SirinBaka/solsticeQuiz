import React, { useState, useEffect, useRef } from "react";
import { ArrowUp, Sparkles } from "lucide-react";

interface SpotlightAiModalProps {
  isOpen: boolean;
  onOpen: () => void;
  isAiGenerating: boolean;
  aiThinkingGif: string;
  onClose: () => void;
  onSubmit: (instruction: string) => void;
  isRefining?: boolean;
}

export function SpotlightAiModal({
  isOpen,
  onOpen,
  isAiGenerating,
  aiThinkingGif,
  onClose,
  onSubmit,
  isRefining = false,
}: SpotlightAiModalProps) {
  const [instruction, setInstruction] = useState("");
  const hasInstruction = instruction.trim().length > 0;
  const launcherRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setInstruction("");
      return;
    }
    if (isRefining) return;
    const previousFocus = document.activeElement;
    inputRef.current?.focus({ preventScroll: true });
    return () => {
      if (document.activeElement === document.body) {
        const target = previousFocus instanceof HTMLElement && previousFocus !== document.body
          ? previousFocus
          : launcherRef.current;
        target?.focus({ preventScroll: true });
      }
    };
  }, [isOpen, isRefining]);

  useEffect(() => {
    if (!isOpen || hasInstruction) return;
    const closeTimer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(closeTimer);
  }, [isOpen, hasInstruction, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    const handleOutsidePress = (e: PointerEvent) => {
      if (e.target instanceof Node && !formRef.current?.contains(e.target)) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutsidePress);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutsidePress);
    };
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = instruction.trim();
    if (!trimmed || isRefining) return;
    onSubmit(trimmed);
  };

  if (!isOpen) {
    return (
      <button
        ref={launcherRef}
        type="button"
        onClick={onOpen}
        aria-label={isAiGenerating ? "AI đang xử lý. Mở Spotlight AI" : "Mở Spotlight AI"}
        aria-haspopup="dialog"
        title="Mở Spotlight AI (Ctrl/⌘+K)"
        className={`motion-press pointer-events-auto relative grid h-14 place-items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm cursor-pointer hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary-text)] ${isAiGenerating ? "w-56 sm:w-64" : "w-14"}`}
      >
        {isAiGenerating ? (
          <span className="absolute inset-1.5 overflow-hidden rounded-full">
            <img
              src={aiThinkingGif || "/ai_thinking_states/05_tao_de_thi.gif"}
              alt=""
              className="h-full w-full object-cover"
            />
          </span>
        ) : (
          <Sparkles aria-hidden="true" size={23} strokeWidth={1.65} className="relative" />
        )}
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      role="dialog"
      aria-label="Spotlight AI"
      className="motion-surface pointer-events-auto flex w-full max-w-xl items-center gap-2.5 sm:gap-3"
    >
      <label className="flex h-14 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 shadow-sm focus-within:border-[var(--color-primary-text)]">
        <Sparkles size={18} aria-hidden="true" className="shrink-0 text-[var(--color-primary-text)]" />
        <span className="sr-only">Yêu cầu chỉnh sửa đề</span>
        <input
          ref={inputRef}
          type="text"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          disabled={isRefining}
          placeholder={isRefining ? "AI đang chỉnh sửa đề…" : "Bạn muốn chỉnh sửa gì?"}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={isRefining || !hasInstruction}
        aria-label="Gửi yêu cầu"
        title="Gửi yêu cầu (Enter)"
        className="motion-press grid size-11 shrink-0 place-items-center rounded-full bg-[var(--color-primary)] text-white shadow-sm enabled:cursor-pointer enabled:hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary-text)] disabled:border disabled:border-[var(--color-border)] disabled:bg-[var(--color-surface)] disabled:text-[var(--color-text-muted)] sm:size-12"
      >
        <ArrowUp size={20} aria-hidden="true" className="relative" />
      </button>
    </form>
  );
}
