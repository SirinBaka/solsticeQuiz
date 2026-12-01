import React, { useEffect, useState } from 'react';
import type { SilentPulseItem } from '@ltvquiz/shared';
import { Check, Gauge, HelpCircle } from 'lucide-react';

interface SilentPulseBarProps {
  pulses: SilentPulseItem[];
}

export const PULSE_TTL_MS = 30_000;

export const SilentPulseBar: React.FC<SilentPulseBarProps> = ({ pulses }) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (pulses.length === 0) return;
    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [pulses.length]);

  const active = pulses.filter((p) => nowMs - p.at <= PULSE_TTL_MS);
  const understoodCount = active.filter((p) => p.pulse === 'understood').length;
  const slowCount = active.filter((p) => p.pulse === 'slow_down').length;
  const confusedCount = active.filter((p) => p.pulse === 'confused').length;

  if (understoodCount === 0 && slowCount === 0 && confusedCount === 0) {
    return null;
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 text-[11px] font-semibold shadow-2xs">
      {understoodCount > 0 && (
        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 tabular-nums">
          <Check size={12} />
          {understoodCount} đã hiểu
        </span>
      )}
      {slowCount > 0 && (
        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 tabular-nums">
          <Gauge size={12} />
          {slowCount} chậm lại
        </span>
      )}
      {confusedCount > 0 && (
        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 tabular-nums">
          <HelpCircle size={12} />
          {confusedCount} bạn đang chưa rõ
        </span>
      )}
    </div>
  );
};
