import { useCallback, useEffect, useRef, useState } from "react";

export function useQuestionTiming(
  storageKey: string | null,
  questionId: string | undefined,
  active: boolean,
) {
  const attempt = useRef<{ storageKey: string; times: Map<string, number> } | null>(null);
  const readTotalMs = useRef<() => number>(() => 0);
  const getTotalSeconds = useCallback(() => Math.floor(readTotalMs.current() / 1000), []);
  const [elapsed, setElapsed] = useState({ questionSeconds: 0, totalSeconds: 0 });

  useEffect(() => {
    if (!active || !storageKey || !questionId) return;

    if (attempt.current?.storageKey !== storageKey) {
      const times = new Map<string, number>();
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "{}");
        for (const [id, milliseconds] of Object.entries(saved)) {
          if (typeof milliseconds === "number" && Number.isFinite(milliseconds) && milliseconds >= 0) {
            times.set(id, milliseconds);
          }
        }
      } catch {
        // Timing remains available in memory if session storage cannot be read.
      }
      attempt.current = { storageKey, times };
    }

    const { times } = attempt.current;
    const previousQuestionMs = times.get(questionId) ?? 0;
    const previousTotalMs = Array.from(times.values()).reduce((sum, ms) => sum + ms, 0);
    const enteredAt = performance.now();
    readTotalMs.current = () => previousTotalMs + performance.now() - enteredAt;

    const update = () => {
      const duration = performance.now() - enteredAt;
      const questionSeconds = Math.floor((previousQuestionMs + duration) / 1000);
      const totalSeconds = Math.floor((previousTotalMs + duration) / 1000);
      setElapsed((previous) =>
        previous.questionSeconds === questionSeconds && previous.totalSeconds === totalSeconds
          ? previous
          : { questionSeconds, totalSeconds },
      );
    };

    const save = () => {
      times.set(questionId, previousQuestionMs + performance.now() - enteredAt);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(times)));
      } catch {
        // Keep the in-memory times available while navigating between questions.
      }
    };

    update();
    const timer = window.setInterval(update, 250);
    window.addEventListener("pagehide", save);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", save);
      const totalMs = readTotalMs.current();
      readTotalMs.current = () => totalMs;
      save();
    };
  }, [active, questionId, storageKey]);

  return { ...elapsed, getTotalSeconds };
}
