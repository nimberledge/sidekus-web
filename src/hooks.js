import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { load, save } from './lib/storage.js';
import { sanitizeModes } from './lib/modes.js';
import { NYT_BUNDLED } from './lib/library.js';
import { extrasOver, fetchRemoteNyt, isEntry, mergeNyt } from './lib/nytsync.js';

export const DEFAULT_SETTINGS = {
  theme: 'system', // 'system' | 'light' | 'dark'
  showConflicts: true, // tint digits that repeat in a row/column/box
  highlightMatches: true, // highlight every copy of the selected digit
  autoRemove: false, // placing a digit strips it from peers' pencil marks
  showTimer: true, // show the clock in the header (time is recorded either way)
  hints: true, // show the Hint button (points at the next logical step)
  autoButton: true, // show the Auto button; hiding it also turns auto candidates off
  autoCandidates: false, // NYT-style: show every candidate row/column/box allows
  autoKind: 'center', // mark kind that shows them; if that kind is hidden: Grid if enabled, else the first enabled
  // Entry modes shown on the mode bar (Digit is always on, plus at least one pencil-mark kind).
  // New installs start simple: Top and Center marks; Bottom and Grid can be switched on in Settings.
  modes: ['digit', 'top', 'center', 'color'],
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

const AUTO_SYNC_MS = 30 * 60 * 1000; // don't re-fetch on every app switch

/**
 * The NYT library: what's bundled in this build plus whatever the last network sync found.
 * Syncs by itself on launch and whenever the app comes back to the foreground (at most every 30
 * minutes), and `sync()` forces it. The synced extras are cached, so they survive offline launches.
 */
export function useNytLibrary() {
  const [cache, setCache] = useState(() => {
    const c = load('nytSync', null);
    return { extra: Array.isArray(c?.extra) ? c.extra.filter(isEntry) : [], at: Number.isFinite(c?.at) ? c.at : null };
  });
  const [status, setStatus] = useState({ state: 'idle', message: '' }); // idle | syncing | ok | error
  const nyt = useMemo(() => mergeNyt(NYT_BUNDLED, cache.extra), [cache.extra]);

  const nytRef = useRef(nyt);
  const atRef = useRef(cache.at);
  const inFlight = useRef(false);
  useEffect(() => {
    nytRef.current = nyt;
  }, [nyt]);

  const sync = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus({ state: 'syncing', message: '' });
    try {
      const remote = await fetchRemoteNyt();
      const known = new Set(nytRef.current.map((p) => p.id));
      const added = remote.filter((p) => !known.has(p.id)).length;
      const extra = extrasOver(NYT_BUNDLED, remote);
      const at = Date.now();
      atRef.current = at;
      save('nytSync', { extra, at });
      setCache({ extra, at });
      setStatus({ state: 'ok', message: added ? `${added} new puzzle${added === 1 ? '' : 's'}` : 'Already up to date' });
    } catch {
      setStatus({ state: 'error', message: navigator.onLine === false ? "You're offline" : "Couldn't reach the server" });
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    const maybeSync = () => {
      if (!document.hidden && (atRef.current == null || Date.now() - atRef.current > AUTO_SYNC_MS)) sync();
    };
    maybeSync();
    document.addEventListener('visibilitychange', maybeSync);
    return () => document.removeEventListener('visibilitychange', maybeSync);
  }, [sync]);

  return { nyt, syncedAt: cache.at, status, sync };
}

/**
 * Stopwatch that accumulates only while `running`. `read()` returns elapsed ms. It never re-renders
 * its owner: the on-screen clock is <Clock>, which ticks by itself.
 */
export function useStopwatch(initialMs, running) {
  const acc = useRef(initialMs);
  const startedAt = useRef(null);

  useEffect(() => {
    if (!running) return undefined;
    startedAt.current = performance.now();
    return () => {
      acc.current += performance.now() - startedAt.current;
      startedAt.current = null;
    };
  }, [running]);

  const read = useCallback(
    () => acc.current + (startedAt.current != null ? performance.now() - startedAt.current : 0),
    [],
  );
  const set = useCallback((ms) => {
    acc.current = ms;
    if (startedAt.current != null) startedAt.current = performance.now();
  }, []);

  return useMemo(() => ({ read, set }), [read, set]);
}

/** Shows `read()` as m:ss, re-rendering only itself, once a second while `running`. */
export function useTicking(running) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setN((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
}
