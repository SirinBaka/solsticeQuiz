import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  RotateCcw,
  Trash2,
  Plus,
  Play,
  Edit3,
  Bookmark,
  ChevronDown,
  ChevronUp,
  FileText,
  Sparkles,
} from 'lucide-react';
import type { AiQuestionRaw, CognitiveLevel, Question } from '@ltvquiz/shared';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { StorageService } from '../../../services/storageService';
import { convertAiExamToQuiz } from '@ltvquiz/shared';
import { aiExamClient } from '../services/aiExamClient';

interface Step5ReviewProps {
  examTitle: string;
  subject: string;
  gradeLevel?: string;
  documentText: string;
  questions: AiQuestionRaw[];
  modelUsed?: string;
  onUpdateQuestions: (updated: AiQuestionRaw[]) => void;
  onRestart: () => void;
  onLoadIntoWorkspace?: (questions: Question[], title: string) => void;
}

export function Step5Review({
  examTitle,
  subject,
  gradeLevel,
  documentText,
  questions,
  modelUsed,
  onUpdateQuestions,
  onRestart,
  onLoadIntoWorkspace,
}: Step5ReviewProps) {
  const navigate = useNavigate();
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [expandedEvidenceId, setExpandedEvidenceId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleUpdateQuestionText = (index: number, newText: string) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], question: newText };
    onUpdateQuestions(updated);
  };

  const handleUpdateOption = (qIdx: number, optIdx: number, val: string) => {
    const updated = [...questions];
    const newOpts = [...updated[qIdx].options];
    newOpts[optIdx] = val;
    updated[qIdx] = { ...updated[qIdx], options: newOpts };
    onUpdateQuestions(updated);
  };

  const handleSelectCorrect = (qIdx: number, correctIdx: number) => {
    const updated = [...questions];
    updated[qIdx] = { ...updated[qIdx], correctIndex: correctIdx };
    onUpdateQuestions(updated);
  };

  const handleDeleteQuestion = (index: number) => {
    if (questions.length <= 1) {
      showToast('Đề thi phải có ít nhất 1 câu hỏi.');
      return;
    }
    const updated = questions.filter((_, i) => i !== index);
    onUpdateQuestions(updated);
    showToast('Đã xóa câu hỏi.');
  };

  const handleAddQuestion = () => {
    const newQ: AiQuestionRaw = {
      questionId: `ai_q_${questions.length + 1}_${Math.random().toString(36).substr(2, 6)}`,
      question: 'Nhập nội dung câu hỏi mới vào đây...',
      options: ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
      correctIndex: 0,
      explanation: 'Nhập lời giải thích chi tiết...',
      evidence: '',
      sourceChunkIds: [],
      topicId: 'topic_custom',
      cognitiveLevel: 'thong_hieu',
      difficulty: 'medium',
      validationStatus: 'valid',
    };
    onUpdateQuestions([...questions, newQ]);
    showToast('Đã thêm 1 câu hỏi mới.');
  };

  const handleRegenerateQuestion = async (q: AiQuestionRaw, index: number) => {
    setRegeneratingId(q.questionId);
    try {
      const regenerated = await aiExamClient.regenerateQuestion({
        topicName: q.topicId || 'Chủ đề',
        topicId: q.topicId || 'topic_1',
        cognitiveLevel: q.cognitiveLevel,
        difficulty: q.difficulty,
        documentText,
        existingQuestions: questions.map((item) => item.question),
      });

      const updated = [...questions];
      updated[index] = {
        ...regenerated,
        questionId: q.questionId,
      };
      onUpdateQuestions(updated);
      showToast(`Đã tạo lại câu số ${index + 1} thành công.`);
    } catch (err: any) {
      showToast('Không thể tạo lại câu hỏi: ' + err.message);
    } finally {
      setRegeneratingId(null);
    }
  };

  // Convert and save to local storage
  const handleSaveAndAction = (action: 'takeQuiz' | 'editor' | 'workspace' | 'saveOnly') => {
    const quiz = convertAiExamToQuiz({
      title: examTitle || 'Đề thi trắc nghiệm AI',
      description: `Đề thi được tạo tự động bởi AI (${subject || 'Tổng hợp'})`,
      questions,
    });

    StorageService.saveQuiz(quiz);

    if (action === 'workspace' && onLoadIntoWorkspace) {
      onLoadIntoWorkspace(quiz.questions, quiz.title);
    } else if (action === 'takeQuiz') {
      navigate(`/test/${quiz.id}`);
    } else if (action === 'editor') {
      navigate(`/editor/${quiz.id}`);
    } else {
      showToast('Đã lưu đề thi vào Quản lý bài thi thành công!');
    }
  };

  const cognitiveLabels: Record<CognitiveLevel, string> = {
    nhan_biet: 'Nhận biết',
    thong_hieu: 'Thông hiểu',
    van_dung: 'Vận dụng',
    van_dung_cao: 'Vận dụng cao',
  };

  return (
    <div className="space-y-6">
      {/* Toast alert */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[var(--color-surface)] border border-[var(--color-border)] shadow-xl px-4 py-3 rounded-xl text-sm font-medium text-[var(--color-text)] animate-fade-in-up">
          <CheckCircle2 size={16} className="text-green-500 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Summary Card */}
      <Card className="p-5 sm:p-6 bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-primary)] uppercase tracking-wider mb-1">
            <Sparkles size={15} /> Thẩm định & Tinh chỉnh đề thi AI
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--color-text)]">
            {examTitle || 'Đề thi trắc nghiệm AI'}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
            Môn: <strong>{subject || 'Tổng hợp'}</strong> {gradeLevel ? `• ${gradeLevel}` : ''} • Tổng số: <strong>{questions.length} câu</strong> {modelUsed ? `• Model: ${modelUsed}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleSaveAndAction('saveOnly')}
            className="flex items-center gap-1.5"
          >
            <Bookmark size={15} /> Lưu vào kho đề
          </Button>

          {onLoadIntoWorkspace ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleSaveAndAction('workspace')}
              className="flex items-center gap-1.5"
            >
              <Edit3 size={15} /> Chuyển sang Soạn thảo
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleSaveAndAction('editor')}
              className="flex items-center gap-1.5"
            >
              <Edit3 size={15} /> Mở trong Editor
            </Button>
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => handleSaveAndAction('takeQuiz')}
            className="flex items-center gap-1.5"
          >
            <Play size={15} /> Làm bài ngay
          </Button>
        </div>
      </Card>

      {/* Question Cards List */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const isRegenerating = regeneratingId === q.questionId;
          const isEvidenceOpen = expandedEvidenceId === q.questionId;
          const optionLetters = ['A', 'B', 'C', 'D'];

          return (
            <Card
              key={q.questionId || idx}
              className="p-5 sm:p-6 bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4 transition-all"
            >
              {/* Question header */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[var(--color-border-subtle)]">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-[var(--color-primary)]">
                    Câu {idx + 1}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                    {cognitiveLabels[q.cognitiveLevel] || q.cognitiveLevel}
                  </span>
                  {q.difficulty && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--color-background)] border border-[var(--color-border)] text-[var(--color-text-secondary)]">
                      Độ khó: {q.difficulty}
                    </span>
                  )}
                  {q.topicId && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--color-background)] border border-[var(--color-border-subtle)] text-[var(--color-text-muted)] truncate max-w-[200px]">
                      {q.topicId}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRegenerating}
                    onClick={() => handleRegenerateQuestion(q, idx)}
                    className="p-1.5 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    title="Tạo lại riêng câu hỏi này bằng AI"
                  >
                    <RotateCcw size={13} className={isRegenerating ? 'animate-spin' : ''} />
                    <span className="hidden sm:inline">Tạo lại câu này</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(idx)}
                    className="p-1.5 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 text-xs transition-colors cursor-pointer"
                    title="Xóa câu hỏi này"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Question text textarea */}
              <div>
                <textarea
                  rows={2}
                  value={q.question}
                  onChange={(e) => handleUpdateQuestionText(idx, e.target.value)}
                  className="w-full p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-xs sm:text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] font-medium leading-relaxed resize-y"
                  placeholder="Nội dung câu hỏi..."
                />
              </div>

              {/* Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const isCorrect = q.correctIndex === optIdx;
                  return (
                    <div
                      key={optIdx}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all ${
                        isCorrect
                          ? 'border-green-500 bg-green-500/10'
                          : 'border-[var(--color-border)] bg-[var(--color-background)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectCorrect(idx, optIdx)}
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 cursor-pointer ${
                          isCorrect
                            ? 'bg-green-500 text-white shadow-xs'
                            : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]'
                        }`}
                        title={isCorrect ? 'Đáp án đúng' : 'Nhấp để đặt làm đáp án đúng'}
                      >
                        {optionLetters[optIdx]}
                      </button>

                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleUpdateOption(idx, optIdx, e.target.value)}
                        className="flex-1 min-w-0 bg-transparent text-xs text-[var(--color-text)] outline-none font-medium"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Explanation & Source evidence */}
              <div className="pt-2 border-t border-[var(--color-border-subtle)] space-y-2">
                {q.explanation && (
                  <div className="p-3 rounded-xl bg-[var(--color-background)] border border-[var(--color-border-subtle)]">
                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                      <strong className="text-[var(--color-primary)]">Lời giải: </strong>
                      {q.explanation}
                    </p>
                  </div>
                )}

                {q.evidence && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedEvidenceId(isEvidenceOpen ? null : q.questionId)}
                      className="text-[11px] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] flex items-center gap-1.5 cursor-pointer font-medium"
                    >
                      <FileText size={12} />
                      <span>{isEvidenceOpen ? 'Thu gọn dẫn chứng nguồn' : 'Xem dẫn chứng từ tài liệu gốc'}</span>
                      {isEvidenceOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>

                    {isEvidenceOpen && (
                      <div className="mt-1.5 p-3 rounded-xl bg-[var(--color-background)] border border-dashed border-[var(--color-border)] text-[11px] text-[var(--color-text-secondary)] italic leading-relaxed">
                        "{q.evidence}"
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add question manually & bottom navigation */}
      <div className="flex items-center justify-between flex-wrap gap-3 pt-4 border-t border-[var(--color-border)]">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleAddQuestion}
          className="flex items-center gap-1.5"
        >
          <Plus size={15} /> Thêm câu hỏi thủ công
        </Button>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={onRestart}>
            Tạo đề thi khác
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => handleSaveAndAction('takeQuiz')}
            className="flex items-center gap-1.5"
          >
            <Play size={15} /> Làm bài ngay ({questions.length} câu)
          </Button>
        </div>
      </div>
    </div>
  );
}
