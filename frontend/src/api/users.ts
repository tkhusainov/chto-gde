import { request, requestNoContent } from './config';
import { UserRole } from '../enums';
import { UserItem } from '../types';

export function apiGetUsers(token: string): Promise<UserItem[]> {
  return request('/users', { token }, 'Ошибка загрузки пользователей');
}

export function apiUpdateUser(
  token: string,
  id: string,
  data: { name?: string; email?: string; role?: UserRole },
): Promise<UserItem> {
  return request(`/users/${id}`, { method: 'PATCH', token, body: data }, 'Ошибка обновления');
}

export function apiResetPassword(token: string, id: string): Promise<{ password: string }> {
  return request(`/users/${id}/reset-password`, { method: 'POST', token }, 'Ошибка сброса пароля');
}

export function apiDeleteUser(token: string, id: string): Promise<void> {
  return requestNoContent(`/users/${id}`, { method: 'DELETE', token }, 'Ошибка удаления');
}
