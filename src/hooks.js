import { useCallback, useEffect, useRef, useState } from 'react';
import { load, save } from './lib/storage.js';
import { MODES } from './lib/game.js';
import { sanitizeModes } from './lib/modes.js';

export const DEFAULT_SETTINGS = {
  theme: 'system', // 'system' | 'light' | 'dark'
  showConflicts: true, // tint digits that repeat in a row/column/box
  highlightMatches: true, // highlight every copy of the selected digit
  autoRemove: false, // placing a digit strips it from peers' pencil marks
  modes: [...MODES], // entry modes shown on the mode bar (Digit is always on, plus at least one pencil-mark kind)
};

export function useSettings() {
  const [settings, setSettings] = useState(() => {
    const merged = { ...DEFAULT_SETTINGS, ...load('settings', {}) };
    return { ...merged, modes: sanitizeModes(merged.modes) }; // also repairs hand-edited or corrupt saves
  });
  useEffect(() => save('settings', settings), [settings]);
  const update = useCallback((patch) => setSettings((s) => {
    const next = { ...s, ...patch };
    return patch.modes ? { ...next, modes: sanitizeModes(next.modes) } : next;
  }), []);
  return [settings, update];
}

/** Applies data-theme on <html> and keeps the browser-bar colour in sync. */
export function useTheme(theme) {
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);

    const syncMeta = () => {
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    };
    syncMeta();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', syncMeta);
    return () => mq.removeEventListener('change', syncMeta);
  }, [theme]);
}

export function usePageVisible() {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

/**
 * Stopwatch that accumulates only while `running`. `read()` returns elapsed ms;
 * the returned `tick` changes twice a second so callers re-render to show it.
 */
export function useStopwatch(initialMs, running) {
  const acc = useRef(initialMs);
  const startedAt = useRef(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!running) return undefined;
    startedAt.current = performance.now();
    const id = setInterval(() => setTick((n) => n + 1), 500);
    return () => {
      acc.current += performance.now() - startedAt.current;
      startedAt.current = null;
      clearInterval(id);
    };
  }, [running]);

  const read = useCallback(
    () => acc.current + (startedAt.current != null ? performance.now() - startedAt.current : 0),
    [],
  );
  const set = useCallback((ms) => {
    acc.current = ms;
    if (startedAt.current != null) startedAt.current = performance.now();
    setTick((n) => n + 1);
  }, []);

  return { read, set, tick };
}
