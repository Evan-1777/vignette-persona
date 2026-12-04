import { motion } from 'motion/react';
import { CenterAxisTrack } from '@/components/ui/CenterAxisTrack';
import { getPersonaMeta } from '@/data/personas';
import {
  calculateDimensionScore,
  CHOICE_LABELS,
  computeQuestionContribution,
  DIMENSION_META,
} from '@/domain/scoring';
import type { AnswerRecord, ResolvedQuestion } from '@/domain/types';
import { cn } from '@/lib/cn';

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
  const isFirstSide = dimScore.netScore >= 0;
  const isSecondContribution = contribution.targetPole === dimScore.secondPole;

  return (
    <motion.aside
      aria-label="透明计分面板"
      data-testid="transparent-inspector"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden"
    >
      <div className="rounded-[20px] border border-[var(--accent)]/25 bg-[var(--surface-card)] p-4 shadow-[var(--highlight-surface),var(--shadow-card)]">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent-text)]">
            {meta.code} · {meta.firstLabel}—{meta.secondLabel}
          </span>
          <span className="tabular-nums inline-flex items-center rounded-lg bg-[var(--surface-well)] px-2.5 py-1 font-medium text-[var(--label-primary)]">
            权重 ×{w}
          </span>
          <span className="tabular-nums inline-flex items-center rounded-lg bg-[var(--surface-well)] px-2.5 py-1 text-[var(--label-secondary)]">
            A → {question.poleA} / B → {question.poleB}
          </span>
          <span className="inline-flex items-center rounded-lg bg-[var(--surface-well)] px-2.5 py-1 text-[var(--label-secondary)]">
            {sourceLabel}
          </span>
        </div>

        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3 text-xs">
          {!answer ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[var(--label-secondary)]">
                <span>四档分值映射</span>
                <span className="rounded-md bg-[var(--surface-well)] px-2 py-0.5 font-medium text-[var(--label-tertiary)]">
                  待作答
                </span>
              </div>
              <div className="tabular-nums grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                <div className="rounded-lg bg-[var(--surface-well)] px-2.5 py-1.5 text-center text-[var(--label-secondary)]">
                  非常像 A ({question.poleA} +{2 * w})
                </div>
                <div className="rounded-lg bg-[var(--surface-well)] px-2.5 py-1.5 text-center text-[var(--label-secondary)]">
                  偏像 A ({question.poleA} +{w})
                </div>
                <div className="rounded-lg bg-[var(--surface-well)] px-2.5 py-1.5 text-center text-[var(--label-secondary)]">
                  偏像 B ({question.poleB} +{w})
                </div>
                <div className="rounded-lg bg-[var(--surface-well)] px-2.5 py-1.5 text-center text-[var(--label-secondary)]">
                  非常像 B ({question.poleB} +{2 * w})
                </div>
              </div>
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
              <span
                className={cn(
                  'rounded-md px-2 py-0.5 font-semibold',
                  isSecondContribution
                    ? 'bg-[var(--pole-b-soft)] text-[var(--pole-b-text)]'
                    : 'bg-[var(--accent-soft)] text-[var(--accent-text)]',
                )}
              >
                本题贡献 {contribution.targetPole} +{contribution.points}（净分{' '}
                {formatSigned(contribution.signedDelta)}）
              </span>
            </div>
          )}
        </div>

        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="tabular-nums flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--label-primary)]">
              {dimScore.firstPole} {dimScore.firstPercent}%
            </span>
            <span className="text-center text-[var(--label-secondary)]">
              {dimScore.maxPossibleScore === 0
                ? '待作答 · 50% / 50%'
                : `净分 ${formatSigned(dimScore.netScore)} · 有效满分 ${dimScore.maxPossibleScore} · 已答 ${dimScore.answeredCount} 题`}
            </span>
            <span className="font-semibold text-[var(--label-primary)]">
              {dimScore.secondPole} {dimScore.secondPercent}%
            </span>
          </div>

          <CenterAxisTrack
            firstPercent={dimScore.firstPercent}
            isFirstSide={isFirstSide}
            isNeutral={dimScore.maxPossibleScore === 0 || dimScore.isTie}
            className="mt-1.5 h-2"
          />
        </div>
      </div>
    </motion.aside>
  );
}