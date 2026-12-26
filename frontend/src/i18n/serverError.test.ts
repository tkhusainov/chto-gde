import { translateServerError } from './serverError';

describe('translateServerError', () => {
  it('translates a code with params', () => {
    expect(translateServerError({ code: 'MAX_GAMES', params: { max: 20 } })).toBe('Максимум 20 игр на пользователя');
  });

  it('translates the media field and adds where the error happened', () => {
    expect(translateServerError({
      code: 'MEDIA_TOO_LARGE',
      params: { field: 'answerImage', maxMb: 5, question: 3, subQuestion: 2 },
    })).toBe('Вопрос 3: Подвопрос 2: Изображение ответа не должно превышать 5 МБ');
  });

  it('joins validation codes and keeps unknown messages as they are', () => {
    expect(translateServerError({ code: 'VALIDATION', errors: ['INVALID_EMAIL', 'PASSWORD_TOO_SHORT', 'name must be a string'] }))
      .toBe('Некорректный email; Пароль должен быть не короче 6 символов; name must be a string');
  });

  it('returns undefined for responses without a known code', () => {
    expect(translateServerError({ code: 'SOMETHING_NEW' })).toBeUndefined();
    expect(translateServerError({})).toBeUndefined();
  });

  it('returns undefined for a body that is not an object', () => {
    expect(translateServerError(null)).toBeUndefined();
  });
});
