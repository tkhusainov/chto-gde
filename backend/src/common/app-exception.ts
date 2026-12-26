import { HttpException, HttpStatus, ValidationError } from '@nestjs/common';

// The frontend turns these codes into text in the user's language (frontend/src/i18n/locales/*.json, serverErrors)
export type ErrorCode =
  | 'VALIDATION'
  | 'INVALID_CREDENTIALS'
  | 'ADMIN_ONLY'
  | 'EMAIL_TAKEN'
  | 'MAX_USERS'
  | 'CANNOT_DEMOTE_SELF'
  | 'CANNOT_DELETE_SELF'
  | 'USER_NOT_FOUND'
  | 'WRONG_CURRENT_PASSWORD'
  | 'NO_ACCESS'
  | 'GAME_NO_ACCESS'
  | 'GAME_NOT_FOUND'
  | 'GAME_NAME_REQUIRED'
  | 'GAME_NAME_TAKEN'
  | 'MAX_GAMES'
  | 'INVALID_PIN'
  | 'QUESTION_NOT_FOUND'
  | 'MAX_QUESTIONS'
  | 'QUESTIONS_OUTDATED'
  | 'MEDIA_TOO_LARGE'
  | 'NOT_EXPORT_FILE'
  | 'UNSUPPORTED_FILE_VERSION'
  | 'NO_QUESTIONS_IN_FILE'
  | 'NO_GAME_NAME_IN_FILE'
  | 'UNKNOWN_QUESTION_TYPE'
  | 'IMPORT_TOO_MANY_QUESTIONS'
  | 'IMPORT_QUESTIONS_LIMIT'
  | 'IMPORT_FAILED';

// Codes used as class-validator messages in DTOs; they arrive in the `errors` list of a VALIDATION error
export type ValidationCode =
  | 'INVALID_EMAIL'
  | 'INVALID_NAME'
  | 'NAME_REQUIRED'
  | 'PASSWORD_REQUIRED'
  | 'CURRENT_PASSWORD_REQUIRED'
  | 'NEW_PASSWORD_REQUIRED'
  | 'PASSWORD_TOO_SHORT'
  | 'UNKNOWN_ROLE';

export type ErrorParams = Record<string, string | number>;

// Response body: { statusCode, code, params, message: code[, errors] }
export class AppException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ErrorCode,
    readonly params: ErrorParams = {},
    readonly errors?: string[],
  ) {
    super({ statusCode: status, code, params, message: code, ...(errors && { errors }) }, status);
  }

  // The same error with more context, e.g. the number of the question it happened in
  withParams(extra: ErrorParams): AppException {
    return new AppException(this.getStatus(), this.code, { ...this.params, ...extra }, this.errors);
  }
}

function constraintMessages(errors: ValidationError[]): string[] {
  return errors.flatMap(e => [...Object.values(e.constraints ?? {}), ...constraintMessages(e.children ?? [])]);
}

// For ValidationPipe: the DTO messages are codes, collected into one VALIDATION error
export function validationException(errors: ValidationError[]): AppException {
  return new AppException(HttpStatus.BAD_REQUEST, 'VALIDATION', {}, constraintMessages(errors));
}

// Options for a class-validator decorator whose message is a validation code
export function validationMessage(code: ValidationCode): { message: ValidationCode } {
  return { message: code };
}
