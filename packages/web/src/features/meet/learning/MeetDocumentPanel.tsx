import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import mammoth from 'mammoth';
import type { Question, VectorOverlayStroke } from '@ltvquiz/shared';
import {
  FileText,
  RefreshCw,
  Search,
  X,
  BookOpen,
  AlertCircle,
  PenTool,
} from 'lucide-react';
import { StorageService } from '../../../services/storageService';
import { LibraryStorageService } from '../../../services/libraryStorageService';
import { RichText } from '../../../components/RichText';
import { VectorOverlayCanvas } from './VectorOverlayCanvas';

interface MeetDocumentItem {
  key: string;
  label: string;
  category: 'document' | 'library';
  formatLabel: string;
  documentId?: string;
  sourceType?: string;
  questions?: Question[];
}

interface MeetDocumentPanelProps {
  onClose?: () => void;
  strokesByDoc?: Record<string, VectorOverlayStroke[]>;
  laserPoint?: { docKey: string; x: number; y: number; at: number } | null;
  onEmitStroke?: (docKey: string, stroke: VectorOverlayStroke) => void;
  onEraseStroke?: (docKey: string, strokeId: string) => void;
  onClearStrokes?: (docKey: string) => void;
  onEmitLaser?: (docKey: string, x: number, y: number) => void;
}

export const MeetDocumentPanel: React.FC<MeetDocumentPanelProps> = ({
  onClose,
  strokesByDoc,
  laserPoint,
  onEmitStroke,
  onEraseStroke,
  onClearStrokes,
  onEmitLaser,
}) => {
  const [items, setItems] = useState<MeetDocumentItem[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const [localStrokesByDoc, setLocalStrokesByDoc] = useState<
    Record<string, VectorOverlayStroke[]>
  >({});
  const [localLaser, setLocalLaser] = useState<{
    docKey: string;
    x: number;
    y: number;
    at: number;
  } | null>(null);

  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [plainText, setPlainText] = useState<string>('');
  const [renderedQuestions, setRenderedQuestions] = useState<Question[]>([]);

  const pdfUrlRef = useRef<string>('');

  const revokePdfUrl = useCallback(() => {
    if (pdfUrlRef.current) {
      URL.revokeObjectURL(pdfUrlRef.current);
      pdfUrlRef.current = '';
    }
  }, []);

  const loadCatalog = useCallback(() => {
    const docs = StorageService.getDocuments();
    const seenDocIds = new Set<string>();
    const nextItems: MeetDocumentItem[] = [];

    for (const d of docs) {
      seenDocIds.add(d.id);
      nextItems.push({
        key: `doc:${d.id}`,
        label: d.name || d.originalFileName,
        category: 'document',
        formatLabel: (d.sourceType || 'file').toUpperCase(),
        documentId: d.id,
        sourceType: d.sourceType,
      });
    }

    const resources = LibraryStorageService.getResources(undefined as any, false);
    for (const r of resources) {
      if (r.deletedAt) continue;
      if ((r.resourceType === 'document' || r.resourceType === 'source_document') && r.documentId) {
        if (seenDocIds.has(r.documentId)) continue;
        seenDocIds.add(r.documentId);
        const fmt = (r.fileFormat || r.fileExtension || 'file').toLowerCase();
        nextItems.push({
          key: `lib:${r.id}`,
          label: r.displayName,
          category: 'library',
          formatLabel: fmt.toUpperCase(),
          documentId: r.documentId,
          sourceType: fmt,
        });
      } else if (r.resourceType === 'question_set' || r.resourceType === 'exam') {
        const linkedQuestions =
          r.questions && r.questions.length > 0
            ? r.questions
            : r.quizId
              ? StorageService.getQuiz(r.quizId)?.questions
              : undefined;
        if (linkedQuestions && linkedQuestions.length > 0) {
          nextItems.push({
            key: `lib:${r.id}`,
            label: r.displayName,
            category: 'library',
            formatLabel: `${linkedQuestions.length} câu`,
            questions: linkedQuestions,
          });
        }
      }
    }

    setItems(nextItems);
    setSelectedKey((prev) => {
      if (prev && nextItems.some((item) => item.key === prev)) return prev;
      return nextItems[0]?.key || '';
    });
  }, []);

  useEffect(() => {
    loadCatalog();
    return () => revokePdfUrl();
  }, [loadCatalog, revokePdfUrl]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.formatLabel.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const selectedItem = useMemo(
    () => items.find((item) => item.key === selectedKey) || null,
    [items, selectedKey]
  );

  useEffect(() => {
    let cancelled = false;
    revokePdfUrl();
    setPdfUrl('');
    setHtmlContent('');
    setPlainText('');
    setRenderedQuestions([]);
    setErrorMsg(null);

    if (!selectedItem) return;

    if (selectedItem.questions && selectedItem.questions.length > 0) {
      setRenderedQuestions(selectedItem.questions);
      return;
    }

    if (!selectedItem.documentId) {
      setErrorMsg('Tài liệu này chưa có dữ liệu đính kèm để hiển thị.');
      return;
    }

    const loadFile = async () => {
      setLoading(true);
      try {
        const file = await StorageService.getFile(selectedItem.documentId!);
        if (cancelled) return;
        if (!file) {
          setErrorMsg('Không tìm thấy tệp tài liệu trong bộ nhớ trình duyệt.');
          return;
        }

        const ext = (
          selectedItem.sourceType ||
          file.name.split('.').pop() ||
          ''
        ).toLowerCase();

        if (ext === 'pdf') {
          const url = URL.createObjectURL(file);
          pdfUrlRef.current = url;
          setPdfUrl(url);
        } else if (ext === 'docx') {
          const arrayBuffer = await file.arrayBuffer();
          if (cancelled) return;
          const result = await (mammoth as any).convertToHtml({ arrayBuffer });
          if (cancelled) return;
          setHtmlContent(result.value || '<p>(Tài liệu trống)</p>');
        } else {
          const text = await file.text();
          if (cancelled) return;
          setPlainText(text);
        }
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Không thể đọc nội dung tài liệu.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadFile();
    return () => {
      cancelled = true;
    };
  }, [selectedItem, revokePdfUrl]);

  return (
    <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
      {/* Header & Direct Document Selector */}
      <div className="px-3.5 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-background)]/60 flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText size={16} className="text-[var(--color-primary-text)] shrink-0" />
            <h2 className="text-xs sm:text-sm font-bold text-[var(--color-text)] truncate">
              Tài liệu trên web
            </h2>
            <span className="text-[11px] text-[var(--color-text-secondary)] shrink-0">
              ({items.length})
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setDrawMode((v) => !v)}
                title={drawMode ? 'Tắt chế độ vẽ (để cuộn/chọn chữ)' : 'Bật bút vẽ lên tài liệu'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  drawMode
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                <PenTool size={12} />
                <span className="hidden sm:inline">{drawMode ? 'Đang vẽ' : 'Vẽ lên tài liệu'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadCatalog}
              title="Làm mới danh sách tài liệu"
              className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] transition-colors cursor-pointer"
            >
              <RefreshCw size={14} />
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Đóng bảng tài liệu"
                className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {items.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative sm:w-44 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Lọc tài liệu..."
                className="w-full h-8 pl-8 pr-2.5 text-xs rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] placeholder-[var(--color-text-secondary)] focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>

            <select
              aria-label="Chọn tài liệu có sẵn trên web"
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="flex-1 min-w-0 h-8 px-2.5 text-xs font-semibold rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] cursor-pointer"
            >
              {filteredItems.length === 0 ? (
                <option value="">Không tìm thấy tài liệu phù hợp</option>
              ) : (
                filteredItems.map((item) => (
                  <option key={item.key} value={item.key}>
                    [{item.formatLabel}] {item.label}
                  </option>
                ))
              )}
            </select>
          </div>
        )}
      </div>

      {/* Document Content Area + Optional Vector Drawing Overlay */}
      <div className="relative flex-1 min-h-0 flex flex-col bg-[var(--color-background)]">
        <div className="flex-1 min-h-0 overflow-auto">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-2">
            <BookOpen size={28} className="text-[var(--color-text-secondary)] opacity-70" />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              Chưa có tài liệu nào trên hệ thống
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] max-w-xs">
              Hãy tải tài liệu lên mục Tài liệu hoặc Kho đề, sau đó bấm làm mới để mở trực tiếp tại đây.
            </p>
          </div>
        ) : loading ? (
          <div className="h-full flex items-center justify-center p-6 text-xs text-[var(--color-text-secondary)]">
            Đang tải nội dung tài liệu...
          </div>
        ) : errorMsg ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertCircle size={24} />
            <p className="text-xs font-medium">{errorMsg}</p>
          </div>
        ) : pdfUrl ? (
          <iframe
            src={pdfUrl}
            title={selectedItem?.label || 'Tài liệu PDF'}
            className="w-full h-full border-0 bg-white"
          />
        ) : htmlContent ? (
          <div className="p-4 sm:p-6">
            <div
              className="prose prose-sm max-w-none bg-white text-slate-900 rounded-xl p-5 sm:p-6 shadow-xs border border-[var(--color-border)]"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />
          </div>
        ) : plainText ? (
          <pre className="p-4 sm:p-5 text-xs sm:text-sm leading-relaxed text-[var(--color-text)] whitespace-pre-wrap font-sans">
            {plainText}
          </pre>
        ) : renderedQuestions.length > 0 ? (
          <div className="p-4 space-y-3">
            {renderedQuestions.map((q, idx) => (
              <div
                key={q.id || idx}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 text-xs space-y-2"
              >
                <div className="font-bold text-[var(--color-primary-text)]">
                  Câu {idx + 1}
                </div>
                <div className="text-[var(--color-text)] leading-relaxed">
                  {q.question.map((part, pIdx) =>
                    part.type === 'text' ? (
                      <RichText key={pIdx} content={part.content} />
                    ) : (
                      <img
                        key={pIdx}
                        src={part.content}
                        alt=""
                        className="max-h-40 rounded-lg my-1.5"
                      />
                    )
                  )}
                </div>
                {q.options && q.options.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-[var(--color-border)]">
                    {q.options.map((opt) => (
                      <div key={opt.id} className="flex items-start gap-1.5 text-[var(--color-text-secondary)]">
                        <span className="font-bold text-[var(--color-text)]">{opt.label}.</span>
                        <span>
                          {opt.content.map((c, cIdx) =>
                            c.type === 'text' ? <RichText key={cIdx} content={c.content} /> : null
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : null}
        </div>

        {selectedKey && (drawMode || ((strokesByDoc ?? localStrokesByDoc)[selectedKey]?.length ?? 0) > 0) && (
          <VectorOverlayCanvas
            canDraw={drawMode}
            strokes={(strokesByDoc ?? localStrokesByDoc)[selectedKey] || []}
            laserPoint={
              (laserPoint ?? localLaser)?.docKey === selectedKey
                ? (laserPoint ?? localLaser)
                : null
            }
            onEmitStroke={(stroke) => {
              if (onEmitStroke) {
                onEmitStroke(selectedKey, stroke);
              } else {
                setLocalStrokesByDoc((prev) => ({
                  ...prev,
                  [selectedKey]: [...(prev[selectedKey] || []), stroke],
                }));
              }
            }}
            onEraseStroke={(strokeId) => {
              if (onEraseStroke) {
                onEraseStroke(selectedKey, strokeId);
              } else {
                setLocalStrokesByDoc((prev) => ({
                  ...prev,
                  [selectedKey]: (prev[selectedKey] || []).filter((s) => s.id !== strokeId),
                }));
              }
            }}
            onClearStrokes={() => {
              if (onClearStrokes) {
                onClearStrokes(selectedKey);
              } else {
                setLocalStrokesByDoc((prev) => ({ ...prev, [selectedKey]: [] }));
              }
            }}
            onEmitLaser={(x, y) => {
              if (onEmitLaser) {
                onEmitLaser(selectedKey, x, y);
              } else {
                setLocalLaser({ docKey: selectedKey, x, y, at: Date.now() });
              }
            }}
          />
        )}
      </div>
    </div>
  );
};
