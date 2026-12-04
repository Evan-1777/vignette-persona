import { Trash2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { PersonaIcon } from '@/components/PersonaIcon';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { getEducationMeta, getPersonaMeta } from '@/data/personas';
import { getPersonaPortrait } from '@/data/portraits';
import { cn } from '@/lib/cn';
import { useAssessment } from '@/store/AssessmentContext';

function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${month}-${day} ${hours}:${minutes}`;
}

export function HistorySheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { history, deleteHistoryRecord } = useAssessment();
  const navigate = useNavigate();
  const location = useLocation();
  const activeResultId = location.pathname.startsWith('/result/')
    ? location.pathname.slice('/result/'.length)
    : null;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="历史记录"
      variant="sheet"
      headerMeta={
        history.length > 0 ? (
          <span className="tabular-nums rounded-md border border-[var(--border-subtle)] bg-[var(--surface-well)] px-2 py-0.5 text-xs font-medium text-[var(--label-secondary)]">
            {history.length} / 10
          </span>
        ) : undefined
      }
    >
      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
          <p className="text-sm text-[var(--label-secondary)]">暂无测评记录</p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              navigate('/');
            }}
          >
            开始测评
          </Button>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {history.map((record) => {
            const persona = getPersonaMeta(record.personaId);
            const education = getEducationMeta(record.educationLevel);
            const portrait = getPersonaPortrait(record.result.typeCode, record.personaId);
            const isActiveRecord = activeResultId === record.id;

            return (
              <li
                key={record.id}
                className={cn(
                  'rounded-2xl border p-3 transition-colors',
                  isActiveRecord
                    ? 'border-[var(--accent)]/50 bg-[var(--accent-softer)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-well)]/80 hover:border-[var(--border-strong)]',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      navigate(`/result/${record.id}`);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                  >
                    <span className="tabular-nums inline-flex h-10 w-14 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-card)] text-sm font-bold tracking-wider text-[var(--label-primary)] shadow-2xs">
                      {record.result.typeCode}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--label-primary)]">
                        {isActiveRecord && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-text)]"
                          />
                        )}
                        <span className="truncate">{portrait.title}</span>
                      </div>
                      <div className="tabular-nums mt-0.5 flex items-center gap-1.5 text-xs text-[var(--label-tertiary)]">
                        <PersonaIcon
                          name={persona.iconName}
                          className="h-3 w-3 shrink-0 text-[var(--label-secondary)]"
                        />
                        <span className="truncate">
                          {persona.label} · {education.label} · {formatTimestamp(record.completedAt)} ·{' '}
                          {record.result.answeredCount}/{record.result.totalQuestions} 题
                        </span>
                      </div>
                    </div>
                  </button>
                  <IconButton
                    label={`删除 ${record.result.typeCode} 记录`}
                    size="sm"
                    onClick={() => deleteHistoryRecord(record.id)}
                    className="text-[var(--label-tertiary)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                  />
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {record.result.dimensionList.map((score) => {
                    const width = Math.min(50, Math.abs(score.firstPercent - 50));
                    const isFirstSide = !score.isTie && score.dominantPole === score.firstPole;
                    return (
                      <div
                        key={score.dimension}
                        className="relative h-[3px] overflow-hidden rounded-full bg-[var(--border-subtle)]"
                      >
                        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[var(--border-strong)]" />
                        {width > 0 && (
                          <span
                            className={cn(
                              'absolute inset-y-0',
                              isFirstSide
                                ? 'rounded-l-full bg-[var(--accent)]'
                                : 'rounded-r-full bg-[var(--pole-b)]',
                            )}
                            style={{
                              left: isFirstSide ? `${50 - width}%` : '50%',
                              width: `${width}%`,
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}