import type {
  AnswerRecord,
  AssessmentResult,
  ChoiceLevel,
  DimensionId,
  DimensionScore,
  EducationMeta,
  LedgerEntry,
  PersonaMeta,
  PersonaPortrait,
  Pole,
  ResolvedQuestion,
  TieBreakReason,
} from '@/domain/types';

export const DIMENSIONS: readonly DimensionId[] = ['EI', 'SN', 'TF', 'JP'] as const;

export const DIMENSION_POLES: Record<DimensionId, readonly [Pole, Pole]> = {
  EI: ['E', 'I'],
  SN: ['S', 'N'],
  TF: ['T', 'F'],
  JP: ['J', 'P'],
};

export const DIMENSION_META: Record<
  DimensionId,
  {
    code: string;
    name: string;
    firstLabel: string;
    secondLabel: string;
  }
> = {
  EI: { code: 'E / I', name: '能量流向', firstLabel: '外倾', secondLabel: '内倾' },
  SN: { code: 'S / N', name: '信息获取', firstLabel: '实感', secondLabel: '直觉' },
  TF: { code: 'T / F', name: '决策依据', firstLabel: '思考', secondLabel: '情感' },
  JP: { code: 'J / P', name: '生活节奏', firstLabel: '判断', secondLabel: '感知' },
};

export const MAX_SKIPS_PER_DIMENSION = 2;

export const CHOICE_MULTIPLIER: Record<ChoiceLevel, number> = {
  strongA: 2,
  leanA: 1,
  leanB: -1,
  strongB: -2,
};

export const CHOICE_LABELS: Record<ChoiceLevel, string> = {
  strongA: '非常像 A',
  leanA: '偏像 A',
  leanB: '偏像 B',
  strongB: '非常像 B',
};

export interface SkipUsage {
  used: number;
  remaining: number;
  limit: number;
}

export interface QuestionContribution {
  signedDelta: number;
  targetPole: Pole | null;
  points: number;
}

export function getDimensionSkipUsage(
  questions: readonly ResolvedQuestion[],
  answers: Readonly<Record<string, AnswerRecord>>,
  dimension: DimensionId,
): SkipUsage {
  let used = 0;
  for (const question of questions) {
    if (question.dimension !== dimension) continue;
    if (answers[question.id]?.kind === 'skipped') {
      used += 1;
    }
  }
  return {
    used,
    remaining: Math.max(0, MAX_SKIPS_PER_DIMENSION - used),
    limit: MAX_SKIPS_PER_DIMENSION,
  };
}

export function canSkipQuestion(
  questions: readonly ResolvedQuestion[],
  answers: Readonly<Record<string, AnswerRecord>>,
  questionId: string,
): boolean {
  const question = questions.find((item) => item.id === questionId);
  if (!question) return false;
  if (answers[questionId]?.kind === 'skipped') return true;
  return getDimensionSkipUsage(questions, answers, question.dimension).used < MAX_SKIPS_PER_DIMENSION;
}

export function computeQuestionContribution(
  question: Pick<ResolvedQuestion, 'dimension' | 'weight' | 'poleA'>,
  answer: AnswerRecord | undefined | null,
): QuestionContribution {
  if (!answer || answer.kind !== 'choice') {
    return { signedDelta: 0, targetPole: null, points: 0 };
  }
  const [firstPole, secondPole] = DIMENSION_POLES[question.dimension];
  const polaritySign = question.poleA === firstPole ? 1 : -1;
  const signedDelta = CHOICE_MULTIPLIER[answer.level] * question.weight * polaritySign;
  const targetPole = signedDelta > 0 ? firstPole : secondPole;
  return {
    signedDelta,
    targetPole,
    points: Math.abs(signedDelta),
  };
}

export function calculateDimensionScore(
  questions: readonly ResolvedQuestion[],
  answers: Readonly<Record<string, AnswerRecord>>,
  dimension: DimensionId,
): DimensionScore {
  const [firstPole, secondPole] = DIMENSION_POLES[dimension];
  let netScore = 0;
  let maxPossibleScore = 0;
  let answeredCount = 0;
  let skippedCount = 0;
  let weight3Net = 0;
  let weight2Net = 0;

  for (const question of questions) {
    if (question.dimension !== dimension) continue;
    const answer = answers[question.id];
    if (!answer) continue;

    if (answer.kind === 'skipped') {
      skippedCount += 1;
      continue;
    }

    const { signedDelta } = computeQuestionContribution(question, answer);
    answeredCount += 1;
    maxPossibleScore += question.weight * 2;
    netScore += signedDelta;

    if (question.weight === 3) {
      weight3Net += signedDelta;
    } else if (question.weight === 2) {
      weight2Net += signedDelta;
    }
  }

  if (maxPossibleScore === 0) {
    return {
      dimension,
      firstPole,
      secondPole,
      netScore: 0,
      maxPossibleScore: 0,
      firstPercent: 50,
      secondPercent: 50,
      dominantPole: null,
      answeredCount: 0,
      skippedCount,
      isTie: false,
    };
  }

  const firstPercent = Math.round(((netScore + maxPossibleScore) / (2 * maxPossibleScore)) * 100);
  const secondPercent = 100 - firstPercent;

  if (netScore > 0) {
    return {
      dimension,
      firstPole,
      secondPole,
      netScore,
      maxPossibleScore,
      firstPercent,
      secondPercent,
      dominantPole: firstPole,
      answeredCount,
      skippedCount,
      isTie: false,
    };
  }

  if (netScore < 0) {
    return {
      dimension,
      firstPole,
      secondPole,
      netScore,
      maxPossibleScore,
      firstPercent,
      secondPercent,
      dominantPole: secondPole,
      answeredCount,
      skippedCount,
      isTie: false,
    };
  }

  let dominantPole: Pole = firstPole;
  let tieBreakReason: TieBreakReason = 'default-first';
  if (weight3Net !== 0) {
    dominantPole = weight3Net > 0 ? firstPole : secondPole;
    tieBreakReason = 'weight3';
  } else if (weight2Net !== 0) {
    dominantPole = weight2Net > 0 ? firstPole : secondPole;
    tieBreakReason = 'weight2';
  }

  return {
    dimension,
    firstPole,
    secondPole,
    netScore: 0,
    maxPossibleScore,
    firstPercent: 50,
    secondPercent: 50,
    dominantPole,
    answeredCount,
    skippedCount,
    isTie: true,
    tieBreakReason,
  };
}

export function calculateAssessmentResult(
  questions: readonly ResolvedQuestion[],
  answers: Readonly<Record<string, AnswerRecord>>,
): AssessmentResult {
  const dimensionList = DIMENSIONS.map((dimension) =>
    calculateDimensionScore(questions, answers, dimension),
  );

  const dimensions: Record<DimensionId, DimensionScore> = {
    EI: dimensionList[0],
    SN: dimensionList[1],
    TF: dimensionList[2],
    JP: dimensionList[3],
  };

  const typeCode = dimensionList
    .map((score) => score.dominantPole ?? score.firstPole)
    .join('');

  let answeredCount = 0;
  let skippedCount = 0;

  const ledger: LedgerEntry[] = questions.map((question) => {
    const answer = answers[question.id] ?? null;
    if (answer?.kind === 'choice') answeredCount += 1;
    if (answer?.kind === 'skipped') skippedCount += 1;
    const { signedDelta, targetPole, points } = computeQuestionContribution(question, answer);

    return {
      orderIndex: question.orderIndex,
      questionId: question.id,
      dimension: question.dimension,
      scenario: question.scenario,
      source: question.source,
      isOverridden: question.isOverridden,
      poleA: question.poleA,
      poleB: question.poleB,
      weight: question.weight,
      answer,
      signedDelta,
      targetPole,
      points,
      excludedFromDenominator: answer?.kind === 'skipped',
    };
  });

  return {
    typeCode,
    dimensions,
    dimensionList,
    ledger,
    answeredCount,
    skippedCount,
    totalQuestions: questions.length,
  };
}

export function formatResultMarkdown(
  result: AssessmentResult,
  persona: PersonaMeta,
  portrait: PersonaPortrait,
  education?: EducationMeta,
): string {
  const dimensionLines = result.dimensionList.map((score) => {
    const meta = DIMENSION_META[score.dimension];
    const tieTag = score.isTie ? '（临界均衡）' : '';
    return `- ${meta.code}：${score.firstPole} ${score.firstPercent}% / ${score.secondPole} ${score.secondPercent}%（净分 ${score.netScore > 0 ? `+${score.netScore}` : score.netScore}，有效满分 ${score.maxPossibleScore}，计入 ${score.answeredCount}/9 题${tieTag}）`;
  });

  const contextParts = [`身份语境：${persona.label}`];
  if (education) {
    contextParts.push(`语言场景：${education.label}`);
  }
  contextParts.push(`有效作答 ${result.answeredCount} 题`, `跳过 ${result.skippedCount} 题`);

  return [
    `# ${result.typeCode} · ${portrait.title}`,
    contextParts.join('｜'),
    '',
    '## 四维度分布',
    ...dimensionLines,
    '',
    '## 身份化画像',
    portrait.summary,
    ...portrait.personaInsights.map((line) => `- ${line}`),
    `- 平衡建议：${portrait.blindSpot}`,
  ].join('\n');
}
