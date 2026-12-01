import { useState } from 'react';
import {
  Check,
  CheckSquare,
  Square,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import type { AiDocumentAnalysis } from '@ltvquiz/shared';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';

interface Step2AnalysisProps {
  analysis: AiDocumentAnalysis;
  selectedTopicIds: string[];
  onSelectedTopicsChange: (ids: string[]) => void;
  onAnalysisUpdate: (updated: AiDocumentAnalysis) => void;
  onNext: () => void;
  onBack: () => void;
}

export function Step2Analysis({
  analysis,
  selectedTopicIds,
  onSelectedTopicsChange,
  onAnalysisUpdate,
  onNext,
  onBack,
}: Step2AnalysisProps) {
  const [title, setTitle] = useState(analysis.documentTitle);
  const [subject, setSubject] = useState(analysis.subject);
  const [grade, setGrade] = useState(analysis.gradeLevel || 'Lớp 12');

  const handleToggleTopic = (id: string) => {
    if (selectedTopicIds.includes(id)) {
      onSelectedTopicsChange(selectedTopicIds.filter((tId) => tId !== id));
    } else {
      onSelectedTopicsChange([...selectedTopicIds, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedTopicIds.length === analysis.topics.length) {
      onSelectedTopicsChange([]);
    } else {
      onSelectedTopicsChange(analysis.topics.map((t) => t.id));
    }
  };

  const handleProceed = () => {
    onAnalysisUpdate({
      ...analysis,
      documentTitle: title,
      subject,
      gradeLevel: grade,
    });
    onNext();
  };

  const allSelected = selectedTopicIds.length === analysis.topics.length && analysis.topics.length > 0;

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <Card className="p-5 sm:p-6 bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          <Sparkles size={16} /> Kết quả phân tích kiến thức bằng AI
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
              Tên tài liệu / Chuyên đề
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-xs sm:text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
              Môn học được nhận diện
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-xs sm:text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
              Khối lớp
            </label>
            <input
              type="text"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-xs sm:text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>
        </div>

        {analysis.summary && (
          <div className="p-3.5 rounded-xl bg-[var(--color-background)] border border-[var(--color-border-subtle)]">
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              <strong className="text-[var(--color-text)]">Tóm tắt nội dung: </strong>
              {analysis.summary}
            </p>
          </div>
        )}
      </Card>

      {/* Topics Selection */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-bold text-[var(--color-text)]">
              Lựa chọn chủ đề kiến thức để sinh câu hỏi ({selectedTopicIds.length}/{analysis.topics.length})
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Tích chọn các bài học hoặc nội dung trọng tâm bạn muốn đưa vào ma trận đề thi.
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleSelectAll}
            className="text-xs flex items-center gap-1.5"
          >
            {allSelected ? <CheckSquare size={14} /> : <Square size={14} />}
            <span>{allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {analysis.topics.map((topic) => {
            const isSelected = selectedTopicIds.includes(topic.id);
            return (
              <div
                key={topic.id}
                onClick={() => handleToggleTopic(topic.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                  isSelected
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-xs'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border)]/80 hover:bg-[var(--color-background)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                          : 'border-[var(--color-border)] bg-transparent'
                      }`}>
                        {isSelected && <Check size={12} />}
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-[var(--color-text)] truncate">
                        {topic.name}
                      </h4>
                    </div>

                    {topic.description && (
                      <p className="text-[11px] text-[var(--color-text-secondary)] line-clamp-2 leading-relaxed pl-6">
                        {topic.description}
                      </p>
                    )}
                  </div>

                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 border border-[var(--color-border)] text-[var(--color-text-secondary)] bg-[var(--color-background)]">
                    Độ quan trọng: {topic.importanceScore}/5
                  </span>
                </div>

                {topic.keyConcepts && topic.keyConcepts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3 pl-6 pt-2 border-t border-[var(--color-border-subtle)]">
                    {topic.keyConcepts.map((concept, cIdx) => (
                      <span
                        key={cIdx}
                        className="text-[10px] px-2 py-0.5 rounded bg-[var(--color-background)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]"
                      >
                        {concept}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
        <Button variant="secondary" onClick={onBack} className="flex items-center gap-2">
          <ArrowLeft size={16} /> Quay lại
        </Button>

        <Button
          variant="primary"
          disabled={selectedTopicIds.length === 0}
          onClick={handleProceed}
          className="flex items-center gap-2"
        >
          <span>Cấu hình đề thi</span>
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
}
