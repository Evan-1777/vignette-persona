import { useRef, type ReactNode } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from '@/components/ui/IconButton';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  headerMeta?: ReactNode;
  variant?: 'modal' | 'sheet';
  children: ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  headerMeta,
  variant = 'modal',
  children,
  className,
}: DialogProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="dialog-overlay-blur fixed inset-0 z-40 bg-[var(--scrim)] backdrop-blur-[6px] animate-[dialog-scrim-in_180ms_ease-out]" />
        <RadixDialog.Content
          ref={contentRef}
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            // 焦点落于对话框容器本身，避免自动聚焦关闭按钮并弹出遮挡内容的气泡
            event.preventDefault();
            contentRef.current?.focus();
          }}
          className={cn(
            'fixed z-50 bg-[var(--surface-elevated)] text-[var(--label-primary)] border border-[var(--border-subtle)] shadow-[var(--highlight-surface),var(--shadow-modal)] focus:outline-none',
            variant === 'modal'
              ? 'left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[22px] p-6 animate-[dialog-modal-in_180ms_cubic-bezier(0.22,1,0.36,1)]'
              : 'right-0 top-0 flex h-dvh w-full max-w-sm flex-col rounded-none sm:rounded-l-[22px] p-5 animate-[dialog-sheet-in_220ms_cubic-bezier(0.22,1,0.36,1)]',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <RadixDialog.Title className="text-base font-semibold tracking-tight text-[var(--label-primary)]">
                  {title}
                </RadixDialog.Title>
                {headerMeta}
              </div>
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