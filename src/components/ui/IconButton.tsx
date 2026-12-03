import { forwardRef, type ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Button, type ButtonProps } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export interface IconButtonProps extends Omit<ButtonProps, 'variant' | 'children'> {
  label: string;
  icon: ReactNode;
  active?: boolean;
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, active = false, tooltipSide = 'bottom', className, ...props },
  ref,
) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <Button
          ref={ref}
          variant="icon"
          aria-label={label}
          className={cn(
            active &&
              'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/30 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]',
            className,
          )}
          {...props}
        >
          {icon}
        </Button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={tooltipSide}
          sideOffset={8}
          className="z-50 rounded-lg bg-[var(--label-primary)] px-2.5 py-1.5 text-xs font-medium text-[var(--surface-card)] shadow-md select-none"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});
