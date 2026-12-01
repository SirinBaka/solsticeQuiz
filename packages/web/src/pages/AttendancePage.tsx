import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { DailyAttendanceCard } from '../components/DailyAttendanceCard';

export function AttendancePage() {
  useDocumentTitle('solsticeQuiz - Điểm danh & Chuỗi học tập');

  return (
    <div className="w-full max-w-4xl flex flex-col gap-6 pb-10">
      <header className="pb-4 border-b border-[var(--color-border)]">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] tracking-tight">
          Điểm danh &amp; Chuỗi ngày sử dụng
        </h1>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-1">
          Theo dõi thói quen học tập hằng ngày theo tuần và lịch tháng thực tế.
        </p>
      </header>

      <DailyAttendanceCard defaultShowMonthly />
    </div>
  );
}
