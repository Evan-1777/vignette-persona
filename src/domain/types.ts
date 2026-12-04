export type DimensionId = 'EI' | 'SN' | 'TF' | 'JP';

export type Pole = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P';

export type PersonaId = 'workplace' | 'student' | 'homemaker' | 'youth';

export type EducationLevel = 'elementary' | 'secondary' | 'higher';

export interface EducationMeta {
  id: EducationLevel;
  label: string;
  description: string;
}

export type ChoiceLevel = 'strongA' | 'leanA' | 'leanB' | 'strongB';

export type QuestionWeight = 1 | 2 | 3;

export interface ScenarioCopy {
  prompt: string;
  optionA: string;
  optionB: string;
}

export interface BaseQuestion {
  id: string;
  dimension: DimensionId;
  weight: QuestionWeight;
  poleA: Pole;
  poleB: Pole;
  baseScenario: ScenarioCopy;
}

export interface ResolvedQuestion extends BaseQuestion {
  orderIndex: number;
  scenario: ScenarioCopy;
  isOverridden: boolean;
  source: 'base' | PersonaId | EducationLevel;
}

export type EducationOverrideMap = Partial<Record<EducationLevel, Record<string, ScenarioCopy>>>;

export type AnswerRecord =
  | {
      kind: 'choice';
      level: ChoiceLevel;
      answeredAt: number;
    }
  | {
      kind: 'skipped';
      answeredAt: number;
    };

export type TieBreakReason = 'weight3' | 'weight2' | 'default-first';

export interface DimensionScore {
  dimension: DimensionId;
  firstPole: Pole;
  secondPole: Pole;
  netScore: number;
  maxPossibleScore: number;
  firstPercent: number;
  secondPercent: number;
  dominantPole: Pole | null;
  answeredCount: number;
  skippedCount: number;
  isTie: boolean;
  tieBreakReason?: TieBreakReason;
}

export interface LedgerEntry {
  orderIndex: number;
  questionId: string;
  dimension: DimensionId;
  scenario: ScenarioCopy;
  source: 'base' | PersonaId | EducationLevel;
  isOverridden: boolean;
  poleA: Pole;
  poleB: Pole;
  weight: QuestionWeight;
  answer: AnswerRecord | null;
  /** Signed contribution normalized to dimension's firstPole (E/S/T/J) */
  signedDelta: number;
  targetPole: Pole | null;
  points: number;
  excludedFromDenominator: boolean;
}

export interface AssessmentResult {
  typeCode: string;
  dimensions: Record<DimensionId, DimensionScore>;
  dimensionList: DimensionScore[];
  ledger: LedgerEntry[];
  answeredCount: number;
  skippedCount: number;
  totalQuestions: number;
}

export interface ActiveSession {
  personaId: PersonaId;
  educationLevel: EducationLevel;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, AnswerRecord>;
  startedAt: number;
  updatedAt: number;
}

export interface CompletedRecord {
  id: string;
  personaId: PersonaId;
  educationLevel: EducationLevel;
  completedAt: number;
  answers: Record<string, AnswerRecord>;
  result: AssessmentResult;
}

export interface PersonaMeta {
  id: PersonaId;
  label: string;
  subtitle: string;
  ageRange: string;
  iconName: 'briefcase' | 'graduation-cap' | 'home' | 'sparkles';
}

export interface TypePortraitBase {
  code: string;
  title: string;
  summary: string;
  strengths: [string, string, string];
  blindSpot: string;
}

export interface PersonaPortrait extends TypePortraitBase {
  personaId: PersonaId;
  personaInsights: [string, string];
}
