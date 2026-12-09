import { request, requestNoContent } from './config';
import { Question } from '../types';

export function apiGetQuestions(token: string, gameId: string): Promise<Question[]> {
  return request(`/questions?gameId=${gameId}`, { token }, 'Ошибка загрузки вопросов');
}

export function apiCreateQuestion(token: string, gameId: string, data: Record<string, any>): Promise<Question> {
  return request('/questions', { method: 'POST', token, body: { ...data, gameId } }, 'Ошибка создания вопроса');
}

export function apiUpdateQuestion(token: string, mongoId: string, data: Record<string, any>): Promise<Question> {
  return request(`/questions/${mongoId}`, { method: 'PATCH', token, body: data }, 'Ошибка обновления вопроса');
}

export function apiReorderQuestions(token: string, gameId: string, ids: string[]): Promise<Question[]> {
  return request('/questions/reorder', { method: 'PATCH', token, body: { gameId, ids } }, 'Ошибка изменения порядка');
}

export function apiDeleteQuestion(token: string, mongoId: string): Promise<void> {
  return requestNoContent(`/questions/${mongoId}`, { method: 'DELETE', token }, 'Ошибка удаления вопроса');
}

export function apiGetPlayerQuestions(gameId: string, pin: string): Promise<Question[]> {
  return request(`/questions/public?gameId=${gameId}&pin=${pin}`, {}, 'Ошибка загрузки вопросов');
}
