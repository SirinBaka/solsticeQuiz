const DAILY_ATTENDANCE_KEY = 'ltvquiz_daily_attendance_v1';

export interface DailyStreakStats {
  currentStreak: number;
  longestStreak: number;
  totalDays: number;
}

export interface WeeklyAttendanceDay {
  dateKey: string;
  label: string;
  dayNumber: number;
  checkedIn: boolean;
  isToday: boolean;
}

export interface MonthlyAttendanceDay {
  dateKey: string;
  dayNumber: number;
  checkedIn: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface MonthlyAttendanceSummary {
  year: number;
  month: number; // 1-12
  checkedCount: number;
  totalDaysInMonth: number;
  days: MonthlyAttendanceDay[];
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKeyUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function getAttendanceDates(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(DAILY_ATTENDANCE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))
    ).sort();
  } catch {
    return [];
  }
}

export function recordTodayAttendance(now: Date = new Date()): string[] {
  const todayKey = getLocalDateKey(now);
  const existing = getAttendanceDates();
  if (existing.includes(todayKey)) {
    return existing;
  }
  const updated = [...existing, todayKey].sort();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DAILY_ATTENDANCE_KEY, JSON.stringify(updated));
    }
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function computeDailyStreak(
  dates: string[],
  now: Date = new Date()
): DailyStreakStats {
  const uniqueSorted = Array.from(new Set(dates)).sort();
  if (uniqueSorted.length === 0) {
    return { currentStreak: 0, longestStreak: 0, totalDays: 0 };
  }

  const DAY_MS = 24 * 60 * 60 * 1000;
  let longestStreak = 1;
  let run = 1;

  for (let i = 1; i < uniqueSorted.length; i++) {
    const diffDays = Math.round(
      (parseDateKeyUtcMs(uniqueSorted[i]) - parseDateKeyUtcMs(uniqueSorted[i - 1])) / DAY_MS
    );
    if (diffDays === 1) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  const dateSet = new Set(uniqueSorted);
  const todayKey = getLocalDateKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  let currentStreak = 0;
  let cursorKey: string | null = dateSet.has(todayKey)
    ? todayKey
    : dateSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  if (cursorKey) {
    let cursorMs = parseDateKeyUtcMs(cursorKey);
    while (true) {
      const d = new Date(cursorMs);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
        d.getUTCDate()
      ).padStart(2, '0')}`;
      if (!dateSet.has(key)) break;
      currentStreak += 1;
      cursorMs -= DAY_MS;
    }
  }

  return {
    currentStreak,
    longestStreak,
    totalDays: uniqueSorted.length,
  };
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function getWeeklyAttendance(
  dates: string[],
  now: Date = new Date()
): WeeklyAttendanceDay[] {
  const dateSet = new Set(dates);
  const todayKey = getLocalDateKey(now);
  // JS getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat -> offset from Monday
  const jsDay = now.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset);

  return WEEKDAY_LABELS.map((label, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const dateKey = getLocalDateKey(d);
    return {
      dateKey,
      label,
      dayNumber: d.getDate(),
      checkedIn: dateSet.has(dateKey),
      isToday: dateKey === todayKey,
    };
  });
}

export function getMonthlyAttendance(
  dates: string[],
  now: Date = new Date()
): MonthlyAttendanceSummary {
  const dateSet = new Set(dates);
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const totalDaysInMonth = new Date(year, month, 0).getDate();
  const todayKey = getLocalDateKey(now);

  const days: MonthlyAttendanceDay[] = [];
  let checkedCount = 0;

  for (let day = 1; day <= totalDaysInMonth; day++) {
    const d = new Date(year, month - 1, day);
    const dateKey = getLocalDateKey(d);
    const checkedIn = dateSet.has(dateKey);
    if (checkedIn) checkedCount += 1;
    days.push({
      dateKey,
      dayNumber: day,
      checkedIn,
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    });
  }

  return {
    year,
    month,
    checkedCount,
    totalDaysInMonth,
    days,
  };
}
