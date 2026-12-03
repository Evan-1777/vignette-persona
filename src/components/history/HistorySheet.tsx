import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { PersonaIcon } from '@/components/PersonaIcon';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { getPersonaMeta } from '@/data/personas';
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="历史记录" variant="sheet">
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
        <ul className="space-y-2">
          {history.map((record) => {
            const persona = getPersonaMeta(record.personaId);
            return (
              <li
                key={record.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/60 p-2.5 transition-colors hover:border-[var(--border-strong)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    navigate(`/result/${record.id}`);
                  }}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  <span className="tabular-nums inline-flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm font-bold tracking-wider text-[var(--label-primary)]">
                    {record.result.typeCode}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--label-primary)]">
                      <PersonaIcon
                        name={persona.iconName}
                        className="h-3.5 w-3.5 text-[var(--label-secondary)] shrink-0"
                      />
                      <span className="truncate">{persona.label}</span>
                    </div>
                    <div className="tabular-nums mt-0.5 text-xs text-[var(--label-tertiary)]">
                      {formatTimestamp(record.completedAt)} · {record.result.answeredCount}/36 题
                    </div>
                  </div>
                </button>
                <IconButton
                  label={`删除 ${record.result.typeCode} 记录`}
                  size="sm"
                  onClick={() => deleteHistoryRecord(record.id)}
                  icon={<Trash2 className="h-4 w-4 text-[var(--label-tertiary)] hover:text-[var(--danger)]" aria-hidden="true" />}
                />
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
