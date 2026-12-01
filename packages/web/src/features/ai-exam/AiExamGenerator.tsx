import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Sparkles,
  Play,
  Edit3,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import type {
  AiDocumentAnalysis,
  AiGenerationConfig,
  AiQuestionRaw,
  Question,
} from '@ltvquiz/shared';
import { convertAiExamToQuiz, convertAiQuestionToLtvQuestion } from '@ltvquiz/shared';
import { aiExamClient } from './services/aiExamClient';
import { StorageService } from '../../services/storageService';
import { parseDocument } from '../../services/parserService';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { OnOffSwitch } from '../../components/OnOffSwitch';
import { Step5Review } from './components/Step5Review';

export interface AiExamGeneratorProps {
  onLoadIntoWorkspace?: (questions: Question[], examTitle: string) => void;
  onStartGeneration?: (config: AiGenerationConfig, documentText: string) => void;
  showHeader?: boolean;
}

type GeneratorStage = 'upload' | 'analyzing' | 'configure' | 'generating' | 'completed';

export function AiExamGenerator({
  onLoadIntoWorkspace,
  onStartGeneration,
}: AiExamGeneratorProps) {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<GeneratorStage>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [isPastingText, setIsPastingText] = useState(false);
  const [pastedContent, setPastedContent] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Active GIF for loading / analyzing
  const [activeGif, setActiveGif] = useState<string>('/ai_thinking_states/04_kham_pha_tai_lieu.gif');

  // Document analysis & configuration
  const [analysisResult, setAnalysisResult] = useState<{
    analysis: AiDocumentAnalysis;
    documentText: string;
    documentTitle: string;
  } | null>(null);

  const [questionCount, setQuestionCount] = useState<number>(10);
  const [allowExternalKnowledge, setAllowExternalKnowledge] = useState<boolean>(false);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [includeExplanations, setIncludeExplanations] = useState<boolean>(true);

  // Generated exam data
  const [generatedExam, setGeneratedExam] = useState<{
    quizId: string;
    examTitle: string;
    subject: string;
    questions: AiQuestionRaw[];
    documentText: string;
  } | null>(null);

  const [isReviewOpen, setIsReviewOpen] = useState(false);

  useEffect(() => {
    if (stage !== 'configure') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStage('upload');
        setAnalysisResult(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stage]);

  // File Upload Handler
  const handleFileProcess = async (file: File) => {
    setUploadError(null);
    if (!file) return;

    const allowed = ['.pdf', '.docx', '.txt', '.md'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(ext)) {
      setUploadError(`Định dạng tệp ${ext} chưa được hỗ trợ. Vui lòng tải lên tệp PDF, Word (.docx) hoặc Văn bản (.txt).`);
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setUploadError('Dung lượng tệp vượt quá 25MB. Vui lòng chọn tệp nhỏ hơn.');
      return;
    }

    try {
      setStage('analyzing');
      setActiveGif('/ai_thinking_states/04_kham_pha_tai_lieu.gif');

      let text = '';
      if (ext === '.txt' || ext === '.md') {
        text = await file.text();
      } else {
        const parsed = await parseDocument(file);
        text = parsed.questions
          .map((q) => {
            const qText = q.question.map((b) => b.content).join(' ');
            const opts = q.options.map((o) => `${o.label}. ${o.content.map((b) => b.content).join(' ')}`).join('\n');
            return `${qText}\n${opts}`;
          })
          .join('\n\n');

        if (!text || text.length < 40) {
          text = await file.text().catch(() => '');
        }
      }

      if (!text || text.trim().length < 40) {
        throw new Error('Tài liệu không chứa đủ nội dung văn bản để AI phân tích.');
      }

      setActiveGif('/ai_thinking_states/03_tham_khao_cau_truc_tai_lieu.gif');
      const analysis = await aiExamClient.analyzeDocument(text, file.name);

      setAnalysisResult({
        analysis,
        documentText: text,
        documentTitle: analysis.documentTitle || file.name.replace(/\.[^/.]+$/, ''),
      });

      setStage('configure');
    } catch (err: any) {
      setStage('upload');
      setUploadError(err.message || 'Lỗi khi xử lý tài liệu.');
    }
  };

  // Direct Text Paste Handler
  const handleDirectPasteProcess = async () => {
    const text = pastedContent.trim();
    if (text.length < 40) {
      setUploadError('Nội dung văn bản quá ngắn. Vui lòng dán ít nhất 40 ký tự.');
      return;
    }

    try {
      setStage('analyzing');
      setActiveGif('/ai_thinking_states/03_tham_khao_cau_truc_tai_lieu.gif');

      const analysis = await aiExamClient.analyzeDocument(text, 'Văn bản trực tiếp');
      setAnalysisResult({
        analysis,
        documentText: text,
        documentTitle: analysis.documentTitle || 'Văn bản trực tiếp',
      });

      setStage('configure');
    } catch (err: any) {
      setStage('upload');
      setUploadError(err.message || 'Lỗi khi phân tích nội dung.');
    }
  };

  // Start Generation Process
  const handleStartGenerateExam = async () => {
    if (!analysisResult) return;

    const { analysis, documentText, documentTitle } = analysisResult;
    const config: AiGenerationConfig = {
      examTitle: `Đề kiểm tra: ${documentTitle}`,
      subject: analysis.subject || 'Tổng hợp',
      gradeLevel: analysis.gradeLevel || 'Lớp 12',
      language: 'vi',
      questionCount,
      selectedTopicIds: analysis.topics.map((t) => t.id),
      cognitiveLevels: ['nhan_biet', 'thong_hieu', 'van_dung'],
      generationMode: allowExternalKnowledge ? 'quality' : 'balanced',
      includeExplanations,
      includeEvidence: true,
    };

    if (onStartGeneration) {
      onStartGeneration(config, documentText);
      return;
    }

    setStage('generating');
    setActiveGif('/ai_thinking_states/05_tao_de_thi.gif');

    try {
      const generated = await aiExamClient.generateExam(documentText, config);

      let finalQuestions = generated.questions;
      if (shuffleQuestions) {
        finalQuestions = [...finalQuestions].sort(() => Math.random() - 0.5);
      }

      const quiz = convertAiExamToQuiz({
        ...generated,
        questions: finalQuestions,
      });
      StorageService.saveQuiz(quiz);

      setGeneratedExam({
        quizId: quiz.id,
        examTitle: generated.title || config.examTitle,
        subject: generated.subject,
        questions: finalQuestions,
        documentText,
      });

      setStage('completed');
    } catch (err: any) {
      setStage('configure');
      setUploadError(err.message || 'Lỗi khi tạo đề thi.');
    }
  };

  // =========================================================================
  // 1. STAGE: UPLOAD (APPLE DESIGN STANDARD)
  // =========================================================================
  if (stage === 'upload') {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-4 animate-fade-in-up">
        {uploadError && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs sm:text-sm text-red-400">
            {uploadError}
          </div>
        )}

        {/* Upload Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.[0]) {
              handleFileProcess(e.dataTransfer.files[0]);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`relative p-8 sm:p-12 border-2 border-dashed rounded-3xl text-center cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] select-none ${
            isDragging
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 scale-[1.005]'
              : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface)]/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileProcess(e.target.files[0]);
            }}
          />

          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="w-13 h-13 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center shadow-2xs">
              <UploadCloud size={24} />
            </div>

            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-[var(--color-text)]">
                Tải tài liệu đề thi lên
              </h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                Kéo thả file PDF, DOCX, TXT vào đây hoặc nhấn để duyệt từ máy tính
              </p>
            </div>

            <button
              type="button"
              className="px-5 py-2 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)]/50 transition-colors shadow-2xs cursor-pointer active:scale-[0.96]"
            >
              Chọn tài liệu từ máy tính
            </button>

            <p className="text-[11px] text-[var(--color-text-secondary)] pt-1">
              Hỗ trợ định dạng PDF, Word (.docx), Văn bản (.txt, .md) • Tối đa 25MB
            </p>
          </div>
        </div>

        {/* Text Paste Area */}
        {isPastingText ? (
          <Card className="p-4 sm:p-5 bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3 rounded-3xl animate-fade-in-up">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-1.5">
                <FileText size={14} className="text-[var(--color-primary)]" />
                Dán văn bản trực tiếp
              </span>
              <button
                type="button"
                onClick={() => setIsPastingText(false)}
                className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text)] cursor-pointer"
              >
                Thu gọn
              </button>
            </div>
            <textarea
              rows={6}
              value={pastedContent}
              onChange={(e) => setPastedContent(e.target.value)}
              placeholder="Dán nội dung bài học, sách giáo khoa hoặc tóm tắt lý thuyết vào đây..."
              className="w-full p-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-background)] text-xs sm:text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] leading-relaxed resize-y"
            />
            <div className="flex justify-end">
              <Button
                variant="primary"
                size="sm"
                disabled={pastedContent.trim().length < 40}
                onClick={handleDirectPasteProcess}
              >
                Phân tích văn bản
              </Button>
            </div>
          </Card>
        ) : (
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setIsPastingText(true)}
              className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] underline cursor-pointer transition-colors"
            >
              Hoặc dán văn bản bài giảng trực tiếp
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. STAGE: ANALYZING (APPLE POPUP MODAL WITH FULL-SCREEN BLURRED BACKDROP)
  // =========================================================================
  if (stage === 'analyzing') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đang phân tích tài liệu"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md animate-fade-in"
      >
        <div className="relative my-auto animate-scale-up">
          {/* Apple LiquidGlass Floating Capsule */}
          <div className="relative rounded-full p-1.5 backdrop-blur-2xl bg-[var(--color-surface)]/85 border border-[var(--color-border)]/80 shadow-[0_20px_50px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.4)] flex items-center justify-center">
            <div className="w-56 sm:w-64 h-[49px] sm:h-[56px] rounded-full overflow-hidden flex items-center justify-center bg-black select-none pointer-events-none">
              <img
                src={activeGif}
                alt="Đang xử lý tài liệu"
                className="w-full h-full object-cover rounded-full"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. STAGE: CONFIGURE (APPLE POPUP MODAL WITH FULL-SCREEN BLURRED BACKDROP)
  // =========================================================================
  if (stage === 'configure' && analysisResult) {
    const { analysis, documentTitle } = analysisResult;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cấu hình đề thi trắc nghiệm AI"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md animate-fade-in overflow-y-auto"
      >
        <div className="relative w-full max-w-xl my-auto animate-scale-up">
          {/* Apple Ambient Blur Radial Lights */}
          <div className="absolute -top-14 -left-14 w-52 h-52 bg-[var(--color-primary)]/20 rounded-full blur-3xl pointer-events-none transform-gpu animate-pulse" />
          <div className="absolute -bottom-14 -right-14 w-52 h-52 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none transform-gpu animate-pulse" />

          {/* Apple Frosted Glass Modal Card */}
          <div className="relative rounded-3xl p-6 sm:p-8 backdrop-blur-2xl bg-[var(--color-surface)]/95 border border-[var(--color-border)] shadow-2xl space-y-6">
            {uploadError && (
              <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs sm:text-sm text-red-400">
                {uploadError}
              </div>
            )}

            {/* Header Metadata Strip */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--color-border-subtle)]">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-[var(--color-text)] tracking-tight">
                  {documentTitle}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] font-medium">
                  {analysis.subject || 'Tổng hợp'} • {analysis.gradeLevel || 'Lớp 12'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStage('upload');
                  setAnalysisResult(null);
                }}
                className="px-3 py-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-background)]/60 hover:bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text)] transition-all duration-200 active:scale-[0.96] flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RotateCcw size={12} />
                <span>Đổi tài liệu</span>
              </button>
            </div>

            {/* Section: Số lượng câu hỏi */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-semibold text-[var(--color-text)]">
                  Số lượng câu hỏi
                </span>
                <span className="text-xs font-bold text-[var(--color-primary)]">
                  {questionCount} câu trắc nghiệm
                </span>
              </div>

              {/* Apple Segmented Pills with 60fps spring transitions */}
              <div className="grid grid-cols-5 gap-1.5 p-1 rounded-2xl bg-[var(--color-background)]/80 border border-[var(--color-border)]/70">
                {[5, 10, 15, 20, 30].map((cnt) => {
                  const isCurrent = questionCount === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`py-2 rounded-xl text-xs font-bold transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] cursor-pointer select-none active:scale-[0.96] ${
                        isCurrent
                          ? 'bg-[var(--color-primary)] text-white shadow-sm transform-gpu scale-[1.02]'
                          : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface)]/50'
                      }`}
                    >
                      {cnt} câu
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section: Cài đặt nâng cao (Apple Toggles) */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--color-border-subtle)]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Tùy chọn sinh đề
              </span>

              <div className="space-y-2.5">
                {/* Setting 1: Lấy dữ liệu ngoài tài liệu */}
                <div className="p-3.5 rounded-2xl bg-[var(--color-background)]/60 border border-[var(--color-border)]/60 flex items-center justify-between gap-3 transition-colors hover:bg-[var(--color-background)]">
                  <div className="space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-semibold text-[var(--color-text)]">
                      Lấy dữ liệu ngoài tài liệu
                    </h4>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                      Cho phép AI mở rộng ví dụ thực tiễn và liên hệ kiến thức ngoài giáo trình
                    </p>
                  </div>
                  <OnOffSwitch
                    checked={allowExternalKnowledge}
                    onChange={setAllowExternalKnowledge}
                    ariaLabel="Lấy dữ liệu ngoài tài liệu"
                  />
                </div>

                {/* Setting 2: Xáo số câu ngẫu nhiên */}
                <div className="p-3.5 rounded-2xl bg-[var(--color-background)]/60 border border-[var(--color-border)]/60 flex items-center justify-between gap-3 transition-colors hover:bg-[var(--color-background)]">
                  <div className="space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-semibold text-[var(--color-text)]">
                      Xáo số câu ngẫu nhiên
                    </h4>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                      Tự động hoán vị ngẫu nhiên thứ tự câu hỏi và phương án A, B, C, D
                    </p>
                  </div>
                  <OnOffSwitch
                    checked={shuffleQuestions}
                    onChange={setShuffleQuestions}
                    ariaLabel="Xáo số câu ngẫu nhiên"
                  />
                </div>

                {/* Setting 3: Kèm lời giải chi tiết */}
                <div className="p-3.5 rounded-2xl bg-[var(--color-background)]/60 border border-[var(--color-border)]/60 flex items-center justify-between gap-3 transition-colors hover:bg-[var(--color-background)]">
                  <div className="space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-semibold text-[var(--color-text)]">
                      Kèm lời giải chi tiết
                    </h4>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                      Tạo giải thích chi tiết phương án đúng và phương pháp làm bài
                    </p>
                  </div>
                  <OnOffSwitch
                    checked={includeExplanations}
                    onChange={setIncludeExplanations}
                    ariaLabel="Kèm lời giải chi tiết"
                  />
                </div>
              </div>
            </div>

            {/* Action CTA Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleStartGenerateExam}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl font-bold text-sm bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white shadow-md transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] flex items-center justify-center gap-2 cursor-pointer select-none"
              >
                <Sparkles size={16} />
                <span>Bắt đầu tạo đề ({questionCount} câu)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. STAGE: GENERATING (APPLE POPUP MODAL WITH FULL-SCREEN BLURRED BACKDROP)
  // =========================================================================
  if (stage === 'generating') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đang tạo đề thi trắc nghiệm"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md animate-fade-in"
      >
        <div className="relative my-auto animate-scale-up">
          {/* Apple LiquidGlass Floating Capsule */}
          <div className="relative rounded-full p-1.5 backdrop-blur-2xl bg-[var(--color-surface)]/85 border border-[var(--color-border)]/80 shadow-[0_20px_50px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.4)] flex items-center justify-center">
            <div className="w-56 sm:w-64 h-[49px] sm:h-[56px] rounded-full overflow-hidden flex items-center justify-center bg-black select-none pointer-events-none">
              <img
                src={activeGif}
                alt="AI đang tạo đề thi"
                className="w-full h-full object-cover rounded-full"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. STAGE: COMPLETED (APPLE RESULT CARD & ACTIONS)
  // =========================================================================
  if (stage === 'completed' && generatedExam) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-5 animate-fade-in-up">
        {/* Success Overview Card */}
        <div className="p-6 sm:p-7 rounded-3xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-5 shadow-xs">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[var(--color-border-subtle)]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-green-500 bg-green-500/10 px-2.5 py-1 rounded-md">
              Đã tạo hoàn tất
            </span>
            <span className="text-xs text-[var(--color-text-secondary)] font-medium">
              {generatedExam.subject} • {generatedExam.questions.length} câu trắc nghiệm
            </span>
          </div>

          <div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--color-text)]">
              {generatedExam.examTitle}
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
              Các câu hỏi đã được tạo với 4 phương án lựa chọn, lời giải chi tiết và công thức chuẩn hóa.
            </p>
          </div>

          {/* Action Button Row */}
          <div className="flex items-center gap-2.5 flex-wrap pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(`/test/${generatedExam.quizId}`)}
              className="flex items-center gap-1.5"
            >
              <Play size={14} />
              <span>Làm bài ngay</span>
            </Button>

            {onLoadIntoWorkspace && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const converted = generatedExam.questions.map((q, idx) =>
                    convertAiQuestionToLtvQuestion(q, idx)
                  );
                  onLoadIntoWorkspace(converted, generatedExam.examTitle);
                }}
                className="flex items-center gap-1.5"
              >
                <Edit3 size={14} />
                <span>Soạn thảo trực tiếp</span>
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsReviewOpen(!isReviewOpen)}
              className="flex items-center gap-1.5"
            >
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${isReviewOpen ? 'rotate-180' : ''}`}
              />
              <span>{isReviewOpen ? 'Thu gọn câu hỏi' : 'Xem chi tiết câu hỏi'}</span>
            </Button>

            <button
              type="button"
              onClick={() => {
                setStage('upload');
                setAnalysisResult(null);
                setGeneratedExam(null);
                setIsReviewOpen(false);
              }}
              className="ml-auto text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] font-medium flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw size={12} />
              <span>Tạo đề mới</span>
            </button>
          </div>
        </div>

        {/* Detailed Question Review View */}
        {isReviewOpen && (
          <div className="pt-2 animate-fade-in-up">
            <Step5Review
              examTitle={generatedExam.examTitle}
              subject={generatedExam.subject}
              documentText={generatedExam.documentText}
              questions={generatedExam.questions}
              onUpdateQuestions={(updated) => {
                setGeneratedExam({
                  ...generatedExam,
                  questions: updated,
                });
              }}
              onRestart={() => {
                setStage('upload');
                setAnalysisResult(null);
                setGeneratedExam(null);
                setIsReviewOpen(false);
              }}
              onLoadIntoWorkspace={onLoadIntoWorkspace}
            />
          </div>
        )}
      </div>
    );
  }

  return null;
}
