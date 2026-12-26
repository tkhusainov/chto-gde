import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { AppException } from '../common/app-exception';

describe('AuthService.login', () => {
  const user = { _id: { toString: () => 'u1' }, name: 'Анна', email: 'anna@example.com', role: 'user', password: '' };
  const usersService = { findByEmailWithPassword: jest.fn() };
  const jwtService = { sign: jest.fn(() => 'token') };
  const service = new AuthService(usersService as any, jwtService as any);

  beforeAll(async () => {
    user.password = await bcrypt.hash('secret1', 4);
  });

  beforeEach(() => jest.clearAllMocks());

  it('returns a token and the user without the password', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(user);
    const result = await service.login({ email: user.email, password: 'secret1' });
    expect(result).toEqual({ access_token: 'token', user: { id: user._id, name: 'Анна', email: user.email, role: 'user' } });
    expect(jwtService.sign).toHaveBeenCalledWith({ sub: 'u1', email: user.email, role: 'user' });
  });

  it.each([
    ['an unknown email', null, 'secret1'],
    ['a wrong password', user, 'wrong-password'],
  ])('answers INVALID_CREDENTIALS for %s', async (_, found, password) => {
    usersService.findByEmailWithPassword.mockResolvedValue(found);
    const error = await service.login({ email: user.email, password }).catch((e) => e);
    expect(error).toBeInstanceOf(AppException);
    expect(error.getStatus()).toBe(401);
    expect(error.getResponse().code).toBe('INVALID_CREDENTIALS');
    expect(jwtService.sign).not.toHaveBeenCalled();
  });
});
