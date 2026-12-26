import { request, requestNoContent } from './config';
import { AuthUser } from '../types';
import i18n from '../i18n';

export function apiRegister(name: string, email: string, password: string): Promise<AuthUser> {
  return request('/auth/register', { method: 'POST', body: { name, email, password } }, i18n.t('errors.register'));
}

export function apiLogin(email: string, password: string): Promise<{ access_token: string; user: AuthUser }> {
  return request('/auth/login', { method: 'POST', body: { email, password } }, i18n.t('errors.login'));
}

export function apiChangePassword(token: string, currentPassword: string, newPassword: string): Promise<void> {
  return requestNoContent(
    '/auth/password',
    { method: 'PATCH', token, body: { currentPassword, newPassword } },
    i18n.t('errors.changePassword'),
  );
}

export function saveSession(token: string, user: AuthUser) {
  localStorage.setItem('auth_token', token);
  localStorage.setItem('auth_user', JSON.stringify(user));
}

export function loadSession(): { token: string; user: AuthUser } | null {
  const token = localStorage.getItem('auth_token');
  const userStr = localStorage.getItem('auth_user');
  if (!token || !userStr) {
    return null;
  }
  try {
    return { token, user: JSON.parse(userStr) };
  } catch {
    return null;
  }
}

export function getToken(): string {
  return loadSession()?.token ?? '';
}

export function clearSession() {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_user');
}
