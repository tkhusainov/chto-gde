import i18n from '../i18n';
import { AnswerType } from './AnswerType';
import { QuestionType } from './QuestionType';
import { UserRole } from './UserRole';

function isValue<T extends string>(values: Record<string, T>, value: string): value is T {
  return (Object.values(values) as string[]).includes(value);
}

// Unknown values (e.g. from a newer backend) are shown as they are

export function questionTypeLabel(type: string): string {
  return isValue(QuestionType, type) ? i18n.t(`enums.questionType.${type}`) : type;
}

export function answerTypeLabel(type: string): string {
  return isValue(AnswerType, type) ? i18n.t(`enums.answerType.${type}`) : type;
}

export function roleLabel(role: string): string {
  return isValue(UserRole, role) ? i18n.t(`enums.role.${role}`) : role;
}
