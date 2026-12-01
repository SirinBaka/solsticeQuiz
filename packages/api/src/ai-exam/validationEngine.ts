import type { AiQuestionRaw, DocumentChunk } from '@ltvquiz/shared';

export interface ValidationResult {
  isValid: boolean;
  status: 'valid' | 'warning' | 'error';
  issues: string[];
}

export function validateQuestionSchema(q: any): string[] {
  const issues: string[] = [];

  if (!q || typeof q !== 'object') {
    return ['Dữ liệu câu hỏi không phải là đối tượng JSON hợp lệ.'];
  }

  if (typeof q.question !== 'string' || !q.question.trim()) {
    issues.push('Nội dung câu hỏi bị để trống.');
  }

  if (!Array.isArray(q.options)) {
    issues.push('Danh sách phương án lựa chọn (options) phải là một mảng.');
  } else {
    if (q.options.length !== 4) {
      issues.push(`Câu hỏi phải có chính xác 4 phương án (hiện có: ${q.options.length}).`);
    }

    const trimmedOptions = q.options.map((opt: any) =>
      typeof opt === 'string' ? opt.trim() : ''
    );

    if (trimmedOptions.some((opt: string) => opt.length === 0)) {
      issues.push('Tồn tại phương án đáp án rỗng.');
    }

    const uniqueSet = new Set(trimmedOptions.map((opt: string) => opt.toLowerCase()));
    if (uniqueSet.size !== trimmedOptions.length) {
      issues.push('Các phương án lựa chọn bị trùng lặp nội dung.');
    }
  }

  if (
    typeof q.correctIndex !== 'number' ||
    !Number.isInteger(q.correctIndex) ||
    q.correctIndex < 0 ||
    q.correctIndex > 3
  ) {
    issues.push(`Chỉ số đáp án đúng (correctIndex) phải là số nguyên từ 0 đến 3 (nhận được: ${q.correctIndex}).`);
  }

  if (typeof q.explanation !== 'string' || !q.explanation.trim()) {
    issues.push('Lời giải thích chi tiết (explanation) bị để trống.');
  }

  return issues;
}

export function validateLaTeXSyntax(text: string): string[] {
  const issues: string[] = [];
  if (!text) return issues;

  // Check balanced dollar signs: count unescaped dollar signs
  const matches = text.match(/(?<!\\)\$/g);
  if (matches && matches.length % 2 !== 0) {
    issues.push('Ký hiệu công thức toán LaTeX ($) không được đóng mở cân bằng.');
  }

  return issues;
}

export function validateSourceGrounding(
  q: AiQuestionRaw,
  chunks: DocumentChunk[]
): string[] {
  const issues: string[] = [];
  if (!q.evidence || !q.evidence.trim()) {
    return issues; // Optional warning rather than strict block
  }

  const validChunkIds = new Set(chunks.map((c) => c.chunkId));
  if (q.sourceChunkIds && q.sourceChunkIds.length > 0) {
    const unknownChunks = q.sourceChunkIds.filter((id) => !validChunkIds.has(id));
    if (unknownChunks.length > 0) {
      issues.push(`Mã đoạn nguồn không tồn tại trong tài liệu: ${unknownChunks.join(', ')}.`);
    }
  }

  return issues;
}

export function calculateJaccardSimilarity(strA: string, strB: string): number {
  const setA = new Set(strA.toLowerCase().split(/\s+/).filter((w) => w.length > 1));
  const setB = new Set(strB.toLowerCase().split(/\s+/).filter((w) => w.length > 1));

  if (setA.size === 0 || setB.size === 0) return 0;

  let intersectionCount = 0;
  for (const item of setA) {
    if (setB.has(item)) intersectionCount++;
  }

  const unionCount = setA.size + setB.size - intersectionCount;
  return unionCount === 0 ? 0 : intersectionCount / unionCount;
}

export function detectDuplicates(
  newQuestion: string,
  existingQuestions: string[],
  threshold = 0.75
): boolean {
  for (const existing of existingQuestions) {
    if (calculateJaccardSimilarity(newQuestion, existing) >= threshold) {
      return true;
    }
  }
  return false;
}

export function validateQuestion(
  q: any,
  context: {
    chunks?: DocumentChunk[];
    existingQuestions?: string[];
  } = {}
): ValidationResult {
  const schemaIssues = validateQuestionSchema(q);
  const mathIssues = [
    ...validateLaTeXSyntax(q?.question || ''),
    ...(Array.isArray(q?.options) ? q.options.flatMap((opt: string) => validateLaTeXSyntax(opt || '')) : []),
  ];

  const sourceIssues = context.chunks ? validateSourceGrounding(q as AiQuestionRaw, context.chunks) : [];

  let duplicateIssue: string[] = [];
  if (
    context.existingQuestions &&
    typeof q?.question === 'string' &&
    detectDuplicates(q.question, context.existingQuestions)
  ) {
    duplicateIssue = ['Câu hỏi có nội dung quá tương đồng với một câu hỏi đã tạo trong đề thi.'];
  }

  const allIssues = [
    ...schemaIssues,
    ...mathIssues,
    ...sourceIssues,
    ...duplicateIssue,
  ];

  if (schemaIssues.length > 0 || duplicateIssue.length > 0) {
    return {
      isValid: false,
      status: 'error',
      issues: allIssues,
    };
  }

  if (mathIssues.length > 0 || sourceIssues.length > 0) {
    return {
      isValid: true,
      status: 'warning',
      issues: allIssues,
    };
  }

  return {
    isValid: true,
    status: 'valid',
    issues: [],
  };
}
