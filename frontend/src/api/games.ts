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

export function apiExportGame(token: string, id: string): Promise<unknown> {
  return request(`/games/${id}/export`, { token }, 'Ошибка экспорта игры');
}

export function apiImportGame(token: string, data: unknown): Promise<GameItem> {
  return request('/games/import', { method: 'POST', token, body: data }, 'Ошибка импорта игры');
}

export function apiImportQuestions(token: string, gameId: string, data: unknown): Promise<{ imported: number }> {
  return request(`/games/${gameId}/import-questions`, { method: 'POST', token, body: data }, 'Ошибка импорта вопросов');
}

const IMPORT_MAX_BYTES = 50 * 1024 * 1024; // matches backend IMPORT_MAX_BODY

// Reads an exported game file; checks only what the browser can, the server validates the content
export async function readGameFile(file: File): Promise<unknown> {
  if (file.size > IMPORT_MAX_BYTES) {
    throw new Error('Файл импорта не должен превышать 50 МБ');
  }
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new Error('Файл повреждён или не является JSON');
  }
}
