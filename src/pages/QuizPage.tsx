import { useCallback, useEffect, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, SkipForward } from 'lucide-react';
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
const AUTO_ADVANCE_MS = 180;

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

  useEffect(() => clearPendingAdvance, [clearPendingAdvance]);

  const total = activeQuestions.length;
  const currentIndex = activeSession ? Math.min(activeSession.currentIndex, total - 1) : 0;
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

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-4">
        <AnimatePresence initial={false}>
          {transparentMode && (
            <TransparentInspector
              question={currentQuestion}
              questions={activeQuestions}
              answers={activeSession.answers}
            />
          )}
        </AnimatePresence>

        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card className="p-5 sm:p-7">
            <div className="tabular-nums text-xs font-medium tracking-wider text-[var(--label-tertiary)]">
              Q{String(currentQuestion.orderIndex).padStart(2, '0')}
            </div>

            <h1
              data-testid="question-prompt"
              className="mt-2.5 text-lg sm:text-xl font-semibold leading-snug tracking-tight text-[var(--label-primary)]"
            >
              {currentQuestion.scenario.prompt}
            </h1>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 p-4">
                <div className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--label-primary)]">
                  A
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--label-primary)]">
                  {currentQuestion.scenario.optionA}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 p-4">
                <div className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--label-primary)]">
                  B
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--label-primary)]">
                  {currentQuestion.scenario.optionB}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="倾向选择"
              className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
            >
              {CHOICE_LEVELS.map((level) => {
                const isSelected = selectedLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleChoose(level)}
                    className={cn(
                      'relative flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer',
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--label-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-secondary)]/60',
                    )}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    <span>{CHOICE_LABELS[level]}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        </motion.div>

        <nav
          aria-label="题目导航"
          className="flex items-center justify-between gap-3 pt-1"
        >
          <IconButton
            label="上一题"
            disabled={currentIndex === 0}
            onClick={handlePrev}
            icon={<ChevronLeft className="h-5 w-5" aria-hidden="true" />}
          />

          <Button
            variant="ghost"
            size="sm"
            disabled={!isSkipped && !allowSkip}
            aria-pressed={isSkipped}
            onClick={handleSkip}
            className={cn(
              'tabular-nums border',
              isSkipped
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--border-subtle)] text-[var(--label-secondary)]',
            )}
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSkipped ? '已跳过' : '不适合我'}</span>
            <span
              data-testid="skip-quota"
              className="rounded-md bg-[var(--surface-secondary)] px-1.5 py-0.5 text-xs text-[var(--label-secondary)]"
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
            >
              {allHandled ? '查看结果' : '前往未答题'}
            </Button>
          ) : (
            <IconButton
              label="下一题"
              disabled={currentAnswer === undefined}
              onClick={handleNext}
              icon={<ChevronRight className="h-5 w-5" aria-hidden="true" />}
            />
          )}
        </nav>
      </div>
    </main>
  );
}
