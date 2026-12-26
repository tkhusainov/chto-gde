import React, { useState } from 'react';
import { apiChangePassword, getToken } from '../api/auth';
import { Lock } from 'react-feather';
import { Button, useToast } from './ui';
import { useDocumentTitle } from '../hooks';
import { useTranslation } from 'react-i18next';

const MIN_PASSWORD_LENGTH = 6;

export function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const { t } = useTranslation();
  useDocumentTitle(t('auth.changePassword.title'));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(t('auth.passwordTooShort', { min: MIN_PASSWORD_LENGTH }));
      return;
    }
    if (newPassword !== repeatPassword) {
      setError(t('auth.changePassword.mismatch'));
      return;
    }
    setSaving(true);
    try {
      await apiChangePassword(getToken(), currentPassword, newPassword);
      toast.success(t('auth.changePassword.success'));
      setCurrentPassword('');
      setNewPassword('');
      setRepeatPassword('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-content">
      <h2 className="page-title">{t('auth.changePassword.title')}</h2>
      <form onSubmit={handleSubmit} className="auth-form password-form">
        <div className="auth-field">
          <label>{t('auth.changePassword.current')}</label>
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="auth-field">
          <label>{t('auth.changePassword.new')}</label>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label>{t('auth.changePassword.repeat')}</label>
          <input
            type="password"
            autoComplete="new-password"
            value={repeatPassword}
            onChange={e => setRepeatPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="auth-error">{error}</p>}
        <Button type="submit" variant="primary" size="md" icon={Lock} className="password-submit" disabled={saving}>
          {saving ? t('common.saving') : t('auth.changePassword.submit')}
        </Button>
      </form>
    </div>
  );
}
