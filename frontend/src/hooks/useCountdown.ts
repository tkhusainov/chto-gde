import { useCallback, useEffect, useRef, useState } from 'react';

type Options = {
  onStart?: () => void;
  onExpire?: () => void;
};

export function useCountdown(totalSeconds: number, { onStart, onExpire }: Options = {}) {
  const [seconds, setSeconds] = useState(totalSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const callbacks = useRef({ onStart, onExpire });
  callbacks.current = { onStart, onExpire };

  useEffect(() => {
    if (!isRunning) {
      return;
    }
    const id = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    if (isRunning && seconds <= 0) {
      setIsRunning(false);
      callbacks.current.onExpire?.();
    }
  }, [isRunning, seconds]);

  const start = useCallback(() => {
    if (isRunning || seconds <= 0) {
      return;
    }
    setIsRunning(true);
    callbacks.current.onStart?.();
  }, [isRunning, seconds]);

  const pause = useCallback(() => setIsRunning(false), []);

  const toggle = useCallback(() => (isRunning ? pause() : start()), [isRunning, pause, start]);

  const reset = useCallback(() => {
    setIsRunning(false);
    setSeconds(totalSeconds);
  }, [totalSeconds]);

  return { seconds, totalSeconds, isRunning, start, pause, toggle, reset };
}
