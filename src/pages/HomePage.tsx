import { useState } from 'react';
import { ArrowRight, ChevronRight, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { PERSONA_TINT_CLASSES, PersonaIcon } from '@/components/PersonaIcon';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { SegmentedTabs, type TabOption } from '@/components/ui/Tabs';
import {
  EDUCATION_LEVELS,
  getEducationMeta,
  getPersonaMeta,
  PERSONAS,
} from '@/data/personas';
import { SESSION_QUESTION_COUNT } from '@/data/questionBank';
import type { EducationLevel, PersonaId } from '@/domain/types';
import { cn } from '@/lib/cn';
import { useAssessment } from '@/store/AssessmentContext';

const EDUCATION_OPTIONS: TabOption<EducationLevel>[] = EDUCATION_LEVELS.map((level) => ({
  value: level.id,
  label: level.label,
}));

export function HomePage() {
  const { activeSession, educationLevel, setEducationLevel, startSession, discardActiveSession } =
    useAssessment();
  const navigate = useNavigate();
  const [pendingPersonaId, setPendingPersonaId] = useState<PersonaId | null>(null);

  const activeTotal = activeSession ? activeSession.questionIds.length : SESSION_QUESTION_COUNT;
  const activeAnsweredCount = activeSession ? Object.keys(activeSession.answers).length : 0;
  const activePersona = activeSession ? getPersonaMeta(activeSession.personaId) : null;
  const activeEducation = activeSession ? getEducationMeta(activeSession.educationLevel) : null;
  const activeProgressPercent = Math.round((activeAnsweredCount / activeTotal) * 100);

  const handleSelectPersona = (personaId: PersonaId) => {
    if (activeSession && activeAnsweredCount > 0) {
      setPendingPersonaId(personaId);
      return;
    }
    startSession(personaId);
    navigate('/quiz');
  };

  const handleConfirmReplace = () => {
    if (!pendingPersonaId) return;
    startSession(pendingPersonaId);
    setPendingPersonaId(null);
    navigate('/quiz');
  };

  const pendingPersona = pendingPersonaId ? getPersonaMeta(pendingPersonaId) : null;
  const pendingEducation = getEducationMeta(educationLevel);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:min-h-[calc(100dvh-3.5rem)] sm:flex sm:flex-col sm:justify-center sm:pt-8 sm:pb-16">
      <header className="mb-8 sm:mb-9">
        <h1 className="text-[30px] sm:text-[38px] font-bold tracking-[-0.025em] leading-[1.15] text-[var(--label-primary)]">
          Vignette Persona
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--label-secondary)]">
          选择当前生活身份
        </p>
      </header>

      {activeSession && activePersona && activeEducation && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                PERSONA_TINT_CLASSES[activePersona.id],
              )}
            >
              <PersonaIcon name={activePersona.iconName} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[var(--label-primary)]">
                  {activePersona.label} · {activeEducation.label}
                </span>
                <span className="tabular-nums text-xs font-medium text-[var(--label-tertiary)]">
                  {activeAnsweredCount} / {activeTotal}
                </span>
              </div>
              <div
                className="mt-1.5 h-[3px] w-32 sm:w-44 overflow-hidden rounded-full bg-[var(--surface-well)]"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-200"
                  style={{ width: `${activeProgressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <IconButton
              label="放弃当前进度"
              size="sm"
              onClick={discardActiveSession}
              icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            />
            <Button variant="primary" size="sm" onClick={() => navigate('/quiz')}>
              继续
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <span className="text-xs font-medium text-[var(--label-secondary)]">语言场景</span>
        <SegmentedTabs
          value={educationLevel}
          onValueChange={setEducationLevel}
          options={EDUCATION_OPTIONS}
          ariaLabel="学历与语言场景"
        />
      </div>

      <section aria-label="身份选择" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {PERSONAS.map((persona, index) => (
          <motion.button
            key={persona.id}
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => handleSelectPersona(persona.id)}
            className="group flex items-start justify-between gap-4 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 text-left shadow-[var(--highlight-surface),var(--shadow-card)] transition-all duration-150 hover:border-[var(--accent)]/35 hover:-translate-y-0.5 hover:shadow-[var(--highlight-surface),var(--shadow-card-hover)] active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] transition-transform duration-150 group-hover:scale-[1.04]',
                  PERSONA_TINT_CLASSES[persona.id],
                )}
              >
                <PersonaIcon name={persona.iconName} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold tracking-tight text-[var(--label-primary)]">
                    {persona.label}
                  </span>
                  <span className="tabular-nums rounded-md bg-[var(--surface-well)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--label-tertiary)]">
                    {persona.ageRange}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[var(--label-secondary)]">{persona.subtitle}</p>
              </div>
            </div>
            <ChevronRight
              className="mt-1 h-4 w-4 shrink-0 text-[var(--label-tertiary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]"
              aria-hidden="true"
            />
          </motion.button>
        ))}
      </section>

      <Dialog
        open={pendingPersonaId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingPersonaId(null);
        }}
        title="重新开始测评"
        description={
          activePersona && activeEducation && pendingPersona
            ? `当前「${activePersona.label} · ${activeEducation.label}」已完成 ${activeAnsweredCount}/${activeTotal} 题。使用「${pendingPersona.label} · ${pendingEducation.label}」重新开测将清空未完成进度。`
            : undefined
        }
      >
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => setPendingPersonaId(null)}>
            保留当前进度
          </Button>
          <Button variant="primary" size="sm" onClick={handleConfirmReplace}>
            重新开始
          </Button>
        </div>
      </Dialog>
    </main>
  );
}