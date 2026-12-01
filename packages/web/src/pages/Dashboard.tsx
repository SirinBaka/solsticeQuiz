import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getStaggerDelayMs } from "../components/motion/motionHelper";
import {
  FilePlus2,
  FolderKanban,
  ListOrdered,
  FileText,
  GraduationCap,
  BarChart3,
  Settings,
  Home,
  Calendar,
  Shuffle,
  BookX,
  Video,
  Layers,
  Flame,
} from "lucide-react";
import { MistakeStorageService } from "../services/mistakeStorageService";
import {
  computeDailyStreak,
  recordTodayAttendance,
} from "../services/dailyAttendanceService";

interface DashboardTile {
  label: string;
  path: string;
  icon: React.ReactNode;
  iconColorClass: string;
  iconBgClass: string;
  badgeCount?: number;
}

export function Dashboard() {
  useDocumentTitle("solsticeQuiz - Bảng điều khiển phòng thi");
  const navigate = useNavigate();
  const [navigatingPath, setNavigatingPath] = useState<string | null>(null);

  const mistakeStats = useMemo(() => {
    const all = MistakeStorageService.getAll();
    const pending = all.filter((r) => r.status === "pending").length;
    const resolved = all.filter((r) => r.status === "resolved").length;
    const session = MistakeStorageService.getSession();
    return {
      pending,
      resolved,
      hasActiveSession: Boolean(
        session && Array.isArray(session.queueFingerprints) && session.queueFingerprints.length > 0
      ),
    };
  }, []);

  const currentDateString = useMemo(() => {
    return new Date().toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }, []);

  const attendanceStreak = useMemo(() => {
    const dates = recordTodayAttendance();
    return computeDailyStreak(dates).currentStreak;
  }, []);

  const featureTiles: DashboardTile[] = [
    {
      label: "Tạo đề thi",
      path: "/dashboard/create",
      icon: <FilePlus2 size={26} />,
      iconColorClass: "text-blue-600 dark:text-blue-400",
      iconBgClass: "bg-blue-500/10",
    },
    {
      label: "Xáo mã đề",
      path: "/dashboard/shuffle",
      icon: <Shuffle size={26} />,
      iconColorClass: "text-rose-600 dark:text-rose-400",
      iconBgClass: "bg-rose-500/10",
    },
    {
      label: "Kho đề",
      path: "/dashboard/library",
      icon: <FolderKanban size={26} />,
      iconColorClass: "text-amber-600 dark:text-amber-400",
      iconBgClass: "bg-amber-500/10",
    },
    {
      label: "Quản lý bài thi",
      path: "/dashboard/quizzes",
      icon: <ListOrdered size={26} />,
      iconColorClass: "text-indigo-600 dark:text-indigo-400",
      iconBgClass: "bg-indigo-500/10",
    },
    {
      label: "Meet",
      path: "/meet",
      icon: <Video size={26} />,
      iconColorClass: "text-blue-600 dark:text-blue-400",
      iconBgClass: "bg-blue-500/10",
    },
    {
      label: "Tài liệu",
      path: "/dashboard/documents",
      icon: <FileText size={26} />,
      iconColorClass: "text-sky-600 dark:text-sky-400",
      iconBgClass: "bg-sky-500/10",
    },
    {
      label: "Kết quả thí sinh",
      path: "/dashboard/results",
      icon: <GraduationCap size={26} />,
      iconColorClass: "text-emerald-600 dark:text-emerald-400",
      iconBgClass: "bg-emerald-500/10",
    },
    {
      label: "Sổ tay câu sai",
      path: "/dashboard/mistakes",
      icon: <BookX size={26} />,
      iconColorClass: "text-orange-600 dark:text-orange-400",
      iconBgClass: "bg-orange-500/10",
      badgeCount: mistakeStats.pending > 0 ? mistakeStats.pending : undefined,
    },
    {
      label: "Flashcard",
      path: "/dashboard/flashcards",
      icon: <Layers size={26} />,
      iconColorClass: "text-cyan-600 dark:text-cyan-400",
      iconBgClass: "bg-cyan-500/10",
    },
    {
      label: "Điểm danh",
      path: "/dashboard/attendance",
      icon: <Flame size={26} />,
      iconColorClass: "text-amber-600 dark:text-amber-400",
      iconBgClass: "bg-amber-500/10",
      badgeCount: attendanceStreak > 0 ? attendanceStreak : undefined,
    },
    {
      label: "Thống kê số liệu",
      path: "/dashboard/statistics",
      icon: <BarChart3 size={26} />,
      iconColorClass: "text-purple-600 dark:text-purple-400",
      iconBgClass: "bg-purple-500/10",
    },
    {
      label: "Cài đặt",
      path: "/dashboard/settings",
      icon: <Settings size={26} />,
      iconColorClass: "text-zinc-600 dark:text-zinc-300",
      iconBgClass: "bg-zinc-500/10",
    },
    {
      label: "Trang chủ",
      path: "/",
      icon: <Home size={26} />,
      iconColorClass: "text-teal-600 dark:text-teal-400",
      iconBgClass: "bg-teal-500/10",
    },
  ];

  return (
    <div className="w-full flex flex-col gap-5 sm:gap-6 pb-10">
      {/* Top Bar */}
      <div className="pb-4 border-b border-[var(--color-border)] motion-surface">
        <h1 className="text-xl sm:text-2xl font-black text-[var(--color-text)] tracking-tight">
          Bảng điều khiển phòng thi
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)] mt-1 font-medium capitalize">
          <Calendar size={13} aria-hidden="true" className="opacity-70 shrink-0" />
          <span>{currentDateString}</span>
          <span aria-hidden="true">•</span>
          <span>Hệ thống luyện thi & Quản lý bài kiểm tra solsticeQuiz</span>
        </div>
      </div>

      {/* Responsive Android 2-col -> Desktop Square Feature Tiles */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 sm:gap-4">
        {featureTiles.map((tile, index) => {
          const isNavigating = navigatingPath === tile.path;
          return (
            <button
              key={tile.path}
              type="button"
              disabled={navigatingPath !== null}
              onClick={() => {
                setNavigatingPath(tile.path);
                navigate(tile.path);
              }}
              style={{ animationDelay: `${getStaggerDelayMs(index, 48, 420)}ms` }}
              className="relative group motion-spring-card motion-lift motion-press touch-manipulation w-full sm:w-[140px] h-[122px] sm:h-[140px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-primary)]/40 shadow-2xs hover:shadow-md flex flex-col items-center justify-center gap-2.5 sm:gap-3 p-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] disabled:opacity-80"
            >
              {typeof tile.badgeCount === "number" && (
                <span className="absolute top-2.5 right-2.5 min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {tile.badgeCount}
                </span>
              )}
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transform-gpu transition-transform duration-[200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 ${tile.iconBgClass} ${tile.iconColorClass}`}
              >
                {isNavigating ? (
                  <span
                    aria-hidden="true"
                    className="motion-spinner size-5 rounded-full border-2 border-current/25 border-t-current"
                  />
                ) : (
                  tile.icon
                )}
              </div>
              <span className="text-xs sm:text-[13px] font-semibold text-[var(--color-text)] text-center leading-snug line-clamp-2">
                {isNavigating ? "Đang mở..." : tile.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
