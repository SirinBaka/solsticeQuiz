import type {
  ContentBlock,
  Option,
  Question,
  Quiz,
  QuizSettings,
} from './types';
import type { AiQuestionRaw } from './aiExamTypes';

// Split text containing LaTeX math delimiters into typed ContentBlocks
export function parseContentBlocks(text: string): ContentBlock[] {
  if (!text) return [{ type: 'text', content: '' }];

  const blocks: ContentBlock[] = [];
  const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = mathRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({
        type: 'text',
        content: text.substring(lastIndex, match.index),
      });
    }

    const rawFormula = match[0];
    const cleanFormula = rawFormula.startsWith('$$')
      ? rawFormula.slice(2, -2).trim()
      : rawFormula.slice(1, -1).trim();

    blocks.push({
      type: 'math',
      content: cleanFormula,
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    blocks.push({
      type: 'text',
      content: text.substring(lastIndex),
    });
  }

  return blocks.length > 0 ? blocks : [{ type: 'text', content: text }];
}

export function convertAiQuestionToLtvQuestion(
  raw: AiQuestionRaw,
  index: number
): Question {
  const labels = ['A', 'B', 'C', 'D'];
  const options: Option[] = (raw.options || []).map((optText, optIdx) => ({
    id: `opt_${optIdx + 1}`,
    label: labels[optIdx] || String.fromCharCode(65 + optIdx),
    content: parseContentBlocks(optText),
  }));

  const correctOptId = `opt_${(raw.correctIndex ?? 0) + 1}`;

  return {
    id: raw.questionId || `ai_q_${index + 1}_${Math.random().toString(36).substr(2, 6)}`,
    type: 'multiple_choice',
    question: parseContentBlocks(raw.question),
    options,
    correctAnswer: [correctOptId],
    points: 0.25,
    sectionTitle: raw.topicId ? `Chủ đề: ${raw.topicId}` : undefined,
    validation: {
      status: raw.validationStatus === 'error' ? 'error' : raw.validationStatus === 'warning' ? 'warning' : 'valid',
      warnings: raw.validationIssues || [],
    },
  };
}

export function convertAiExamToQuiz(params: {
  examId?: string;
  title: string;
  description?: string;
  questions: AiQuestionRaw[];
  settings?: Partial<QuizSettings>;
}): Quiz {
  const { examId, title, description = '', questions, settings } = params;

  const defaultSettings: QuizSettings = {
    timeLimit: 45,
    shuffleQuestions: true,
    shuffleOptions: true,
    showResults: 'immediately',
    allowReview: true,
    maxAttempts: 1,
    ...settings,
  };

  const ltvQuestions = questions.map((q, idx) => convertAiQuestionToLtvQuestion(q, idx));

  return {
    id: examId || `quiz_${Math.random().toString(36).substr(2, 9)}`,
    title: title || 'Đề thi trắc nghiệm AI',
    description,
    questions: ltvQuestions,
    settings: defaultSettings,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
