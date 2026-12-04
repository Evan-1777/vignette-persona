import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] border border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.08)]',
  secondary:
    'bg-[var(--surface-secondary)] text-[var(--label-primary)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] active:scale-[0.97]',
  ghost:
    'bg-transparent text-[var(--label-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--label-primary)] border border-transparent',
  destructive:
    'bg-[var(--danger)] text-white hover:opacity-90 border border-transparent',
  icon:
    'bg-transparent text-[var(--label-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--label-primary)] border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-10 sm:min-h-9 px-3 text-sm rounded-xl gap-1.5',
  md: 'min-h-11 px-4 text-sm font-medium rounded-xl gap-2',
  lg: 'min-h-12 px-5 text-base font-medium rounded-2xl gap-2',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-10 w-10 min-h-10 min-w-10 sm:h-9 sm:w-9 sm:min-h-9 sm:min-w-9 rounded-xl p-0',
  md: 'h-10 w-10 min-h-10 min-w-10 sm:h-9 sm:w-9 sm:min-h-9 sm:min-w-9 rounded-xl p-0',
  lg: 'h-11 w-11 min-h-11 min-w-11 rounded-2xl p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'secondary', size = 'md', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-150',
        'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 cursor-pointer',
        VARIANT_CLASSES[variant],
        variant === 'icon' ? ICON_SIZE_CLASSES[size] : SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
});
