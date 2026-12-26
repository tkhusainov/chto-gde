import { QuestionAnswer } from '../types';

// An answer object can be saved with every field empty; showing it would open a blank banner
export function hasAnswer(answer: QuestionAnswer | undefined): answer is QuestionAnswer {
  return !!answer && !!(answer.description?.trim() || answer.image || answer.video);
}
