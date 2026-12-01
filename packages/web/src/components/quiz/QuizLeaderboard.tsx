import { Trophy } from "lucide-react";
import type { Attempt } from "@ltvquiz/shared";
import { StorageService } from "../../services/storageService";

const topCount = 5;

function participantKey(attempt: Attempt) {
  const name = attempt.studentName?.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
  if (!name || name === "thí sinh tự do" || name === "học sinh ẩn danh") return attempt.id;
  return JSON.stringify([name, attempt.studentClass?.trim().toLocaleLowerCase("vi") ?? ""]);
}

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem("ltvquiz_settings") ?? "{}");
    return { enabled: saved?.showLeaderboard !== false, anonymous: saved?.anonymousLeaderboard === true };
  } catch {
    return { enabled: true, anonymous: false };
  }
}

interface QuizLeaderboardProps {
  currentAttempt: Attempt;
  formatTime: (seconds: number) => string;
}

export function QuizLeaderboard({ currentAttempt, formatTime }: QuizLeaderboardProps) {
  const { enabled, anonymous } = readPreferences();
  if (!enabled) return null;

  const currentKey = participantKey(currentAttempt);
  const sorted = (StorageService.getAttemptsForQuiz(currentAttempt.quizId) as Attempt[])
    .filter((attempt) => Number.isFinite(attempt.score))
    .map((attempt) => ({
      attempt,
      key: participantKey(attempt),
      score: Math.round(attempt.score * 100) / 100,
      seconds: Number.isFinite(attempt.timeSpent) && attempt.timeSpent >= 0
        ? attempt.timeSpent
        : Infinity,
    }))
    .sort((a, b) => b.score - a.score || a.seconds - b.seconds);

  const seen = new Set<string>();
  const best = sorted.filter(({ key }) => {
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  let rank = 0;
  const rows = best.map((entry, index) => {
    const previous = best[index - 1];
    if (!previous || previous.score !== entry.score || previous.seconds !== entry.seconds) {
      rank = index + 1;
    }
    return { ...entry, rank, own: entry.key === currentKey };
  }).filter((entry, index) => index < topCount || entry.own);

  return (
    <aside
      aria-labelledby="quiz-leaderboard-title"
      className="motion-surface w-full max-w-md min-w-0 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-lg sm:p-5"
    >
      <header className="mb-4 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300">
          <Trophy size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id="quiz-leaderboard-title" className="text-base font-bold text-[var(--color-text)]">
            Bảng xếp hạng
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            Bằng điểm thì thời gian nhanh hơn xếp trên.
          </p>
        </div>
      </header>

      <div className="overflow-hidden rounded-xl border border-[var(--color-border)]">
        <table className="w-full table-fixed border-collapse text-left text-xs">
          <thead className="bg-[var(--color-background)] text-[var(--color-text-secondary)]">
            <tr>
              <th scope="col" className="w-11 py-2 text-center font-semibold">Hạng</th>
              <th scope="col" className="py-2 pl-1 font-semibold">Thí sinh</th>
              <th scope="col" className="w-13 py-2 text-right font-semibold">Điểm</th>
              <th scope="col" className="w-20 py-2 pr-2 text-right font-semibold">Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ attempt, key, rank, score, seconds, own }) => (
              <tr key={key} className={`border-t border-[var(--color-border)] ${own ? "bg-[var(--color-primary)]/10" : ""}`}>
                <td className="py-3 text-center font-bold tabular-nums text-[var(--color-text-secondary)]">
                  <span className={rank === 1 ? "rounded-md bg-amber-500/15 px-1.5 py-1 text-amber-700 dark:text-amber-300" : ""}>
                    {rank}
                  </span>
                </td>
                <th scope="row" className="py-3 pl-1 font-semibold text-[var(--color-text)] wrap-anywhere">
                  {anonymous ? (own ? "Bạn" : "Thí sinh ẩn danh") : attempt.studentName || "Thí sinh tự do"}
                  {own && !anonymous && (
                    <span className="ml-1 text-[10px] text-[var(--color-primary-text)]">(Bạn)</span>
                  )}
                  {!anonymous && attempt.studentClass && (
                    <span className="mt-0.5 block text-[10px] font-normal text-[var(--color-text-secondary)]">{attempt.studentClass}</span>
                  )}
                </th>
                <td className="py-3 text-right font-bold tabular-nums text-[var(--color-primary-text)]">
                  {score.toFixed(2)}
                </td>
                <td className="py-3 pr-2 text-right font-mono tabular-nums text-[var(--color-text-secondary)]">
                  {Number.isFinite(seconds) ? formatTime(seconds) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </aside>
  );
}
