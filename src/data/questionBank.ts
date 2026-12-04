import { EDUCATION_MAP, getEducationMeta, getPersonaMeta } from '@/data/personas';
import { BASE_QUESTIONS } from '@/data/questions.base';
import { EDUCATION_OVERRIDES } from '@/data/questions.education';
import { QUESTION_OVERRIDES } from '@/data/questions.overrides';
import { DIMENSIONS } from '@/domain/scoring';
import type {
  BaseQuestion,
  DimensionId,
  EducationLevel,
  PersonaId,
  QuestionWeight,
  ResolvedQuestion,
} from '@/domain/types';

export const SESSION_QUESTION_COUNT = 36;
const QUESTIONS_PER_DIMENSION = 9;
const PER_WEIGHT_BUCKET_DRAW_COUNT = 3;
const WEIGHTS: readonly QuestionWeight[] = [3, 2, 1];

const BASE_QUESTION_MAP: ReadonlyMap<string, BaseQuestion> = new Map(
  BASE_QUESTIONS.map((q) => [q.id, q]),
);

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

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const raw = rng();
    const bounded = Number.isFinite(raw) ? Math.min(0.999999999, Math.max(0, raw)) : 0;
    const j = Math.floor(bounded * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 返回固定兼容的默认 36 题 ID 序列（取各维度前 9 题按 EI → SN → TF → JP 交错），
 * 主要用于迁移缺少 questionIds 的旧版本地存档与稳定兼容调用。
 */
export function getDefaultQuestionIds(): string[] {
  const ids: string[] = [];
  for (let round = 0; round < QUESTIONS_PER_DIMENSION; round += 1) {
    for (const dimension of DIMENSIONS) {
      const question = GROUPED_BASE[dimension][round];
      if (question) {
        ids.push(question.id);
      }
    }
  }
  return ids;
}

/**
 * 校验会话题号数组是否为合法且无重复的 36 道题库有效 ID。
 */
export function isValidQuestionIds(raw: unknown): raw is string[] {
  if (!Array.isArray(raw) || raw.length !== SESSION_QUESTION_COUNT) {
    return false;
  }
  const seen = new Set<string>();
  for (const id of raw) {
    if (typeof id !== 'string' || !BASE_QUESTION_MAP.has(id) || seen.has(id)) {
      return false;
    }
    seen.add(id);
  }
  return true;
}

/**
 * 分层随机抽题：从 4 维度 × 3 权重（3/2/1）共 12 个分层桶中各抽取 3 题，
 * 单维乱序后按 EI → SN → TF → JP 交错排布输出 36 个不重复题号（单维权重和恒为 18）。
 */
export function drawQuestionIds(rng: () => number = Math.random): string[] {
  const perDimension: Record<DimensionId, string[]> = {
    EI: [],
    SN: [],
    TF: [],
    JP: [],
  };

  for (const dimension of DIMENSIONS) {
    const dimQuestions = GROUPED_BASE[dimension];
    const picked: string[] = [];
    for (const weight of WEIGHTS) {
      const bucket = dimQuestions.filter((q) => q.weight === weight).map((q) => q.id);
      const sampled = shuffleWithRng(bucket, rng).slice(0, PER_WEIGHT_BUCKET_DRAW_COUNT);
      picked.push(...sampled);
    }
    perDimension[dimension] = shuffleWithRng(picked, rng);
  }

  const interleaved: string[] = [];
  for (let round = 0; round < QUESTIONS_PER_DIMENSION; round += 1) {
    for (const dimension of DIMENSIONS) {
      const id = perDimension[dimension][round];
      if (id) {
        interleaved.push(id);
      }
    }
  }

  return interleaved;
}

/**
 * 按统一顺序 base → persona → education 解析指定题号序列，生成有序情景题列表。
 */
export function resolveQuestionsByIds(
  personaId: PersonaId,
  educationLevel: EducationLevel,
  questionIds: readonly string[],
): ResolvedQuestion[] {
  const personaOverrides = QUESTION_OVERRIDES[personaId];
  const educationOverrides = EDUCATION_OVERRIDES[educationLevel];
  const resolved: ResolvedQuestion[] = [];

  for (const id of questionIds) {
    const base = BASE_QUESTION_MAP.get(id);
    if (!base) continue;

    let scenario = base.baseScenario;
    let source: ResolvedQuestion['source'] = 'base';
    let isOverridden = false;

    const personaOverride = personaOverrides[base.id];
    if (personaOverride) {
      scenario = personaOverride;
      source = personaId;
      isOverridden = true;
    }

    const educationOverride = educationOverrides?.[base.id];
    if (educationOverride) {
      scenario = educationOverride;
      source = educationLevel;
      isOverridden = true;
    }

    resolved.push({
      ...base,
      orderIndex: resolved.length + 1,
      scenario,
      isOverridden,
      source,
    });
  }

  return resolved;
}

/**
 * 生成按 EI → SN → TF → JP 交错的 36 道已解析情景题。
 * 默认按大专及以上与默认 36 题兼容序列返回，也可传入自定义学历与抽题序列。
 */
export function getInterleavedQuestions(
  personaId: PersonaId,
  educationLevel: EducationLevel = 'higher',
  questionIds: readonly string[] = getDefaultQuestionIds(),
): ResolvedQuestion[] {
  return resolveQuestionsByIds(personaId, educationLevel, questionIds);
}

/**
 * 统一格式化题目文案来源标签（用于透明计分仪与计分账单）。
 */
export function formatQuestionSource(source: ResolvedQuestion['source']): string {
  if (source === 'base') {
    return '通用基准';
  }
  if (Object.prototype.hasOwnProperty.call(EDUCATION_MAP, source)) {
    return `通俗适配 · ${getEducationMeta(source as EducationLevel).label}`;
  }
  return `场景覆写 · ${getPersonaMeta(source as PersonaId).label}`;
}
