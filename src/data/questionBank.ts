import { BASE_QUESTIONS } from '@/data/questions.base';
import { QUESTION_OVERRIDES } from '@/data/questions.overrides';
import { DIMENSIONS } from '@/domain/scoring';
import type { BaseQuestion, DimensionId, PersonaId, ResolvedQuestion } from '@/domain/types';

function groupByDimension(questions: readonly BaseQuestion[]): Record<DimensionId, BaseQuestion[]> {
  const buckets: Record<DimensionId, BaseQuestion[]> = {
    EI: [],
    SN: [],
    TF: [],
    JP: [],
  };

  for (const question of questions) {
    buckets[question.dimension].push(question);
  }

  return buckets;
}

const GROUPED_BASE = groupByDimension(BASE_QUESTIONS);

/**
 * 按 EI → SN → TF → JP 循环交错生成 36 道已解析情景题，合并当前身份覆写文案。
 */
export function getInterleavedQuestions(personaId: PersonaId): ResolvedQuestion[] {
  const overrides = QUESTION_OVERRIDES[personaId];
  const resolved: ResolvedQuestion[] = [];
  const perDimensionCount = GROUPED_BASE.EI.length;

  for (let round = 0; round < perDimensionCount; round += 1) {
    for (const dimension of DIMENSIONS) {
      const base = GROUPED_BASE[dimension][round];
      if (!base) continue;

      const overrideScenario = overrides[base.id];
      const isOverridden = Boolean(overrideScenario);
      resolved.push({
        ...base,
        orderIndex: resolved.length + 1,
        scenario: overrideScenario ?? base.baseScenario,
        isOverridden,
        source: isOverridden ? personaId : 'base',
      });
    }
  }

  return resolved;
}
