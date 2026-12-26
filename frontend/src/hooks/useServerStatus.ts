import { useEffect, useState } from 'react';
import { checkHealth } from '../api/config';

export type ServerStatus = 'loading' | 'ok' | 'error';

// First check retries while a sleeping server wakes up; with pollMs the status is then re-checked periodically
export function useServerStatus(pollMs?: number) {
  const [status, setStatus] = useState<ServerStatus>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = () => {
      timer = setTimeout(async () => {
        const ok = await checkHealth(undefined, 1);
        if (!cancelled) {
          setStatus(ok ? 'ok' : 'error');
          poll();
        }
      }, pollMs);
    };

    checkHealth(n => !cancelled && setAttempt(n)).then(ok => {
      if (cancelled) {
        return;
      }
      setStatus(ok ? 'ok' : 'error');
      if (pollMs) {
        poll();
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pollMs]);

  return { status, attempt };
}
