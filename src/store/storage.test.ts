import { describe, expect, it } from 'vitest';
import { getDefaultQuestionIds, getInterleavedQuestions } from '@/data/questionBank';
import { calculateAssessmentResult } from '@/domain/scoring';
import type { AnswerRecord, CompletedRecord, EducationLevel } from '@/domain/types';
import {
  createDefaultState,
  loadState,
  MAX_HISTORY_RECORDS,
  saveState,
  STORAGE_KEY,
  STORAGE_VERSION,
} from '@/store/storage';

function createMemoryStorage(initial?: Record<string, string>) {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    raw: map,
  };
}

function makeCompletedRecord(
  id: string,
  educationLevel: EducationLevel = 'higher',
): CompletedRecord {
  const questions = getInterleavedQuestions('student', educationLevel);
  const answers: Record<string, AnswerRecord> = {};
  for (const q of questions) {
    answers[q.id] = { kind: 'choice', level: 'leanA', answeredAt: 1700000000000 };
  }
  return {
    id,
    personaId: 'student',
    educationLevel,
    completedAt: 1700000000000,
    answers,
    result: calculateAssessmentResult(questions, answers),
  };
}

describe('storage persistence', () => {
  it('round-trips valid state accurately', () => {
    const store = createMemoryStorage();
    const state = {
      version: STORAGE_VERSION,
      preferences: { transparentMode: true, educationLevel: 'elementary' as const },
      activeSession: {
        personaId: 'workplace' as const,
        educationLevel: 'secondary' as const,
        questionIds: getDefaultQuestionIds(),
        currentIndex: 5,
        answers: {
          'ei-1': { kind: 'choice' as const, level: 'strongA' as const, answeredAt: 123 },
        },
        startedAt: 100,
        updatedAt: 123,
      },
      history: [makeCompletedRecord('rec-1', 'elementary')],
    };

    expect(saveState(state, store)).toBe(true);
    const loaded = loadState(store);
    expect(loaded).toEqual(state);
  });

  it('migrates legacy snapshots lacking educationLevel and questionIds safely', () => {
    const legacyRecord = {
      id: 'legacy-1',
      personaId: 'student',
      completedAt: 1700000000000,
      answers: makeCompletedRecord('legacy-1').answers,
      result: makeCompletedRecord('legacy-1').result,
    };
    const store = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: STORAGE_VERSION,
        preferences: { transparentMode: true },
        activeSession: {
          personaId: 'homemaker',
          currentIndex: 40,
          answers: {
            'ei-1': { kind: 'choice', level: 'strongA', answeredAt: 123 },
          },
          startedAt: 100,
          updatedAt: 123,
        },
        history: [legacyRecord],
      }),
    });

    const loaded = loadState(store);
    expect(loaded.preferences).toEqual({ transparentMode: true, educationLevel: 'higher' });
    expect(loaded.activeSession).toEqual({
      personaId: 'homemaker',
      educationLevel: 'higher',
      questionIds: getDefaultQuestionIds(),
      currentIndex: 35,
      answers: {
        'ei-1': { kind: 'choice', level: 'strongA', answeredAt: 123 },
      },
      startedAt: 100,
      updatedAt: 123,
    });
    expect(loaded.history).toHaveLength(1);
    expect(loaded.history[0].educationLevel).toBe('higher');
  });

  it('recovers safely from corrupted JSON and mismatched version', () => {
    const corrupted = createMemoryStorage({ [STORAGE_KEY]: '{not-valid-json' });
    expect(loadState(corrupted)).toEqual(createDefaultState());

    const wrongVersion = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({ version: 99, preferences: { transparentMode: true } }),
    });
    expect(loadState(wrongVersion)).toEqual(createDefaultState());
  });

  it('caps history records at MAX_HISTORY_RECORDS', () => {
    const store = createMemoryStorage();
    const records = Array.from({ length: MAX_HISTORY_RECORDS + 5 }, (_, i) =>
      makeCompletedRecord(`rec-${i}`),
    );
    saveState(
      {
        ...createDefaultState(),
        history: records,
      },
      store,
    );

    const loaded = loadState(store);
    expect(loaded.history).toHaveLength(MAX_HISTORY_RECORDS);
    expect(loaded.history[0].id).toBe('rec-0');
  });

  it('degrades silently when storage throws QuotaExceededError', () => {
    const failingStore = {
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      },
    };
    expect(() => saveState(createDefaultState(), failingStore)).not.toThrow();
    expect(saveState(createDefaultState(), failingStore)).toBe(false);
  });
});
