import type { PersonaId, PersonaMeta } from '@/domain/types';

export const PERSONAS: readonly PersonaMeta[] = [
  {
    id: 'workplace',
    label: '职场人',
    subtitle: '协作、会议与通勤节奏',
    ageRange: '22–55 岁',
    iconName: 'briefcase',
  },
  {
    id: 'student',
    label: '在校学生',
    subtitle: '课堂、社团与备考日常',
    ageRange: '16–26 岁',
    iconName: 'graduation-cap',
  },
  {
    id: 'homemaker',
    label: '家庭主理人',
    subtitle: '居家统筹、采买与家人协作',
    ageRange: '24–60 岁',
    iconName: 'home',
  },
  {
    id: 'youth',
    label: '青少年 / 儿童',
    subtitle: '校园、玩伴与假期探索',
    ageRange: '8–17 岁',
    iconName: 'sparkles',
  },
] as const;

export const PERSONA_MAP: Record<PersonaId, PersonaMeta> = {
  workplace: PERSONAS[0],
  student: PERSONAS[1],
  homemaker: PERSONAS[2],
  youth: PERSONAS[3],
};

export function getPersonaMeta(personaId: PersonaId): PersonaMeta {
  return PERSONA_MAP[personaId];
}
