import { act, renderHook } from '@testing-library/react';
import { useCountdown } from './useCountdown';

describe('useCountdown', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const tick = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      act(() => {
        jest.advanceTimersByTime(1000);
      });
    }
  };

  it('counts down once a second after start', () => {
    const { result } = renderHook(() => useCountdown(5));
    expect(result.current.seconds).toBe(5);
    expect(result.current.isRunning).toBe(false);

    act(() => result.current.start());
    tick(2);
    expect(result.current.seconds).toBe(3);
    expect(result.current.isRunning).toBe(true);
  });

  it('pauses and resumes from the same second', () => {
    const { result } = renderHook(() => useCountdown(10));
    act(() => result.current.start());
    tick(3);
    act(() => result.current.toggle());
    tick(5);
    expect(result.current.seconds).toBe(7);
    expect(result.current.isRunning).toBe(false);

    act(() => result.current.toggle());
    tick(1);
    expect(result.current.seconds).toBe(6);
  });

  it('stops at zero, calls onExpire once and cannot be started again', () => {
    const onStart = jest.fn();
    const onExpire = jest.fn();
    const { result } = renderHook(() => useCountdown(2, { onStart, onExpire }));
    act(() => result.current.start());
    tick(5);
    expect(result.current.seconds).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onExpire).toHaveBeenCalledTimes(1);

    act(() => result.current.start());
    expect(result.current.isRunning).toBe(false);
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('resets to the full time and stops', () => {
    const { result } = renderHook(() => useCountdown(20));
    act(() => result.current.start());
    tick(4);
    act(() => result.current.reset());
    expect(result.current.seconds).toBe(20);
    expect(result.current.isRunning).toBe(false);
  });
});
