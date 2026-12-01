import {
  Loader2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { AiGenerationProgressState } from '@ltvquiz/shared';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';

interface Step4GeneratingProps {
  progressState: AiGenerationProgressState;
  onCancel: () => void;
  onRetry: () => void;
}

const THINKING_STATES: Record<string, { gif: string; title: string; desc: string }> = {
  extracting: {
    gif: '/ai_thinking_states/04_kham_pha_tai_lieu.gif',
    title: 'Khám phá tài liệu',
    desc: 'Đang đọc và phân đoạn kiến thức trọng tâm...',
  },
  analyzing: {
    gif: '/ai_thinking_states/03_tham_khao_cau_truc_tai_lieu.gif',
    title: 'Tham khảo cấu trúc tài liệu',
    desc: 'Đang trích xuất các bài học, định nghĩa và chủ đề...',
  },
  blueprint: {
    gif: '/ai_thinking_states/02_tao_cau_truc_de.gif',
    title: 'Tạo cấu trúc đề thi',
    desc: 'Đang phân bổ ma trận câu hỏi và cấp độ nhận thức...',
  },
  generating: {
    gif: '/ai_thinking_states/05_tao_de_thi.gif',
    title: 'Đang tạo câu hỏi đề thi',
    desc: 'AI đang sáng tạo các câu hỏi trắc nghiệm kèm 4 phương án...',
  },
  validating: {
    gif: '/ai_thinking_states/01_thinking.gif',
    title: 'Thẩm định & Kiểm tra chất lượng',
    desc: 'Đang rà soát công thức LaTeX, phương án trùng lặp và dẫn chứng...',
  },
  repairing: {
    gif: '/ai_thinking_states/01_thinking.gif',
    title: 'Tự động sửa lỗi câu hỏi',
    desc: 'Đang khắc phục các lỗi nhỏ để đảm bảo đề thi đạt chuẩn...',
  },
  completed: {
    gif: '/ai_thinking_states/05_tao_de_thi.gif',
    title: 'Hoàn tất tạo đề',
    desc: 'Đã sẵn sàng chuyển sang phần thẩm định và làm bài thi!',
  },
};

export function Step4Generating({
  progressState,
  onCancel,
  onRetry,
}: Step4GeneratingProps) {
  const isFailed = progressState.stage === 'failed';
  const percent = Math.min(100, Math.max(5, progressState.percent || 10));

  const currentState = THINKING_STATES[progressState.stage] || {
    gif: '/ai_thinking_states/01_thinking.gif',
    title: 'AI đang suy nghĩ',
    desc: 'Hệ thống đang xử lý dữ liệu...',
  };

  const stepsList = [
    { label: 'Chuẩn hóa & Phân đoạn tài liệu', active: progressState.stage === 'extracting' || progressState.stage === 'analyzing', done: progressState.percent > 25 },
    { label: 'Xây dựng ma trận đề thi (Blueprint)', active: progressState.stage === 'blueprint', done: progressState.percent > 40 },
    { label: 'Sinh câu hỏi theo từng chủ đề với AI', active: progressState.stage === 'generating', done: progressState.percent > 70 },
    { label: 'Thẩm định chất lượng & Sửa lỗi tự động', active: progressState.stage === 'validating' || progressState.stage === 'repairing', done: progressState.percent >= 95 },
  ];

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-6">
      <Card className="p-8 sm:p-10 bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-6 shadow-sm">
        {isFailed ? (
          <div className="w-20 h-20 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
            <XCircle size={40} />
          </div>
        ) : (
          <div className="w-full max-w-lg aspect-[640/140] mx-auto rounded-xl overflow-hidden border border-[var(--color-border)] bg-[#121212] shadow-xs flex items-center justify-center">
            <img
              src={currentState.gif}
              alt={currentState.title}
              className="w-full h-full object-contain select-none pointer-events-none"
              loading="eager"
            />
          </div>
        )}

        <div className="space-y-1.5">
          {!isFailed && (
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-3 py-1 rounded-full">
              {currentState.title}
            </span>
          )}
          <h3 className="text-lg sm:text-xl font-bold text-[var(--color-text)]">
            {isFailed ? 'Quá trình tạo đề thi gián đoạn' : (progressState.stageLabel || currentState.desc)}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
            {isFailed
              ? (progressState.errorMessage || 'Đã xảy ra sự cố trong quá trình giao tiếp với AI Provider.')
              : currentState.desc}
          </p>
        </div>

        {/* Real Progress Bar */}
        {!isFailed && (
          <div className="space-y-2">
            <div className="w-full h-2.5 rounded-full bg-[var(--color-background)] border border-[var(--color-border-subtle)] overflow-hidden">
              <div
                className="motion-progress-fill h-full rounded-full bg-[var(--color-primary)]"
                style={{ transform: `scaleX(${percent / 100})` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--color-text-muted)]">
              <span>{percent}% hoàn thành</span>
              <span>
                Đã tạo: <strong>{progressState.generatedCount}</strong> / {progressState.totalTarget} câu
              </span>
            </div>
          </div>
        )}

        {/* Steps progression checklist */}
        {!isFailed && (
          <div className="text-left space-y-2.5 pt-4 border-t border-[var(--color-border-subtle)]">
            {stepsList.map((step, idx) => (
              <div key={idx} className="flex items-center gap-3 text-xs">
                {step.done ? (
                  <CheckCircle2 size={16} className="text-green-500 shrink-0" />
                ) : step.active ? (
                  <Loader2 size={16} className="text-[var(--color-primary)] animate-spin shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-[var(--color-border)] shrink-0" />
                )}
                <span className={step.done ? 'text-[var(--color-text)] font-medium' : step.active ? 'text-[var(--color-primary)] font-semibold' : 'text-[var(--color-text-muted)]'}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-center gap-3 pt-2">
          {isFailed ? (
            <Button variant="primary" onClick={onRetry}>
              Thử lại ngay
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={onCancel} className="text-xs">
              Hủy quá trình
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
