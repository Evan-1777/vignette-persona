import { useEffect, useRef, useState } from 'react';
import { Check, Copy, RotateCcw, Scale, Users } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PERSONA_TINT_CLASSES, PersonaIcon } from '@/components/PersonaIcon';
import { DimensionBar } from '@/components/result/DimensionBar';
import { ScoringLedger } from '@/components/result/ScoringLedger';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { getEducationMeta, getPersonaMeta } from '@/data/personas';
import { getPersonaPortrait } from '@/data/portraits';
import { formatResultMarkdown } from '@/domain/scoring';
import { cn } from '@/lib/cn';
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
  const education = getEducationMeta(record.educationLevel);
  const portrait = getPersonaPortrait(record.result.typeCode, record.personaId);

  const handleCopySummary = async () => {
    const markdown = formatResultMarkdown(record.result, persona, portrait, education);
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
    startSession(record.personaId, record.educationLevel);
    navigate('/quiz');
  };

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:px-6 sm:py-11">
      <Card className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--accent)]/45 to-transparent"
        />
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium',
                  PERSONA_TINT_CLASSES[persona.id],
                )}
              >
                <PersonaIcon name={persona.iconName} className="h-3.5 w-3.5" />
                <span>{persona.label}</span>
              </div>
              <span className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-well)] px-2.5 py-1 text-xs font-medium text-[var(--label-secondary)]">
                {education.label}
              </span>
            </div>
            <div className="mt-3.5 flex flex-wrap items-baseline gap-3">
              <h1
                data-testid="result-type-code"
                className="tabular-nums text-5xl sm:text-[56px] font-bold leading-none tracking-[-0.03em] text-[var(--label-primary)]"
              >
                {record.result.typeCode}
              </h1>
              <span className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--label-secondary)]">
                {portrait.title}
              </span>
            </div>
          </div>

          <div className="inline-flex shrink-0 items-center gap-0.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-well)] p-0.5">
            <IconButton
              label={copied ? '已复制摘要' : '复制摘要'}
              size="sm"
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
            <span className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
            <IconButton
              label="重测当前身份"
              size="sm"
              onClick={handleRetest}
              icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            />
            <span className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
            <IconButton
              label="切换身份"
              size="sm"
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

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {portrait.strengths.map((item) => (
            <div
              key={item}
              className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-well)] px-3 py-2.5 text-xs font-medium leading-relaxed text-[var(--label-primary)]"
            >
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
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

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-well)] px-3.5 py-3 text-xs leading-relaxed text-[var(--label-secondary)]">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[var(--label-tertiary)]" aria-hidden="true" />
          <div>
            <span className="mr-1.5 font-semibold text-[var(--label-primary)]">平衡视角</span>
            <span>{portrait.blindSpot}</span>
          </div>
        </div>
      </Card>

      <ScoringLedger result={record.result} />
    </main>
  );
}