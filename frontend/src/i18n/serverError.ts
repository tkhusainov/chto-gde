import i18n from './index';
import ru from './locales/ru.json';

type ServerErrorCode = keyof typeof ru.serverErrors;
type MediaField = keyof typeof ru.mediaFields;

type ServerErrorBody = {
  code?: unknown;
  params?: Record<string, string | number>;
  errors?: unknown[];
};

function isServerErrorCode(code: unknown): code is ServerErrorCode {
  return typeof code === 'string' && Object.prototype.hasOwnProperty.call(ru.serverErrors, code);
}

function isMediaField(field: unknown): field is MediaField {
  return typeof field === 'string' && Object.prototype.hasOwnProperty.call(ru.mediaFields, field);
}

function translateCode(code: ServerErrorCode, params: Record<string, string | number> = {}): string {
  const values: Record<string, string | number> = { ...params };
  if (isMediaField(values.field)) {
    values.field = i18n.t(`mediaFields.${values.field}`);
  }
  // Where in an imported file or a blitz question the error happened
  const prefix = [
    values.question !== undefined ? i18n.t('serverErrorContext.question', { number: values.question }) : '',
    values.subQuestion !== undefined ? i18n.t('serverErrorContext.subQuestion', { number: values.subQuestion }) : '',
  ].join('');
  return prefix + i18n.t(`serverErrors.${code}`, values);
}

// Text for an error response of the backend (see backend/src/common/app-exception.ts); undefined if it has no known code
export function translateServerError(body: ServerErrorBody | null): string | undefined {
  // A body of JSON null or a plain string has no code to translate
  if (!body || typeof body !== 'object') {
    return undefined;
  }
  if (body.code === 'VALIDATION' && Array.isArray(body.errors) && body.errors.length > 0) {
    return body.errors.map(e => (isServerErrorCode(e) ? translateCode(e) : String(e))).join('; ');
  }
  return isServerErrorCode(body.code) ? translateCode(body.code, body.params) : undefined;
}
