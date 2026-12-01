import type { ContentBlock, Option, Question } from './types';

const UPPER_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const LOWER_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

// Summary options that can be pinned to the bottom safely
const PINNABLE_SUMMARY_REGEX =
  /^(?:tất\s*cả\s*(?:các\s*)?(?:(?:đáp\s*án|phương\s*án|ý|câu|lựa\s*chọn)\s*(?:trên|sau|dưới)?\s*)?(?:đều\s*)?(?:đúng|sai)|tất\s*cả\s*(?:các\s*)?(?:đáp\s*án|phương\s*án|ý|lựa\s*chọn)\s*trên|không\s+(?:có|phải)\s+(?:đáp\s*án|phương\s*án|ý)\s*nào\s*(?:đúng|trên)|all\s+of\s+the\s+above|none\s+of\s+the\s+above)$/i;

// Positional/letter-referencing options that require locking all option positions
const POSITIONAL_REF_REGEX =
  /(?:\b(?:cả|both|chỉ|only)\s+[a-d](?:\s*(?:,|và|&|and|or|hoặc)\s*[a-d])+\b|\b[a-d]\s*(?:,|và|&|and)\s*[a-d]\s*(?:đều\s*)?(?:đúng|sai|correct|incorrect)\b|\b(?:đáp\s*án|phương\s*án|ý|câu)\s+[a-d]\b|\b(?:two|three|both)\s+of\s+the\s+above\b|\bcả\s+(?:hai|ba|2|3)\s+(?:đáp\s*án|phương\s*án|ý)\s*trên\b)/i;

/**
 * Mulberry32 deterministic PRNG.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic string hash (FNV-1a 32-bit hex) for fingerprinting.
 */
export function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Fisher-Yates immutable shuffle.
 */
export function fisherYatesShuffle<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function cloneContentBlocks(blocks: readonly ContentBlock[] = []): ContentBlock[] {
  return blocks.map((b) => ({ ...b }));
}

export function cloneQuestion(q: Question): Question {
  return {
    ...q,
    question: cloneContentBlocks(q.question),
    options: (q.options || []).map((opt) => ({
      ...opt,
      content: cloneContentBlocks(opt.content),
    })),
    correctAnswer: q.correctAnswer ? [...q.correctAnswer] : [],
    source: q.source ? { ...q.source } : undefined,
    validation: q.validation
      ? {
          status: q.validation.status,
          confidence: q.validation.confidence,
          warnings: [...(q.validation.warnings || [])],
        }
      : { status: 'valid', warnings: [] },
  };
}

function normalizeTextForFingerprint(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function serializeContentBlocks(blocks: readonly ContentBlock[] = []): string {
  return blocks
    .map((b) => {
      if (b.type === 'image') {
        return `[img:${b.assetId || b.content}]`;
      }
      if (b.type === 'math') {
        // Preserve LaTeX tokens verbatim, only trim outer whitespace
        return `[math:${b.content.trim()}]`;
      }
      return `[txt:${normalizeTextForFingerprint(b.content)}]`;
    })
    .join('|');
}

function stripLeadingOptionLabel(text: string): string {
  return text.replace(/^\s*(?:\*\s*)?[A-Da-d]\s*[.):-]\s*/, '').trim();
}

export function getOptionPlainText(opt: Option): string {
  return (opt.content || [])
    .filter((b) => b.type === 'text' || b.type === 'math')
    .map((b) => b.content || '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes a stable fingerprint for a question independent of option order,
 * option labels (A/B/C/D), and question ID.
 */
export function questionFingerprint(q: Question): string {
  const qPart = serializeContentBlocks(q.question);
  const optParts = (q.options || [])
    .map((opt) => {
      const serialized = serializeContentBlocks(opt.content);
      return serialized;
    })
    .sort();
  const payload = `${q.type}::${qPart}::${optParts.join('||')}`;
  return `qfp_${fnv1aHash(payload)}_${payload.length}`;
}

/**
 * Computes a normalized signature of the question's correct answer(s),
 * independent of option IDs or option order.
 */
export function questionAnswerSignature(q: Question): string {
  if (q.type === 'true_false_multiple') {
    const correctSet = new Set(q.correctAnswer || []);
    return (q.options || [])
      .map((opt) => `${serializeContentBlocks(opt.content)}=${correctSet.has(opt.id) ? '1' : '0'}`)
      .sort()
      .join('||');
  }
  const correctIds = new Set(q.correctAnswer || []);
  const correctOptContents = (q.options || [])
    .filter((opt) => correctIds.has(opt.id))
    .map((opt) => serializeContentBlocks(opt.content))
    .sort();
  if (correctOptContents.length > 0) {
    return correctOptContents.join('||');
  }
  return (q.correctAnswer || []).slice().sort().join('||');
}

export interface DuplicateConflict {
  fingerprint: string;
  questionIds: string[];
  signatures: string[];
}

export interface DeduplicateResult {
  uniqueQuestions: Question[];
  duplicateCount: number;
  conflicts: DuplicateConflict[];
}

/**
 * Deduplicates questions by `questionFingerprint` while detecting answer-key conflicts.
 */
export function deduplicateQuestions(questions: readonly Question[]): DeduplicateResult {
  const seen = new Map<string, { first: Question; sig: string; ids: string[]; sigs: Set<string> }>();
  const uniqueQuestions: Question[] = [];
  let duplicateCount = 0;

  for (const q of questions) {
    const fp = questionFingerprint(q);
    const sig = questionAnswerSignature(q);
    const existing = seen.get(fp);
    if (!existing) {
      seen.set(fp, { first: q, sig, ids: [q.id], sigs: new Set([sig]) });
      uniqueQuestions.push(q);
    } else {
      duplicateCount++;
      existing.ids.push(q.id);
      existing.sigs.add(sig);
    }
  }

  const conflicts: DuplicateConflict[] = [];
  for (const [fp, entry] of seen.entries()) {
    if (entry.sigs.size > 1) {
      conflicts.push({
        fingerprint: fp,
        questionIds: entry.ids,
        signatures: Array.from(entry.sigs),
      });
    }
  }

  return { uniqueQuestions, duplicateCount, conflicts };
}

export function isPinnableSummaryOption(opt: Option): boolean {
  const cleaned = stripLeadingOptionLabel(getOptionPlainText(opt));
  if (!cleaned) return false;
  return PINNABLE_SUMMARY_REGEX.test(cleaned);
}

export function hasPositionalReferenceOption(q: Question): boolean {
  return (q.options || []).some((opt) => {
    const cleaned = stripLeadingOptionLabel(getOptionPlainText(opt));
    return POSITIONAL_REF_REGEX.test(cleaned);
  });
}

export type ShuffleAnswerResult = {
  question: Question;
  locked: boolean;
};

/**
 * Smart Answer Shuffle:
 * - Locks all options if any option references positional letters (e.g. "Cả A và B").
 * - Pins summary options (e.g. "Tất cả đều đúng", "All of the above") at the end.
 * - Uses Fisher-Yates shuffle on remaining options.
 * - Preserves option.id and correctAnswer IDs without mutating input.
 * - Optionally avoids repeating `previousOptionOrderIds` when safe.
 */
export function shuffleAnswers(
  question: Question,
  rng: () => number = Math.random,
  previousOptionOrderIds?: readonly string[]
): ShuffleAnswerResult {
  const cloned = cloneQuestion(question);
  const opts = cloned.options || [];

  if (opts.length <= 1 || cloned.type === 'true_false') {
    return { question: cloned, locked: opts.length <= 1 || cloned.type === 'true_false' };
  }

  if (hasPositionalReferenceOption(cloned)) {
    return { question: cloned, locked: true };
  }

  const pinnable: Option[] = [];
  const shufflable: Option[] = [];

  for (const opt of opts) {
    if (isPinnableSummaryOption(opt)) {
      pinnable.push(opt);
    } else {
      shufflable.push(opt);
    }
  }

  if (shufflable.length <= 1) {
    return { question: cloned, locked: true };
  }

  let shuffledPart = fisherYatesShuffle(shufflable, rng);
  let combined = [...shuffledPart, ...pinnable];

  if (previousOptionOrderIds && previousOptionOrderIds.length === combined.length) {
    const sameOrder = (arr: Option[]) =>
      arr.every((o, idx) => o.id === previousOptionOrderIds[idx]);
    let attempts = 0;
    while (sameOrder(combined) && attempts < 6) {
      shuffledPart = fisherYatesShuffle(shufflable, rng);
      combined = [...shuffledPart, ...pinnable];
      attempts++;
    }
  }

  const isLowercase = cloned.type === 'true_false_multiple';
  const labels = isLowercase ? LOWER_LABELS : UPPER_LABELS;

  cloned.options = combined.map((opt, idx) => ({
    ...opt,
    label: labels[idx] || String.fromCharCode((isLowercase ? 97 : 65) + idx),
  }));

  return { question: cloned, locked: false };
}

/**
 * Samples `count` questions without replacement.
 */
export function sampleQuestions(
  questions: readonly Question[],
  count: number,
  mode: 'random' | 'sequential' = 'random',
  rng: () => number = Math.random
): Question[] {
  const clamped = Math.max(0, Math.min(count, questions.length));
  if (clamped === 0) return [];
  if (mode === 'sequential') {
    return questions.slice(0, clamped).map(cloneQuestion);
  }
  return fisherYatesShuffle(questions, rng).slice(0, clamped).map(cloneQuestion);
}
