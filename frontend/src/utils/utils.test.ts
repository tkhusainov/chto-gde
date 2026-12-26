import { hasAnswer } from './hasAnswer';
import { timerClassName } from './timerClassName';
import { AnswerType } from '../enums';

describe('hasAnswer', () => {
  const type = Object.values(AnswerType)[0] as AnswerType;

  it('is false for a missing or blank answer', () => {
    expect(hasAnswer(undefined)).toBe(false);
    expect(hasAnswer({ type })).toBe(false);
    expect(hasAnswer({ type, description: '   ' })).toBe(false);
  });

  it('is true when the answer has text, an image or a video', () => {
    expect(hasAnswer({ type, description: 'Большая медведица' })).toBe(true);
    expect(hasAnswer({ type, image: 'data:image/png;base64,AA' })).toBe(true);
    expect(hasAnswer({ type, video: 'data:video/mp4;base64,AA' })).toBe(true);
  });
});

describe('timerClassName', () => {
  it.each([
    [true, 30, 'timer-running'],
    [true, 10, 'timer-urgent'],
    [false, 15, 'timer-stopped'],
    [false, 0, 'timer-expired'],
  ])('isRunning=%s, %s s left → %s', (isRunning, seconds, expected) => {
    expect(timerClassName(isRunning, seconds)).toBe(expected);
  });
});
