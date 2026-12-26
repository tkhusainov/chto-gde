import { useCallback, useSyncExternalStore } from 'react';

// One switch for every game sound: the music, the signals, the gong and the effects.
// Kept between visits, so a host who plays with the sound off doesn't have to turn it off each time
const STORAGE_KEY = 'game-sound-muted';

function readStored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

let muted = readStored();
const listeners = new Set<() => void>();

export function isMuted() {
  return muted;
}

export function setMuted(value: boolean) {
  if (value === muted) {
    return;
  }
  muted = value;
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Private mode: the switch still works until the page is closed
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMuted(): [boolean, () => void] {
  const value = useSyncExternalStore(subscribe, isMuted);
  const toggle = useCallback(() => setMuted(!isMuted()), []);
  return [value, toggle];
}
