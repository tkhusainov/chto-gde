import { AnswerType } from './AnswerType';
import { QuestionType } from './QuestionType';
import { UserRole } from './UserRole';

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  [QuestionType.Text]: 'Текст',
  [QuestionType.Image]: 'Изображение',
  [QuestionType.Video]: 'Видео',
  [QuestionType.BlackBox]: 'Чёрный ящик',
  [QuestionType.Blitz]: 'Блиц',
};

export const ANSWER_TYPE_LABELS: Record<string, string> = {
  [AnswerType.Text]: 'Текст',
  [AnswerType.Image]: 'Изображение',
  [AnswerType.Video]: 'Видео',
};

export const ROLE_LABELS: Record<string, string> = {
  [UserRole.Admin]: 'Администратор',
  [UserRole.Editor]: 'Редактор',
  [UserRole.Viewer]: 'Зритель',
};
