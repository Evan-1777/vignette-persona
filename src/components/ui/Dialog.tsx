import type { ReactNode } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from '@/components/ui/IconButton';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  variant?: 'modal' | 'sheet';
  children: ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  variant = 'modal',
  children,
  className,
}: DialogProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-[var(--scrim)] transition-opacity" />
        <RadixDialog.Content
          className={cn(
            'fixed z-50 bg-[var(--surface-card)] text-[var(--label-primary)] border border-[var(--border-subtle)] shadow-[var(--shadow-modal)] focus:outline-none',
            variant === 'modal'
              ? 'left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl p-6'
              : 'right-0 top-0 flex h-dvh w-full max-w-sm flex-col rounded-none sm:rounded-l-2xl p-5',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <RadixDialog.Title className="text-base font-semibold tracking-tight text-[var(--label-primary)]">
                {title}
              </RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="mt-1.5 text-sm leading-relaxed text-[var(--label-secondary)]">
                  {description}
                </RadixDialog.Description>
              ) : (
                <RadixDialog.Description className="sr-only">{title}</RadixDialog.Description>
              )}
            </div>
            <RadixDialog.Close asChild>
              <IconButton
                label="关闭"
                size="sm"
                icon={<X className="h-4 w-4" aria-hidden="true" />}
              />
            </RadixDialog.Close>
          </div>
          <div className={cn('mt-4', variant === 'sheet' && 'min-h-0 flex-1 overflow-y-auto')}>
            {children}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
