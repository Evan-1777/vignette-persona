import { motion } from 'motion/react';
import { DIMENSION_META } from '@/domain/scoring';
import type { DimensionScore } from '@/domain/types';

export interface DimensionBarProps {
  score: DimensionScore;
  showRawNumbers: boolean;
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function DimensionBar({ score, showRawNumbers }: DimensionBarProps) {
  const meta = DIMENSION_META[score.dimension];
  const isFirstDominant = (score.dominantPole ?? score.firstPole) === score.firstPole;
  const distanceFromCenter = Math.abs(score.firstPercent - 50);
  const barWidthPercent = Math.min(50, distanceFromCenter);

  return (
    <div className="space-y-1.5" data-testid={`dimension-bar-${score.dimension}`}>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <div className="flex items-center gap-1.5">
          <span
            className={
              isFirstDominant
                ? 'font-semibold text-[var(--label-primary)]'
                : 'font-medium text-[var(--label-secondary)]'
            }
          >
            {score.firstPole} · {meta.firstLabel}
          </span>
          <span
            data-testid={`dimension-first-pct-${score.dimension}`}
            className="tabular-nums text-xs font-semibold text-[var(--label-primary)]"
          >
            {score.firstPercent}%
          </span>
        </div>

        <div className="tabular-nums flex items-center gap-2 text-xs text-[var(--label-tertiary)]">
          <span>{score.answeredCount}/9 题</span>
          {score.isTie && (
            <span className="rounded-md bg-[var(--surface-secondary)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--label-secondary)]">
              临界均衡
            </span>
          )}
          {showRawNumbers && (
            <span className="hidden sm:inline text-[var(--accent-text)]">
              净分 {formatSigned(score.netScore)} / 满分 {score.maxPossibleScore}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span
            data-testid={`dimension-second-pct-${score.dimension}`}
            className="tabular-nums text-xs font-semibold text-[var(--label-primary)]"
          >
            {score.secondPercent}%
          </span>
          <span
            className={
              !isFirstDominant
                ? 'font-semibold text-[var(--label-primary)]'
                : 'font-medium text-[var(--label-secondary)]'
            }
          >
            {meta.secondLabel} · {score.secondPole}
          </span>
        </div>
      </div>

      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
        <div
          className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[var(--border-strong)]"
          aria-hidden="true"
        />
        {barWidthPercent > 0 && (
          <motion.div
            className="absolute inset-y-0 rounded-full bg-[var(--accent)]"
            initial={{ width: 0, left: '50%' }}
            animate={{
              left: isFirstDominant ? `${50 - barWidthPercent}%` : '50%',
              width: `${barWidthPercent}%`,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          />
        )}
      </div>

      {showRawNumbers && (
        <div className="tabular-nums sm:hidden text-center text-xs text-[var(--accent-text)]">
          净分 {formatSigned(score.netScore)} / 有效满分 {score.maxPossibleScore}
        </div>
      )}
    </div>
  );
}
