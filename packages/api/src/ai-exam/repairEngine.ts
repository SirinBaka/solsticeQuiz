import type { AiQuestionRaw, DocumentChunk } from '@ltvquiz/shared';
import { GroqClient, DEFAULT_GROQ_MODELS } from './groqClient';
import { buildQuestionRepairPrompt, SYSTEM_PROMPT_ASSESSMENT } from './promptTemplates';
import { validateQuestion } from './validationEngine';

export async function attemptQuestionRepair(params: {
  brokenQuestion: any;
  failureReasons: string[];
  chunks: DocumentChunk[];
  groqClient: GroqClient;
}): Promise<AiQuestionRaw | null> {
  const { brokenQuestion, failureReasons, chunks, groqClient } = params;

  const relevantChunkText = chunks
    .filter((c) => (brokenQuestion.sourceChunkIds || []).includes(c.chunkId))
    .map((c) => c.content)
    .join('\n\n') || chunks[0]?.content || '';

  const prompt = buildQuestionRepairPrompt({
    brokenQuestion,
    failureReasons,
    contextChunkText: relevantChunkText.slice(0, 3000),
  });

  try {
    const response = await groqClient.complete(
      [
        { role: 'system', content: SYSTEM_PROMPT_ASSESSMENT },
        { role: 'user', content: prompt },
      ],
      {
        model: DEFAULT_GROQ_MODELS.fast,
        temperature: 0.1,
        jsonMode: true,
        timeoutMs: 15000,
      }
    );

    const parsed = JSON.parse(response.content);
    const candidate = parsed.question && Array.isArray(parsed.options) ? parsed : parsed.questions?.[0];
    if (!candidate) return null;

    const validation = validateQuestion(candidate, { chunks });
    if (!validation.isValid) return null;

    return {
      ...candidate,
      questionId: brokenQuestion.questionId || `q_${Math.random().toString(36).substr(2, 7)}`,
      validationStatus: validation.status,
      validationIssues: validation.issues,
    };
  } catch {
    return null;
  }
}
