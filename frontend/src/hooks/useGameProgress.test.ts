import { act, renderHook } from '@testing-library/react';
import { useGameProgress } from './useGameProgress';

const KEY = 'game-progress:test';
const EMPTY = { answeredIndexes: [], failedIndexes: [], completedQuestions: [], selectedQuestionIndex: -1 };
const SAVED = { answeredIndexes: [1], failedIndexes: [2], completedQuestions: [1, 2], selectedQuestionIndex: 3 };

describe('useGameProgress', () => {
  beforeEach(() => sessionStorage.clear());

  it('saves the progress and restores it after a reload', () => {
    const { result: before, unmount } = renderHook(() => useGameProgress(KEY, 5));
    act(() => before.current[1](SAVED));
    unmount();

    const { result: after } = renderHook(() => useGameProgress(KEY, 5));
    expect(after.current[0]).toEqual(SAVED);
  });

  it('starts over when the number of questions changed', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ ...SAVED, questionCount: 5 }));
    const { result } = renderHook(() => useGameProgress(KEY, 6));
    expect(result.current[0]).toEqual(EMPTY);
  });

  it('starts over when the saved data is broken', () => {
    sessionStorage.setItem(KEY, '{not json');
    const { result } = renderHook(() => useGameProgress(KEY, 5));
    expect(result.current[0]).toEqual(EMPTY);
  });

  it('forgets the progress on clear', () => {
    const { result, unmount } = renderHook(() => useGameProgress(KEY, 5));
    act(() => result.current[1](SAVED));
    act(() => result.current[2]());
    unmount();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('keeps nothing without a key', () => {
    const { result } = renderHook(() => useGameProgress(undefined, 5));
    act(() => result.current[1](SAVED));
    expect(sessionStorage.length).toBe(0);
  });
});
