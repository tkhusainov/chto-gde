import { GameItem } from '../types';

import { BASE_URL, request, requestNoContent } from './config';

export function apiGetGame(token: string, id: string): Promise<GameItem> {
  return request(`/games/${id}`, { token }, 'Ошибка загрузки игры');
}

export function apiGetGames(token: string): Promise<GameItem[]> {
  return request('/games', { token }, 'Ошибка загрузки игр');
}

export function apiCreateGame(token: string, name: string): Promise<GameItem> {
  return request('/games', { method: 'POST', token, body: { name } }, 'Ошибка создания игры');
}

export function apiUpdateGame(token: string, id: string, name: string): Promise<GameItem> {
  return request(`/games/${id}`, { method: 'PATCH', token, body: { name } }, 'Ошибка обновления игры');
}

export function apiJoinGame(code: string, pin: string): Promise<{ id: string; name: string; code: string }> {
  return request('/games/join', { method: 'POST', body: { code, pin } }, 'Ошибка входа в игру');
}

export async function apiFinishGame(id: string): Promise<void> {
  await fetch(`${BASE_URL}/games/${id}/finish`, { method: 'POST' });
}

export function apiDeleteGame(token: string, id: string): Promise<void> {
  return requestNoContent(`/games/${id}`, { method: 'DELETE', token }, 'Ошибка удаления игры');
}
