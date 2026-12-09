import React, { useState } from 'react';
import { apiChangePassword, getToken } from '../api/auth';

const MIN_PASSWORD_LENGTH = 6;

export function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setDone(false);
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`);
      return;
    }
    if (newPassword !== repeatPassword) {
      setError('Новые пароли не совпадают');
      return;
    }
    setSaving(true);
    try {
      await apiChangePassword(getToken(), currentPassword, newPassword);
      setDone(true);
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
      <h2 className="page-title">Смена пароля</h2>
      <form onSubmit={handleSubmit} className="auth-form password-form">
        <div className="auth-field">
          <label>Текущий пароль</label>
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
          <label>Новый пароль</label>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label>Повторите новый пароль</label>
          <input
            type="password"
            autoComplete="new-password"
            value={repeatPassword}
            onChange={e => setRepeatPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="auth-error">{error}</p>}
        {done && <p className="password-success">Пароль изменён</p>}
        <button type="submit" className="users-btn users-btn-save password-submit" disabled={saving}>
          {saving ? 'Сохранение...' : 'Сменить пароль'}
        </button>
      </form>
    </div>
  );
}
