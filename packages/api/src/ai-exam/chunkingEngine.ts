import type { DocumentChunk } from '@ltvquiz/shared';

const TARGET_CHUNK_TOKENS = 1000;
const MAX_CHUNK_TOKENS = 1400;
const OVERLAP_TOKENS = 100;
const CHARS_PER_TOKEN = 3.6;

export function normalizeDocumentText(text: string): string {
  if (!text) return '';

  return text
    .normalize('NFC')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Remove null bytes and invisible control characters while preserving tab and newline
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Collapse horizontal whitespace
    .replace(/[ \t]+/g, ' ')
    // Trim trailing spaces before newline and leading spaces after newline
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    // Collapse excess blank lines to at most two
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function splitIntoStructureChunks(text: string): DocumentChunk[] {
  const normalized = normalizeDocumentText(text);
  if (!normalized) return [];

  const totalTokens = estimateTokenCount(normalized);
  if (totalTokens <= MAX_CHUNK_TOKENS) {
    return [
      {
        chunkId: 'chunk_1',
        content: normalized,
        tokenEstimate: totalTokens,
        wordCount: normalized.split(/\s+/).filter(Boolean).length,
      },
    ];
  }

  // Split by headings (markdown headers or Vietnamese chapter/section patterns)
  const headingRegex = /(?:^|\n)(?=(?:#{1,3}\s+|Chương\s+[IVXLCDM0-9]+|Bài\s+\d+|Phần\s+[IVXLCDM0-9]+|Mục\s+\d+))/gi;
  const rawSections = normalized.split(headingRegex).map((s) => s.trim()).filter(Boolean);

  const chunks: DocumentChunk[] = [];
  let chunkIndex = 1;

  for (const section of rawSections) {
    const sectionTokens = estimateTokenCount(section);

    if (sectionTokens <= MAX_CHUNK_TOKENS) {
      const headingMatch = section.match(/^(?:#{1,3}\s+|Chương\s+[^\n]+|Bài\s+[^\n]+|Phần\s+[^\n]+)/i);
      chunks.push({
        chunkId: `chunk_${chunkIndex++}`,
        heading: headingMatch ? headingMatch[0].replace(/^#+\s*/, '').trim() : undefined,
        content: section,
        tokenEstimate: sectionTokens,
        wordCount: section.split(/\s+/).filter(Boolean).length,
      });
      continue;
    }

    // Split large sections by paragraphs
    const paragraphs = section.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
    let currentBuffer: string[] = [];
    let currentTokens = 0;

    for (const paragraph of paragraphs) {
      const pTokens = estimateTokenCount(paragraph);

      if (currentTokens + pTokens > TARGET_CHUNK_TOKENS && currentBuffer.length > 0) {
        const chunkContent = currentBuffer.join('\n\n');
        chunks.push({
          chunkId: `chunk_${chunkIndex++}`,
          content: chunkContent,
          tokenEstimate: estimateTokenCount(chunkContent),
          wordCount: chunkContent.split(/\s+/).filter(Boolean).length,
        });

        // Retain last paragraph for context overlap
        const lastP = currentBuffer[currentBuffer.length - 1];
        const lastPTokens = estimateTokenCount(lastP);
        if (lastPTokens <= OVERLAP_TOKENS) {
          currentBuffer = [lastP, paragraph];
          currentTokens = lastPTokens + pTokens;
        } else {
          currentBuffer = [paragraph];
          currentTokens = pTokens;
        }
      } else {
        currentBuffer.push(paragraph);
        currentTokens += pTokens;
      }
    }

    if (currentBuffer.length > 0) {
      const chunkContent = currentBuffer.join('\n\n');
      chunks.push({
        chunkId: `chunk_${chunkIndex++}`,
        content: chunkContent,
        tokenEstimate: estimateTokenCount(chunkContent),
        wordCount: chunkContent.split(/\s+/).filter(Boolean).length,
      });
    }
  }

  return chunks;
}
