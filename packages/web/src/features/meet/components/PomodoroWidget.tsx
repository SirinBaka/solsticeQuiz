import React, { useEffect } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';

export interface PomodoroState {
  phase: 'focus' | 'break';
  running: boolean;
  secondsLeft: number;
}

interface PomodoroWidgetProps {
  isModerator: boolean;
  state: PomodoroState;
  onChangeState: (next: PomodoroState, broadcast?: boolean) => void;
}

export const PomodoroWidget: React.FC<PomodoroWidgetProps> = ({
  isModerator,
  state,
  onChangeState,
}) => {
  useEffect(() => {
    if (!state.running) return;
    const timer = window.setInterval(() => {
      if (state.secondsLeft <= 1) {
        const nextPhase = state.phase === 'focus' ? 'break' : 'focus';
        onChangeState(
          {
            phase: nextPhase,
            running: false,
            secondsLeft: nextPhase === 'focus' ? 25 * 60 : 5 * 60,
          },
          isModerator
        );
      } else {
        onChangeState(
          {
            ...state,
            secondsLeft: state.secondsLeft - 1,
          },
          false
        );
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state, isModerator, onChangeState]);

  const mins = Math.floor(state.secondsLeft / 60);
  const secs = state.secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-1 text-[11px]">
      <Timer
        size={12}
        className={state.phase === 'focus' ? 'text-[var(--color-primary-text)]' : 'text-emerald-500'}
      />
      <span className="font-semibold text-[var(--color-text-secondary)]">
        {state.phase === 'focus' ? 'Học' : 'Nghỉ'}
      </span>
      <span className="font-mono font-bold text-[var(--color-text)] tabular-nums">
        {formatted}
      </span>
      {isModerator && (
        <>
          <button
            type="button"
            onClick={() => onChangeState({ ...state, running: !state.running }, true)}
            aria-label={state.running ? 'Tạm dừng Pomodoro' : 'Bắt đầu Pomodoro'}
            className="p-0.5 rounded hover:bg-[var(--color-surface-hover)] text-[var(--color-text)] cursor-pointer"
          >
            {state.running ? <Pause size={11} /> : <Play size={11} />}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeState(
                { phase: 'focus', running: false, secondsLeft: 25 * 60 },
                true
              )
            }
            aria-label="Đặt lại Pomodoro"
            className="p-0.5 rounded hover:bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)] cursor-pointer"
          >
            <RotateCcw size={11} />
          </button>
        </>
      )}
    </div>
  );
};
