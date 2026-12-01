import type { MistakeRecord, Question } from '@ltvquiz/shared';

export interface FlashcardData {
  fingerprint: string;
  sourceTitle: string;
  wrongCount: number;
  status: MistakeRecord['status'];
  questionText: string;
  questionImages: string[];
  options: Array<{ id: string; label: string; text: string; isCorrect: boolean }>;
  correctSummary: string[];
  explanation: string;
}

function joinContentBlocks(blocks: Question['question']): string {
  return blocks
    .filter((b) => b.type === 'text' || b.type === 'math')
    .map((b) => b.content)
    .join(' ')
    .trim();
}

export function extractFlashcardData(record: MistakeRecord): FlashcardData {
  const q = record.questionSnapshot;
  const questionText = joinContentBlocks(q.question);
  const questionImages = q.question
    .filter((b) => b.type === 'image' && Boolean(b.content))
    .map((b) => b.content);

  const options = q.options.map((opt) => ({
    id: opt.id,
    label: opt.label,
    text: joinContentBlocks(opt.content),
    isCorrect: q.correctAnswer.includes(opt.id),
  }));

  const correctSummary =
    q.type === 'true_false_multiple'
      ? options.map((o) => `${o.label}: ${o.isCorrect ? 'Đúng' : 'Sai'}`)
      : options
          .filter((o) => o.isCorrect)
          .map((o) => (o.text ? `${o.label}. ${o.text}` : o.label));

  return {
    fingerprint: record.fingerprint,
    sourceTitle: record.sourceTitle,
    wrongCount: record.wrongCount,
    status: record.status,
    questionText,
    questionImages,
    options,
    correctSummary,
    explanation: q.explanation || '',
  };
}

export function shuffleFlashcardDeck<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
