import crypto from 'crypto';
import type {
  AiDocumentAnalysis,
  AiGenerationConfig,
  AiGenerationResult,
  AiQuestionRaw,
  AiTopic,
  DocumentChunk,
} from '@ltvquiz/shared';
import { GroqClient, DEFAULT_GROQ_MODELS } from './groqClient';
import { splitIntoStructureChunks, normalizeDocumentText } from './chunkingEngine';
import { generateExamBlueprint } from './blueprintEngine';
import {
  buildDocumentAnalysisPrompt,
  buildBatchQuestionPrompt,
  SYSTEM_PROMPT_ASSESSMENT,
} from './promptTemplates';
import { validateQuestion } from './validationEngine';
import { attemptQuestionRepair } from './repairEngine';

const analysisCache = new Map<string, AiDocumentAnalysis>();

export function computeDocumentSha256(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

export class AiExamService {
  private groqClient: GroqClient;

  constructor(apiKey?: string) {
    this.groqClient = new GroqClient(apiKey);
  }

  isReady(): boolean {
    return this.groqClient.isConfigured();
  }

  async analyzeDocument(text: string, title?: string): Promise<AiDocumentAnalysis> {
    const cleanText = normalizeDocumentText(text);
    if (!cleanText || cleanText.length < 50) {
      throw new Error('Nội dung tài liệu quá ngắn để phân tích kiến thức (yêu cầu tối thiểu 50 ký tự).');
    }

    const docHash = computeDocumentSha256(cleanText);
    const cached = analysisCache.get(docHash);
    if (cached) {
      return cached;
    }

    const chunks = splitIntoStructureChunks(cleanText);
    const prompt = buildDocumentAnalysisPrompt(cleanText);

    const response = await this.groqClient.complete(
      [
        { role: 'system', content: SYSTEM_PROMPT_ASSESSMENT },
        { role: 'user', content: prompt },
      ],
      {
        model: DEFAULT_GROQ_MODELS.quality,
        temperature: 0.1,
        jsonMode: true,
        timeoutMs: 40000,
      }
    );

    let parsed: any;
    try {
      parsed = JSON.parse(response.content);
    } catch {
      throw new Error('Không thể đọc kết quả phân tích JSON từ AI.');
    }

    const topics: AiTopic[] = Array.isArray(parsed.topics) && parsed.topics.length > 0
      ? parsed.topics.map((t: any, idx: number) => ({
          id: t.id || `topic_${idx + 1}`,
          name: t.name || `Chủ đề ${idx + 1}`,
          description: t.description || '',
          keyConcepts: Array.isArray(t.keyConcepts) ? t.keyConcepts : [],
          importanceScore: typeof t.importanceScore === 'number' ? Math.max(1, Math.min(5, t.importanceScore)) : 3,
          sourceChunkIds: Array.isArray(t.sourceChunkIds) && t.sourceChunkIds.length > 0
            ? t.sourceChunkIds
            : [chunks[0]?.chunkId || 'chunk_1'],
        }))
      : [
          {
            id: 'topic_1',
            name: parsed.documentTitle || title || 'Kiến thức chung',
            description: parsed.summary || 'Toàn bộ nội dung tài liệu',
            keyConcepts: [],
            importanceScore: 4,
            sourceChunkIds: chunks.map((c) => c.chunkId),
          },
        ];

    const result: AiDocumentAnalysis = {
      documentHash: docHash,
      documentTitle: parsed.documentTitle || title || 'Tài liệu không tên',
      subject: parsed.subject || 'Tổng hợp',
      gradeLevel: parsed.gradeLevel,
      language: parsed.language === 'en' ? 'en' : 'vi',
      summary: parsed.summary || '',
      chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
      topics,
      contentSufficiency: parsed.contentSufficiency === 'low' ? 'low' : 'high',
      totalWordCount: cleanText.split(/\s+/).filter(Boolean).length,
      chunkCount: chunks.length,
    };

    analysisCache.set(docHash, result);
    return result;
  }

  async generateExam(
    documentText: string,
    config: AiGenerationConfig,
    onProgress?: (step: string, current: number, total: number) => void,
    onQuestionGenerated?: (question: AiQuestionRaw) => void
  ): Promise<AiGenerationResult> {
    const cleanText = normalizeDocumentText(documentText);
    if (!cleanText) {
      throw new Error('Tài liệu trống, không thể tạo câu hỏi.');
    }

    const chunks = splitIntoStructureChunks(cleanText);
    const chunkMap = new Map<string, DocumentChunk>();
    chunks.forEach((c) => chunkMap.set(c.chunkId, c));

    // Get analysis (from cache or quick re-run)
    const analysis = await this.analyzeDocument(cleanText, config.examTitle);

    // Filter topics chosen by the user
    const selectedTopics = analysis.topics.filter(
      (t) => config.selectedTopicIds.length === 0 || config.selectedTopicIds.includes(t.id)
    );

    if (selectedTopics.length === 0) {
      throw new Error('Vui lòng chọn ít nhất một chủ đề để sinh câu hỏi.');
    }

    const blueprint = generateExamBlueprint({
      title: config.examTitle,
      totalQuestions: config.questionCount,
      selectedTopics,
      cognitiveLevels: config.cognitiveLevels,
    });

    const modelToUse = config.generationMode === 'fast'
      ? DEFAULT_GROQ_MODELS.fast
      : DEFAULT_GROQ_MODELS.quality;

    const acceptedQuestions: AiQuestionRaw[] = [];
    let repairedCount = 0;
    const totalTarget = blueprint.totalQuestions;

    let promptTokens = 0;
    let completionTokens = 0;

    for (const item of blueprint.items) {
      if (acceptedQuestions.length >= totalTarget) break;

      onProgress?.(
        `Đang sinh câu hỏi cho chủ đề: ${item.topicName} (${item.cognitiveLevel})...`,
        acceptedQuestions.length,
        totalTarget
      );

      // Context selection: retrieve chunks relevant to this item
      const itemChunks: DocumentChunk[] = [];
      for (const cId of item.chunkIds) {
        const found = chunkMap.get(cId);
        if (found) itemChunks.push(found);
      }
      if (itemChunks.length === 0) {
        itemChunks.push(...chunks.slice(0, 3));
      }

      const prompt = buildBatchQuestionPrompt({
        topicName: item.topicName,
        topicId: item.topicId,
        cognitiveLevel: item.cognitiveLevel,
        difficulty: item.difficulty,
        count: item.count,
        chunks: itemChunks,
        existingQuestionTexts: acceptedQuestions.map((q) => q.question),
      });

      const response = await this.groqClient.complete(
        [
          { role: 'system', content: SYSTEM_PROMPT_ASSESSMENT },
          { role: 'user', content: prompt },
        ],
        {
          model: modelToUse,
          temperature: config.generationMode === 'quality' ? 0.3 : 0.2,
          jsonMode: true,
          timeoutMs: 45000,
        }
      );

      if (response.usage) {
        promptTokens += response.usage.promptTokens;
        completionTokens += response.usage.completionTokens;
      }

      let generatedList: any[] = [];
      try {
        const parsed = JSON.parse(response.content);
        if (Array.isArray(parsed.questions)) {
          generatedList = parsed.questions;
        } else if (parsed.question && Array.isArray(parsed.options)) {
          generatedList = [parsed];
        }
      } catch {
        continue;
      }

      for (const rawQ of generatedList) {
        if (acceptedQuestions.length >= totalTarget) break;

        const validation = validateQuestion(rawQ, {
          chunks: itemChunks,
          existingQuestions: acceptedQuestions.map((q) => q.question),
        });

        if (validation.isValid) {
          const qObj: AiQuestionRaw = {
            ...rawQ,
            questionId: `ai_q_${acceptedQuestions.length + 1}_${Math.random().toString(36).substr(2, 6)}`,
            validationStatus: validation.status,
            validationIssues: validation.issues,
          };
          acceptedQuestions.push(qObj);
          onQuestionGenerated?.(qObj);
        } else {
          // Attempt targeted repair
          const repaired = await attemptQuestionRepair({
            brokenQuestion: rawQ,
            failureReasons: validation.issues,
            chunks: itemChunks,
            groqClient: this.groqClient,
          });

          if (repaired) {
            repairedCount++;
            const qObj: AiQuestionRaw = {
              ...repaired,
              questionId: `ai_q_${acceptedQuestions.length + 1}_${Math.random().toString(36).substr(2, 6)}`,
            };
            acceptedQuestions.push(qObj);
            onQuestionGenerated?.(qObj);
          }
        }
      }
    }

    if (acceptedQuestions.length === 0) {
      throw new Error('Không thể sinh câu hỏi hợp lệ từ tài liệu đã cung cấp. Vui lòng kiểm tra lại nội dung tài liệu.');
    }

    return {
      examId: `exam_${Math.random().toString(36).substr(2, 9)}`,
      title: config.examTitle || analysis.documentTitle || 'Đề thi trắc nghiệm AI',
      subject: config.subject || analysis.subject,
      gradeLevel: config.gradeLevel || analysis.gradeLevel,
      questions: acceptedQuestions,
      validCount: acceptedQuestions.filter((q) => q.validationStatus === 'valid').length,
      repairedCount,
      modelUsed: modelToUse,
      tokenUsage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
    };
  }

  async regenerateQuestion(params: {
    topicName: string;
    topicId: string;
    cognitiveLevel: any;
    difficulty: any;
    documentText: string;
    existingQuestions?: string[];
  }): Promise<AiQuestionRaw> {
    const {
      topicName,
      topicId,
      cognitiveLevel,
      difficulty,
      documentText,
      existingQuestions = [],
    } = params;

    const chunks = splitIntoStructureChunks(documentText);
    const prompt = buildBatchQuestionPrompt({
      topicName,
      topicId,
      cognitiveLevel: cognitiveLevel || 'thong_hieu',
      difficulty: difficulty || 'medium',
      count: 1,
      chunks: chunks.slice(0, 3),
      existingQuestionTexts: existingQuestions,
    });

    const response = await this.groqClient.complete(
      [
        { role: 'system', content: SYSTEM_PROMPT_ASSESSMENT },
        { role: 'user', content: prompt },
      ],
      {
        model: DEFAULT_GROQ_MODELS.quality,
        temperature: 0.4,
        jsonMode: true,
        timeoutMs: 30000,
      }
    );

    const parsed = JSON.parse(response.content);
    const candidate = parsed.questions?.[0] || parsed;
    const validation = validateQuestion(candidate, { chunks });

    return {
      ...candidate,
      questionId: `ai_q_${Math.random().toString(36).substr(2, 8)}`,
      validationStatus: validation.status,
      validationIssues: validation.issues,
    };
  }

  async refineExam(params: {
    currentQuestions: Array<{
      title: string;
      options: Array<{ id: string; text: string; isCorrect: boolean }>;
      explanation?: string;
    }>;
    instruction: string;
    documentText?: string;
  }): Promise<AiQuestionRaw[]> {
    const { currentQuestions, instruction, documentText = '' } = params;

    const userPrompt = `
Dưới đây là danh sách câu hỏi trắc nghiệm hiện tại trong đề thi:
${JSON.stringify(currentQuestions, null, 2)}

${documentText ? `Tài liệu gốc tham khảo:\n${documentText.slice(0, 3000)}\n` : ''}

YÊU CẦU ĐIỀU CHỈNH TỪ NGƯỜI DÙNG:
"${instruction}"

HÃY THỰC HIỆN YÊU CẦU TRÊN VÀ TRẢ VỀ TOÀN BỘ DANH SÁCH CÂU HỎI MỚI/ĐÃ SỬA ĐỔI DƯỚI ĐỊNH DẠNG JSON:
{
  "questions": [
    {
      "question": "Nội dung câu hỏi...",
      "options": [
        {"id": "A", "text": "Phương án A..."},
        {"id": "B", "text": "Phương án B..."},
        {"id": "C", "text": "Phương án C..."},
        {"id": "D", "text": "Phương án D..."}
      ],
      "correctAnswer": "A",
      "explanation": "Giải thích chi tiết..."
    }
  ]
}
Yêu cầu:
1. Đảm bảo đúng định dạng JSON.
2. Giữ cấu trúc 4 phương án A, B, C, D cho mỗi câu hỏi.
3. Nếu yêu cầu thêm câu hỏi, hãy tạo thêm các câu bám sát chủ đề.
4. Nếu yêu cầu xóa câu hỏi, hãy loại bỏ các câu được yêu cầu.
5. Nếu yêu cầu chỉnh sửa/tăng độ khó/đổi đáp án, hãy cập nhật đúng nội dung câu hỏi.
`;

    const response = await this.groqClient.complete(
      [
        { role: 'system', content: SYSTEM_PROMPT_ASSESSMENT },
        { role: 'user', content: userPrompt },
      ],
      {
        model: DEFAULT_GROQ_MODELS.quality,
        temperature: 0.3,
        jsonMode: true,
        timeoutMs: 45000,
      }
    );

    const parsed = JSON.parse(response.content);
    const questionsList: any[] = Array.isArray(parsed.questions)
      ? parsed.questions
      : Array.isArray(parsed)
      ? parsed
      : [];

    return questionsList.map((q, idx) => {
      const opts = Array.isArray(q.options)
        ? q.options.map((opt: any) => (typeof opt === 'string' ? opt : opt.text || String(opt)))
        : [];
      let cIdx = 0;
      if (typeof q.correctIndex === 'number') {
        cIdx = q.correctIndex;
      } else if (typeof q.correctAnswer === 'string') {
        const char = q.correctAnswer.trim().toUpperCase();
        const code = char.charCodeAt(0) - 65;
        cIdx = code >= 0 && code < opts.length ? code : 0;
      }

      return {
        questionId: `ai_refine_${Date.now()}_${idx}`,
        topicId: 'general',
        cognitiveLevel: 'thong_hieu' as const,
        difficulty: 'medium' as const,
        question: typeof q.question === 'string' ? q.question : String(q.title || `Câu hỏi ${idx + 1}`),
        options: opts.length > 0 ? opts : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
        correctIndex: cIdx,
        explanation: q.explanation || '',
        evidence: q.evidence || '',
        sourceChunkIds: [],
        validationStatus: 'valid' as const,
      };
    });
  }
}
