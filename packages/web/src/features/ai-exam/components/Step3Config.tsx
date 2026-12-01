import { useState } from 'react';
import {
  Sparkles,
  Zap,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import type {
  AiGenerationConfig,
  CognitiveLevel,
  GenerationMode,
} from '@ltvquiz/shared';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';

interface Step3ConfigProps {
  initialConfig: AiGenerationConfig;
  onConfigChange: (config: AiGenerationConfig) => void;
  onStartGeneration: () => void;
  onBack: () => void;
}

export function Step3Config({
  initialConfig,
  onConfigChange,
  onStartGeneration,
  onBack,
}: Step3ConfigProps) {
  const [config, setConfig] = useState<AiGenerationConfig>(initialConfig);

  const update = (patch: Partial<AiGenerationConfig>) => {
    const updated = { ...config, ...patch };
    setConfig(updated);
    onConfigChange(updated);
  };

  const handleToggleLevel = (level: CognitiveLevel) => {
    let levels = [...config.cognitiveLevels];
    if (levels.includes(level)) {
      if (levels.length > 1) {
        levels = levels.filter((l) => l !== level);
      }
    } else {
      levels.push(level);
    }
    update({ cognitiveLevels: levels });
  };

  const questionCountOptions = [5, 10, 15, 20, 25, 30];

  const levelsData: { id: CognitiveLevel; title: string; desc: string }[] = [
    {
      id: 'nhan_biet',
      title: 'Nhận biết',
      desc: 'Định nghĩa, tính chất, nhận diện công thức trực tiếp',
    },
    {
      id: 'thong_hieu',
      title: 'Thông hiểu',
      desc: 'Giải thích hiện tượng, so sánh, phân biệt và biến đổi đơn giản',
    },
    {
      id: 'van_dung',
      title: 'Vận dụng',
      desc: 'Áp dụng công thức giải bài toán tình huống 1-2 bước tính',
    },
    {
      id: 'van_dung_cao',
      title: 'Vận dụng cao',
      desc: 'Bài toán tổng hợp nhiều chuyên đề, suy luận logic phức tạp',
    },
  ];

  const modesData: { id: GenerationMode; title: string; desc: string; icon: any }[] = [
    {
      id: 'fast',
      title: 'Tốc độ nhanh (Fast)',
      desc: 'Ưu tiên tốc độ phản hồi cực nhanh với Llama 3.1 8B Instant',
      icon: Zap,
    },
    {
      id: 'balanced',
      title: 'Cân bằng (Balanced)',
      desc: 'Mặc định đề xuất: Cân bằng tối ưu giữa độ chính xác kiến thức và tốc độ',
      icon: Sparkles,
    },
    {
      id: 'quality',
      title: 'Chất lượng cao (Quality)',
      desc: 'Sử dụng Llama 3.3 70B Versatile thẩm định sâu lời giải và bài toán',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title & Question Count Card */}
      <Card className="p-5 sm:p-6 bg-[var(--color-surface)] border border-[var(--color-border)] space-y-5">
        <div>
          <label className="block text-xs font-semibold text-[var(--color-text)] mb-1.5">
            Tiêu đề đề thi
          </label>
          <input
            type="text"
            value={config.examTitle}
            onChange={(e) => update({ examTitle: e.target.value })}
            placeholder="Nhập tên đề kiểm tra..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] font-medium"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold text-[var(--color-text)]">
              Số lượng câu hỏi trắc nghiệm
            </label>
            <span className="text-xs font-bold text-[var(--color-primary)]">
              {config.questionCount} câu
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {questionCountOptions.map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => update({ questionCount: cnt })}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  config.questionCount === cnt
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-xs'
                    : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                }`}
              >
                {cnt} câu
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Cognitive Levels Distribution */}
      <Card className="p-5 sm:p-6 bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-[var(--color-text)]">
            Phân bổ mức độ nhận thức (Ma trận đề thi)
          </h4>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Chọn các cấp độ nhận thức bạn muốn xuất hiện trong đề thi. Hệ thống sẽ tự động cân đối số lượng.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {levelsData.map((lvl) => {
            const isSelected = config.cognitiveLevels.includes(lvl.id);
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => handleToggleLevel(lvl.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                    : 'border-[var(--color-border)] bg-[var(--color-background)] hover:border-[var(--color-border)]/80'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold ${isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'}`}>
                    {lvl.title}
                  </span>
                  <span className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                      : 'border-[var(--color-border)]'
                  }`}>
                    {isSelected ? '✓' : ''}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)] leading-snug">
                  {lvl.desc}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Generation Mode */}
      <Card className="p-5 sm:p-6 bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-[var(--color-text)]">
            Chế độ suy luận AI (Generation Mode)
          </h4>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Lựa chọn mô hình và quy trình kiểm duyệt chất lượng câu hỏi từ hệ thống AI.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {modesData.map((m) => {
            const Icon = m.icon;
            const isSelected = config.generationMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ generationMode: m.id })}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                    : 'border-[var(--color-border)] bg-[var(--color-background)] hover:border-[var(--color-border)]/80'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={16} className={isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'} />
                  <span className={`text-xs font-bold ${isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'}`}>
                    {m.title}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">
                  {m.desc}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Optional toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] bg-[var(--color-surface)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
          <div>
            <span className="text-xs font-semibold text-[var(--color-text)]">Tạo lời giải chi tiết (Explanations)</span>
            <p className="text-[11px] text-[var(--color-text-secondary)]">Kèm lời giải thích vì sao đáp án đúng cho từng câu.</p>
          </div>
          <input
            type="checkbox"
            checked={config.includeExplanations}
            onChange={(e) => update({ includeExplanations: e.target.checked })}
            className="w-4 h-4 rounded text-[var(--color-primary)] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 border border-[var(--color-border)] bg-[var(--color-surface)] rounded-xl cursor-pointer hover:bg-[var(--color-background)] transition-colors">
          <div>
            <span className="text-xs font-semibold text-[var(--color-text)]">Dẫn chứng nguồn gốc (Source Grounding)</span>
            <p className="text-[11px] text-[var(--color-text-secondary)]">Trích dẫn đoạn văn gốc để người học dễ dàng đối chiếu.</p>
          </div>
          <input
            type="checkbox"
            checked={config.includeEvidence}
            onChange={(e) => update({ includeEvidence: e.target.checked })}
            className="w-4 h-4 rounded text-[var(--color-primary)] cursor-pointer"
          />
        </label>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
        <Button variant="secondary" onClick={onBack} className="flex items-center gap-2">
          <ArrowLeft size={16} /> Quay lại
        </Button>

        <Button
          variant="primary"
          onClick={onStartGeneration}
          className="flex items-center gap-2"
        >
          <Sparkles size={16} />
          <span>Bắt đầu sinh đề thi ({config.questionCount} câu)</span>
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
}
