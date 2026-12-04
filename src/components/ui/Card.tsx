import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

/** Layer 1 solid content surface — never translucent/glass */
export function Card({ className, padded = true, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[20px] bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-[var(--highlight-surface),var(--shadow-card)]',
        padded && 'p-5 sm:p-6',
        className,
      )}
      {...props}
    />
  );
}
