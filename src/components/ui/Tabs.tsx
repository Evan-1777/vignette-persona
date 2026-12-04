import type { ReactNode } from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from '@/lib/cn';

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedTabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: TabOption<T>[];
  ariaLabel: string;
  children?: ReactNode;
  className?: string;
}

export function SegmentedTabs<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  children,
  className,
}: SegmentedTabsProps<T>) {
  return (
    <RadixTabs.Root
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      className={className}
    >
      <RadixTabs.List
        aria-label={ariaLabel}
        className="inline-flex w-full sm:w-auto items-center gap-1 rounded-[13px] bg-[var(--surface-well)] p-1 border border-[var(--border-subtle)] overflow-x-auto"
      >
        {options.map((opt) => (
          <RadixTabs.Trigger
            key={opt.value}
            value={opt.value}
            className={cn(
              'flex-1 sm:flex-none min-h-8 px-3 py-1 text-xs font-medium rounded-[9px] whitespace-nowrap transition-all duration-150 cursor-pointer',
              'text-[var(--label-secondary)] hover:text-[var(--label-primary)]',
              'data-[state=active]:bg-[var(--surface-elevated)] data-[state=active]:text-[var(--label-primary)] data-[state=active]:shadow-[var(--highlight-surface),0_1px_3px_rgba(0,0,0,0.08)]',
            )}
          >
            {opt.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {children}
    </RadixTabs.Root>
  );
}

export const TabContent = RadixTabs.Content;
