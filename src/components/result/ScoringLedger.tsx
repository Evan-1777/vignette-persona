import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Card } from '@/components/ui/Card';
import { SegmentedTabs, type TabOption } from '@/components/ui/Tabs';
import { getPersonaMeta } from '@/data/personas';
import { CHOICE_LABELS, DIMENSION_META, DIMENSIONS } from '@/domain/scoring';
import type { AssessmentResult, DimensionId } from '@/domain/types';
import { cn } from '@/lib/cn';

type FilterValue = 'all' | DimensionId;

const FILTER_OPTIONS: TabOption<FilterValue>[] = [
  { value: 'all', label: '全部' },
  { value: 'EI', label: 'E–I' },
  { value: 'SN', label: 'S–N' },
  { value: 'TF', label: 'T–F' },
  { value: 'JP', label: 'J–P' },
];

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function ScoringLedger({ result }: { result: AssessmentResult }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<FilterValue>('all');

  const visibleDimensions: readonly DimensionId[] =
    filter === 'all' ? DIMENSIONS : [filter];

  return (
    <Card padded={false} className="overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="scoring-ledger-panel"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 sm:px-6 text-left transition-colors hover:bg-[var(--surface-well)]/60 cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ChevronRight
            className={cn(
              'h-4 w-4 shrink-0 text-[var(--label-secondary)] transition-transform duration-200',
              open && 'rotate-90',
            )}
            aria-hidden="true"
          />
          <span className="text-sm sm:text-base font-semibold text-[var(--label-primary)]">
            完整计分账单
          </span>
        </div>

        <span className="tabular-nums shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-well)] px-2.5 py-1 text-xs font-medium text-[var(--label-secondary)]">
          {result.answeredCount} 题计入 · {result.skippedCount} 题跳过
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="scoring-ledger-panel"
            data-testid="scoring-ledger-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[var(--border-subtle)]"
          >
            <div className="p-4 sm:p-6 space-y-5">
              <SegmentedTabs
                value={filter}
                onValueChange={setFilter}
                options={FILTER_OPTIONS}
                ariaLabel="按维度筛选账单"
              />

              <div className="space-y-5">
                {visibleDimensions.map((dim) => {
                  const score = result.dimensions[dim];
                  const meta = DIMENSION_META[dim];
                  const entries = result.ledger.filter((entry) => entry.dimension === dim);

                  return (
                    <section key={dim} className="space-y-2.5">
                      <div className="tabular-nums flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-well)] px-3.5 py-2.5 text-xs">
                        <span className="font-semibold text-[var(--label-primary)]">
                          {meta.code} · {meta.firstLabel}—{meta.secondLabel}
                        </span>
                        <span className="text-[var(--label-secondary)]">
                          净分 {formatSigned(score.netScore)} / 有效满分 {score.maxPossibleScore} →{' '}
                          <strong className="text-[var(--label-primary)]">
                            {score.firstPole} {score.firstPercent}% / {score.secondPole}{' '}
                            {score.secondPercent}%
                          </strong>
                        </span>
                      </div>

                      <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] overflow-hidden">
                        {entries.map((entry) => {
                          const sourceTag =
                            entry.source === 'base'
                              ? '通用基准'
                              : getPersonaMeta(entry.source).label;
                          const choiceLabel =
                            entry.answer?.kind === 'choice'
                              ? CHOICE_LABELS[entry.answer.level]
                              : entry.answer?.kind === 'skipped'
                                ? '已跳过'
                                : '未作答';
                          const isSecondPole = entry.targetPole === score.secondPole;

                          return (
                            <div
                              key={entry.questionId}
                              data-testid="ledger-row"
                              className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--label-tertiary)]">
                                  <span className="tabular-nums font-semibold text-[var(--label-secondary)]">
                                    Q{String(entry.orderIndex).padStart(2, '0')}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>×{entry.weight}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    A→{entry.poleA} / B→{entry.poleB}
                                  </span>
                                  <span className="rounded-md bg-[var(--surface-well)] px-1.5 py-0.5 text-[11px]">
                                    {sourceTag}
                                  </span>
                                </div>
                                <p className="mt-1 text-sm leading-snug text-[var(--label-primary)]">
                                  {entry.scenario.prompt}
                                </p>
                              </div>

                              <div className="tabular-nums flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end">
                                <span className="text-xs font-medium text-[var(--label-secondary)]">
                                  {choiceLabel}
                                </span>
                                {entry.excludedFromDenominator ? (
                                  <span className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-well)] px-2 py-0.5 text-xs font-medium text-[var(--label-tertiary)]">
                                    已跳过 · 分母剔除
                                  </span>
                                ) : entry.targetPole ? (
                                  <span
                                    className={cn(
                                      'rounded-md px-2 py-0.5 text-xs font-semibold',
                                      isSecondPole
                                        ? 'bg-[var(--pole-b-soft)] text-[var(--pole-b-text)]'
                                        : 'bg-[var(--accent-soft)] text-[var(--accent-text)]',
                                    )}
                                  >
                                    {entry.targetPole} +{entry.points}（{formatSigned(entry.signedDelta)}）
                                  </span>
                                ) : (
                                  <span className="text-xs text-[var(--label-tertiary)]">0</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}