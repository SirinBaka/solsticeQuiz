import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeDailyStreak,
  getMonthlyAttendance,
  getWeeklyAttendance,
  recordTodayAttendance,
} from './dailyAttendanceService';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    clear: () => store.clear(),
  };
}

describe('dailyAttendanceService', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
  });

  it('records today once and computes current and longest daily streaks', () => {
    const day1 = new Date(2026, 11, 1); // 2026-12-01
    const first = recordTodayAttendance(day1);
    const second = recordTodayAttendance(day1);
    expect(first).toEqual(['2026-12-01']);
    expect(second).toEqual(['2026-12-01']);

    const stats = computeDailyStreak(
      ['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01'],
      day1
    );
    expect(stats.currentStreak).toBe(2);
    expect(stats.longestStreak).toBe(4);
    expect(stats.totalDays).toBe(6);
  });

  it('builds weekly (Mon-Sun) and monthly attendance summaries', () => {
    const now = new Date(2026, 11, 2); // Wed Dec 2, 2026
    const dates = ['2026-11-30', '2026-12-01', '2026-12-02'];

    const weekly = getWeeklyAttendance(dates, now);
    expect(weekly).toHaveLength(7);
    expect(weekly[0].label).toBe('T2');
    expect(weekly[0].checkedIn).toBe(true); // Nov 30
    expect(weekly[2].isToday).toBe(true); // Dec 2
    expect(weekly[2].checkedIn).toBe(true);
    expect(weekly[6].checkedIn).toBe(false);

    const monthly = getMonthlyAttendance(dates, now);
    expect(monthly.year).toBe(2026);
    expect(monthly.month).toBe(12);
    expect(monthly.totalDaysInMonth).toBe(31);
    expect(monthly.checkedCount).toBe(2); // Dec 1 & Dec 2
  });
});
