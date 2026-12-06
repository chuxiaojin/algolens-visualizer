import React, { useEffect } from 'react';
import { useAppStore } from './engine/appStore';
import { TopNavbar } from './components/layout/TopNavbar';
import { ShortcutModal } from './components/layout/ShortcutModal';
import { HomePage } from './components/pages/HomePage';
import { LearningPathPage } from './components/pages/LearningPathPage';
import { CourseWorkbench } from './components/pages/CourseWorkbench';
import { ComplexityLabPage } from './components/pages/ComplexityLabPage';
import { QuizHubPage } from './components/pages/QuizHubPage';
import { ProfilePage } from './components/pages/ProfilePage';

export const App: React.FC = () => {
  const { currentPage, hydrateFromServer } = useAppStore();

  useEffect(() => {
    hydrateFromServer();
  }, [hydrateFromServer]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopNavbar />
      <main style={{ flex: 1 }}>
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'path' && <LearningPathPage />}
        {currentPage === 'workbench' && <CourseWorkbench />}
        {currentPage === 'lab' && <ComplexityLabPage />}
        {currentPage === 'quiz' && <QuizHubPage />}
        {currentPage === 'profile' && <ProfilePage />}
      </main>
      <ShortcutModal />
    </div>
  );
};

export default App;
