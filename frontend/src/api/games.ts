import { GameItem } from '../types';

import { BASE_URL, request, requestNoContent } from './config';
import i18n from '../i18n';

export function apiGetGame(token: string, id: string): Promise<GameItem> {
  return request(`/games/${id}`, { token }, i18n.t('errors.loadGame'));
}

export function apiGetGames(token: string): Promise<GameItem[]> {
  return request('/games', { token }, i18n.t('errors.loadGames'));
}

export function apiCreateGame(token: string, name: string): Promise<GameItem> {
  return request('/games', { method: 'POST', token, body: { name } }, i18n.t('errors.createGame'));
}

export function apiUpdateGame(token: string, id: string, name: string): Promise<GameItem> {
  return request(`/games/${id}`, { method: 'PATCH', token, body: { name } }, i18n.t('errors.updateGame'));
}

export function apiJoinGame(code: string, pin: string): Promise<{ id: string; name: string; code: string }> {
  return request('/games/join', { method: 'POST', body: { code, pin } }, i18n.t('errors.joinGame'));
}

export async function apiFinishGame(id: string): Promise<void> {
  await fetch(`${BASE_URL}/games/${id}/finish`, { method: 'POST' });
}

export function apiDeleteGame(token: string, id: string): Promise<void> {
  return requestNoContent(`/games/${id}`, { method: 'DELETE', token }, i18n.t('errors.deleteGame'));
}

export function apiExportGame(token: string, id: string): Promise<unknown> {
  return request(`/games/${id}/export`, { token }, i18n.t('errors.exportGame'));
}

export function apiImportGame(token: string, data: unknown): Promise<GameItem> {
  return request('/games/import', { method: 'POST', token, body: data }, i18n.t('errors.importGame'));
}

export function apiImportQuestions(token: string, gameId: string, data: unknown): Promise<{ imported: number }> {
  return request(`/games/${gameId}/import-questions`, { method: 'POST', token, body: data }, i18n.t('errors.importQuestions'));
}

const IMPORT_MAX_BYTES = 50 * 1024 * 1024; // matches backend IMPORT_MAX_BODY

// Reads an exported game file; checks only what the browser can, the server validates the content
export async function readGameFile(file: File): Promise<unknown> {
  if (file.size > IMPORT_MAX_BYTES) {
    throw new Error(i18n.t('errors.importFileTooLarge', { maxMb: IMPORT_MAX_BYTES / 1024 / 1024 }));
  }
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new Error(i18n.t('errors.importFileInvalid'));
  }
}
