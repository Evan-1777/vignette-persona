import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { drawQuestionIds, resolveQuestionsByIds } from '@/data/questionBank';
import { calculateAssessmentResult, canSkipQuestion } from '@/domain/scoring';
import type {
  ActiveSession,
  ChoiceLevel,
  CompletedRecord,
  EducationLevel,
  PersonaId,
  ResolvedQuestion,
} from '@/domain/types';
import {
  loadState,
  MAX_HISTORY_RECORDS,
  saveState,
  type PersistedState,
} from '@/store/storage';

export interface AssessmentContextValue {
  transparentMode: boolean;
  educationLevel: EducationLevel;
  activeSession: ActiveSession | null;
  activeQuestions: ResolvedQuestion[];
  history: CompletedRecord[];
  toggleTransparentMode: () => void;
  setEducationLevel: (level: EducationLevel) => void;
  startSession: (personaId: PersonaId, educationLevelOverride?: EducationLevel) => void;
  answerQuestion: (questionId: string, level: ChoiceLevel) => void;
  skipQuestion: (questionId: string) => boolean;
  goToQuestion: (index: number) => void;
  completeSession: () => CompletedRecord | null;
  discardActiveSession: () => void;
  deleteHistoryRecord: (id: string) => void;
  getHistoryById: (id: string | undefined) => CompletedRecord | undefined;
}

const AssessmentContext = createContext<AssessmentContextValue | null>(null);

function generateRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8);
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AssessmentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const stateRef = useRef<PersistedState>(state);

  useEffect(() => {
    stateRef.current = state;
    saveState(state);
  }, [state]);

  const activeQuestions = useMemo(
    () =>
      state.activeSession
        ? resolveQuestionsByIds(
            state.activeSession.personaId,
            state.activeSession.educationLevel,
            state.activeSession.questionIds,
          )
        : [],
    [state.activeSession],
  );

  const toggleTransparentMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        transparentMode: !prev.preferences.transparentMode,
      },
    }));
  }, []);

  const setEducationLevel = useCallback((educationLevel: EducationLevel) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        educationLevel,
      },
    }));
  }, []);

  const startSession = useCallback(
    (personaId: PersonaId, educationLevelOverride?: EducationLevel) => {
      const now = Date.now();
      const questionIds = drawQuestionIds();
      setState((prev) => ({
        ...prev,
        activeSession: {
          personaId,
          educationLevel: educationLevelOverride ?? prev.preferences.educationLevel,
          questionIds,
          currentIndex: 0,
          answers: {},
          startedAt: now,
          updatedAt: now,
        },
      }));
    },
    [],
  );

  const answerQuestion = useCallback((questionId: string, level: ChoiceLevel) => {
    const now = Date.now();
    setState((prev) => {
      if (!prev.activeSession) return prev;
      return {
        ...prev,
        activeSession: {
          ...prev.activeSession,
          updatedAt: now,
          answers: {
            ...prev.activeSession.answers,
            [questionId]: {
              kind: 'choice',
              level,
              answeredAt: now,
            },
          },
        },
      };
    });
  }, []);

  const skipQuestion = useCallback((questionId: string): boolean => {
    const current = stateRef.current.activeSession;
    if (!current) return false;
    const questions = resolveQuestionsByIds(
      current.personaId,
      current.educationLevel,
      current.questionIds,
    );
    if (!canSkipQuestion(questions, current.answers, questionId)) {
      return false;
    }

    const now = Date.now();
    setState((prev) => {
      if (!prev.activeSession) return prev;
      const prevQuestions = resolveQuestionsByIds(
        prev.activeSession.personaId,
        prev.activeSession.educationLevel,
        prev.activeSession.questionIds,
      );
      if (!canSkipQuestion(prevQuestions, prev.activeSession.answers, questionId)) {
        return prev;
      }
      return {
        ...prev,
        activeSession: {
          ...prev.activeSession,
          updatedAt: now,
          answers: {
            ...prev.activeSession.answers,
            [questionId]: {
              kind: 'skipped',
              answeredAt: now,
            },
          },
        },
      };
    });
    return true;
  }, []);

  const goToQuestion = useCallback((index: number) => {
    setState((prev) => {
      if (!prev.activeSession) return prev;
      const maxIndex = Math.max(0, prev.activeSession.questionIds.length - 1);
      const clamped = Math.max(0, Math.min(maxIndex, index));
      if (clamped === prev.activeSession.currentIndex) return prev;
      return {
        ...prev,
        activeSession: {
          ...prev.activeSession,
          currentIndex: clamped,
          updatedAt: Date.now(),
        },
      };
    });
  }, []);

  const completeSession = useCallback((): CompletedRecord | null => {
    const current = stateRef.current.activeSession;
    if (!current) return null;

    const questions = resolveQuestionsByIds(
      current.personaId,
      current.educationLevel,
      current.questionIds,
    );
    const result = calculateAssessmentResult(questions, current.answers);
    const record: CompletedRecord = {
      id: generateRecordId(),
      personaId: current.personaId,
      educationLevel: current.educationLevel,
      completedAt: Date.now(),
      answers: { ...current.answers },
      result,
    };

    setState((prev) => ({
      ...prev,
      activeSession: null,
      history: [record, ...prev.history].slice(0, MAX_HISTORY_RECORDS),
    }));

    return record;
  }, []);

  const discardActiveSession = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeSession: null,
    }));
  }, []);

  const deleteHistoryRecord = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.filter((item) => item.id !== id),
    }));
  }, []);

  const getHistoryById = useCallback(
    (id: string | undefined): CompletedRecord | undefined => {
      if (!id) return state.history[0];
      return state.history.find((item) => item.id === id);
    },
    [state.history],
  );

  const value = useMemo<AssessmentContextValue>(
    () => ({
      transparentMode: state.preferences.transparentMode,
      educationLevel: state.preferences.educationLevel,
      activeSession: state.activeSession,
      activeQuestions,
      history: state.history,
      toggleTransparentMode,
      setEducationLevel,
      startSession,
      answerQuestion,
      skipQuestion,
      goToQuestion,
      completeSession,
      discardActiveSession,
      deleteHistoryRecord,
      getHistoryById,
    }),
    [
      state.preferences.transparentMode,
      state.preferences.educationLevel,
      state.activeSession,
      activeQuestions,
      state.history,
      toggleTransparentMode,
      setEducationLevel,
      startSession,
      answerQuestion,
      skipQuestion,
      goToQuestion,
      completeSession,
      discardActiveSession,
      deleteHistoryRecord,
      getHistoryById,
    ],
  );

  return <AssessmentContext.Provider value={value}>{children}</AssessmentContext.Provider>;
}

export function useAssessment(): AssessmentContextValue {
  const ctx = useContext(AssessmentContext);
  if (!ctx) {
    throw new Error('useAssessment must be used within AssessmentProvider');
  }
  return ctx;
}
