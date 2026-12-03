import { useEffect, useRef, useState } from 'react';
import { Check, Copy, RotateCcw, Users } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PersonaIcon } from '@/components/PersonaIcon';
import { DimensionBar } from '@/components/result/DimensionBar';
import { ScoringLedger } from '@/components/result/ScoringLedger';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { getPersonaMeta } from '@/data/personas';
import { getPersonaPortrait } from '@/data/portraits';
import { formatResultMarkdown } from '@/domain/scoring';
import { useAssessment } from '@/store/AssessmentContext';

export function ResultPage() {
  const { id } = useParams<{ id?: string }>();
  const { transparentMode, getHistoryById, startSession } = useAssessment();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const record = getHistoryById(id);

  if (!record) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <Card className="w-full py-10">
          <h1 className="text-lg font-semibold text-[var(--label-primary)]">未找到对应结果</h1>
          <div className="mt-5">
            <Button variant="primary" onClick={() => navigate('/')}>
              开始测评
            </Button>
          </div>
        </Card>
      </main>
    );
  }

  const persona = getPersonaMeta(record.personaId);
  const portrait = getPersonaPortrait(record.result.typeCode, record.personaId);

  const handleCopySummary = async () => {
    const markdown = formatResultMarkdown(record.result, persona, portrait);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleRetest = () => {
    startSession(record.personaId);
    navigate('/quiz');
  };

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-secondary)] px-2.5 py-1 text-xs font-medium text-[var(--label-secondary)]">
              <PersonaIcon name={persona.iconName} className="h-3.5 w-3.5" />
              <span>{persona.label}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <h1
                data-testid="result-type-code"
                className="tabular-nums text-5xl sm:text-6xl font-bold tracking-tight text-[var(--label-primary)]"
              >
                {record.result.typeCode}
              </h1>
              <span className="text-lg sm:text-xl font-semibold text-[var(--label-secondary)]">
                {portrait.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <IconButton
              label={copied ? '已复制摘要' : '复制摘要'}
              active={copied}
              onClick={handleCopySummary}
              icon={
                copied ? (
                  <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )
              }
            />
            <IconButton
              label="重测当前身份"
              onClick={handleRetest}
              icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            />
            <IconButton
              label="切换身份"
              onClick={() => navigate('/')}
              icon={<Users className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
        </div>

        <div className="mt-7 space-y-5 border-t border-[var(--border-subtle)] pt-6">
          {record.result.dimensionList.map((score) => (
            <DimensionBar
              key={score.dimension}
              score={score}
              showRawNumbers={transparentMode}
            />
          ))}
        </div>
      </Card>

      <Card>
        <p className="text-base font-medium leading-relaxed text-[var(--label-primary)]">
          {portrait.summary}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {portrait.strengths.map((item) => (
            <span
              key={item}
              className="rounded-lg bg-[var(--surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--label-secondary)]"
            >
              {item}
            </span>
          ))}
        </div>

        <ul className="mt-5 space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm leading-relaxed text-[var(--label-secondary)]">
          {portrait.personaInsights.map((insight) => (
            <li key={insight} className="flex items-start gap-2.5">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                aria-hidden="true"
              />
              <span>{insight}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 rounded-xl bg-[var(--surface-secondary)]/70 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--label-secondary)]">
          <span className="font-semibold text-[var(--label-primary)]">平衡提示：</span>
          {portrait.blindSpot}
        </p>
      </Card>

      <ScoringLedger result={record.result} />
    </main>
  );
}
