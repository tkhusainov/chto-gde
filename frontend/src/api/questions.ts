import { request, requestNoContent } from './config';
import { Question } from '../types';
import i18n from '../i18n';

export function apiGetQuestions(token: string, gameId: string): Promise<Question[]> {
  return request(`/questions?gameId=${gameId}`, { token }, i18n.t('errors.loadQuestions'));
}

export function apiCreateQuestion(token: string, gameId: string, data: Record<string, any>): Promise<Question> {
  return request('/questions', { method: 'POST', token, body: { ...data, gameId } }, i18n.t('errors.createQuestion'));
}

export function apiUpdateQuestion(token: string, mongoId: string, data: Record<string, any>): Promise<Question> {
  return request(`/questions/${mongoId}`, { method: 'PATCH', token, body: data }, i18n.t('errors.updateQuestion'));
}

export function apiReorderQuestions(token: string, gameId: string, ids: string[]): Promise<Question[]> {
  return request('/questions/reorder', { method: 'PATCH', token, body: { gameId, ids } }, i18n.t('errors.reorderQuestions'));
}

export function apiDeleteQuestion(token: string, mongoId: string): Promise<void> {
  return requestNoContent(`/questions/${mongoId}`, { method: 'DELETE', token }, i18n.t('errors.deleteQuestion'));
}

export function apiGetPlayerQuestions(gameId: string, pin: string): Promise<Question[]> {
  return request(`/questions/public?gameId=${gameId}&pin=${pin}`, {}, i18n.t('errors.loadQuestions'));
}
