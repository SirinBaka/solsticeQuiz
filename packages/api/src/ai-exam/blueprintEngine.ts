import type {
  AiTopic,
  CognitiveLevel,
  ExamBlueprint,
  ExamBlueprintItem,
} from '@ltvquiz/shared';

const DEFAULT_COGNITIVE_WEIGHTS: Record<CognitiveLevel, number> = {
  nhan_biet: 0.4,
  thong_hieu: 0.3,
  van_dung: 0.2,
  van_dung_cao: 0.1,
};

const COGNITIVE_DIFFICULTY_MAP: Record<CognitiveLevel, 'easy' | 'medium' | 'hard'> = {
  nhan_biet: 'easy',
  thong_hieu: 'medium',
  van_dung: 'hard',
  van_dung_cao: 'hard',
};

// Distribute an integer total across weights using the Largest Remainder Method (Hamilton method)
export function allocateIntegerDistribution(
  total: number,
  weights: number[]
): number[] {
  if (total <= 0 || weights.length === 0) return weights.map(() => 0);

  const sumWeights = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (sumWeights === 0) {
    const base = Math.floor(total / weights.length);
    const rem = total % weights.length;
    return weights.map((_, i) => base + (i < rem ? 1 : 0));
  }

  const rawShares = weights.map((w) => (Math.max(0, w) / sumWeights) * total);
  const floors = rawShares.map(Math.floor);
  let remainder = total - floors.reduce((a, b) => a + b, 0);

  const remaindersWithIndex = rawShares
    .map((share, index) => ({
      index,
      remainder: share - floors[index],
    }))
    .sort((a, b) => b.remainder - a.remainder);

  for (let i = 0; i < remainder; i++) {
    const target = remaindersWithIndex[i % remaindersWithIndex.length].index;
    floors[target] += 1;
  }

  return floors;
}

export function generateExamBlueprint(params: {
  title?: string;
  totalQuestions: number;
  selectedTopics: AiTopic[];
  cognitiveLevels?: CognitiveLevel[];
}): ExamBlueprint {
  const {
    title = 'Đề thi trắc nghiệm',
    totalQuestions,
    selectedTopics,
    cognitiveLevels = ['nhan_biet', 'thong_hieu', 'van_dung', 'van_dung_cao'],
  } = params;

  if (selectedTopics.length === 0 || totalQuestions <= 0) {
    return {
      title,
      totalQuestions: 0,
      items: [],
    };
  }

  // 1. Distribute total questions across selected topics
  const topicWeights = selectedTopics.map((t) => Math.max(1, t.importanceScore || 3));
  const topicAllocations = allocateIntegerDistribution(totalQuestions, topicWeights);

  const items: ExamBlueprintItem[] = [];

  // 2. For each topic, distribute allocated questions across cognitive levels
  const activeLevels = cognitiveLevels.length > 0 ? cognitiveLevels : (['nhan_biet', 'thong_hieu'] as CognitiveLevel[]);
  const levelWeights = activeLevels.map((lvl) => DEFAULT_COGNITIVE_WEIGHTS[lvl] || 0.25);

  selectedTopics.forEach((topic, idx) => {
    const topicQuestionCount = topicAllocations[idx];
    if (topicQuestionCount <= 0) return;

    const levelAllocations = allocateIntegerDistribution(topicQuestionCount, levelWeights);

    activeLevels.forEach((level, lIdx) => {
      const count = levelAllocations[lIdx];
      if (count > 0) {
        items.push({
          topicId: topic.id,
          topicName: topic.name,
          cognitiveLevel: level,
          difficulty: COGNITIVE_DIFFICULTY_MAP[level],
          count,
          chunkIds: topic.sourceChunkIds || [],
        });
      }
    });
  });

  return {
    title,
    totalQuestions,
    items,
  };
}
