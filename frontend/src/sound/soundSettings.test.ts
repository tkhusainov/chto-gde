import { act, renderHook } from '@testing-library/react';
import { isMuted, setMuted, useMuted } from './soundSettings';

describe('sound switch', () => {
  afterEach(() => setMuted(false));

  it('turns all game sounds off and on, and remembers it', () => {
    const { result } = renderHook(() => useMuted());
    expect(result.current[0]).toBe(false);

    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
    expect(isMuted()).toBe(true);
    expect(localStorage.getItem('game-sound-muted')).toBe('true');

    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem('game-sound-muted')).toBe('false');
  });
});
