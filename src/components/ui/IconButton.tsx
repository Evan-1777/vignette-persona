import { forwardRef, type ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Button, type ButtonProps } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export interface IconButtonProps extends Omit<ButtonProps, 'variant' | 'children'> {
  label: string;
  icon: ReactNode;
  active?: boolean;
  badge?: number | boolean;
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, active = false, badge, tooltipSide = 'bottom', className, ...props },
  ref,
) {
  const showNumberBadge = typeof badge === 'number' && badge > 0;
  const showDotBadge = badge === true;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <Button
          ref={ref}
          variant="icon"
          aria-label={label}
          className={cn(
            'relative',
            active &&
              'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/30 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]',
            className,
          )}
          {...props}
        >
          {icon}
          {showNumberBadge && (
            <span
              aria-hidden="true"
              className="tabular-nums pointer-events-none absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold leading-none text-[var(--accent-foreground)] ring-2 ring-[var(--surface-card)]"
            >
              {badge}
            </span>
          )}
          {showDotBadge && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--surface-card)]"
            />
          )}
        </Button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={tooltipSide}
          sideOffset={8}
          className="z-50 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--label-primary)] px-2.5 py-1.5 text-xs font-medium text-[var(--surface-card)] shadow-lg select-none"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});