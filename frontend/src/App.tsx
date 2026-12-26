import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import './App.css';

import { NavBar } from './components/NavBar';
import { HomePage } from './components/HomePage';
import { UsersPage } from './components/UsersPage';
import { GamesPage } from './components/GamesPage';
import { GameView } from './components/GameView';
import { QuestionsPage } from './components/QuestionsPage';
import { QuestionEditPage } from './components/QuestionEditPage';
import { ChangePasswordPage } from './components/ChangePasswordPage';
import { PlayPage } from './components/PlayPage';
import { PlayerGamePage } from './components/PlayerGamePage';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { clearSession, loadSession } from './api/auth';
import { AuthUser } from './types';
import { ArrowLeft } from 'react-feather';
import { Button, useToast } from './components/ui';
import { useTranslation } from 'react-i18next';

function App() {
  const [user, setUser] = useState<AuthUser | null>(() => loadSession()?.user ?? null);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { t } = useTranslation();
  const isGameActive = /^\/games\/[^/]+$/.test(location.pathname);

  const isPlayRoute = location.pathname === '/play' || location.pathname.startsWith('/play/');

  // Snow on the landing page and the player pages, the garland only on the player pages
  const isLanding = location.pathname === '/';

  useEffect(() => {
    (window as any).setDecorations?.({ snow: isPlayRoute || isLanding, garland: isPlayRoute });
  }, [isPlayRoute, isLanding]);

  function handleLogin(loggedUser: AuthUser) {
    setUser(loggedUser);
    navigate('/games');
  }

  function handleRegistered() {
    toast.success(t('auth.register.success'));
    navigate('/login');
  }

  function handleLogout() {
    clearSession();
    setUser(null);
    navigate('/');
  }

  if (!user) {
    return (
      <div className="App">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/play/:code/:pin" element={<PlayerGamePage />} />
          <Route path="/login" element={
            <div className="App-header">
              <div className="auth-back-wrapper">
                <Button variant="ghost" size="md" icon={ArrowLeft} onClick={() => navigate('/')}>{t('common.back')}</Button>
              </div>
              <LoginForm onLogin={handleLogin} onGoRegister={() => navigate('/register')} />
            </div>
          } />
          <Route path="/register" element={
            <div className="App-header">
              <div className="auth-back-wrapper">
                <Button variant="ghost" size="md" icon={ArrowLeft} onClick={() => navigate('/')}>{t('common.back')}</Button>
              </div>
              <RegisterForm onRegistered={handleRegistered} onGoLogin={() => navigate('/login')} />
            </div>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="App">
      {!isGameActive && <NavBar user={user} onLogout={handleLogout} />}

      <main className={isGameActive ? undefined : 'main-content'}>
        <Routes>
          <Route path="/users" element={<UsersPage />} />
          <Route path="/games" element={<GamesPage />} />
          <Route path="/games/:id" element={<GameView />} />
          <Route path="/games/:id/questions" element={<QuestionsPage />} />
          <Route path="/games/:id/questions/new" element={<QuestionEditPage />} />
          <Route path="/games/:id/questions/:questionId" element={<QuestionEditPage />} />
          <Route path="/password" element={<ChangePasswordPage />} />
          <Route path="*" element={<Navigate to="/games" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
