import { CenterAxisTrack } from '@/components/ui/CenterAxisTrack';
import { DIMENSION_META } from '@/domain/scoring';
import type { DimensionScore } from '@/domain/types';
import { cn } from '@/lib/cn';

export interface DimensionBarProps {
  score: DimensionScore;
  showRawNumbers: boolean;
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function DimensionBar({ score, showRawNumbers }: DimensionBarProps) {
  const meta = DIMENSION_META[score.dimension];
  const isNeutral = score.dominantPole === null || score.isTie;
  const isFirstDominant = !isNeutral && score.dominantPole === score.firstPole;
  const isSecondDominant = !isNeutral && score.dominantPole === score.secondPole;

  return (
    <div className="space-y-1.5" data-testid={`dimension-bar-${score.dimension}`}>
      <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
        <div className="flex shrink-0 items-baseline gap-1.5">
          <span
            className={cn(
              isFirstDominant
                ? 'font-semibold text-[var(--label-primary)]'
                : 'font-medium text-[var(--label-secondary)]',
            )}
          >
            {score.firstPole} · {meta.firstLabel}
          </span>
          <span
            data-testid={`dimension-first-pct-${score.dimension}`}
            className={cn(
              'tabular-nums text-xs',
              isFirstDominant
                ? 'font-bold text-[var(--accent-text)]'
                : 'font-semibold text-[var(--label-secondary)]',
            )}
          >
            {score.firstPercent}%
          </span>
        </div>

        <div className="tabular-nums flex min-w-0 items-center justify-center gap-1.5 text-[11px] sm:text-xs text-[var(--label-tertiary)]">
          <span className="shrink-0">{score.answeredCount}/9 题</span>
          {score.isTie && (
            <span className="shrink-0 rounded-md bg-[var(--surface-well)] px-1.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-[var(--label-secondary)]">
              临界均衡
            </span>
          )}
          {showRawNumbers && (
            <span className="hidden sm:inline truncate text-[var(--accent-text)]">
              净分 {formatSigned(score.netScore)} / 满分 {score.maxPossibleScore}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-baseline gap-1.5">
          <span
            data-testid={`dimension-second-pct-${score.dimension}`}
            className={cn(
              'tabular-nums text-xs',
              isSecondDominant
                ? 'font-bold text-[var(--pole-b-text)]'
                : 'font-semibold text-[var(--label-secondary)]',
            )}
          >
            {score.secondPercent}%
          </span>
          <span
            className={cn(
              isSecondDominant
                ? 'font-semibold text-[var(--label-primary)]'
                : 'font-medium text-[var(--label-secondary)]',
            )}
          >
            {meta.secondLabel} · {score.secondPole}
          </span>
        </div>
      </div>

      <CenterAxisTrack
        firstPercent={score.firstPercent}
        isFirstSide={score.dominantPole === score.firstPole}
        isNeutral={isNeutral}
        animateOnMount
      />

      {showRawNumbers && (
        <div className="tabular-nums sm:hidden text-center text-xs text-[var(--accent-text)]">
          净分 {formatSigned(score.netScore)} / 有效满分 {score.maxPossibleScore}
        </div>
      )}
    </div>
  );
}