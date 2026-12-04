import { getDefaultQuestionIds, isValidQuestionIds } from '@/data/questionBank';
import type {
  ActiveSession,
  AnswerRecord,
  AssessmentResult,
  CompletedRecord,
  EducationLevel,
  PersonaId,
} from '@/domain/types';

export const STORAGE_KEY = 'vignette_persona_v1';
export const STORAGE_VERSION = 1 as const;
export const MAX_HISTORY_RECORDS = 10;

export interface PersistedState {
  version: typeof STORAGE_VERSION;
  preferences: {
    transparentMode: boolean;
    educationLevel: EducationLevel;
  };
  activeSession: ActiveSession | null;
  history: CompletedRecord[];
}

export function createDefaultState(): PersistedState {
  return {
    version: STORAGE_VERSION,
    preferences: {
      transparentMode: false,
      educationLevel: 'higher',
    },
    activeSession: null,
    history: [],
  };
}

const VALID_PERSONAS: ReadonlySet<string> = new Set([
  'workplace',
  'student',
  'homemaker',
  'youth',
]);

const VALID_EDUCATION_LEVELS: ReadonlySet<string> = new Set([
  'elementary',
  'secondary',
  'higher',
]);

const VALID_CHOICES: ReadonlySet<string> = new Set([
  'strongA',
  'leanA',
  'leanB',
  'strongB',
]);

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPersonaId(value: unknown): value is PersonaId {
  return typeof value === 'string' && VALID_PERSONAS.has(value);
}

export function isValidEducationLevel(value: unknown): value is EducationLevel {
  return typeof value === 'string' && VALID_EDUCATION_LEVELS.has(value);
}

function isValidAnswerRecord(value: unknown): value is AnswerRecord {
  if (!isRecordObject(value)) return false;
  if (typeof value.answeredAt !== 'number' || !Number.isFinite(value.answeredAt)) return false;
  if (value.kind === 'skipped') return true;
  if (value.kind === 'choice' && typeof value.level === 'string' && VALID_CHOICES.has(value.level)) {
    return true;
  }
  return false;
}

function sanitizeAnswers(raw: unknown): Record<string, AnswerRecord> {
  if (!isRecordObject(raw)) return {};
  const result: Record<string, AnswerRecord> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (isValidAnswerRecord(value)) {
      result[key] = value;
    }
  }
  return result;
}

function sanitizeActiveSession(raw: unknown): ActiveSession | null {
  if (!isRecordObject(raw)) return null;
  if (!isValidPersonaId(raw.personaId)) return null;
  if (typeof raw.currentIndex !== 'number' || !Number.isInteger(raw.currentIndex)) return null;
  const educationLevel = isValidEducationLevel(raw.educationLevel) ? raw.educationLevel : 'higher';
  const questionIds = isValidQuestionIds(raw.questionIds)
    ? raw.questionIds
    : getDefaultQuestionIds();
  const maxIndex = Math.max(0, questionIds.length - 1);
  const clampedIndex = Math.max(0, Math.min(maxIndex, raw.currentIndex));
  const startedAt = typeof raw.startedAt === 'number' && Number.isFinite(raw.startedAt) ? raw.startedAt : Date.now();
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : startedAt;
  return {
    personaId: raw.personaId,
    educationLevel,
    questionIds,
    currentIndex: clampedIndex,
    answers: sanitizeAnswers(raw.answers),
    startedAt,
    updatedAt,
  };
}

function isValidAssessmentResult(raw: unknown): raw is AssessmentResult {
  if (!isRecordObject(raw)) return false;
  if (typeof raw.typeCode !== 'string' || raw.typeCode.length !== 4) return false;
  if (!Array.isArray(raw.dimensionList) || raw.dimensionList.length !== 4) return false;
  if (!Array.isArray(raw.ledger) || raw.ledger.length !== 36) return false;
  if (!isRecordObject(raw.dimensions)) return false;
  return true;
}

function sanitizeHistory(raw: unknown): CompletedRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: CompletedRecord[] = [];
  for (const item of raw) {
    if (!isRecordObject(item)) continue;
    if (typeof item.id !== 'string' || item.id.length === 0) continue;
    if (!isValidPersonaId(item.personaId)) continue;
    if (typeof item.completedAt !== 'number' || !Number.isFinite(item.completedAt)) continue;
    if (!isValidAssessmentResult(item.result)) continue;
    const educationLevel = isValidEducationLevel(item.educationLevel)
      ? item.educationLevel
      : 'higher';
    valid.push({
      id: item.id,
      personaId: item.personaId,
      educationLevel,
      completedAt: item.completedAt,
      answers: sanitizeAnswers(item.answers),
      result: item.result,
    });
    if (valid.length >= MAX_HISTORY_RECORDS) break;
  }
  return valid;
}

export function loadState(storage?: Pick<Storage, 'getItem'>): PersistedState {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return createDefaultState();

  try {
    const rawText = store.getItem(STORAGE_KEY);
    if (!rawText) return createDefaultState();
    const parsed: unknown = JSON.parse(rawText);
    if (!isRecordObject(parsed) || parsed.version !== STORAGE_VERSION) {
      return createDefaultState();
    }

    const transparentMode =
      isRecordObject(parsed.preferences) && typeof parsed.preferences.transparentMode === 'boolean'
        ? parsed.preferences.transparentMode
        : false;
    const educationLevel =
      isRecordObject(parsed.preferences) && isValidEducationLevel(parsed.preferences.educationLevel)
        ? parsed.preferences.educationLevel
        : 'higher';

    return {
      version: STORAGE_VERSION,
      preferences: { transparentMode, educationLevel },
      activeSession: sanitizeActiveSession(parsed.activeSession),
      history: sanitizeHistory(parsed.history),
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(
  state: PersistedState,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return false;

  try {
    const trimmed: PersistedState = {
      ...state,
      history: state.history.slice(0, MAX_HISTORY_RECORDS),
    };
    store.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    return false;
  }
}
