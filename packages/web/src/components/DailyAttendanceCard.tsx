import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronUp, Flame, Trophy } from 'lucide-react';
import {
  computeDailyStreak,
  getMonthlyAttendance,
  getWeeklyAttendance,
  recordTodayAttendance,
} from '../services/dailyAttendanceService';

interface DailyAttendanceCardProps {
  defaultShowMonthly?: boolean;
}

const WEEKDAY_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const DailyAttendanceCard: React.FC<DailyAttendanceCardProps> = ({
  defaultShowMonthly = false,
}) => {
  const [dates] = useState<string[]>(() => recordTodayAttendance());
  const [showMonthly, setShowMonthly] = useState(defaultShowMonthly);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const streak = useMemo(() => computeDailyStreak(dates, now), [dates, now]);
  const weekly = useMemo(() => getWeeklyAttendance(dates, now), [dates, now]);
  const monthly = useMemo(() => getMonthlyAttendance(dates, now), [dates, now]);
  const weeklyCount = weekly.filter((d) => d.checkedIn).length;

  // Align the 1st of the month to Monday-first 7-column calendar (0 = Mon ... 6 = Sun)
  const leadingEmptyDays = useMemo(() => {
    const firstWeekday = new Date(monthly.year, monthly.month - 1, 1).getDay();
    return (firstWeekday + 6) % 7;
  }, [monthly.year, monthly.month]);

  const selectedDayInfo = useMemo(() => {
    if (!selectedDateKey) return null;
    return monthly.days.find((d) => d.dateKey === selectedDateKey) ?? null;
  }, [monthly.days, selectedDateKey]);

  return (
    <section
      aria-label="Theo dõi chuỗi điểm danh"
      className="motion-surface rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden"
    >
      {/* Top Hero Strip: Focal Streak Metric + Supporting Counters */}
      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="w-14 h-14 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0"
          >
            <Flame size={28} />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--color-text)] tabular-nums leading-none">
                {streak.currentStreak}
              </span>
              <span className="text-sm font-semibold text-[var(--color-text-secondary)]">
                ngày liên tiếp
              </span>
              <span className="motion-pop-in inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                <Check size={12} aria-hidden="true" />
                <span>Đã điểm danh hôm nay</span>
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Tự động ghi nhận mỗi ngày bạn mở và sử dụng ứng dụng.
            </p>
          </div>
        </div>

        {/* Supporting Metrics (Hairline-separated, not copy-paste cards) */}
        <div className="flex items-center gap-6 sm:pl-6 sm:border-l border-[var(--color-border)]">
          <div>
            <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
              <Trophy size={12} aria-hidden="true" className="text-amber-500" />
              <span>Kỷ lục</span>
            </div>
            <div className="text-lg font-bold text-[var(--color-text)] tabular-nums mt-0.5">
              {streak.longestStreak} ngày
            </div>
          </div>

          <div className="h-8 w-px bg-[var(--color-border)]" aria-hidden="true" />

          <div>
            <div className="text-[11px] font-medium text-[var(--color-text-secondary)]">
              Tổng tích lũy
            </div>
            <div className="text-lg font-bold text-[var(--color-text)] tabular-nums mt-0.5">
              {streak.totalDays} ngày
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Attendance Section */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--color-text)]">
              Điểm danh tuần này
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)] tabular-nums mt-0.5">
              Hoàn thành {weeklyCount}/7 ngày trong tuần
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowMonthly((v) => !v)}
            aria-expanded={showMonthly}
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-surface-hover)] text-xs font-semibold text-[var(--color-text)] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            <CalendarDays size={14} aria-hidden="true" className="text-[var(--color-primary-text)]" />
            <span>
              Tháng {monthly.month}/{monthly.year} ({monthly.checkedCount}/{monthly.totalDaysInMonth})
            </span>
            {showMonthly ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* 7-Day Strip (T2 -> CN) */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {weekly.map((day, idx) => (
            <div
              key={day.dateKey}
              style={{ animationDelay: `${idx * 55}ms` }}
              aria-label={`${day.label} ngày ${day.dayNumber}: ${
                day.checkedIn ? 'Đã điểm danh' : 'Chưa điểm danh'
              }`}
              className={`motion-slide-right min-h-[68px] rounded-xl border px-1.5 py-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors ${
                day.checkedIn
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : day.isToday
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 text-[var(--color-text)]'
                    : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-secondary)]'
              }`}
            >
              <span className="text-[11px] font-semibold">{day.label}</span>
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums ${
                  day.checkedIn
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white'
                    : day.isToday
                      ? 'border border-[var(--color-primary)] text-[var(--color-primary-text)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                }`}
              >
                {day.checkedIn ? <Check size={14} aria-hidden="true" /> : day.dayNumber}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Real 7-Column Monthly Calendar */}
      {showMonthly && (
        <div className="motion-collapse px-5 pb-5 sm:px-6 sm:pb-6 pt-4 border-t border-[var(--color-border)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--color-text)]">
              Lịch điểm danh tháng {monthly.month}/{monthly.year}
            </h3>

            {/* Legend (Accessible: shape + color) */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 rounded bg-emerald-600 dark:bg-emerald-500 text-white inline-flex items-center justify-center"
                >
                  <Check size={9} />
                </span>
                Đã điểm danh
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 rounded border border-[var(--color-primary)]"
                />
                Hôm nay
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 rounded border border-[var(--color-border)] bg-[var(--color-background)]"
                />
                Chưa điểm danh
              </span>
            </div>
          </div>

          {/* Weekday Header */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <div
                key={wd}
                className="py-1 text-[11px] font-semibold text-[var(--color-text-secondary)]"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
              <div key={`empty-${idx}`} aria-hidden="true" className="min-h-[44px]" />
            ))}

            {monthly.days.map((day) => {
              const isSelected = selectedDateKey === day.dateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() =>
                    setSelectedDateKey((prev) => (prev === day.dateKey ? null : day.dateKey))
                  }
                  aria-pressed={isSelected}
                  aria-label={`Ngày ${day.dayNumber}/${monthly.month}/${monthly.year}: ${
                    day.checkedIn
                      ? 'Đã điểm danh'
                      : day.isFuture
                        ? 'Chưa tới'
                        : 'Chưa điểm danh'
                  }`}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-0.5 tabular-nums cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    day.checkedIn
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                      : day.isToday
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary-text)]'
                        : day.isFuture
                          ? 'border-[var(--color-border)]/50 bg-transparent text-[var(--color-text-secondary)]/45'
                          : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                  } ${isSelected ? 'ring-2 ring-[var(--color-primary)]' : ''}`}
                >
                  <span>{day.dayNumber}</span>
                  {day.checkedIn && <Check size={10} aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {selectedDayInfo && (
            <div className="motion-pop-in pt-2 text-xs text-[var(--color-text-secondary)] flex items-center justify-between border-t border-[var(--color-border)]">
              <span>
                Ngày {selectedDayInfo.dayNumber}/{monthly.month}/{monthly.year}
              </span>
              <span
                className={`font-semibold ${
                  selectedDayInfo.checkedIn
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-[var(--color-text-secondary)]'
                }`}
              >
                {selectedDayInfo.checkedIn
                  ? 'Đã điểm danh sử dụng ứng dụng'
                  : selectedDayInfo.isFuture
                    ? 'Ngày sắp tới'
                    : 'Chưa ghi nhận điểm danh'}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
