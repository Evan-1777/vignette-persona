import { Dialog } from '@/components/ui/Dialog';
import { cn } from '@/lib/cn';
import { useAssessment } from '@/store/AssessmentContext';

export interface QuestionJumpPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuestionJumpPopover({ open, onOpenChange }: QuestionJumpPopoverProps) {
  const { activeSession, activeQuestions, goToQuestion } = useAssessment();

  if (!activeSession || activeQuestions.length === 0) {
    return null;
  }

  const { answers } = activeSession;
  const total = activeQuestions.length;
  const currentIndex = Math.min(activeSession.currentIndex, total - 1);
  const firstUnansweredIndex = activeQuestions.findIndex((q) => !answers[q.id]);

  let answeredCount = 0;
  let skippedCount = 0;
  for (const question of activeQuestions) {
    const ans = answers[question.id];
    if (ans?.kind === 'choice') answeredCount += 1;
    else if (ans?.kind === 'skipped') skippedCount += 1;
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="题号跳转"
      variant="modal"
      className="max-w-sm"
      headerMeta={
        <span className="tabular-nums rounded-md border border-[var(--border-subtle)] bg-[var(--surface-well)] px-2 py-0.5 text-xs font-medium text-[var(--label-secondary)]">
          {currentIndex + 1} / {total}
        </span>
      }
    >
      <div className="tabular-nums mb-3 flex items-center justify-between text-[11px] text-[var(--label-tertiary)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-text)]" aria-hidden="true" />
            已答 {answeredCount}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full border border-dashed border-[var(--border-strong)]"
              aria-hidden="true"
            />
            跳过 {skippedCount}
          </span>
        </div>
        <span>当前 Q{String(currentIndex + 1).padStart(2, '0')}</span>
      </div>

      <div className="grid grid-cols-6 gap-2" role="grid" aria-label={`${total} 题快速跳转网格`}>
        {activeQuestions.map((question, index) => {
          const answer = answers[question.id];
          const isCurrent = index === currentIndex;
          const isAnswered = answer?.kind === 'choice';
          const isSkipped = answer?.kind === 'skipped';
          const isNextOpen = firstUnansweredIndex >= 0 && index === firstUnansweredIndex;
          // 全题处理完时 firstUnansweredIndex === -1，所有题目均已作答/跳过，保持全部可回看
          const canJump = Boolean(answer) || isNextOpen;

          return (
            <button
              key={question.id}
              type="button"
              disabled={!canJump}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`第 ${question.orderIndex} 题${
                isCurrent
                  ? '（当前）'
                  : isAnswered
                    ? '（已作答）'
                    : isSkipped
                      ? '（已跳过）'
                      : canJump
                        ? '（待作答）'
                        : '（未解锁）'
              }`}
              onClick={() => {
                goToQuestion(index);
                onOpenChange(false);
              }}
              className={cn(
                'tabular-nums relative flex h-10 items-center justify-center rounded-xl border text-xs transition-all duration-150',
                isCurrent
                  ? 'border-transparent bg-[var(--accent)] font-bold text-[var(--accent-foreground)] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-elevated)] cursor-pointer'
                  : isAnswered
                    ? 'border-[var(--accent)]/25 bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)] hover:border-[var(--accent)] cursor-pointer'
                    : isSkipped
                      ? 'border-dashed border-[var(--border-strong)] bg-[var(--surface-well)] text-[var(--label-tertiary)] hover:border-[var(--accent)]/60 cursor-pointer'
                      : canJump
                        ? 'border-[var(--border-strong)] bg-[var(--surface-card)] font-medium text-[var(--label-primary)] hover:border-[var(--accent)] cursor-pointer'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-well)]/60 text-[var(--label-tertiary)] opacity-45 cursor-not-allowed',
              )}
            >
              <span>{String(question.orderIndex).padStart(2, '0')}</span>
              {isAnswered && !isCurrent && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--accent-text)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </Dialog>
  );
}