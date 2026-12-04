import * as Tooltip from '@radix-ui/react-tooltip';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { TopBar } from '@/components/layout/TopBar';
import { HomePage } from '@/pages/HomePage';
import { QuizPage } from '@/pages/QuizPage';
import { ResultPage } from '@/pages/ResultPage';
import { cn } from '@/lib/cn';
import { AssessmentProvider } from '@/store/AssessmentContext';

export function AppRoutes() {
  const { pathname } = useLocation();
  const isQuiz = pathname.startsWith('/quiz');

  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={300}>
        <AssessmentProvider>
          <div
            className={cn(
              'canvas-backdrop bg-[var(--surface-canvas)] text-[var(--label-primary)]',
              isQuiz ? 'flex h-dvh flex-col overflow-hidden' : 'min-h-dvh',
            )}
          >
            <TopBar />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/quiz" element={<QuizPage />} />
              <Route path="/result" element={<ResultPage />} />
              <Route path="/result/:id" element={<ResultPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </AssessmentProvider>
      </Tooltip.Provider>
    </MotionConfig>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
