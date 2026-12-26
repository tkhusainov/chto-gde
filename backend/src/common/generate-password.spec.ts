import { generatePassword } from './generate-password';

describe('generatePassword', () => {
  it('has the requested length and at least one upper, lower case letter and digit', () => {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword(10);
      expect(password).toHaveLength(10);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/[0-9]/);
    }
  });

  it('leaves out look-alike characters', () => {
    const all = Array.from({ length: 200 }, () => generatePassword()).join('');
    expect(all).not.toMatch(/[0O1lI]/);
  });
});
