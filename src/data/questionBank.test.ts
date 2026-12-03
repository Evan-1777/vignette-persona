import { describe, expect, it } from 'vitest';
import { PERSONAS } from '@/data/personas';
import { getPersonaPortrait, TYPE_PORTRAITS } from '@/data/portraits';
import { getInterleavedQuestions } from '@/data/questionBank';
import { DIMENSIONS } from '@/domain/scoring';
import type { PersonaId } from '@/domain/types';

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

describe('questionBank & personas & portraits', () => {
  const personaIds: PersonaId[] = ['workplace', 'student', 'homemaker', 'youth'];

  it('exposes 4 distinct personas', () => {
    expect(PERSONAS).toHaveLength(4);
    expect(PERSONAS.map((p) => p.id)).toEqual(personaIds);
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
