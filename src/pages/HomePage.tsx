import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { PersonaIcon } from '@/components/PersonaIcon';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { getPersonaMeta, PERSONAS } from '@/data/personas';
import type { PersonaId } from '@/domain/types';
import { useAssessment } from '@/store/AssessmentContext';

export function HomePage() {
  const { activeSession, startSession, discardActiveSession } = useAssessment();
  const navigate = useNavigate();
  const [pendingPersonaId, setPendingPersonaId] = useState<PersonaId | null>(null);

  const activeAnsweredCount = activeSession ? Object.keys(activeSession.answers).length : 0;
  const activePersona = activeSession ? getPersonaMeta(activeSession.personaId) : null;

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

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <header className="mb-8 sm:mb-10">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--label-primary)]">
          Vignette Persona
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--label-secondary)]">
          选择当前生活身份
        </p>
      </header>

      {activeSession && activePersona && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <PersonaIcon name={activePersona.iconName} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--label-primary)]">
                {activePersona.label}
              </div>
              <div className="tabular-nums text-xs text-[var(--label-secondary)]">
                进行中 · {activeAnsweredCount} / 36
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

      <section aria-label="身份选择" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {PERSONAS.map((persona, index) => (
          <motion.button
            key={persona.id}
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => handleSelectPersona(persona.id)}
            className="group flex items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 text-left shadow-[var(--shadow-card)] transition-all duration-150 hover:border-[var(--accent)]/40 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-[var(--label-primary)] transition-colors group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-text)]">
                <PersonaIcon name={persona.iconName} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold tracking-tight text-[var(--label-primary)]">
                    {persona.label}
                  </span>
                  <span className="tabular-nums text-xs text-[var(--label-tertiary)]">
                    {persona.ageRange}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[var(--label-secondary)]">{persona.subtitle}</p>
              </div>
            </div>
            <ArrowRight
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
        title="开启新测评？"
        description={
          activePersona && pendingPersona
            ? `当前「${activePersona.label}」已有 ${activeAnsweredCount} / 36 题进度，切换至「${pendingPersona.label}」将清除未完成进度。`
            : undefined
        }
      >
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setPendingPersonaId(null);
              navigate('/quiz');
            }}
          >
            继续原进度
          </Button>
          <Button variant="destructive" size="sm" onClick={handleConfirmReplace}>
            开启新测评
          </Button>
        </div>
      </Dialog>
    </main>
  );
}
