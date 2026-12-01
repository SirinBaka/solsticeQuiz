export type CognitiveLevel = 'nhan_biet' | 'thong_hieu' | 'van_dung' | 'van_dung_cao';

export type GenerationMode = 'fast' | 'balanced' | 'quality';

export interface DocumentChunk {
  chunkId: string;
  heading?: string;
  content: string;
  tokenEstimate: number;
  wordCount: number;
}

export interface AiTopic {
  id: string;
  name: string;
  description: string;
  keyConcepts: string[];
  importanceScore: number;
  sourceChunkIds: string[];
}

export interface AiDocumentAnalysis {
  documentHash: string;
  documentTitle: string;
  subject: string;
  gradeLevel?: string;
  language: 'vi' | 'en';
  summary: string;
  chapters: string[];
  topics: AiTopic[];
  contentSufficiency: 'high' | 'medium' | 'low';
  totalWordCount: number;
  chunkCount: number;
}

export interface ExamBlueprintItem {
  topicId: string;
  topicName: string;
  cognitiveLevel: CognitiveLevel;
  difficulty: 'easy' | 'medium' | 'hard';
  count: number;
  chunkIds: string[];
}

export interface ExamBlueprint {
  title: string;
  totalQuestions: number;
  items: ExamBlueprintItem[];
}

export interface AiQuestionRaw {
  questionId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  evidence: string;
  sourceChunkIds: string[];
  topicId: string;
  cognitiveLevel: CognitiveLevel;
  difficulty: 'easy' | 'medium' | 'hard';
  validationStatus?: 'valid' | 'warning' | 'error';
  validationIssues?: string[];
}

export interface AiGenerationConfig {
  examTitle: string;
  subject: string;
  gradeLevel?: string;
  language: 'vi' | 'en';
  questionCount: number;
  selectedTopicIds: string[];
  cognitiveLevels: CognitiveLevel[];
  generationMode: GenerationMode;
  includeExplanations: boolean;
  includeEvidence: boolean;
}

export interface AiGenerationProgressState {
  stage: 'idle' | 'extracting' | 'analyzing' | 'blueprint' | 'generating' | 'validating' | 'repairing' | 'completed' | 'failed';
  stageLabel: string;
  percent: number;
  totalTarget: number;
  generatedCount: number;
  validCount: number;
  repairedCount: number;
  errorMessage?: string;
}

export interface AiGenerationResult {
  examId: string;
  title: string;
  subject: string;
  gradeLevel?: string;
  questions: AiQuestionRaw[];
  validCount: number;
  repairedCount: number;
  modelUsed: string;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}
