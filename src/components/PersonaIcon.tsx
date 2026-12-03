import { Briefcase, GraduationCap, Home, Sparkles } from 'lucide-react';
import type { PersonaMeta } from '@/domain/types';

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
