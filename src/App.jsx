import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import Board from './components/Board.jsx';
import Controls from './components/Controls.jsx';
import HintBar from './components/HintBar.jsx';
import Menu from './components/Menu.jsx';
import { gameReducer, hasProgress, newGame, sanitizeState, MARK_KINDS } from './lib/game.js';
import { HINT_MESSAGES, advanceHint, computeHint, hintOverlay } from './lib/hint.js';
import { effectiveMode, nextMode } from './lib/modes.js';
import { DEFAULT_PUZZLE } from './lib/library.js';
import { autoMarkKind, candidateMasks } from './lib/auto.js';
import { findConflicts, formatTime, isSolved, maskHas } from './lib/puzzle.js';
import { generateTier } from './lib/generate.js';
import { load, save } from './lib/storage.js';
import { useNytLibrary, usePageVisible, useSettings, useStopwatch, useTheme, useTicking } from './hooks.js';

const DIGIT_CODE = /^(?:Digit|Numpad)([1-9])$/;

/** The header clock. Ticks on its own so the rest of the app doesn't re-render every second. */
function Clock({ read, running }) {
  useTicking(running);
  return formatTime(read());
}
const NO_CONFLICTS = new Uint8Array(81);

function initialSession() {
  const saved = load('current', null);
  if (saved?.meta?.puzzle && /^[0-9]{81}$/.test(saved.meta.puzzle)) {
    return {
      meta: saved.meta,
      present: sanitizeState(saved.present, saved.meta.puzzle),
      ms: Number.isFinite(saved.ms) ? saved.ms : 0,
      hinted: saved.hinted === true,
    };
  }
  return { meta: DEFAULT_PUZZLE, present: null, ms: 0, hinted: false };
}

export default function App() {
  const [settings, updateSettings] = useSettings();
  useTheme(settings.theme);
  const { nyt, syncedAt, status: syncStatus, sync } = useNytLibrary();

  const [session] = useState(initialSession);
  const [meta, setMeta] = useState(session.meta);
  const [game, dispatch] = useReducer(gameReducer, null, () => newGame(session.meta.puzzle, session.present));
  const [sel, setSel] = useState([]);
  const [chosenMode, setMode] = useState('digit');
  const modes = settings.modes; // modes shown on the bar
  const mode = effectiveMode(chosenMode, modes); // falls back to Digit if the chosen one was just hidden
  const autoOn = settings.autoButton && settings.autoCandidates;
  const autoKind = autoOn ? autoMarkKind(modes, settings.autoKind) : null;
  const [multi, setMulti] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState('Puzzle');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [hint, setHint] = useState(null); // { step, state, n, level } while a hint is showing
  // Whether a hint has ever been shown on this puzzle. Survives undo; only Reset puzzle clears it.
  const [hinted, setHinted] = useState(session.hinted);
  const [solves, setSolves] = useState(() => load('solves', []));
  const [dismissed, setDismissed] = useState(() => load('dismissed', []));

  const { vals } = game.present;
  const solved = isSolved(vals);
  const visible = usePageVisible();
  const running = visible && !solved && !menuOpen;
  const clock = useStopwatch(session.ms, running);
  // Whether this attempt is already in the stats: a puzzle restored solved, or one finished again after an
  // undo, must not log a second time. Only loading or resetting a puzzle clears it.
  const recorded = useRef(solved);

  // Offer the newest NYT puzzle unless we're on it, solved it, or waved it away.
  const latest = nyt[0];
  const showBanner =
    !!latest && meta.id !== latest.id && !dismissed.includes(latest.id) && !solves.some((s) => s.id === latest.id);
  // meta.id is a dependency on purpose: switching puzzles is what changes what's parked in 'games'.
  const latestInProgress = useMemo(() => !!latest && latest.id in load('games', {}), [latest, meta.id]);
  const inProgress = useMemo(() => {
    if (!menuOpen) return new Set();
    const ids = new Set(Object.keys(load('games', {})));
    if (!solved && hasProgress(game.present, meta.puzzle)) ids.add(meta.id);
    return ids;
  }, [menuOpen, solved, game.present, meta]);

  // --- persistence -----------------------------------------------------------
  // Save on every edit; the running time only every few seconds and when the app is hidden or closed,
  // not on every tick of the clock.
  const readClock = clock.read;
  const saveCurrent = useRef(null);
  saveCurrent.current = () => save('current', { meta, present: game.present, ms: readClock(), hinted });
  useEffect(() => saveCurrent.current(), [meta, game.present, hinted]);
  useEffect(() => {
    const flush = () => saveCurrent.current();
    const id = setInterval(flush, 5000);
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, []);
  useEffect(() => save('solves', solves), [solves]);
  useEffect(() => save('dismissed', dismissed), [dismissed]);

  // --- toast -----------------------------------------------------------------
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  // --- solve detection -------------------------------------------------------
  useEffect(() => {
    if (!solved || recorded.current) return;
    recorded.current = true;
    setSolves((s) => [{ id: meta.id, name: meta.name, ms: clock.read(), date: Date.now(), hinted }, ...s].slice(0, 500));
  }, [solved, meta, clock, hinted]);

  // --- derived board decorations --------------------------------------------
  // What's drawn: with auto candidates on, they stand in for the player's marks of that kind.
  const shown = useMemo(
    () => (autoKind ? { ...game.present, [autoKind]: candidateMasks(vals, game.present.excluded) } : game.present),
    [autoKind, vals, game.present],
  );
  const conflicts = useMemo(() => (settings.showConflicts ? findConflicts(vals) : NO_CONFLICTS), [vals, settings.showConflicts]);

  const matches = useMemo(() => {
    const out = new Uint8Array(81);
    if (!settings.highlightMatches || sel.length !== 1) return out;
    const d = vals[sel[0]];
    if (!d) return out;
    const layers = MARK_KINDS.map((k) => shown[k]);
    for (let i = 0; i < 81; i++) {
      if (vals[i] === d) out[i] = 1;
      else if (!vals[i] && layers.some((m) => maskHas(m[i], d))) out[i] = 2;
    }
    return out;
  }, [settings.highlightMatches, sel, vals, shown]);

  const remaining = useMemo(() => {
    const r = new Array(10).fill(9);
    for (const v of vals) if (v) r[v]--;
    return r;
  }, [vals]);

  // --- actions ---------------------------------------------------------------
  const press = useCallback(
    (d, forcedMode) => {
      const m = forcedMode ?? mode;
      if (solved || !sel.length) return;
      if (m === 'digit') dispatch({ type: 'digit', sel, d, autoRemove: settings.autoRemove });
      else if (m === 'color') dispatch({ type: 'color', sel, c: d });
      else if (m === autoKind) dispatch({ type: 'candidate', sel, d });
      else dispatch({ type: 'mark', sel, d, kind: m });
    },
    [mode, sel, solved, settings.autoRemove, autoKind],
  );

  const erase = useCallback(() => {
    if (!solved && sel.length) dispatch({ type: 'erase', sel, autoKind });
  }, [sel, solved, autoKind]);

  const startPuzzle = useCallback(
    (p) => {
      if (p.id === meta.id) {
        setMenuOpen(false); // already on it: don't wipe the board
        return;
      }
      // Park the puzzle we're leaving, and pick up where we left off if we've been here before.
      const games = load('games', {});
      if (hinted || hasProgress(game.present, meta.puzzle)) {
        games[meta.id] = { present: game.present, ms: clock.read(), hinted, t: Date.now() };
      }
      const saved = games[p.id];
      delete games[p.id];
      const recent = Object.entries(games).sort((a, b) => b[1].t - a[1].t).slice(0, 40);
      save('games', Object.fromEntries(recent));

      const present = saved ? sanitizeState(saved.present, p.puzzle) : null;
      setMeta({ id: p.id, name: p.name, puzzle: p.puzzle });
      setHinted(saved?.hinted === true);
      dispatch({ type: 'load', puzzle: p.puzzle, present });
      clock.set(saved && Number.isFinite(saved.ms) ? saved.ms : 0);
      recorded.current = present ? isSolved(present.vals) : false;
      setSel([]);
      setMenuOpen(false);
    },
    [clock, meta, game.present, hinted],
  );

  const generateNew = useCallback(
    (difficulty) => {
      setBusy(true);
      // Yield once so the "Generating…" state paints before the (synchronous) search.
      setTimeout(() => {
        const { puzzle } = generateTier(difficulty);
        setBusy(false);
        startPuzzle({ id: `gen-${Date.now()}`, name: `Random · ${difficulty.label}`, puzzle });
      }, 30);
    },
    [startPuzzle],
  );

  const restart = useCallback(() => {
    dispatch({ type: 'reset' });
    clock.set(0);
    recorded.current = false;
    setHinted(false); // a reset is a fresh attempt
    setHint(null);
    setSel([]);
    setMenuOpen(false);
  }, [clock]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // --- hints ------------------------------------------------------------------
  // One button, three presses: highlight -> explain -> assume that step is done and show the next.
  const onHint = useCallback(() => {
    if (solved) return setToast('Solved!');
    if (!hint) {
      const h = computeHint(vals);
      if (!h.ok) return setToast(HINT_MESSAGES[h.reason]);
      setHinted(true);
      return setHint({ ...h, level: 1 });
    }
    if (hint.level === 1) return setHint({ ...hint, level: 2 });
    const next = advanceHint(hint);
    if (!next.ok) {
      setToast(HINT_MESSAGES[next.reason]);
      return setHint(null);
    }
    return setHint({ ...next, level: 1 });
  }, [solved, hint, vals]);
  // Any edit makes a hint stale, as does switching puzzle or turning hints off.
  useEffect(() => setHint(null), [game.present, meta.id, settings.hints]);
  const hintCells = useMemo(() => (hint ? hintOverlay(hint.step, hint.level) : NO_CONFLICTS), [hint]);

  // --- keyboard --------------------------------------------------------------
  useEffect(() => {
    const onKey = (e) => {
      if (menuOpen || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      const k = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        dispatch({ type: 'redo' });
        return;
      }

      const m = DIGIT_CODE.exec(e.code);
      if (m && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (e.repeat) return; // holding a key would toggle the digit on and off and flood the undo history
        const d = Number(m[1]);
        // Modifier shortcuts mirror the old desktop app: Shift = top, Alt = center, Alt+Shift = bottom.
        const kind = e.altKey && e.shiftKey ? 'bottom' : e.altKey ? 'center' : e.shiftKey ? 'top' : null;
        if (kind === null) press(d);
        else if (modes.includes(kind)) press(d, kind); // a hidden kind has no shortcut either
        return;
      }

      if (k === 'backspace' || k === 'delete') {
        e.preventDefault();
        erase();
      } else if (k === ' ') {
        e.preventDefault();
        setMode((cur) => nextMode(cur, modes));
      } else if (k.startsWith('arrow') && sel.length) {
        e.preventDefault();
        const head = sel[sel.length - 1];
        const r = (head / 9) | 0;
        const c = head % 9;
        const nr = k === 'arrowup' ? (r + 8) % 9 : k === 'arrowdown' ? (r + 1) % 9 : r;
        const nc = k === 'arrowleft' ? (c + 8) % 9 : k === 'arrowright' ? (c + 1) % 9 : c;
        const next = nr * 9 + nc;
        setSel(e.shiftKey || e.ctrlKey ? [...sel.filter((i) => i !== next), next] : [next]);
      } else if (k === 'h' && settings.hints && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        onHint();
      } else if (k === 'escape') {
        setHint(null);
        setSel([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, press, erase, sel, modes, onHint, settings.hints]);

  return (
    // The board's size never depends on whether a hint is showing: with hints on, a fixed strip of room is
    // kept below it (see --hint-room in styles.css) and the hint bar grows into whatever space is free.
    <div className={`app${settings.hints ? ' hints-on' : ''}`}>
      <header className="top">
        <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          ☰
        </button>
        <div className="title">
          <strong>{meta.name}</strong>
        </div>
        <div className="timer" aria-live="off">
          {settings.showTimer && <Clock read={clock.read} running={running} />}
        </div>
      </header>

      {showBanner && (
        <div className="banner" role="status">
          <span title="Latest NYT Hard puzzle">NYT · {latest.name}</span>
          <button className="primary" onClick={() => startPuzzle(latest)}>
            {latestInProgress ? 'Resume' : 'Play'}
          </button>
          <button className="x" aria-label="Dismiss" onClick={() => setDismissed((d) => [...d, latest.id].slice(-30))}>
            ✕
          </button>
        </div>
      )}

      <main className="stage">
        <div className="board-wrap">
          <div className="board-box">
            <Board state={shown} given={game.given} conflicts={conflicts} matches={matches} hint={hintCells} sel={sel} setSel={setSel} multi={multi} />
            {solved && (
              <div className="win" role="status">
                <h2>Solved!</h2>
                <p>{formatTime(clock.read())}</p>
                <button
                  className="primary"
                  onClick={() => {
                    setMenuTab('New');
                    setMenuOpen(true);
                  }}
                >
                  Next puzzle
                </button>
              </div>
            )}
          </div>
          {hint && (
            <HintBar
              hint={hint}
              onWhy={() => setHint({ ...hint, level: 2 })}
              onNext={onHint}
              onClose={() => setHint(null)}
            />
          )}
        </div>

        <Controls
          mode={mode}
          modes={modes}
          setMode={setMode}
          onPress={(n) => press(n)}
          remaining={remaining}
          multi={multi}
          setMulti={setMulti}
          canUndo={game.past.length > 0}
          canRedo={game.future.length > 0}
          onUndo={() => dispatch({ type: 'undo' })}
          onRedo={() => dispatch({ type: 'redo' })}
          onErase={erase}
          showAuto={settings.autoButton}
          autoOn={autoOn}
          onAuto={() => updateSettings({ autoCandidates: !settings.autoCandidates })}
          showHint={settings.hints}
          hintActive={!!hint}
          onHint={onHint}
        />
      </main>

      {toast && <div className="toast" role="status">{toast}</div>}

      <Menu
        open={menuOpen}
        tab={menuTab}
        setTab={setMenuTab}
        onClose={closeMenu}
        settings={settings}
        updateSettings={updateSettings}
        onLoad={startPuzzle}
        onRestart={restart}
        solves={solves}
        inProgress={inProgress}
        busy={busy}
        onGenerate={generateNew}
        nyt={nyt}
        syncedAt={syncedAt}
        syncStatus={syncStatus}
        onSync={sync}
      />
    </div>
  );
}
