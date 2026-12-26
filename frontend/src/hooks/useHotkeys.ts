import { useEffect, useRef } from 'react';

// Maps KeyboardEvent.code (layout-independent: KeyA works on the Russian layout too) to a handler
export type HotkeyMap = Record<string, (() => void) | undefined | false>;

type Layer = { map: { current: HotkeyMap }; priority: number; exclusive: boolean };

// Screens are nested (game → question → blitz sub-question → answer), and each one registers its keys.
// A key goes to the layer with the highest priority that handles it, so e.g. Space starts
// the blitz timer rather than the timer of the question that contains the blitz.
const layers = new Set<Layer>();

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) {
    return false;
  }
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

function onKeyDown(e: KeyboardEvent) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) {
    return;
  }
  // A modal dialog owns the keyboard while it is open
  if (document.querySelector('.modal-overlay')) {
    return;
  }
  const sorted = Array.from(layers).sort((a, b) => b.priority - a.priority);
  for (const layer of sorted) {
    const handler = layer.map.current[e.code];
    if (handler) {
      // Otherwise Space/Enter would also "click" the button that has focus
      e.preventDefault();
      handler();
      return;
    }
    // An exclusive layer (a full-screen banner) hides the keys of everything below it
    if (layer.exclusive) {
      return;
    }
  }
}

export function useHotkeys(map: HotkeyMap, { enabled = true, priority = 0, exclusive = false } = {}) {
  const mapRef = useRef(map);
  mapRef.current = map;

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const layer: Layer = { map: mapRef, priority, exclusive };
    if (layers.size === 0) {
      window.addEventListener('keydown', onKeyDown);
    }
    layers.add(layer);
    return () => {
      layers.delete(layer);
      if (layers.size === 0) {
        window.removeEventListener('keydown', onKeyDown);
      }
    };
  }, [enabled, priority, exclusive]);
}
