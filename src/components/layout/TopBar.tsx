import { useState } from 'react';
import { ChevronDown, ChevronLeft, Eye, History } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { HistorySheet } from '@/components/history/HistorySheet';
import { QuestionJumpPopover } from '@/components/quiz/QuestionJumpPopover';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';
import { useAssessment } from '@/store/AssessmentContext';

function BrandMark({ compact }: { compact: boolean }) {
  return (
    <div className="flex items-center gap-2 py-1 select-none">
      <svg
        width="24"
        height="24"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_1px_2px_rgba(0,113,227,0.22)]"
      >
        <defs>
          <linearGradient id="vignette-brand-bg" x1="0" y1="0" x2="0" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1b88f5" />
            <stop offset="100%" stopColor="#0062c4" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="url(#vignette-brand-bg)" />
        <rect
          x="0.5"
          y="0.5"
          width="31"
          height="31"
          rx="7.5"
          stroke="rgba(255,255,255,0.28)"
        />
        <path
          d="M9.5 11.5L16 21.5L22.5 11.5"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={
          compact
            ? 'hidden sm:inline text-sm font-semibold tracking-tight text-[var(--label-primary)]'
            : 'text-sm font-semibold tracking-tight text-[var(--label-primary)]'
        }
      >
        Vignette
      </span>
    </div>
  );
}

export function TopBar() {
  const { transparentMode, toggleTransparentMode, activeSession, activeQuestions, history } =
    useAssessment();
  const location = useLocation();
  const navigate = useNavigate();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);

  const isHome = location.pathname === '/';
  const isQuiz = location.pathname === '/quiz' && activeSession !== null;

  const total = activeQuestions.length || 36;
  const currentNumber = activeSession ? Math.min(activeSession.currentIndex + 1, total) : 1;
  const handledCount = activeSession ? Object.keys(activeSession.answers).length : 0;
  const progressPercent = Math.round((handledCount / total) * 100);

  return (
    <>
      <header className="glass-toolbar sticky top-0 z-30 w-full shrink-0">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {!isHome && (
              <>
                <IconButton
                  label="返回首页"
                  onClick={() => navigate('/')}
                  icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
                />
                <span className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
              </>
            )}
            <BrandMark compact={isQuiz} />
          </div>

          {isQuiz && (
            <button
              type="button"
              onClick={() => setJumpOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={jumpOpen}
              aria-label={`第 ${currentNumber} 题，共 ${total} 题，打开题号跳转`}
              className="tabular-nums inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-3 text-xs font-semibold text-[var(--label-primary)] shadow-2xs transition-colors hover:border-[var(--border-strong)] cursor-pointer"
            >
              <span>
                {currentNumber} / {total}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--label-tertiary)]" aria-hidden="true" />
            </button>
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            {history.length > 0 && (
              <IconButton
                label="历史记录"
                badge={history.length}
                onClick={() => setHistoryOpen(true)}
                icon={<History className="h-4 w-4" aria-hidden="true" />}
              />
            )}
            <IconButton
              label={transparentMode ? '透明模式：开' : '透明模式：关'}
              aria-pressed={transparentMode}
              active={transparentMode}
              onClick={toggleTransparentMode}
              className={cn(
                transparentMode &&
                  'border-[var(--accent)]/40 shadow-[inset_0_0_0_1px_var(--accent-soft)]',
              )}
              icon={<Eye className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
        </div>

        {isQuiz && (
          <div
            className="h-[2px] w-full bg-[var(--border-subtle)]/70"
            role="progressbar"
            aria-label="答题进度"
            aria-valuenow={handledCount}
            aria-valuemin={0}
            aria-valuemax={total}
          >
            <div
              className="h-full bg-[var(--accent)] transition-[width] duration-200 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </header>

      <HistorySheet open={historyOpen} onOpenChange={setHistoryOpen} />
      {isQuiz && <QuestionJumpPopover open={jumpOpen} onOpenChange={setJumpOpen} />}
    </>
  );
}