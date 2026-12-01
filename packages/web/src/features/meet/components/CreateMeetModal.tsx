import React, { useEffect, useState } from 'react';
import type { MeetAccessType, MeetMode, MeetRoom, Quiz } from '@ltvquiz/shared';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Video,
  BookOpen,
  GraduationCap,
  X,
} from 'lucide-react';
import { Button } from '../../../components/Button';
import { OnOffSwitch } from '../../../components/OnOffSwitch';
import { StorageService } from '../../../services/storageService';
import { meetClient } from '../services/meetClient';
import { meetStorage } from '../services/meetStorage';

interface CreateMeetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (room: MeetRoom) => void;
}

export const CreateMeetModal: React.FC<CreateMeetModalProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('Giảng bài / Ôn tập');
  const [notes, setNotes] = useState('');
  const [hostName, setHostName] = useState(
    () => meetStorage.getDevicePrefs().displayName || 'Giáo viên'
  );
  const [mode, setMode] = useState<MeetMode>('meeting');
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [accessType, setAccessType] = useState<MeetAccessType>('link');
  const [password, setPassword] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(50);
  const [maxDurationMinutes, setMaxDurationMinutes] = useState(90);
  const [muteOnJoin, setMuteOnJoin] = useState(true);
  const [allowChat, setAllowChat] = useState(true);
  const [allowScreenShare, setAllowScreenShare] = useState(true);
  const [allowRaiseHand, setAllowRaiseHand] = useState(true);
  const [allowWhiteboard, setAllowWhiteboard] = useState(true);
  const [whiteboardCollaborative, setWhiteboardCollaborative] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const loaded = StorageService.getQuizzes().filter((q) => q.questions.length > 0);
    setQuizzes(loaded);
    if (loaded[0] && !selectedQuizId) {
      setSelectedQuizId(loaded[0].id);
    }
    setErrorMsg(null);
  }, [isOpen, selectedQuizId]);

  if (!isOpen) return null;

  const selectedQuiz = quizzes.find((q) => q.id === selectedQuizId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErrorMsg('Vui lòng nhập tên phòng (tối thiểu 2 ký tự).');
      return;
    }
    if (!purpose.trim()) {
      setErrorMsg('Vui lòng chọn hoặc nhập mục đích của phòng.');
      return;
    }
    if (mode === 'exam' && !selectedQuiz) {
      setErrorMsg('Chế độ Phòng thi yêu cầu chọn một bộ đề có câu hỏi.');
      return;
    }
    if (accessType === 'password' && password.trim().length < 3) {
      setErrorMsg('Mật khẩu phòng phải có ít nhất 3 ký tự.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await meetClient.createRoom({
        name: name.trim(),
        purpose: purpose.trim(),
        notes: notes.trim() || undefined,
        hostName: hostName.trim() || 'Giáo viên',
        mode,
        maxParticipants,
        accessType,
        password: accessType === 'password' ? password.trim() : undefined,
        settings: {
          allowChat,
          allowScreenShare,
          allowRaiseHand,
          allowWhiteboard,
          whiteboardCollaborative,
          waitingRoom: accessType === 'approval',
          maxDurationMinutes,
          muteOnJoin,
        },
        exam:
          (mode === 'study' || mode === 'exam') && selectedQuiz
            ? {
                title: selectedQuiz.title,
                description: selectedQuiz.description,
                questions: selectedQuiz.questions,
              }
            : undefined,
      });

      meetStorage.saveDevicePrefs({ displayName: res.participant.displayName });
      meetStorage.saveSession({
        roomId: res.room.id,
        code: res.room.code,
        participantId: res.participant.id,
        role: res.participant.role,
        displayName: res.participant.displayName,
        sessionToken: res.sessionToken,
      });
      meetStorage.addHistory({
        code: res.room.code,
        name: res.room.name,
        mode: res.room.mode,
        role: res.participant.role,
        joinedAt: new Date().toISOString(),
      });

      onCreated(res.room);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo phòng Meet.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-meet-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden animate-stage-enter"
      >
        <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
          <div>
            <h2
              id="create-meet-title"
              className="text-base sm:text-lg font-bold text-[var(--color-text)]"
            >
              Tạo phòng Meet
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Chọn chế độ họp, học nhóm hoặc tổ chức thi trực tuyến
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-xl text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Room Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'meeting',
                  title: 'Meeting',
                  desc: 'Họp & gọi video',
                  icon: <Video size={17} />,
                },
                {
                  key: 'study',
                  title: 'Study Room',
                  desc: 'Giảng bài & chữa đề',
                  icon: <BookOpen size={17} />,
                },
                {
                  key: 'exam',
                  title: 'Exam Room',
                  desc: 'Thi trực tuyến',
                  icon: <GraduationCap size={17} />,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 cursor-pointer transition-colors ${
                  mode === item.key
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                    : 'border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                <div className="text-[var(--color-primary-text)]">{item.icon}</div>
                <div className="text-xs font-bold text-[var(--color-text)]">{item.title}</div>
                <div className="text-[11px] text-[var(--color-text-secondary)]">{item.desc}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                Tên phòng <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Ôn tập Toán 12"
                className="w-full h-9 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                Tên của bạn (Host)
              </label>
              <input
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Giáo viên"
                className="w-full h-9 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          {/* Room Purpose */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--color-text-secondary)]">
              Mục đích phòng <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Giảng bài / Ôn tập',
                'Học nhóm',
                'Thi / Kiểm tra',
                'Họp lớp / Trao đổi',
                'Tự học / Tập trung',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPurpose(preset)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                    purpose === preset
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'bg-[var(--color-background)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Nhập mục đích buổi học / họp..."
              className="w-full h-9 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          {/* Capacity & Access Control right in main form */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                Giới hạn số người vào
              </label>
              <div className="flex items-center gap-1.5">
                {[10, 30, 50, 100].map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setMaxParticipants(cap)}
                    className={`px-2 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      maxParticipants === cap
                        ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                        : 'bg-[var(--color-background)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                    }`}
                  >
                    {cap}
                  </button>
                ))}
                <input
                  type="number"
                  min={2}
                  max={100}
                  aria-label="Số người tối đa"
                  value={maxParticipants}
                  onChange={(e) =>
                    setMaxParticipants(Math.max(2, Math.min(100, Number(e.target.value) || 50)))
                  }
                  className="w-16 h-8 px-2 text-xs font-semibold text-center rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                Quyền vào phòng
              </label>
              <select
                aria-label="Quyền vào phòng"
                value={accessType}
                onChange={(e) => setAccessType(e.target.value as MeetAccessType)}
                className="w-full h-8 px-2.5 text-xs font-semibold rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] cursor-pointer"
              >
                <option value="link">Ai có link / mã đều vào</option>
                <option value="password">Yêu cầu mật khẩu</option>
                <option value="approval">Phòng chờ duyệt từng người</option>
              </select>
            </div>
          </div>

          {accessType === 'password' && (
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                Mật khẩu phòng <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 3 ký tự"
                className="w-full h-9 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]"
              />
            </div>
          )}

          {(mode === 'study' || mode === 'exam') && (
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                Bộ đề sử dụng {mode === 'exam' ? '*' : '(có thể chọn sau trong phòng)'}
              </label>
              {quizzes.length === 0 ? (
                <div className="text-xs text-amber-500 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10">
                  Chưa có bộ đề nào. Bạn vẫn có thể tạo Study Room và chọn đề sau.
                </div>
              ) : (
                <select
                  value={selectedQuizId}
                  onChange={(e) => setSelectedQuizId(e.target.value)}
                  className="w-full h-9 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
                >
                  {mode === 'study' && <option value="">-- Chưa chọn bộ đề --</option>}
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title} ({q.questions.length} câu)
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Progressive Disclosure: Advanced Settings */}
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
          >
            <span>Cài đặt nâng cao & Quyền truy cập</span>
            {showAdvanced ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showAdvanced && (
            <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                    Thời lượng tối đa (phút)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={maxDurationMinutes}
                    onChange={(e) =>
                      setMaxDurationMinutes(Math.max(5, Math.min(300, Number(e.target.value) || 90)))
                    }
                    className="w-full h-9 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                    Lưu ý / Nội quy đầu buổi (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="VD: Chuẩn bị sẵn đề ôn tập..."
                    className="w-full h-9 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
                  />
                </div>
              </div>

              <div className="divide-y divide-[var(--color-border)] pt-1">
                <div className="py-2 flex items-center justify-between text-xs">
                  <span>Tắt mic mặc định khi người mới vào</span>
                  <OnOffSwitch checked={muteOnJoin} onChange={setMuteOnJoin} />
                </div>
                <div className="py-2 flex items-center justify-between text-xs">
                  <span>Cho phép Chat</span>
                  <OnOffSwitch checked={allowChat} onChange={setAllowChat} />
                </div>
                <div className="py-2 flex items-center justify-between text-xs">
                  <span>Cho phép Chia sẻ màn hình</span>
                  <OnOffSwitch checked={allowScreenShare} onChange={setAllowScreenShare} />
                </div>
                <div className="py-2 flex items-center justify-between text-xs">
                  <span>Cho phép Giơ tay</span>
                  <OnOffSwitch checked={allowRaiseHand} onChange={setAllowRaiseHand} />
                </div>
                {mode === 'study' && (
                  <>
                    <div className="py-2 flex items-center justify-between text-xs">
                      <span>Bảng trắng (Whiteboard)</span>
                      <OnOffSwitch checked={allowWhiteboard} onChange={setAllowWhiteboard} />
                    </div>
                    <div className="py-2 flex items-center justify-between text-xs">
                      <span>Cho học sinh cùng vẽ lên bảng</span>
                      <OnOffSwitch
                        checked={whiteboardCollaborative}
                        onChange={setWhiteboardCollaborative}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--color-border)] bg-[var(--color-background)] flex justify-end gap-2">
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : null}
            <span>Tạo phòng ngay</span>
          </Button>
        </div>
      </form>
    </div>
  );
};
