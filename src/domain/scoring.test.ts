import { describe, expect, it } from 'vitest';
import { getEducationMeta, getPersonaMeta } from '@/data/personas';
import { getPersonaPortrait } from '@/data/portraits';
import { getInterleavedQuestions } from '@/data/questionBank';
import {
  calculateAssessmentResult,
  calculateDimensionScore,
  canSkipQuestion,
  computeQuestionContribution,
  DIMENSIONS,
  formatResultMarkdown,
  getDimensionSkipUsage,
  MAX_SKIPS_PER_DIMENSION,
} from '@/domain/scoring';
import type { AnswerRecord, ChoiceLevel, ResolvedQuestion } from '@/domain/types';

function choice(level: ChoiceLevel): AnswerRecord {
  return { kind: 'choice', level, answeredAt: 1700000000000 };
}

function skipped(): AnswerRecord {
  return { kind: 'skipped', answeredAt: 1700000000000 };
}

function chooseTowardPole(question: ResolvedQuestion, towardFirst: boolean, strong = true): AnswerRecord {
  const firstIsA = ['E', 'S', 'T', 'J'].includes(question.poleA);
  const pickA = towardFirst ? firstIsA : !firstIsA;
  const level: ChoiceLevel = pickA
    ? strong
      ? 'strongA'
      : 'leanA'
    : strong
      ? 'strongB'
      : 'leanB';
  return choice(level);
}

describe('scoring engine', () => {
  const questions = getInterleavedQuestions('workplace');

  it('normalizes polarity inversion accurately', () => {
    const invertedEi = questions.find((q) => q.dimension === 'EI' && q.poleA === 'I');
    expect(invertedEi).toBeDefined();
    if (!invertedEi) return;

    const contribA = computeQuestionContribution(invertedEi, choice('strongA'));
    expect(contribA.signedDelta).toBe(-2 * invertedEi.weight);
    expect(contribA.targetPole).toBe('I');
    expect(contribA.points).toBe(2 * invertedEi.weight);

    const contribB = computeQuestionContribution(invertedEi, choice('leanB'));
    expect(contribB.signedDelta).toBe(invertedEi.weight);
    expect(contribB.targetPole).toBe('E');
  });

  it('returns safe 50/50 without NaN when dimension has no answered questions yet', () => {
    const emptyScore = calculateDimensionScore(questions, {}, 'EI');
    expect(emptyScore.maxPossibleScore).toBe(0);
    expect(emptyScore.firstPercent).toBe(50);
    expect(emptyScore.secondPercent).toBe(50);
    expect(emptyScore.dominantPole).toBeNull();
    expect(emptyScore.isTie).toBe(false);
    expect(Number.isNaN(emptyScore.firstPercent)).toBe(false);

    const eiFirst = questions.find((q) => q.dimension === 'EI')!;
    const onlySkipped = calculateDimensionScore(questions, { [eiFirst.id]: skipped() }, 'EI');
    expect(onlySkipped.maxPossibleScore).toBe(0);
    expect(onlySkipped.skippedCount).toBe(1);
    expect(onlySkipped.firstPercent).toBe(50);
    expect(onlySkipped.dominantPole).toBeNull();
  });

  it('produces exact 100/0 extremes for ESTJ and INFP', () => {
    const allFirstAnswers: Record<string, AnswerRecord> = {};
    const allSecondAnswers: Record<string, AnswerRecord> = {};
    for (const q of questions) {
      allFirstAnswers[q.id] = chooseTowardPole(q, true, true);
      allSecondAnswers[q.id] = chooseTowardPole(q, false, true);
    }

    const estj = calculateAssessmentResult(questions, allFirstAnswers);
    expect(estj.typeCode).toBe('ESTJ');
    for (const dim of estj.dimensionList) {
      expect(dim.netScore).toBe(36);
      expect(dim.maxPossibleScore).toBe(36);
      expect(dim.firstPercent).toBe(100);
      expect(dim.secondPercent).toBe(0);
    }

    const infp = calculateAssessmentResult(questions, allSecondAnswers);
    expect(infp.typeCode).toBe('INFP');
    for (const dim of infp.dimensionList) {
      expect(dim.netScore).toBe(-36);
      expect(dim.maxPossibleScore).toBe(36);
      expect(dim.firstPercent).toBe(0);
      expect(dim.secondPercent).toBe(100);
    }
  });

  it('excludes skipped questions from both numerator and denominator and enforces quota', () => {
    const eiQuestions = questions.filter((q) => q.dimension === 'EI');
    const answers: Record<string, AnswerRecord> = {};

    // Skip two weight-3 questions (ei-1 and ei-2 => removes 2*(3+3) = 12 from maxPossibleScore 36 => 24)
    answers[eiQuestions[0].id] = skipped();
    answers[eiQuestions[1].id] = skipped();

    expect(getDimensionSkipUsage(questions, answers, 'EI')).toEqual({
      used: 2,
      remaining: 0,
      limit: MAX_SKIPS_PER_DIMENSION,
    });
    // Third skip in same dimension must be blocked, while already-skipped item stays true
    expect(canSkipQuestion(questions, answers, eiQuestions[2].id)).toBe(false);
    expect(canSkipQuestion(questions, answers, eiQuestions[0].id)).toBe(true);

    // Answer remaining 7 EI questions strongly toward E
    for (let i = 2; i < eiQuestions.length; i += 1) {
      answers[eiQuestions[i].id] = chooseTowardPole(eiQuestions[i], true, true);
    }

    const score = calculateDimensionScore(questions, answers, 'EI');
    expect(score.answeredCount).toBe(7);
    expect(score.skippedCount).toBe(2);
    expect(score.maxPossibleScore).toBe(24);
    expect(score.netScore).toBe(24);
    expect(score.firstPercent).toBe(100);
    expect(score.secondPercent).toBe(0);

    // Re-answering a skipped question automatically restores skip quota to 1
    answers[eiQuestions[0].id] = chooseTowardPole(eiQuestions[0], false, false);
    expect(getDimensionSkipUsage(questions, answers, 'EI').remaining).toBe(1);
    expect(canSkipQuestion(questions, answers, eiQuestions[2].id)).toBe(true);
  });

  it('breaks 50/50 ties using high-weight question net score first', () => {
    const snQuestions = questions.filter((q) => q.dimension === 'SN');
    // w3 items: indices 0,1,2; w2 items: indices 3,4,5; w1 items: indices 6,7,8
    const answers: Record<string, AnswerRecord> = {};
    // Make weight-3 net = -6 (toward N): q0 -> +6, q1 -> -6, q2 -> -6 => w3Net = -6
    answers[snQuestions[0].id] = chooseTowardPole(snQuestions[0], true, true);
    answers[snQuestions[1].id] = chooseTowardPole(snQuestions[1], false, true);
    answers[snQuestions[2].id] = chooseTowardPole(snQuestions[2], false, true);
    // Offset with weight-2 net = +6: q3 -> +4, q4 -> +4, q5 -> -2 => w2Net = +6
    answers[snQuestions[3].id] = chooseTowardPole(snQuestions[3], true, true);
    answers[snQuestions[4].id] = chooseTowardPole(snQuestions[4], true, true);
    answers[snQuestions[5].id] = chooseTowardPole(snQuestions[5], false, false);
    // Weight-1 net = 0: q6 -> +2, q7 -> -2, q8 skipped
    answers[snQuestions[6].id] = chooseTowardPole(snQuestions[6], true, true);
    answers[snQuestions[7].id] = chooseTowardPole(snQuestions[7], false, true);
    answers[snQuestions[8].id] = skipped();

    const tied = calculateDimensionScore(questions, answers, 'SN');
    expect(tied.netScore).toBe(0);
    expect(tied.firstPercent).toBe(50);
    expect(tied.secondPercent).toBe(50);
    expect(tied.isTie).toBe(true);
    expect(tied.dominantPole).toBe('N');
    expect(tied.tieBreakReason).toBe('weight3');
  });

  it('guarantees ledger entry sums strictly equal each dimension netScore', () => {
    const answers: Record<string, AnswerRecord> = {};
    questions.forEach((q, idx) => {
      if (idx === 0 || idx === 5) {
        answers[q.id] = skipped();
      } else {
        answers[q.id] = choice((['strongA', 'leanA', 'leanB', 'strongB'] as const)[idx % 4]);
      }
    });

    const result = calculateAssessmentResult(questions, answers);
    expect(result.ledger).toHaveLength(36);
    expect(result.answeredCount).toBe(34);
    expect(result.skippedCount).toBe(2);

    for (const dim of DIMENSIONS) {
      const ledgerSum = result.ledger
        .filter((entry) => entry.dimension === dim)
        .reduce((acc, entry) => acc + entry.signedDelta, 0);
      expect(ledgerSum).toBe(result.dimensions[dim].netScore);
    }

    const markdown = formatResultMarkdown(
      result,
      getPersonaMeta('workplace'),
      getPersonaPortrait(result.typeCode, 'workplace'),
      getEducationMeta('elementary'),
    );
    expect(markdown).toContain('身份语境：职场人｜语言场景：小学及以下');
  });
});
