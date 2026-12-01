import { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  FolderOpen,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { StorageService } from '../../../services/storageService';
import { LibraryStorageService } from '../../../services/libraryStorageService';
import { parseDocument } from '../../../services/parserService';

interface Step1UploadProps {
  documentText: string;
  documentTitle: string;
  isAnalyzing?: boolean;
  onDocumentReady: (text: string, title: string) => void;
  onNext: () => void;
}

export function Step1Upload({
  documentText,
  documentTitle,
  isAnalyzing = false,
  onDocumentReady,
  onNext,
}: Step1UploadProps) {
  const [tab, setTab] = useState<'upload' | 'paste' | 'library'>('upload');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState<string>('');
  const [pastedTitle, setPastedTitle] = useState(documentTitle);
  const [pastedContent, setPastedContent] = useState(documentText);
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Available saved documents from StorageService and Library
  const existingDocs = StorageService.getDocuments();
  const libraryDocs = LibraryStorageService.getResources();

  const handleFileProcess = async (file: File) => {
    setErrorMsg(null);
    if (!file) return;

    const allowedTypes = ['.pdf', '.docx', '.txt', '.md'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedTypes.includes(ext)) {
      setErrorMsg(`Định dạng tệp ${ext} không được hỗ trợ. Vui lòng tải lên tệp PDF, DOCX hoặc TXT.`);
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Dung lượng tệp vượt quá 15MB. Vui lòng chọn tệp nhỏ hơn.');
      return;
    }

    setIsExtracting(true);
    setExtractionStatus('Đang đọc và trích xuất nội dung văn bản...');

    try {
      let extractedText = '';
      if (ext === '.txt' || ext === '.md') {
        extractedText = await file.text();
      } else {
        // Use existing parserService pipeline
        const parseRes = await parseDocument(file, (msg) => setExtractionStatus(msg));
        // If questions were returned, reconstruct clean text; or read text content
        extractedText = parseRes.questions
          .map((q) => {
            const qText = q.question.map((b) => b.content).join(' ');
            const opts = q.options.map((o) => `${o.label}. ${o.content.map((b) => b.content).join(' ')}`).join('\n');
            return `${qText}\n${opts}`;
          })
          .join('\n\n');

        if (!extractedText || extractedText.length < 50) {
          // Fallback text read
          extractedText = await file.text().catch(() => '');
        }
      }

      if (!extractedText || extractedText.trim().length < 50) {
        throw new Error('Không thể trích xuất đủ nội dung văn bản từ tệp này. Tệp có thể chứa toàn hình ảnh quét (Scan) hoặc bị khóa.');
      }

      const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
      setPastedTitle(cleanTitle);
      setPastedContent(extractedText);
      onDocumentReady(extractedText, cleanTitle);
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi trích xuất tài liệu.');
    } finally {
      setIsExtracting(false);
      setExtractionStatus('');
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const wordCount = pastedContent.split(/\s+/).filter(Boolean).length;
  const isSufficient = wordCount >= 30;

  return (
    <div className="space-y-6">
      {/* Upload mode tabs */}
      <div className="flex border-b border-[var(--color-border)] gap-2">
        <button
          type="button"
          onClick={() => setTab('upload')}
          className={`pb-3 px-4 text-xs sm:text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            tab === 'upload'
              ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
              : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Upload size={16} /> Tải tệp lên (PDF, DOCX, TXT)
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('paste')}
          className={`pb-3 px-4 text-xs sm:text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            tab === 'paste'
              ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
              : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
          }`}
        >
          <span className="flex items-center gap-2">
            <FileText size={16} /> Dán văn bản trực tiếp
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('library')}
          className={`pb-3 px-4 text-xs sm:text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            tab === 'library'
              ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
              : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
          }`}
        >
          <span className="flex items-center gap-2">
            <FolderOpen size={16} /> Chọn từ kho tài liệu ({existingDocs.length + libraryDocs.length})
          </span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs sm:text-sm flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Visual Thinking State when analyzing document */}
      {isAnalyzing && (
        <Card className="p-6 text-center space-y-3 bg-[var(--color-surface)] border border-[var(--color-primary)]/40 shadow-sm animate-fade-in-up">
          <div className="w-full max-w-md aspect-[640/140] mx-auto rounded-xl overflow-hidden border border-[var(--color-border)] bg-[#121212] shadow-xs flex items-center justify-center">
            <img
              src="/ai_thinking_states/03_tham_khao_cau_truc_tai_lieu.gif"
              alt="Tham khảo cấu trúc tài liệu"
              className="w-full h-full object-contain select-none"
            />
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-3 py-1 rounded-full">
              Tham khảo cấu trúc tài liệu
            </span>
            <h4 className="text-sm font-bold text-[var(--color-text)] mt-2">
              AI đang đọc hiểu và bóc tách cấu trúc tài liệu...
            </h4>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Tự động nhận diện môn học, chủ đề, định nghĩa và mức độ kiến thức trọng tâm.
            </p>
          </div>
        </Card>
      )}

      {/* Tab 1: File Dropzone */}
      {tab === 'upload' && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`p-8 sm:p-12 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all ${
            dragActive
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 scale-[1.01]'
              : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-surface)]'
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

          {isExtracting ? (
            <div className="flex flex-col items-center justify-center gap-3">
              <div className="w-full max-w-md aspect-[640/140] rounded-xl overflow-hidden border border-[var(--color-border)] bg-[#121212] shadow-xs flex items-center justify-center">
                <img
                  src="/ai_thinking_states/04_kham_pha_tai_lieu.gif"
                  alt="Khám phá tài liệu"
                  className="w-full h-full object-contain select-none"
                />
              </div>
              <p className="text-sm font-semibold text-[var(--color-text)]">{extractionStatus}</p>
              <p className="text-xs text-[var(--color-text-secondary)]">Vui lòng đợi giây lát trong khi bóc tách kiến thức</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3">
              <div className="w-14 h-14 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center">
                <Upload size={24} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  Kéo thả tệp tài liệu bài giảng vào đây, hoặc <span className="text-[var(--color-primary)] underline">duyệt tệp</span>
                </p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                  Hỗ trợ định dạng PDF, Microsoft Word (.docx), hoặc Văn bản thuần (.txt) tối đa 15MB
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Direct Paste */}
      {tab === 'paste' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
              Tiêu đề tài liệu / Tên bài học
            </label>
            <input
              type="text"
              value={pastedTitle}
              onChange={(e) => {
                setPastedTitle(e.target.value);
                onDocumentReady(pastedContent, e.target.value);
              }}
              placeholder="Ví dụ: Bài 12 - Lực hướng tâm và chuyển động tròn đều"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-sm text-[var(--color-text)] focus:border-[var(--color-primary)] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
              Nội dung lý thuyết / Kiến thức cần tạo đề
            </label>
            <textarea
              rows={10}
              value={pastedContent}
              onChange={(e) => {
                setPastedContent(e.target.value);
                onDocumentReady(e.target.value, pastedTitle);
              }}
              placeholder="Dán nội dung bài học, sách giáo khoa, tóm tắt lý thuyết, hoặc các định nghĩa cần kiểm tra vào đây..."
              className="w-full p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs sm:text-sm text-[var(--color-text)] focus:border-[var(--color-primary)] outline-none font-mono leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* Tab 3: Select from Library */}
      {tab === 'library' && (
        <div className="space-y-3">
          <p className="text-xs text-[var(--color-text-secondary)]">
            Chọn một tài liệu đã lưu trong thư viện solsticeQuiz để sinh câu hỏi mới:
          </p>
          <div className="max-h-72 overflow-y-auto space-y-2 custom-scrollbar">
            {libraryDocs.map((res) => (
              <div
                key={res.id}
                onClick={async () => {
                  try {
                    setIsExtracting(true);
                    setExtractionStatus('Đang nạp tài liệu từ thư viện...');
                    const fileBlob = await StorageService.getFile(res.id);
                    if (fileBlob) {
                      await handleFileProcess(fileBlob);
                    } else if (res.description) {
                      const docTitle = res.displayName || res.originalFileName || 'Tài liệu';
                      setPastedTitle(docTitle);
                      setPastedContent(res.description);
                      onDocumentReady(res.description, docTitle);
                    }
                  } catch (err: any) {
                    setErrorMsg('Không thể mở tệp thư viện: ' + err.message);
                  } finally {
                    setIsExtracting(false);
                    setExtractionStatus('');
                  }
                }}
                className="p-3 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary)] bg-[var(--color-surface)] flex items-center justify-between cursor-pointer transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText size={18} className="text-[var(--color-primary)] shrink-0" />
                  <div className="truncate">
                    <p className="text-xs font-semibold text-[var(--color-text)] truncate">{res.displayName || res.originalFileName || 'Tài liệu'}</p>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">Loại: {res.resourceType} • {res.fileFormat || 'Tài liệu học tập'}</p>
                  </div>
                </div>
                <Button variant="secondary" size="sm">
                  Chọn tài liệu
                </Button>
              </div>
            ))}

            {libraryDocs.length === 0 && (
              <p className="text-xs text-[var(--color-text-secondary)] text-center py-6">
                Chưa có tài liệu nào trong thư viện. Bạn có thể sử dụng tab Tải tệp lên hoặc Dán văn bản trực tiếp.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Document content readiness summary */}
      {pastedContent.trim().length > 0 && (
        <Card className="p-4 bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              isSufficient ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'
            }`}>
              {isSufficient ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[var(--color-text)]">
                {pastedTitle || 'Tài liệu đã nạp'}
              </p>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                {wordCount} từ ({pastedContent.length} ký tự) • {isSufficient ? 'Đầy đủ dữ liệu để phân tích' : 'Nội dung hơi ngắn, khuyến khích thêm kiến thức'}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            disabled={!isSufficient || isExtracting || isAnalyzing}
            onClick={onNext}
            className="flex items-center gap-2"
          >
            <span>{isAnalyzing ? 'Đang phân tích...' : 'Phân tích kiến thức'}</span>
            {isAnalyzing ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
          </Button>
        </Card>
      )}
    </div>
  );
}
