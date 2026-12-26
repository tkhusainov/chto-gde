import { request, requestNoContent } from './config';
import { UserRole } from '../enums';
import { UserItem } from '../types';
import i18n from '../i18n';

export function apiGetUsers(token: string): Promise<UserItem[]> {
  return request('/users', { token }, i18n.t('errors.loadUsers'));
}

export function apiUpdateUser(
  token: string,
  id: string,
  data: { name?: string; email?: string; role?: UserRole },
): Promise<UserItem> {
  return request(`/users/${id}`, { method: 'PATCH', token, body: data }, i18n.t('errors.updateUser'));
}

export function apiResetPassword(token: string, id: string): Promise<{ password: string }> {
  return request(`/users/${id}/reset-password`, { method: 'POST', token }, i18n.t('errors.resetPassword'));
}

export function apiDeleteUser(token: string, id: string): Promise<void> {
  return requestNoContent(`/users/${id}`, { method: 'DELETE', token }, i18n.t('errors.deleteUser'));
}
