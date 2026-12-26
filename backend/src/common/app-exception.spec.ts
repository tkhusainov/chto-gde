import { HttpStatus, ValidationPipe } from '@nestjs/common';
import { AppException, validationException } from './app-exception';
import { RegisterDto } from '../auth/dto/register.dto';

describe('AppException', () => {
  it('sends the code and its params in the response body', () => {
    const e = new AppException(HttpStatus.BAD_REQUEST, 'MAX_GAMES', { max: 10 });
    expect(e.getStatus()).toBe(400);
    expect(e.getResponse()).toEqual({ statusCode: 400, code: 'MAX_GAMES', params: { max: 10 }, message: 'MAX_GAMES' });
  });

  it('adds context with withParams and keeps the original params', () => {
    const e = new AppException(HttpStatus.BAD_REQUEST, 'MEDIA_TOO_LARGE', { field: 'image', maxMb: 5 }).withParams({ question: 3 });
    expect(e.getStatus()).toBe(400);
    expect(e.getResponse()).toMatchObject({ code: 'MEDIA_TOO_LARGE', params: { field: 'image', maxMb: 5, question: 3 } });
  });
});

describe('validationException', () => {
  // The same pipe as in main.ts
  const pipe = new ValidationPipe({ whitelist: true, exceptionFactory: validationException });
  const validate = (body: unknown) => pipe.transform(body, { type: 'body', metatype: RegisterDto });

  it('collects the codes of the DTO into one VALIDATION error', async () => {
    const error = await validate({ name: '', email: 'not-an-email', password: '123' }).catch((e) => e);
    expect(error).toBeInstanceOf(AppException);
    expect(error.getStatus()).toBe(400);
    const body = error.getResponse();
    expect(body.code).toBe('VALIDATION');
    expect(body.errors).toEqual(expect.arrayContaining(['NAME_REQUIRED', 'INVALID_EMAIL', 'PASSWORD_TOO_SHORT']));
  });

  it('lets a valid body through', async () => {
    await expect(validate({ name: 'Анна', email: 'anna@example.com', password: 'secret1' })).resolves.toMatchObject({ name: 'Анна' });
  });
});
