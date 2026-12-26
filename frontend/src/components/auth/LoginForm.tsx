import React, { useState } from 'react';
import { apiLogin, saveSession } from '../../api/auth';
import { AuthUser } from '../../types';
import { LogIn } from 'react-feather';
import { Button } from '../ui';
import { useDocumentTitle } from '../../hooks';
import { useTranslation } from 'react-i18next';

interface Props {
  onLogin: (user: AuthUser) => void;
  onGoRegister: () => void;
}

export function LoginForm({ onLogin, onGoRegister }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  useDocumentTitle(t('auth.login.title'));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { access_token, user } = await apiLogin(email, password);
      saveSession(access_token, user);
      onLogin(user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <h2 className="auth-title">{t('auth.login.title')}</h2>
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label>{t('auth.email')}</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="auth-field">
          <label>{t('auth.password')}</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="auth-error">{error}</p>}
        <Button type="submit" variant="game-start" icon={LogIn} disabled={loading}>
          {loading ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
      </form>
      <p className="auth-hint">
        {t('auth.login.forgotHint')}
      </p>
      <p className="auth-footer">
        {t('auth.login.noAccount')}{' '}
        <button type="button" className="auth-link" onClick={onGoRegister}>
          {t('auth.login.register')}
        </button>
      </p>
    </div>
  );
}
