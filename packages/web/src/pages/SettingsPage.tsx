import { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { 
  FilePlus2, 
  List, 
  Users, 
  Bell, 
  Palette, 
  Check, 
  Plus, 
  Trash2, 
  Volume2, 
  AlertTriangle, 
  School, 
  Sun,
  Moon,
  Monitor,
  Copy,
  Type,
  Sparkles,
  Pipette,
  Paintbrush,
  Download,
  Upload
} from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { exportFullBackupJson, restoreFromBackupJson } from '../services/backupService';
import { useTheme } from '../components/theme/ThemeProvider';
import {
  ACCENT_COLORS,
  FONT_FAMILIES,
  FONT_SIZES,
  TEXT_COLOR_THEMES,
  BG_THEMES,
  applyAppearance,
  type AccentColorId,
  type FontFamilyId,
  type FontSizeId,
  type TextColorThemeId,
  type BgThemeId,
} from '../lib/appearanceHelper';

interface ClassItem {
  id: string;
  name: string;
  school: string;
  studentsCount: number;
  code: string;
}

export function SettingsPage() {
  useDocumentTitle('solsticeQuiz - Cài đặt');
  const [activeTab, setActiveTab] = useState('quizzes');
  const { theme, setTheme } = useTheme();

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // 1. Quiz Defaults State
  const [defaultDuration, setDefaultDuration] = useState(45);
  const [defaultAttempts, setDefaultAttempts] = useState('1');
  const [defaultScoreScale, setDefaultScoreScale] = useState('10');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [autoSubmitOnBlur, setAutoSubmitOnBlur] = useState(true);
  const [blurLimit, setBlurLimit] = useState(3);
  const [disableCopyPaste, setDisableCopyPaste] = useState(true);
  const [autoSaveProgress, setAutoSaveProgress] = useState(true);

  // 2. Results Defaults State
  const [showScoreImmediately, setShowScoreImmediately] = useState(true);
  const [allowReview, setAllowReview] = useState(true);
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(true);
  const [showLeaderboard, setShowLeaderboard] = useState(true);
  const [anonymousLeaderboard, setAnonymousLeaderboard] = useState(false);
  const [passingScore, setPassingScore] = useState(5.0);

  // 3. Students & Classes State
  const [classes, setClasses] = useState<ClassItem[]>([
    { id: '1', name: 'Lớp 12A4', school: '', studentsCount: 38, code: '12A4' },
    { id: '2', name: 'Lớp 12 Toán', school: '', studentsCount: 35, code: 'TOAN12' },
    { id: '3', name: 'Kíp 3 - Luyện thi TSA 2026', school: 'Khối dự thi TSA', studentsCount: 52, code: 'TSA2026' }
  ]);
  const [newClassName, setNewClassName] = useState('');
  const [newClassCode, setNewClassCode] = useState('');
  const [showAddClass, setShowAddClass] = useState(false);

  // 4. Notifications State
  const [notifyOnSubmission, setNotifyOnSubmission] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifyZaloGroup, setNotifyZaloGroup] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [ocrWarningNotify, setOcrWarningNotify] = useState(true);

  // 5. Appearance State
  const [accentColor, setAccentColor] = useState<AccentColorId>('blue');
  const [customAccentColor, setCustomAccentColor] = useState('#0068ff');
  const [fontFamily, setFontFamily] = useState<FontFamilyId>('inter');
  const [fontSize, setFontSize] = useState<FontSizeId>('normal');
  const [textColorTheme, setTextColorTheme] = useState<TextColorThemeId>('default');
  const [customTextColor, setCustomTextColor] = useState('#0f172a');
  const [bgTheme, setBgTheme] = useState<BgThemeId>('default');
  const [smoothAnimations, setSmoothAnimations] = useState(true);

  // Load saved settings from localStorage if available
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ltvquiz_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.defaultDuration !== undefined) setDefaultDuration(parsed.defaultDuration);
        if (parsed.defaultAttempts) setDefaultAttempts(parsed.defaultAttempts);
        if (typeof parsed.showLeaderboard === "boolean") setShowLeaderboard(parsed.showLeaderboard);
        if (typeof parsed.anonymousLeaderboard === "boolean") setAnonymousLeaderboard(parsed.anonymousLeaderboard);
        if (parsed.accentColor) {
          if (parsed.accentColor === 'custom' || parsed.accentColor in ACCENT_COLORS) {
            setAccentColor(parsed.accentColor);
          }
        }
        if (parsed.customAccentColor) setCustomAccentColor(parsed.customAccentColor);
        if (parsed.fontFamily && parsed.fontFamily in FONT_FAMILIES) setFontFamily(parsed.fontFamily);
        if (parsed.fontSize && parsed.fontSize in FONT_SIZES) setFontSize(parsed.fontSize);
        if (parsed.textColorTheme) {
          if (parsed.textColorTheme === 'custom' || parsed.textColorTheme in TEXT_COLOR_THEMES) {
            setTextColorTheme(parsed.textColorTheme);
          }
        }
        if (parsed.customTextColor) setCustomTextColor(parsed.customTextColor);
        if (parsed.bgTheme && parsed.bgTheme in BG_THEMES) setBgTheme(parsed.bgTheme);
        if (parsed.smoothAnimations !== undefined) setSmoothAnimations(Boolean(parsed.smoothAnimations));
      }
    } catch {
      // Ignore parse errors
    }
  }, []);

  const handleSaveSettings = (sectionName: string) => {
    try {
      const settingsToSave = {
        defaultDuration,
        defaultAttempts,
        defaultScoreScale,
        shuffleQuestions,
        shuffleOptions,
        autoSubmitOnBlur,
        blurLimit,
        disableCopyPaste,
        showScoreImmediately,
        allowReview,
        showCorrectAnswers,
        showLeaderboard,
        anonymousLeaderboard,
        passingScore,
        notifyOnSubmission,
        soundEnabled,
        notifyZaloGroup,
        weeklyDigest,
        accentColor,
        customAccentColor,
        fontFamily,
        fontSize,
        textColorTheme,
        customTextColor,
        bgTheme,
        smoothAnimations
      };
      localStorage.setItem('ltvquiz_settings', JSON.stringify(settingsToSave));
      applyAppearance({
        accentColor,
        customAccentColor,
        fontFamily,
        fontSize,
        textColorTheme,
        customTextColor,
        bgTheme,
      });
      showToast(`Đã lưu thành công cài đặt ${sectionName}!`);
    } catch {
      showToast(`Lưu cài đặt ${sectionName} thất bại.`);
    }
  };

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    const code = newClassCode.trim() || `LTV${Math.floor(1000 + Math.random() * 9000)}`;
    const newClass: ClassItem = {
      id: Date.now().toString(),
      name: newClassName.trim(),
      school: '',
      studentsCount: 0,
      code: code.toUpperCase()
    };
    setClasses([...classes, newClass]);
    setNewClassName('');
    setNewClassCode('');
    setShowAddClass(false);
    showToast(`Đã tạo lớp ${newClass.name} với mã ${newClass.code}`);
  };

  const handleDeleteClass = (id: string, name: string) => {
    setClasses(classes.filter(c => c.id !== id));
    showToast(`Đã xóa lớp ${name}`);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast(`Đã sao chép: ${text}`);
  };

  const tabs = [
    { id: 'quizzes', label: 'Bài kiểm tra', icon: <FilePlus2 size={18} /> },
    { id: 'results', label: 'Kết quả', icon: <List size={18} /> },
    { id: 'students', label: 'Học sinh & Lớp học', icon: <Users size={18} /> },
    { id: 'notifications', label: 'Thông báo', icon: <Bell size={18} /> },
    { id: 'appearance', label: 'Giao diện', icon: <Palette size={18} /> },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up pb-12">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[var(--color-surface)] border border-[var(--color-border)] shadow-xl px-4 py-3 rounded-xl text-sm font-medium text-[var(--color-text)] animate-fade-in-up">
          <div className="w-5 h-5 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center shrink-0">
            <Check size={13} />
          </div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="pb-4 border-b border-[var(--color-border)]">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] tracking-tight">Cài đặt & Tùy chọn hệ thống</h1>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">Thiết lập mặc định phòng thi, hiển thị kết quả, quản lý lớp học và giao diện.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Settings Sidebar */}
        <aside className="w-full md:w-56 shrink-0">
          <nav className="flex md:flex-col overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 gap-1 bg-[var(--color-surface)] p-1.5 rounded-xl border border-[var(--color-border)] shadow-2xs custom-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer select-none ${
                  activeTab === tab.id
                    ? 'bg-[var(--color-primary)] text-white font-semibold shadow-2xs'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Settings Content */}
        <div className="flex-1 max-w-3xl space-y-6">

          {/* TAB 1: BÀI KIỂM TRA (DEFAULTS) */}
          {activeTab === 'quizzes' && (
            <div className="space-y-6 animate-fade-in-up" style={{ animationDuration: '200ms' }}>
              <div className="border-b border-[var(--color-border)] pb-3">
                <h2 className="text-lg font-bold text-[var(--color-text)]">Cài đặt mặc định bài kiểm tra</h2>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">Các giá trị này sẽ tự động điền khi bạn tạo đề kiểm tra mới.</p>
              </div>

              <Card className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">Thời gian làm bài mặc định (phút)</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input 
                      type="number" 
                      value={defaultDuration} 
                      onChange={(e) => setDefaultDuration(Number(e.target.value))}
                      className="w-32 h-10 px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-sm text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]" 
                    />
                    {[15, 45, 60, 90, 120].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDefaultDuration(preset)}
                        className={`h-10 px-3 rounded-lg text-xs font-medium border transition-colors ${
                          defaultDuration === preset 
                            ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]'
                            : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background)]'
                        }`}
                      >
                        {preset} phút
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">Số lần làm tối đa</label>
                    <select
                      value={defaultAttempts}
                      onChange={(e) => setDefaultAttempts(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-sm text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
                    >
                      <option value="1">1 lần duy nhất</option>
                      <option value="2">2 lần</option>
                      <option value="3">3 lần</option>
                      <option value="unlimited">Không giới hạn</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">Thang điểm chuẩn</label>
                    <select
                      value={defaultScoreScale}
                      onChange={(e) => setDefaultScoreScale(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-sm text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
                    >
                      <option value="10">Thang 10 điểm (Chuẩn GD&ĐT)</option>
                      <option value="100">Thang 100 điểm</option>
                      <option value="tsa">Thang 100 điểm (Kỳ thi Đánh giá tư duy TSA)</option>
                      <option value="hsa">Thang 150 điểm (Kỳ thi Đánh giá năng lực HSA)</option>
                    </select>
                  </div>
                </div>

                <hr className="border-[var(--color-border)]" />

                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[var(--color-text)]">Quy tắc trộn đề & Giám sát</h3>
                  
                  <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] hover:bg-[var(--color-background)] transition-colors cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-[var(--color-text)]">Tự động xáo trộn câu hỏi</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Mỗi học sinh sẽ nhận được thứ tự câu hỏi khác nhau.</div>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={shuffleQuestions} 
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] hover:bg-[var(--color-background)] transition-colors cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-[var(--color-text)]">Tự động xáo trộn các phương án A/B/C/D</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Vị trí đáp án đúng sẽ thay đổi ngẫu nhiên giữa các thí sinh.</div>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={shuffleOptions} 
                      onChange={(e) => setShuffleOptions(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] hover:bg-[var(--color-background)] transition-colors cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-[var(--color-text)]">Cấm sao chép nội dung & Khóa chuột phải</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Ngăn học sinh sao chép nội dung câu hỏi để tra cứu bên ngoài.</div>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={disableCopyPaste} 
                      onChange={(e) => setDisableCopyPaste(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                    />
                  </label>

                  <div className="p-3 rounded-xl border border-[var(--color-border)] space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="text-sm font-medium text-[var(--color-text)]">Tự động nộp bài khi chuyển tab quá số lần</div>
                        <div className="text-xs text-[var(--color-text-secondary)]">Giám sát khi học sinh rời khỏi giao diện làm bài.</div>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={autoSubmitOnBlur} 
                        onChange={(e) => setAutoSubmitOnBlur(e.target.checked)}
                        className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                      />
                    </label>
                    {autoSubmitOnBlur && (
                      <div className="flex items-center gap-3 pt-2 border-t border-[var(--color-border)]">
                        <span className="text-xs text-[var(--color-text-secondary)]">Số lần cảnh báo trước khi tự động nộp:</span>
                        <input 
                          type="number" 
                          min={1} 
                          max={10} 
                          value={blurLimit}
                          onChange={(e) => setBlurLimit(Number(e.target.value))}
                          className="w-16 h-8 px-2 text-xs rounded border border-[var(--color-border)] bg-[var(--color-background)] text-center font-bold" 
                        />
                        <span className="text-xs text-[var(--color-text-secondary)]">lần</span>
                      </div>
                    )}
                  </div>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] hover:bg-[var(--color-background)] transition-colors cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-[var(--color-text)]">Tự động lưu tiến độ làm bài mỗi 10 giây</div>
                      <div className="text-xs text-[var(--color-text-secondary)]">Hạn chế tối đa rủi ro mất bài khi mất kết nối mạng.</div>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={autoSaveProgress} 
                      onChange={(e) => setAutoSaveProgress(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                    />
                  </label>
                </div>
              </Card>

              {/* Dọn dẹp dữ liệu bài thi */}
              <div className="pt-2">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle size={16} className="text-red-500" />
                  <h3 className="text-sm font-bold text-red-600 dark:text-red-400">Dọn dẹp dữ liệu bài thi</h3>
                </div>
                <Card className="p-4 border-red-200 bg-red-50/40 dark:bg-red-900/10 dark:border-red-900/30 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
                  <div>
                    <h4 className="font-semibold text-red-800 dark:text-red-300 text-xs sm:text-sm">Xóa dữ liệu thi và bài làm nháp</h4>
                    <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-0.5">Đặt lại toàn bộ các bài thi đã tạo về trạng thái trắng.</p>
                  </div>
                  <Button 
                    variant="danger" 
                    className="shrink-0 h-9 text-xs"
                    onClick={() => {
                      if (confirm('Bạn có chắc chắn muốn xóa tất cả bài thi và kết quả không?')) {
                        localStorage.removeItem('ltvquiz_quizzes');
                        localStorage.removeItem('ltvquiz_attempts');
                        showToast('Đã dọn dẹp dữ liệu bài thi.');
                      }
                    }}
                  >
                    Dọn dữ liệu
                  </Button>
                </Card>
              </div>

              <div className="flex justify-end">
                <Button variant="primary" onClick={() => handleSaveSettings('bài kiểm tra')}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}

          {/* TAB 3: KẾT QUẢ & CHẤM THI */}
          {activeTab === 'results' && (
            <div className="space-y-6 animate-fade-in-up" style={{ animationDuration: '200ms' }}>
              <div className="border-b border-[var(--color-border)] pb-3">
                <h2 className="text-lg font-bold text-[var(--color-text)]">Mặc định hiển thị kết quả & Chấm thi</h2>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">Kiểm soát thông tin học sinh được xem sau khi hoàn thành bài nộp.</p>
              </div>

              <Card className="p-6 space-y-4">
                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Hiển thị điểm ngay sau khi nộp</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Học sinh biết ngay số điểm đạt được khi nhấn nút nộp bài.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={showScoreImmediately} 
                    onChange={(e) => setShowScoreImmediately(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Cho phép xem lại toàn bộ bài làm</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Học sinh xem lại các phương án đã chọn trong từng câu hỏi.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={allowReview} 
                    onChange={(e) => setAllowReview(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Hiển thị đáp án đúng và lời giải chi tiết</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Cung cấp hướng dẫn giải bài để học sinh tự ôn tập và rút kinh nghiệm.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={showCorrectAnswers} 
                    onChange={(e) => setShowCorrectAnswers(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                  />
                </label>

                <hr className="border-[var(--color-border)]" />

                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[var(--color-text)]">Bảng xếp hạng & Tiêu chuẩn điểm</h3>
                  
                  <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                    <div>
                      <span className="text-sm font-semibold text-[var(--color-text)]">Bật bảng xếp hạng vinh danh</span>
                      <p className="text-xs text-[var(--color-text-secondary)]">Hiển thị danh sách top điểm cao nhất của bài thi.</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={showLeaderboard} 
                      onChange={(e) => setShowLeaderboard(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                    />
                  </label>

                  <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                    <div>
                      <span className="text-sm font-semibold text-[var(--color-text)]">Chế độ xếp hạng ẩn danh</span>
                      <p className="text-xs text-[var(--color-text-secondary)]">Ẩn họ tên thật của học sinh, chỉ hiện mã dự thi hoặc biệt danh.</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={anonymousLeaderboard} 
                      onChange={(e) => setAnonymousLeaderboard(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" 
                    />
                  </label>

                  <div className="p-3.5 border border-[var(--color-border)] rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-sm font-semibold text-[var(--color-text)]">Điểm đạt tối thiểu (Thang 10)</span>
                      <p className="text-xs text-[var(--color-text-secondary)]">Học sinh đạt từ mức điểm này trở lên sẽ tính là "Đạt".</p>
                    </div>
                    <input 
                      type="number" 
                      step="0.5" 
                      min="1" 
                      max="10" 
                      value={passingScore} 
                      onChange={(e) => setPassingScore(Number(e.target.value))}
                      className="w-20 h-9 px-2 text-center rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-sm font-bold text-[var(--color-primary)]" 
                    />
                  </div>
                </div>
              </Card>

              <div className="flex justify-end">
                <Button variant="primary" onClick={() => handleSaveSettings('kết quả')}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}

          {/* TAB 4: HỌC SINH & LỚP HỌC */}
          {activeTab === 'students' && (
            <div className="space-y-6 animate-fade-in-up" style={{ animationDuration: '200ms' }}>
              <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--color-text)]">Quản lý Lớp học & Học sinh</h2>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">Tổ chức lớp học và phân phối mã làm bài cho từng nhóm học sinh.</p>
                </div>
                <Button variant="primary" className="h-9 px-3.5 text-xs flex items-center gap-1.5" onClick={() => setShowAddClass(!showAddClass)}>
                  <Plus size={15} /> Thêm lớp mới
                </Button>
              </div>

              {/* Form thêm lớp mới */}
              {showAddClass && (
                <Card className="p-5 border-[var(--color-primary)]/40 bg-[var(--color-primary)]/5 animate-fade-in-up">
                  <h3 className="text-sm font-bold text-[var(--color-text)] mb-3">Tạo lớp học mới</h3>
                  <form onSubmit={handleAddClass} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">Tên lớp học</label>
                      <input 
                        type="text" 
                        placeholder="Ví dụ: Lớp 12A4 Ôn tập" 
                        value={newClassName}
                        onChange={(e) => setNewClassName(e.target.value)}
                        required
                        className="w-full h-9 px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-sm" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">Mã lớp (Tùy chọn)</label>
                      <input 
                        type="text" 
                        placeholder="VD: LTV12" 
                        value={newClassCode}
                        onChange={(e) => setNewClassCode(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-sm uppercase" 
                      />
                    </div>
                    <div className="sm:col-span-3 flex justify-end gap-2 pt-2">
                      <Button variant="secondary" type="button" className="h-8 px-3 text-xs" onClick={() => setShowAddClass(false)}>
                        Hủy
                      </Button>
                      <Button variant="primary" type="submit" className="h-8 px-4 text-xs">
                        Xác nhận tạo lớp
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              {/* Danh sách lớp */}
              <div className="space-y-3">
                {classes.map((cls) => (
                  <Card key={cls.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-[var(--color-primary)]/40 transition-colors">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-bold text-base shrink-0">
                        <School size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-[var(--color-text)] text-sm">{cls.name}</h4>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--color-background)] border border-[var(--color-border)] text-[var(--color-text-secondary)]">
                            Mã: {cls.code}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{cls.school ? `${cls.school} • ` : ''}{cls.studentsCount} học sinh</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <Button 
                        variant="secondary" 
                        className="h-8 px-2.5 text-xs flex items-center gap-1"
                        onClick={() => copyToClipboard(cls.code)}
                        title="Sao chép mã lớp"
                      >
                        <Copy size={13} /> Sao chép mã
                      </Button>
                      <Button 
                        variant="secondary" 
                        className="h-8 px-2.5 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                        onClick={() => handleDeleteClass(cls.id, cls.name)}
                        title="Xóa lớp"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>

              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-bold text-[var(--color-text)]">Quyền tham gia của học sinh</h3>
                <label className="flex items-center justify-between p-3 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)]">
                  <div>
                    <span className="text-sm font-medium text-[var(--color-text)]">Cho phép học sinh tự ghi danh bằng mã lớp</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Học sinh nhập mã lớp để tự động được thêm vào danh sách.</p>
                  </div>
                  <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-[var(--color-primary)]" />
                </label>
                <label className="flex items-center justify-between p-3 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)]">
                  <div>
                    <span className="text-sm font-medium text-[var(--color-text)]">Yêu cầu xác nhận phê duyệt thành viên mới</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Giáo viên cần duyệt trước khi học sinh có thể tham gia làm bài.</p>
                  </div>
                  <input type="checkbox" className="w-4 h-4 rounded text-[var(--color-primary)]" />
                </label>
              </Card>
            </div>
          )}

          {/* TAB 5: THÔNG BÁO */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 animate-fade-in-up" style={{ animationDuration: '200ms' }}>
              <div className="border-b border-[var(--color-border)] pb-3">
                <h2 className="text-lg font-bold text-[var(--color-text)]">Cài đặt thông báo & Cảnh báo</h2>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">Tùy chỉnh các kênh và thời điểm bạn muốn nhận tin báo từ solsticeQuiz.</p>
              </div>

              <Card className="p-6 space-y-4">
                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Thông báo khi có học sinh nộp bài mới</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Hiển thị thông báo tức thời ngay trên giao diện giáo viên.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={notifyOnSubmission} 
                    onChange={(e) => setNotifyOnSubmission(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] cursor-pointer" 
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                      <Volume2 size={16} />
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[var(--color-text)]">Phát âm thanh thông báo</span>
                      <p className="text-xs text-[var(--color-text-secondary)]">Phát chuông nhẹ nhàng khi có học sinh nộp bài kiểm tra.</p>
                    </div>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={soundEnabled} 
                    onChange={(e) => setSoundEnabled(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] cursor-pointer" 
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Gửi kết quả đồng bộ qua Zalo</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Gửi thông báo tổng hợp lên nhóm Zalo lớp học solsticeQuiz.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={notifyZaloGroup} 
                    onChange={(e) => setNotifyZaloGroup(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] cursor-pointer" 
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Báo cáo tổng hợp hàng tuần qua Email</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Nhận email thống kê số lượt làm bài và phổ điểm các kỳ thi mỗi thứ Hai.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={weeklyDigest} 
                    onChange={(e) => setWeeklyDigest(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] cursor-pointer" 
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Cảnh báo lỗi tài liệu OCR</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Thông báo khi tài liệu PDF hoặc hình ảnh có câu hỏi nhận diện chưa trọn vẹn.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={ocrWarningNotify} 
                    onChange={(e) => setOcrWarningNotify(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] cursor-pointer" 
                  />
                </label>
              </Card>

              <div className="flex justify-end">
                <Button variant="primary" onClick={() => handleSaveSettings('thông báo')}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}

          {/* TAB 6: GIAO DIỆN & TRẢI NGHIỆM */}
          {activeTab === 'appearance' && (
            <div className="space-y-6 animate-fade-in-up" style={{ animationDuration: '200ms' }}>
              <div className="border-b border-[var(--color-border)] pb-3">
                <h2 className="text-lg font-bold text-[var(--color-text)]">Tùy biến giao diện & Hiển thị</h2>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">Cá nhân hóa giao diện làm việc theo sở thích của bạn.</p>
              </div>

              <Card className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-3">Chủ đề giao diện (Theme)</label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setTheme('light')}
                      className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-center transition-all ${
                        theme === 'light'
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-bold shadow-sm'
                          : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background)]'
                      }`}
                    >
                      <Sun size={20} />
                      <span className="text-xs">Sáng (Light)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme('dark')}
                      className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-center transition-all ${
                        theme === 'dark'
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-bold shadow-sm'
                          : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background)]'
                      }`}
                    >
                      <Moon size={20} />
                      <span className="text-xs">Tối (Dark)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme('system')}
                      className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-center transition-all ${
                        theme === 'system'
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-bold shadow-sm'
                          : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background)]'
                      }`}
                    >
                      <Monitor size={20} />
                      <span className="text-xs">Theo hệ thống</span>
                    </button>
                  </div>
                </div>

                <hr className="border-[var(--color-border)]" />

                {/* Màu sắc chủ đạo (Accent Color) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-[var(--color-text)] flex items-center gap-1.5">
                      <Palette size={16} className="text-[var(--color-primary)]" />
                      <span>Màu sắc chủ đạo ứng dụng (Accent Color)</span>
                    </label>
                    <span className="text-xs text-[var(--color-text-secondary)] font-medium">
                      Đang chọn: <strong className="text-[var(--color-text)]">
                        {accentColor === 'custom' ? `Tùy chỉnh (${customAccentColor})` : ACCENT_COLORS[accentColor]?.name}
                      </strong>
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] mb-3">
                    Áp dụng cho các nút bấm chính, nhãn nổi bật, thanh tiến trình và đường viền tương tác.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {Object.values(ACCENT_COLORS).map((color) => {
                      const isSelected = accentColor === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => {
                            setAccentColor(color.id);
                            applyAppearance({
                              accentColor: color.id,
                              customAccentColor,
                              fontFamily,
                              fontSize,
                              textColorTheme,
                              customTextColor,
                              bgTheme,
                            });
                            showToast(`Đã áp dụng màu chủ đạo: ${color.name}`);
                          }}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text)] font-bold shadow-xs'
                              : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background)] hover:text-[var(--color-text)]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 shadow-2xs border border-white/20"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span className="truncate">{color.name}</span>
                          {isSelected && <Check size={14} className="ml-auto text-[var(--color-primary)] shrink-0" />}
                        </button>
                      );
                    })}

                    {/* Custom Color Button */}
                    <div
                      className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${
                        accentColor === 'custom'
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                          : 'border-[var(--color-border)] hover:bg-[var(--color-background)]'
                      }`}
                    >
                      <input
                        type="color"
                        id="customAccentPicker"
                        value={customAccentColor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomAccentColor(val);
                          setAccentColor('custom');
                          applyAppearance({
                            accentColor: 'custom',
                            customAccentColor: val,
                            fontFamily,
                            fontSize,
                            textColorTheme,
                            customTextColor,
                            bgTheme,
                          });
                        }}
                        className="w-6 h-6 rounded-lg cursor-pointer border-0 bg-transparent shrink-0 p-0"
                        title="Chọn màu chủ đạo tự do"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setAccentColor('custom');
                          applyAppearance({
                            accentColor: 'custom',
                            customAccentColor,
                            fontFamily,
                            fontSize,
                            textColorTheme,
                            customTextColor,
                            bgTheme,
                          });
                          showToast(`Đã chọn màu chủ đạo tự do: ${customAccentColor}`);
                        }}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="text-xs font-semibold truncate text-[var(--color-text)]">Tự chọn Hex</div>
                        <div className="text-[10px] text-[var(--color-text-muted)] font-mono">{customAccentColor}</div>
                      </button>
                      {accentColor === 'custom' && <Check size={14} className="text-[var(--color-primary)] shrink-0" />}
                    </div>
                  </div>
                </div>

                <hr className="border-[var(--color-border)]" />

                {/* Màu chữ ứng dụng & Đề thi (Text Color) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-[var(--color-text)] flex items-center gap-1.5">
                      <Paintbrush size={16} className="text-[var(--color-primary)]" />
                      <span>Màu chữ & Độ tương phản (Text Color)</span>
                    </label>
                    <span className="text-xs text-[var(--color-text-secondary)] font-medium">
                      Đang chọn: <strong className="text-[var(--color-text)]">
                        {textColorTheme === 'custom' ? `Màu chữ tự chọn (${customTextColor})` : TEXT_COLOR_THEMES[textColorTheme]?.name}
                      </strong>
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] mb-3">
                    Tùy chỉnh sắc thái màu chữ hiển thị giúp chống mỏi mắt hoặc tăng độ tương phản khi đọc đề thi.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {Object.values(TEXT_COLOR_THEMES).map((item) => {
                      const isSelected = textColorTheme === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setTextColorTheme(item.id);
                            applyAppearance({
                              accentColor,
                              customAccentColor,
                              fontFamily,
                              fontSize,
                              textColorTheme: item.id,
                              customTextColor,
                              bgTheme,
                            });
                            showToast(`Đã áp dụng tông màu chữ: ${item.name}`);
                          }}
                          className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                              : 'border-[var(--color-border)] hover:bg-[var(--color-background)]'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-1">
                            <span className={`text-xs font-semibold ${isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'}`}>
                              {item.name}
                            </span>
                            {isSelected && <Check size={14} className="text-[var(--color-primary)] shrink-0" />}
                          </div>
                          <span className="text-[11px] text-[var(--color-text-secondary)]">
                            {item.desc}
                          </span>
                        </button>
                      );
                    })}

                    {/* Custom Text Color Picker Card */}
                    <div
                      className={`flex items-center gap-2.5 p-3 rounded-xl border transition-all ${
                        textColorTheme === 'custom'
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                          : 'border-[var(--color-border)] hover:bg-[var(--color-background)]'
                      }`}
                    >
                      <input
                        type="color"
                        value={customTextColor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomTextColor(val);
                          setTextColorTheme('custom');
                          applyAppearance({
                            accentColor,
                            customAccentColor,
                            fontFamily,
                            fontSize,
                            textColorTheme: 'custom',
                            customTextColor: val,
                            bgTheme,
                          });
                        }}
                        className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent shrink-0 p-0"
                        title="Chọn màu chữ tùy chỉnh"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setTextColorTheme('custom');
                          applyAppearance({
                            accentColor,
                            customAccentColor,
                            fontFamily,
                            fontSize,
                            textColorTheme: 'custom',
                            customTextColor,
                            bgTheme,
                          });
                          showToast(`Đã chọn màu chữ tự do: ${customTextColor}`);
                        }}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="text-xs font-semibold text-[var(--color-text)] truncate">Màu chữ tùy chọn</div>
                        <div className="text-[10px] text-[var(--color-text-muted)] font-mono">{customTextColor}</div>
                      </button>
                      {textColorTheme === 'custom' && <Check size={14} className="text-[var(--color-primary)] shrink-0" />}
                    </div>
                  </div>
                </div>

                <hr className="border-[var(--color-border)]" />

                {/* Tông màu nền ứng dụng (App Background Style) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-[var(--color-text)] flex items-center gap-1.5">
                      <Pipette size={16} className="text-[var(--color-primary)]" />
                      <span>Phong cách nền giao diện (Background Style)</span>
                    </label>
                    <span className="text-xs text-[var(--color-text-secondary)] font-medium">
                      Đang chọn: <strong className="text-[var(--color-text)]">{BG_THEMES[bgTheme]?.name}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {Object.values(BG_THEMES).map((bg) => {
                      const isSelected = bgTheme === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => {
                            setBgTheme(bg.id);
                            applyAppearance({
                              accentColor,
                              customAccentColor,
                              fontFamily,
                              fontSize,
                              textColorTheme,
                              customTextColor,
                              bgTheme: bg.id,
                            });
                            showToast(`Đã đổi phong cách nền: ${bg.name}`);
                          }}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                              : 'border-[var(--color-border)] hover:bg-[var(--color-background)]'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-1">
                            <span className={`text-xs font-semibold ${isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'}`}>
                              {bg.name}
                            </span>
                            {isSelected && <Check size={14} className="text-[var(--color-primary)] shrink-0" />}
                          </div>
                          <span className="text-[11px] text-[var(--color-text-secondary)]">
                            {bg.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <hr className="border-[var(--color-border)]" />

                {/* Phông chữ hiển thị (Font Family) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-[var(--color-text)] flex items-center gap-1.5">
                      <Type size={16} className="text-[var(--color-primary)]" />
                      <span>Phông chữ hệ thống (Font Family)</span>
                    </label>
                    <span className="text-xs text-[var(--color-text-secondary)] font-medium">
                      Đang chọn: <strong className="text-[var(--color-text)]">{FONT_FAMILIES[fontFamily]?.name}</strong>
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] mb-3">
                    Thay đổi kiểu chữ toàn bộ ứng dụng và nội dung câu hỏi đề thi để tối ưu độ dễ đọc.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Object.values(FONT_FAMILIES).map((font) => {
                      const isSelected = fontFamily === font.id;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => {
                            setFontFamily(font.id);
                            applyAppearance({
                              accentColor,
                              customAccentColor,
                              fontFamily: font.id,
                              fontSize,
                              textColorTheme,
                              customTextColor,
                              bgTheme,
                            });
                            showToast(`Đã áp dụng phông chữ: ${font.name}`);
                          }}
                          className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                              : 'border-[var(--color-border)] hover:bg-[var(--color-background)]'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-1">
                            <span
                              className={`text-sm ${isSelected ? 'font-bold text-[var(--color-primary)]' : 'font-semibold text-[var(--color-text)]'}`}
                              style={{ fontFamily: font.fontFamily }}
                            >
                              {font.name}
                            </span>
                            {isSelected && <Check size={14} className="text-[var(--color-primary)]" />}
                          </div>
                          <span className="text-[11px] text-[var(--color-text-secondary)] leading-snug">
                            {font.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <hr className="border-[var(--color-border)]" />

                {/* Kích thước cỡ chữ */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-[var(--color-text)]">
                      Kích thước cỡ chữ nội dung đề thi
                    </label>
                    <span className="text-xs text-[var(--color-text-secondary)] font-medium">
                      Đang chọn: <strong className="text-[var(--color-text)]">{FONT_SIZES[fontSize]?.label}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {Object.values(FONT_SIZES).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setFontSize(item.id);
                          applyAppearance({
                            accentColor,
                            customAccentColor,
                            fontFamily,
                            fontSize: item.id,
                            textColorTheme,
                            customTextColor,
                            bgTheme,
                          });
                          showToast(`Đã chọn kích thước chữ: ${item.label}`);
                        }}
                        className={`py-2.5 px-3 rounded-lg border text-xs text-center transition-all cursor-pointer ${
                          fontSize === item.id
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-bold shadow-2xs'
                            : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background)]'
                        }`}
                      >
                        <div className="font-semibold">{item.label}</div>
                        <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">{item.size}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Preview Box */}
                <div className="p-4 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-surface)] shadow-xs space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold text-[var(--color-primary)] flex items-center gap-1.5 uppercase tracking-wider">
                      <Sparkles size={14} /> Xem trước giao diện thực tế
                    </span>
                    <span className="text-[11px] text-[var(--color-text-secondary)] font-mono">
                      {accentColor === 'custom' ? `Màu ${customAccentColor}` : ACCENT_COLORS[accentColor]?.name} • {FONT_FAMILIES[fontFamily]?.name} • {textColorTheme === 'custom' ? `Chữ ${customTextColor}` : TEXT_COLOR_THEMES[textColorTheme]?.name}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-[var(--color-text)]">
                      Câu 1: Hàm số f(x) liên tục và có đạo hàm trên đoạn [0; 10]
                    </h4>
                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                      "solsticeQuiz — Nền tảng khảo sát, ôn luyện và kiểm tra trực tuyến chất lượng cao với khả năng cá nhân hóa màu sắc, phông chữ và độ tương phản tối ưu."
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--color-border-subtle)]">
                    <Button variant="primary" size="sm" className="pointer-events-none">
                      Nút chọn đáp án
                    </Button>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--color-primary)]/15 text-[var(--color-primary)] border border-[var(--color-primary)]/30">
                      Thẻ phân loại
                    </span>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      Cỡ chữ: <strong className="text-[var(--color-text)]">{FONT_SIZES[fontSize]?.size}</strong>
                    </span>
                  </div>
                </div>

                <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-[var(--color-text)]">Hiệu ứng chuyển cảnh động (Micro-animations)</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">Bật hoạt ảnh lướt trang mượt mà khi thao tác.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={smoothAnimations} 
                    onChange={(e) => setSmoothAnimations(e.target.checked)}
                    className="w-5 h-5 rounded text-[var(--color-primary)] cursor-pointer" 
                  />
                </label>
              </Card>

              <Card className="p-6 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[var(--color-text)]">
                    Sao lưu &amp; Khôi phục toàn bộ dữ liệu (.json)
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Xuất toàn bộ đề thi, lớp học, lịch sử làm bài, sổ tay câu sai và cấu hình ra tệp JSON hoặc khôi phục từ tệp đã sao lưu.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      exportFullBackupJson();
                      showToast('Đã xuất tệp sao lưu JSON!');
                    }}
                    className="flex items-center gap-2"
                  >
                    <Download size={16} />
                    <span>Xuất bản sao lưu (.json)</span>
                  </Button>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-sm font-medium text-[var(--color-text)] cursor-pointer transition-colors">
                    <Upload size={16} />
                    <span>Khôi phục từ tệp (.json)</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          const text = await file.text();
                          const { restoredKeys } = restoreFromBackupJson(text);
                          showToast(`Đã khôi phục ${restoredKeys} mục dữ liệu! Vui lòng tải lại trang nếu cần.`);
                        } catch (err) {
                          showToast(
                            `Lỗi khôi phục: ${err instanceof Error ? err.message : 'Tệp không hợp lệ'}`
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </Card>

              <div className="flex justify-end">
                <Button variant="primary" onClick={() => handleSaveSettings('giao diện')}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
