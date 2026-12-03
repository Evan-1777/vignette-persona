import { useState } from 'react';
import { Eye, History, Home } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { HistorySheet } from '@/components/history/HistorySheet';
import { IconButton } from '@/components/ui/IconButton';
import { useAssessment } from '@/store/AssessmentContext';

export function TopBar() {
  const { transparentMode, toggleTransparentMode, activeSession, activeQuestions, history } =
    useAssessment();
  const location = useLocation();
  const navigate = useNavigate();
  const [historyOpen, setHistoryOpen] = useState(false);

  const isHome = location.pathname === '/';
  const isQuiz = location.pathname === '/quiz' && activeSession !== null;

  const total = activeQuestions.length || 36;
  const currentNumber = activeSession ? activeSession.currentIndex + 1 : 1;
  const handledCount = activeSession ? Object.keys(activeSession.answers).length : 0;
  const progressPercent = Math.round((handledCount / total) * 100);

  return (
    <>
      <header className="glass-toolbar sticky top-0 z-30 w-full">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {!isHome && (
              <IconButton
                label="返回首页"
                onClick={() => navigate('/')}
                icon={<Home className="h-4 w-4" aria-hidden="true" />}
              />
            )}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 rounded-lg py-1 text-left focus-visible:outline-2 cursor-pointer"
              aria-label="Vignette Persona 首页"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="32" height="32" rx="8" fill="var(--accent)" />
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
                  isQuiz
                    ? 'hidden sm:inline text-sm font-semibold tracking-tight text-[var(--label-primary)]'
                    : 'text-sm font-semibold tracking-tight text-[var(--label-primary)]'
                }
              >
                Vignette
              </span>
            </button>
          </div>

          {isQuiz && (
            <div className="flex flex-1 max-w-xs items-center gap-3">
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-secondary)]"
                role="progressbar"
                aria-label="答题进度"
                aria-valuenow={handledCount}
                aria-valuemin={0}
                aria-valuemax={total}
              >
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-200 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="tabular-nums text-xs font-medium text-[var(--label-secondary)] shrink-0">
                {currentNumber} / {total}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {history.length > 0 && (
              <IconButton
                label="历史记录"
                onClick={() => setHistoryOpen(true)}
                icon={<History className="h-4 w-4" aria-hidden="true" />}
              />
            )}
            <IconButton
              label={transparentMode ? '透明模式：开' : '透明模式：关'}
              aria-pressed={transparentMode}
              active={transparentMode}
              onClick={toggleTransparentMode}
              icon={<Eye className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
        </div>
      </header>

      <HistorySheet open={historyOpen} onOpenChange={setHistoryOpen} />
    </>
  );
}
