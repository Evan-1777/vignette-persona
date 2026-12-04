import { Briefcase, GraduationCap, Home, Sparkles } from 'lucide-react';
import type { PersonaId, PersonaMeta } from '@/domain/types';

export const PERSONA_TINT_CLASSES: Record<PersonaId, string> = {
  workplace: 'bg-[var(--tint-workplace-bg)] text-[var(--tint-workplace-fg)]',
  student: 'bg-[var(--tint-student-bg)] text-[var(--tint-student-fg)]',
  homemaker: 'bg-[var(--tint-homemaker-bg)] text-[var(--tint-homemaker-fg)]',
  youth: 'bg-[var(--tint-youth-bg)] text-[var(--tint-youth-fg)]',
};

export function PersonaIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: PersonaMeta['iconName'];
  className?: string;
}) {
  switch (name) {
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'graduation-cap':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
  }
}