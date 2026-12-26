import { request, requestNoContent } from './config';
import { Question } from '../types';
import i18n from '../i18n';

// The whole game with its media, for playing it
export function apiGetQuestions(token: string, gameId: string): Promise<Question[]> {
  return request(`/questions?gameId=${gameId}`, { token }, i18n.t('errors.loadQuestions'));
}

// The questions without their pictures and videos: enough for the list, and many times lighter
export function apiGetQuestionSummaries(token: string, gameId: string): Promise<Question[]> {
  return request(`/questions?gameId=${gameId}&summary=true`, { token }, i18n.t('errors.loadQuestions'));
}

// One question with its media
export function apiGetQuestion(token: string, mongoId: string): Promise<Question> {
  return request(`/questions/${mongoId}`, { token }, i18n.t('errors.loadQuestion'));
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
