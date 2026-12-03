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
import { getInterleavedQuestions } from '@/data/questionBank';
import { calculateAssessmentResult, canSkipQuestion } from '@/domain/scoring';
import type {
  ActiveSession,
  ChoiceLevel,
  CompletedRecord,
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
  activeSession: ActiveSession | null;
  activeQuestions: ResolvedQuestion[];
  history: CompletedRecord[];
  toggleTransparentMode: () => void;
  startSession: (personaId: PersonaId) => void;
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
    () => (state.activeSession ? getInterleavedQuestions(state.activeSession.personaId) : []),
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

  const startSession = useCallback((personaId: PersonaId) => {
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      activeSession: {
        personaId,
        currentIndex: 0,
        answers: {},
        startedAt: now,
        updatedAt: now,
      },
    }));
  }, []);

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
    const questions = getInterleavedQuestions(current.personaId);
    if (!canSkipQuestion(questions, current.answers, questionId)) {
      return false;
    }

    const now = Date.now();
    setState((prev) => {
      if (!prev.activeSession) return prev;
      const prevQuestions = getInterleavedQuestions(prev.activeSession.personaId);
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
      const clamped = Math.max(0, Math.min(35, index));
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

    const questions = getInterleavedQuestions(current.personaId);
    const result = calculateAssessmentResult(questions, current.answers);
    const record: CompletedRecord = {
      id: generateRecordId(),
      personaId: current.personaId,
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
      activeSession: state.activeSession,
      activeQuestions,
      history: state.history,
      toggleTransparentMode,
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
      state.activeSession,
      activeQuestions,
      state.history,
      toggleTransparentMode,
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
