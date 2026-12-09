import { useCallback, useEffect, useState } from 'react';

export type GameProgress = {
  answeredIndexes: number[];
  failedIndexes: number[];
  completedQuestions: number[];
  selectedQuestionIndex: number;
};

const EMPTY: GameProgress = { answeredIndexes: [], failedIndexes: [], completedQuestions: [], selectedQuestionIndex: -1 };

type Stored = GameProgress & { questionCount: number };

// sessionStorage survives a page reload but not a new tab, which matches "one game per tab"
function load(key: string | undefined, questionCount: number): GameProgress {
  if (!key) {
    return EMPTY;
  }
  try {
    const stored: Stored | null = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    // The question set changed since the progress was saved, so the indexes no longer match
    if (!stored || stored.questionCount !== questionCount) {
      return EMPTY;
    }
    const { questionCount: _, ...progress } = stored;
    return { ...EMPTY, ...progress };
  } catch {
    return EMPTY;
  }
}

export function useGameProgress(key: string | undefined, questionCount: number) {
  const [progress, setProgress] = useState<GameProgress>(() => load(key, questionCount));

  useEffect(() => {
    if (!key) {
      return;
    }
    try {
      sessionStorage.setItem(key, JSON.stringify({ ...progress, questionCount }));
    } catch {
      // storage unavailable or full: the game still works, it just won't survive a reload
    }
  }, [key, progress, questionCount]);

  const clear = useCallback(() => {
    if (!key) {
      return;
    }
    try {
      sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  }, [key]);

  return [progress, setProgress, clear] as const;
}
