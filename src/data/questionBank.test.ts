import { describe, expect, it } from 'vitest';
import { EDUCATION_LEVELS, PERSONAS } from '@/data/personas';
import { getPersonaPortrait, TYPE_PORTRAITS } from '@/data/portraits';
import {
  drawQuestionIds,
  formatQuestionSource,
  getDefaultQuestionIds,
  getInterleavedQuestions,
  resolveQuestionsByIds,
} from '@/data/questionBank';
import { BASE_QUESTIONS } from '@/data/questions.base';
import { DIMENSIONS, DIMENSION_POLES } from '@/domain/scoring';
import type { EducationLevel, PersonaId, QuestionWeight } from '@/domain/types';

const WORKPLACE_FORBIDDEN_FOR_NON_WORKERS = [
  'KPI',
  '团建',
  '同事',
  '老板',
  '酒局',
  '加班',
  '周报',
  '绩效',
  '工位',
  '客户',
  '职场',
];

const SCHOOL_FORBIDDEN_FOR_WORKPLACE = ['班主任', '作业本', '家长会', '寒暑假', '书包'];

const ELEMENTARY_FORBIDDEN_WORDS = [
  '甘特表',
  '工作坊',
  '论点框架',
  '时代脉络',
  '生活动线',
  '两三个坑',
  '电子设备',
  '网盘',
  '播客',
  '咖啡馆',
  '博物馆',
  '书桌',
  '手机',
  '电脑',
  '文件夹',
  '待办工具',
  '收藏夹',
  '数据报表',
  '里程碑',
  '逻辑漏洞',
  '综合指标',
  '接口人',
  '复盘',
];

describe('questionBank & personas & portraits', () => {
  const personaIds: PersonaId[] = ['workplace', 'student', 'homemaker', 'youth'];
  const educationIds: EducationLevel[] = ['elementary', 'secondary', 'higher'];

  it('exposes 4 distinct personas and 3 education levels', () => {
    expect(PERSONAS).toHaveLength(4);
    expect(PERSONAS.map((p) => p.id)).toEqual(personaIds);
    expect(EDUCATION_LEVELS).toHaveLength(3);
    expect(EDUCATION_LEVELS.map((e) => e.id)).toEqual(educationIds);
  });

  it('maintains 48 base questions with 12 per dimension and 2:2 polarity per weight bucket', () => {
    expect(BASE_QUESTIONS).toHaveLength(48);

    for (const dim of DIMENSIONS) {
      const [firstPole, secondPole] = DIMENSION_POLES[dim];
      const dimSubset = BASE_QUESTIONS.filter((q) => q.dimension === dim);
      expect(dimSubset).toHaveLength(12);

      for (const weight of [3, 2, 1] as readonly QuestionWeight[]) {
        const weightBucket = dimSubset.filter((q) => q.weight === weight);
        expect(weightBucket).toHaveLength(4);
        expect(weightBucket.filter((q) => q.poleA === firstPole)).toHaveLength(2);
        expect(weightBucket.filter((q) => q.poleA === secondPole)).toHaveLength(2);
      }
    }
  });

  it('draws 36 stratified interleaved questions with real randomness across unmocked calls', () => {
    const draws = Array.from({ length: 6 }, () => drawQuestionIds());
    for (const ids of draws) {
      expect(ids).toHaveLength(36);
      expect(new Set(ids).size).toBe(36);

      const resolved = resolveQuestionsByIds('workplace', 'higher', ids);
      expect(resolved).toHaveLength(36);
      for (let i = 1; i < resolved.length; i += 1) {
        expect(resolved[i].dimension).not.toBe(resolved[i - 1].dimension);
      }
      for (const dim of DIMENSIONS) {
        const subset = resolved.filter((q) => q.dimension === dim);
        expect(subset).toHaveLength(9);
        expect(subset.reduce((sum, q) => sum + q.weight, 0)).toBe(18);
      }
    }

    const distinctSignatures = new Set(draws.map((d) => d.join(',')));
    expect(distinctSignatures.size).toBeGreaterThan(1);
  });

  it('resolves all 4 personas x 3 education combinations and enforces elementary readability', () => {
    const basePoolIds = BASE_QUESTIONS.map((q) => q.id);

    for (const personaId of personaIds) {
      for (const educationLevel of educationIds) {
        const questions = resolveQuestionsByIds(personaId, educationLevel, basePoolIds);
        expect(questions).toHaveLength(48);
        for (const q of questions) {
          expect(q.scenario.prompt.length).toBeGreaterThan(5);
          expect(q.scenario.optionA.length).toBeGreaterThan(5);
          expect(q.scenario.optionB.length).toBeGreaterThan(5);

          if (educationLevel === 'elementary') {
            const text = `${q.scenario.prompt}${q.scenario.optionA}${q.scenario.optionB}`;
            for (const word of ELEMENTARY_FORBIDDEN_WORDS) {
              expect(
                text,
                `elementary/${personaId}/${q.id} should not include "${word}"`,
              ).not.toContain(word);
            }
          }
        }
      }
    }

    expect(formatQuestionSource('base')).toBe('通用基准');
    expect(formatQuestionSource('workplace')).toBe('场景覆写 · 职场人');
    expect(formatQuestionSource('elementary')).toBe('通俗适配 · 小学及以下');
    expect(formatQuestionSource('secondary')).toBe('通俗适配 · 中学');
    expect(getDefaultQuestionIds()).toHaveLength(36);
  });

  it.each(personaIds)(
    'builds 36 interleaved questions with balanced weights and polarity for %s',
    (personaId) => {
      const questions = getInterleavedQuestions(personaId);
      expect(questions).toHaveLength(36);

      // Interleaved: no two consecutive questions share the same dimension
      for (let i = 1; i < questions.length; i += 1) {
        expect(questions[i].dimension).not.toBe(questions[i - 1].dimension);
      }

      // Dimension counts, weight distribution (3x3 + 3x2 + 3x1 = 18), polarity mix
      for (const dim of DIMENSIONS) {
        const subset = questions.filter((q) => q.dimension === dim);
        expect(subset).toHaveLength(9);

        const w3 = subset.filter((q) => q.weight === 3).length;
        const w2 = subset.filter((q) => q.weight === 2).length;
        const w1 = subset.filter((q) => q.weight === 1).length;
        expect([w3, w2, w1]).toEqual([3, 3, 3]);

        const weightSum = subset.reduce((sum, q) => sum + q.weight, 0);
        expect(weightSum).toBe(18);

        const uniquePoleA = new Set(subset.map((q) => q.poleA));
        expect(uniquePoleA.size).toBe(2);
      }

      // Each persona has at least 5 genuine overrides
      const overridden = questions.filter((q) => q.isOverridden);
      expect(overridden.length).toBeGreaterThanOrEqual(5);
      for (const q of overridden) {
        expect(q.source).toBe(personaId);
        expect(q.scenario.prompt).not.toBe(q.baseScenario.prompt);
      }
    },
  );

  it('contains no out-of-context vocabulary across personas', () => {
    for (const nonWorker of ['youth', 'homemaker'] as const) {
      const questions = getInterleavedQuestions(nonWorker);
      for (const q of questions) {
        const text = `${q.scenario.prompt}${q.scenario.optionA}${q.scenario.optionB}`;
        for (const word of WORKPLACE_FORBIDDEN_FOR_NON_WORKERS) {
          expect(text, `${nonWorker}/${q.id} should not include "${word}"`).not.toContain(word);
        }
      }
    }

    const workplaceQuestions = getInterleavedQuestions('workplace');
    for (const q of workplaceQuestions) {
      const text = `${q.scenario.prompt}${q.scenario.optionA}${q.scenario.optionB}`;
      for (const word of SCHOOL_FORBIDDEN_FOR_WORKPLACE) {
        expect(text, `workplace/${q.id} should not include "${word}"`).not.toContain(word);
      }
    }
  });

  it('covers all 16 types × 4 personas portraits cleanly', () => {
    const typeCodes = Object.keys(TYPE_PORTRAITS);
    expect(typeCodes).toHaveLength(16);

    for (const code of typeCodes) {
      for (const personaId of personaIds) {
        const portrait = getPersonaPortrait(code, personaId);
        expect(portrait.code).toBe(code);
        expect(portrait.title.length).toBeGreaterThan(1);
        expect(portrait.summary.length).toBeGreaterThan(5);
        expect(portrait.strengths).toHaveLength(3);
        expect(portrait.personaInsights).toHaveLength(2);
        expect(portrait.personaInsights[0].length).toBeGreaterThan(5);
        expect(portrait.personaInsights[1].length).toBeGreaterThan(5);
      }
    }
  });
});
