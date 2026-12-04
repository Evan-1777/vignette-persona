import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, SkipForward } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Navigate, useNavigate } from 'react-router';
import { TransparentInspector } from '@/components/quiz/TransparentInspector';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import {
  canSkipQuestion,
  CHOICE_LABELS,
  getDimensionSkipUsage,
} from '@/domain/scoring';
import type { ChoiceLevel } from '@/domain/types';
import { cn } from '@/lib/cn';
import { useAssessment } from '@/store/AssessmentContext';

const CHOICE_LEVELS: readonly ChoiceLevel[] = ['strongA', 'leanA', 'leanB', 'strongB'] as const;
const SIDE_A_LEVELS: readonly ChoiceLevel[] = ['strongA', 'leanA'] as const;
const SIDE_B_LEVELS: readonly ChoiceLevel[] = ['leanB', 'strongB'] as const;
const AUTO_ADVANCE_MS = 180;

function StrengthGlyph({ strong, selected }: { strong: boolean; selected: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={cn(
        'shrink-0',
        selected
          ? strong
            ? 'text-[var(--accent-foreground)]'
            : 'text-[var(--accent-text)]'
          : 'text-[var(--label-tertiary)]',
      )}
    >
      {strong ? (
        <>
          <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="6" cy="6" r="2.2" fill="currentColor" />
        </>
      ) : (
        <circle cx="6" cy="6" r="2.5" fill="currentColor" />
      )}
    </svg>
  );
}

export function QuizPage() {
  const {
    transparentMode,
    activeSession,
    activeQuestions,
    answerQuestion,
    skipQuestion,
    goToQuestion,
    completeSession,
  } = useAssessment();
  const navigate = useNavigate();
  const advanceTimerRef = useRef<number | null>(null);
  const isCompletingRef = useRef(false);

  const clearPendingAdvance = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const total = activeQuestions.length;
  const currentIndex = activeSession ? Math.min(activeSession.currentIndex, total - 1) : 0;

  const [navState, setNavState] = useState<{ index: number; direction: 1 | -1 }>({
    index: currentIndex,
    direction: 1,
  });
  if (currentIndex !== navState.index) {
    setNavState({
      index: currentIndex,
      direction: currentIndex > navState.index ? 1 : -1,
    });
  }

  // 切题或卸载时清理未触发的自动跳题定时器，防止与 TopBar 题号跳转浮层产生竞态
  useEffect(() => clearPendingAdvance, [clearPendingAdvance, currentIndex]);

  const currentQuestion = activeSession ? activeQuestions[currentIndex] : undefined;
  const currentAnswer =
    activeSession && currentQuestion ? activeSession.answers[currentQuestion.id] : undefined;

  const isLastQuestion = total > 0 && currentIndex === total - 1;
  const firstUnansweredIndex = activeSession
    ? activeQuestions.findIndex((q) => !activeSession.answers[q.id])
    : -1;
  const allHandled = activeSession !== null && firstUnansweredIndex === -1;

  const scheduleAutoAdvance = useCallback(
    (wasPreviouslyUnhandled: boolean, nextIndex: number) => {
      clearPendingAdvance();
      // 透明模式开启、回看修改或末题均禁用自动跳题
      if (transparentMode || !wasPreviouslyUnhandled || nextIndex >= total) {
        return;
      }
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        if (document.querySelector('[role="dialog"]')) return;
        goToQuestion(nextIndex);
      }, AUTO_ADVANCE_MS);
    },
    [clearPendingAdvance, goToQuestion, total, transparentMode],
  );

  const handleChoose = useCallback(
    (level: ChoiceLevel) => {
      if (!currentQuestion) return;
      const wasUnhandled = currentAnswer === undefined;
      answerQuestion(currentQuestion.id, level);
      scheduleAutoAdvance(wasUnhandled, currentIndex + 1);
    },
    [answerQuestion, currentAnswer, currentIndex, currentQuestion, scheduleAutoAdvance],
  );

  const handleSkip = useCallback(() => {
    if (!currentQuestion) return;
    const wasUnhandled = currentAnswer === undefined;
    const ok = skipQuestion(currentQuestion.id);
    if (ok) {
      scheduleAutoAdvance(wasUnhandled, currentIndex + 1);
    }
  }, [currentAnswer, currentIndex, currentQuestion, scheduleAutoAdvance, skipQuestion]);

  const handlePrev = useCallback(() => {
    clearPendingAdvance();
    if (currentIndex > 0) {
      goToQuestion(currentIndex - 1);
    }
  }, [clearPendingAdvance, currentIndex, goToQuestion]);

  const handleNext = useCallback(() => {
    clearPendingAdvance();
    if (!isLastQuestion && currentAnswer !== undefined) {
      goToQuestion(currentIndex + 1);
    }
  }, [clearPendingAdvance, currentAnswer, currentIndex, goToQuestion, isLastQuestion]);

  const handleFinishOrJump = useCallback(() => {
    clearPendingAdvance();
    if (!allHandled) {
      if (firstUnansweredIndex >= 0) {
        goToQuestion(firstUnansweredIndex);
      }
      return;
    }
    isCompletingRef.current = true;
    const record = completeSession();
    if (record) {
      navigate(`/result/${record.id}`, { replace: true });
    } else {
      isCompletingRef.current = false;
    }
  }, [allHandled, clearPendingAdvance, completeSession, firstUnansweredIndex, goToQuestion, navigate]);

  useEffect(() => {
    if (!activeSession || !currentQuestion) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // 模态抽屉/弹窗打开时暂停快捷键
      if (document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (event.key === '1') {
        event.preventDefault();
        handleChoose('strongA');
      } else if (event.key === '2') {
        event.preventDefault();
        handleChoose('leanA');
      } else if (event.key === '3') {
        event.preventDefault();
        handleChoose('leanB');
      } else if (event.key === '4') {
        event.preventDefault();
        handleChoose('strongB');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSession, currentQuestion, handleChoose, handleNext, handlePrev]);

  if (!activeSession || !currentQuestion) {
    if (isCompletingRef.current) return null;
    return <Navigate to="/" replace />;
  }

  const skipUsage = getDimensionSkipUsage(
    activeQuestions,
    activeSession.answers,
    currentQuestion.dimension,
  );
  const allowSkip = canSkipQuestion(activeQuestions, activeSession.answers, currentQuestion.id);
  const isSkipped = currentAnswer?.kind === 'skipped';
  const selectedLevel = currentAnswer?.kind === 'choice' ? currentAnswer.level : null;
  const isSideA = selectedLevel === 'strongA' || selectedLevel === 'leanA';
  const isSideB = selectedLevel === 'strongB' || selectedLevel === 'leanB';

  const renderChoiceButton = (level: ChoiceLevel, index: number) => {
    const isSelected = selectedLevel === level;
    const isStrong = level === 'strongA' || level === 'strongB';
    return (
      <button
        key={level}
        type="button"
        aria-pressed={isSelected}
        onClick={() => handleChoose(level)}
        className={cn(
          'relative flex h-12 items-center justify-center gap-1.5 rounded-[13px] border px-3 text-sm transition-[background-color,border-color,color,box-shadow,transform] duration-150 touch-manipulation select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-card)] cursor-pointer',
          isSelected
            ? isStrong
              ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_rgba(0,113,227,0.24)]'
              : 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)] shadow-[inset_0_0_0_1px_var(--accent-soft)]'
            : 'border-[var(--border-subtle)] bg-[var(--surface-card)] font-medium text-[var(--label-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-well)]',
        )}
      >
        <StrengthGlyph strong={isStrong} selected={isSelected} />
        <span>{CHOICE_LABELS[level]}</span>
        <kbd
          aria-hidden="true"
          className={cn(
            'tabular-nums pointer-events-none absolute top-1.5 right-1.5 hidden sm:inline-flex h-4 min-w-4 items-center justify-center rounded px-1 font-mono text-[10px] font-medium',
            isSelected && isStrong
              ? 'bg-white/20 text-white'
              : isSelected
                ? 'bg-[var(--accent)]/15 text-[var(--accent-text)]'
                : 'bg-[var(--surface-well)] text-[var(--label-tertiary)]',
          )}
        >
          {index + 1}
        </kbd>
      </button>
    );
  };

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col overflow-hidden px-4 pt-3 sm:px-6 sm:pt-5">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
        <Card className="p-4 sm:p-6">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: navState.direction * 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="tabular-nums text-xs font-medium tracking-wider text-[var(--label-tertiary)]">
              Q{String(currentQuestion.orderIndex).padStart(2, '0')}
            </div>

            <h1
              data-testid="question-prompt"
              className="mt-2 text-lg sm:text-xl font-semibold leading-snug tracking-tight text-[var(--label-primary)]"
            >
              {currentQuestion.scenario.prompt}
            </h1>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 sm:items-stretch">
              <div
                className={cn(
                  'flex flex-col rounded-[14px] border p-3.5 sm:p-4 transition-all duration-150',
                  isSideA
                    ? 'border-[var(--accent)]/55 bg-[var(--accent-softer)] shadow-[inset_0_0_0_1px_var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-well)]',
                )}
              >
                <div
                  className={cn(
                    'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold transition-colors',
                    isSideA
                      ? 'border-transparent bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--label-primary)]',
                  )}
                >
                  A
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--label-primary)]">
                  {currentQuestion.scenario.optionA}
                </p>
              </div>

              <div
                className={cn(
                  'flex flex-col rounded-[14px] border p-3.5 sm:p-4 transition-all duration-150',
                  isSideB
                    ? 'border-[var(--accent)]/55 bg-[var(--accent-softer)] shadow-[inset_0_0_0_1px_var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-well)]',
                )}
              >
                <div
                  className={cn(
                    'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold transition-colors',
                    isSideB
                      ? 'border-transparent bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--label-primary)]',
                  )}
                >
                  B
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--label-primary)]">
                  {currentQuestion.scenario.optionB}
                </p>
              </div>
            </div>
          </motion.div>
        </Card>

        <AnimatePresence initial={false}>
          {transparentMode && (
            <div className="mt-3">
              <TransparentInspector
                question={currentQuestion}
                questions={activeQuestions}
                answers={activeSession.answers}
              />
            </div>
          )}
        </AnimatePresence>
      </div>

      <div
        data-testid="quiz-bottom-dock"
        className="shrink-0 space-y-2.5 border-t border-[var(--border-subtle)] bg-[var(--surface-glass)] pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl"
      >
        <div
          role="group"
          aria-label="倾向选择"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3.5"
        >
          <div className="grid grid-cols-2 gap-2">
            {SIDE_A_LEVELS.map((level) => renderChoiceButton(level, CHOICE_LEVELS.indexOf(level)))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SIDE_B_LEVELS.map((level) => renderChoiceButton(level, CHOICE_LEVELS.indexOf(level)))}
          </div>
        </div>

        <nav
          aria-label="题目导航"
          className="flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 shadow-[var(--highlight-surface),var(--shadow-card)]"
        >
          <IconButton
            label="上一题"
            disabled={currentIndex === 0}
            onClick={handlePrev}
            className="border border-[var(--border-subtle)]"
            icon={<ChevronLeft className="h-5 w-5" aria-hidden="true" />}
          />

          <Button
            variant="ghost"
            size="sm"
            disabled={!isSkipped && !allowSkip}
            aria-pressed={isSkipped}
            onClick={handleSkip}
            className={cn(
              'tabular-nums whitespace-nowrap border',
              isSkipped
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--border-subtle)] text-[var(--label-secondary)]',
            )}
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSkipped ? '已跳过' : '不适合我'}</span>
            <span
              data-testid="skip-quota"
              className="rounded-md bg-[var(--surface-well)] px-1.5 py-0.5 text-xs text-[var(--label-secondary)]"
            >
              {skipUsage.remaining}/{skipUsage.limit}
            </span>
          </Button>

          {isLastQuestion ? (
            <Button
              variant="primary"
              size="sm"
              disabled={currentAnswer === undefined && !allHandled}
              onClick={handleFinishOrJump}
              className="whitespace-nowrap"
            >
              {allHandled ? '查看结果' : '前往未答题'}
            </Button>
          ) : (
            <IconButton
              label="下一题"
              disabled={currentAnswer === undefined}
              onClick={handleNext}
              className="border border-[var(--border-subtle)]"
              icon={<ChevronRight className="h-5 w-5" aria-hidden="true" />}
            />
          )}
        </nav>
      </div>
    </main>
  );
}