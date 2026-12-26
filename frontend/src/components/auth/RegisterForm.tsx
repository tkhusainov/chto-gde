import React, { useState } from 'react';
import { apiRegister } from '../../api/auth';
import { UserPlus } from 'react-feather';
import { Button } from '../ui';
import { useDocumentTitle } from '../../hooks';
import { useTranslation } from 'react-i18next';

const MIN_PASSWORD_LENGTH = 6;

interface Props {
  onRegistered: () => void;
  onGoLogin: () => void;
}

export function RegisterForm({ onRegistered, onGoLogin }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  useDocumentTitle(t('auth.register.title'));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError(t('auth.passwordsMismatch'));
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t('auth.passwordTooShort', { min: MIN_PASSWORD_LENGTH }));
      return;
    }

    setLoading(true);
    try {
      await apiRegister(name, email, password);
      onRegistered();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <h2 className="auth-title">{t('auth.register.title')}</h2>
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label>{t('auth.name')}</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="auth-field">
          <label>{t('auth.email')}</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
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
        <div className="auth-field">
          <label>{t('auth.repeatPassword')}</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="auth-error">{error}</p>}
        <Button type="submit" variant="game-start" icon={UserPlus} disabled={loading}>
          {loading ? t('auth.register.submitting') : t('auth.register.submit')}
        </Button>
      </form>
      <p className="auth-footer">
        {t('auth.register.haveAccount')}{' '}
        <button type="button" className="auth-link" onClick={onGoLogin}>
          {t('auth.register.login')}
        </button>
      </p>
    </div>
  );
}
