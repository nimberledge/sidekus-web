import { useCallback, useEffect, useMemo, useState } from 'react';
import Board from '../components/Board.jsx';
import { EXERCISES } from './exercises.js';
import { completedInstance, judgePlacement, practicePosition, strikesSolution } from './practice.js';
import { markDone } from './progress.js';
import { hintOverlay } from '../lib/hint.js';
import { bit, cellName } from '../lib/human/state.js';
import { maskHas } from '../lib/puzzle.js';

const ZEROS = new Array(81).fill(0);
const NONE = new Uint8Array(81);
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * "Your turn": the lesson's technique on a fresh position, played on the real game board.
 * Singles: place the digit (no pencil marks, like a fresh puzzle). Everything else: Auto candidates
 * are on, and the player strikes the candidates the pattern rules out.
 */
export default function Practice({ lesson, onDone }) {
  const pos = useMemo(() => practicePosition(EXERCISES[lesson.slug]), [lesson.slug]);
  const { place, state, step } = pos;
  const given = useMemo(() => state.vals.map(Boolean), [state]);
  // Every elimination the pattern allows here (any instance), so a strike outside it can be refused.
  const allowed = useMemo(() => new Set(pos.instances.flatMap((s) => s.eliminations.map((e) => e.cell * 10 + e.digit))), [pos]);

  const [sel, setSel] = useState([]);
  const [placed, setPlaced] = useState(null); // { cell, digit } once solved (placement exercises)
  const [struck, setStruck] = useState(ZEROS);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState(null); // { tone: 'bad' | 'info' | 'ok', text }
  const [showMe, setShowMe] = useState(0);

  const restart = () => {
    setSel([]);
    setPlaced(null);
    setStruck(ZEROS);
    setDone(false);
    setMsg(null);
    setShowMe(0);
  };

  const finish = useCallback(
    (text) => {
      setDone(true);
      setSel([]);
      setShowMe(place ? 1 : 2); // show the pattern that did it
      setMsg({ tone: 'ok', text });
      markDone(lesson.slug);
      onDone?.();
    },
    [lesson.slug, onDone, place],
  );

  const vals = useMemo(() => (placed ? state.vals.map((v, c) => (c === placed.cell ? placed.digit : v)) : state.vals), [state, placed]);
  const board = useMemo(
    () => ({
      vals,
      top: ZEROS,
      bottom: ZEROS,
      grid: ZEROS,
      color: ZEROS,
      center: place ? ZEROS : state.cands.map((m, c) => m & ~struck[c]),
    }),
    [vals, place, state, struck],
  );
  const matches = useMemo(() => {
    const out = new Uint8Array(81);
    const d = sel.length === 1 ? vals[sel[0]] : 0;
    if (!d) return out;
    for (let c = 0; c < 81; c++) {
      if (vals[c] === d) out[c] = 1;
      else if (!vals[c] && maskHas(board.center[c], d)) out[c] = 2;
    }
    return out;
  }, [sel, vals, board]);
  const overlay = useMemo(() => (showMe ? hintOverlay(step, showMe) : NONE), [showMe, step]);

  const press = useCallback(
    (d) => {
      if (done || !sel.length) return;
      if (place) {
        const cell = sel[sel.length - 1];
        if (given[cell]) return setMsg({ tone: 'info', text: 'Pick an empty cell.' });
        const verdict = judgePlacement(pos, cell, d);
        if (verdict === 'done') {
          setPlaced({ cell, digit: d });
          return finish(`Yes: ${cellName(cell)} is ${d}. That's a ${lesson.title}.`);
        }
        if (verdict === 'other') {
          return setMsg({ tone: 'info', text: `${cellName(cell)} is ${d}, but that isn't a ${lesson.title}. Look for one.` });
        }
        return setMsg({ tone: 'bad', text: `${cellName(cell)} isn't ${d}. Try again.` });
      }

      // Strike or restore the digit in the selected cells that show it.
      const cells = sel.filter((c) => !vals[c] && state.cands[c] & bit(d));
      if (!cells.length) return setMsg({ tone: 'info', text: `None of the selected cells has a ${d}.` });
      const restoring = cells.every((c) => struck[c] & bit(d));
      if (!restoring) {
        const needed = cells.find((c) => !(struck[c] & bit(d)) && strikesSolution(pos, c, d));
        if (needed !== undefined) return setMsg({ tone: 'bad', text: `Careful: ${cellName(needed)} really is ${d}. Keep that one.` });
        const off = cells.find((c) => !allowed.has(c * 10 + d));
        if (off !== undefined) {
          return setMsg({ tone: 'info', text: `True, ${cellName(off)} isn't ${d}, but the ${lesson.title} doesn't show that. Find the pattern first.` });
        }
      }
      const next = struck.slice();
      for (const c of cells) next[c] = restoring ? next[c] & ~bit(d) : next[c] | bit(d);
      setStruck(next);
      setMsg(null);
      if (completedInstance(pos, next)) finish(`That's the ${lesson.title}: every candidate it rules out is gone.`);
    },
    [done, sel, place, given, pos, lesson.title, finish, vals, state, struck, allowed],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (m) {
        e.preventDefault();
        press(Number(m[1]));
      } else if (e.key === 'Escape') setSel([]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  const what = place
    ? `Find a ${lesson.title} and fill it in: tap the cell, then the digit.`
    : `Find the ${lesson.title} and strike the candidates it rules out: select the cells (drag for several), ` +
      'then tap the digit. Tap again to put one back.';

  return (
    <div className="practice">
      <p className="practice-what">
        <b>Your turn.</b> {what}
      </p>

      <div className="practice-board">
        <Board state={board} given={given} conflicts={NONE} matches={matches} hint={overlay} sel={sel} setSel={setSel} multi={false} />
      </div>

      {msg && (
        <p className={`practice-msg ${msg.tone}`} role="status">
          {msg.tone === 'ok' && '✓ '}
          {msg.text}
        </p>
      )}

      <div className={`pad ${place ? 'pad-digit' : 'pad-center'}`}>
        {DIGITS.map((d) => (
          <button key={d} className="key" disabled={done} onClick={() => press(d)}>
            {d}
          </button>
        ))}
      </div>

      <div className="practice-actions">
        <button onClick={restart}>Start over</button>
        {/* Same as the game's Hint: first the pattern, then (eliminations only) where it strikes. */}
        <button disabled={done || showMe >= (place ? 1 : 2)} onClick={() => setShowMe((n) => n + 1)}>
          {showMe === 0 ? 'Show me' : 'Show more'}
        </button>
      </div>
    </div>
  );
}
