import { motion } from 'motion/react';
import { getPersonaMeta } from '@/data/personas';
import {
  calculateDimensionScore,
  CHOICE_LABELS,
  computeQuestionContribution,
  DIMENSION_META,
} from '@/domain/scoring';
import type { AnswerRecord, ResolvedQuestion } from '@/domain/types';

export interface TransparentInspectorProps {
  question: ResolvedQuestion;
  questions: readonly ResolvedQuestion[];
  answers: Readonly<Record<string, AnswerRecord>>;
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function TransparentInspector({
  question,
  questions,
  answers,
}: TransparentInspectorProps) {
  const meta = DIMENSION_META[question.dimension];
  const answer = answers[question.id];
  const contribution = computeQuestionContribution(question, answer);
  const dimScore = calculateDimensionScore(questions, answers, question.dimension);
  const sourceLabel =
    question.source === 'base'
      ? '通用基准'
      : `场景覆写 · ${getPersonaMeta(question.source).label}`;

  const w = question.weight;
  const isFirstDominant = dimScore.netScore >= 0;
  const barWidth =
    dimScore.maxPossibleScore === 0
      ? 0
      : Math.min(50, Math.round((Math.abs(dimScore.netScore) / dimScore.maxPossibleScore) * 50));

  return (
    <motion.aside
      aria-label="透明计分面板"
      data-testid="transparent-inspector"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-[var(--accent)]/25 bg-[var(--surface-card)] p-4 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent-text)]">
          {meta.code} · {meta.firstLabel}—{meta.secondLabel}
        </span>
        <span className="tabular-nums inline-flex items-center rounded-lg bg-[var(--surface-secondary)] px-2.5 py-1 font-medium text-[var(--label-primary)]">
          权重 ×{w}
        </span>
        <span className="tabular-nums inline-flex items-center rounded-lg bg-[var(--surface-secondary)] px-2.5 py-1 text-[var(--label-secondary)]">
          A → {question.poleA} / B → {question.poleB}
        </span>
        <span className="inline-flex items-center rounded-lg bg-[var(--surface-secondary)] px-2.5 py-1 text-[var(--label-secondary)]">
          {sourceLabel}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
        {!answer ? (
          <div className="tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--label-secondary)]">
            <span>分值映射：</span>
            <span>
              非常像 A ({question.poleA} +{2 * w})
            </span>
            <span>
              偏像 A ({question.poleA} +{w})
            </span>
            <span>
              偏像 B ({question.poleB} +{w})
            </span>
            <span>
              非常像 B ({question.poleB} +{2 * w})
            </span>
          </div>
        ) : answer.kind === 'skipped' ? (
          <div className="font-medium text-[var(--label-secondary)]">
            已跳过 · 从 {meta.code} 有效满分分母中剔除（-{2 * w} 基数）
          </div>
        ) : (
          <div className="tabular-nums flex flex-wrap items-center gap-2">
            <span className="text-[var(--label-secondary)]">
              已选：{CHOICE_LABELS[answer.level]}
            </span>
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent-text)]">
              本题贡献 {contribution.targetPole} +{contribution.points}（净分{' '}
              {formatSigned(contribution.signedDelta)}）
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
        <div className="tabular-nums flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--label-primary)]">
            {dimScore.firstPole} {dimScore.firstPercent}%
          </span>
          <span className="text-[var(--label-secondary)]">
            {dimScore.maxPossibleScore === 0
              ? `待作答 · 50% / 50%`
              : `净分 ${formatSigned(dimScore.netScore)} · 有效满分 ${dimScore.maxPossibleScore} · 已答 ${dimScore.answeredCount} 题`}
          </span>
          <span className="font-semibold text-[var(--label-primary)]">
            {dimScore.secondPole} {dimScore.secondPercent}%
          </span>
        </div>

        <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
          <div
            className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[var(--border-strong)]"
            aria-hidden="true"
          />
          {barWidth > 0 && (
            <motion.div
              className="absolute inset-y-0 rounded-full bg-[var(--accent)]"
              initial={false}
              animate={{
                left: isFirstDominant ? `${50 - barWidth}%` : '50%',
                width: `${barWidth}%`,
              }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            />
          )}
        </div>
      </div>
    </motion.aside>
  );
}
