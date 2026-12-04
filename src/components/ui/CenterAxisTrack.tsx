import { motion } from 'motion/react';
import { cn } from '@/lib/cn';

export interface CenterAxisTrackProps {
  /** Percentage of the first pole (0..100), centered at 50 */
  firstPercent: number;
  /** Whether the first pole is leading (grows left); otherwise grows right */
  isFirstSide: boolean;
  /** Whether the dimension is neutral / tied (no directional fill) */
  isNeutral?: boolean;
  /** Animate from 50% on initial mount */
  animateOnMount?: boolean;
  className?: string;
}

export function CenterAxisTrack({
  firstPercent,
  isFirstSide,
  isNeutral = false,
  animateOnMount = false,
  className,
}: CenterAxisTrackProps) {
  const barWidth = isNeutral ? 0 : Math.min(50, Math.abs(firstPercent - 50));

  return (
    <div
      className={cn(
        'relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-well)] border border-[var(--border-subtle)]/60',
        className,
      )}
    >
      <div
        className="absolute inset-y-0 left-1/4 w-px bg-[var(--border-subtle)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-y-0 left-3/4 w-px bg-[var(--border-subtle)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-y-0 left-1/2 z-10 w-px -translate-x-1/2 bg-[var(--border-strong)]"
        aria-hidden="true"
      />
      {barWidth > 0 && (
        <motion.div
          className={cn(
            'absolute inset-y-0',
            isFirstSide
              ? 'rounded-l-full bg-[var(--accent)]'
              : 'rounded-r-full bg-[var(--pole-b)]',
          )}
          initial={animateOnMount ? { width: 0, left: '50%' } : false}
          animate={{
            left: isFirstSide ? `${50 - barWidth}%` : '50%',
            width: `${barWidth}%`,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        />
      )}
    </div>
  );
}