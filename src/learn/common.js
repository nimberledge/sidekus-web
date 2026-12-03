// Shared helpers for building lesson content. Plain JS so the tests can check it.
//
// A built lesson is { puzzle, state, step, after, pages }. Each page is
//   { title, text: [paragraph], view,
//     toggle?:  { label, view },                          // checkbox that alters the board
//     choices?: { label, options: [{ label, view, text }], after?: [paragraph] },
//     apply?:   { button, undo, view, done: [paragraph] } }
// A `view` is what MiniBoard draws (see MiniBoard.jsx). Paragraphs may use
// **bold**, *emphasis* and [[accent]].
import { UNITS } from '../lib/puzzle.js';
import { TECHNIQUES, applyStep, findStep } from '../lib/human/index.js';
import { SEES, capitalize, cellName, digitsOf, list, unitName } from '../lib/human/state.js';
import { replayTo } from './replay.js';

export const b = (x) => `**${x}**`;
export const cell = (c) => b(cellName(c));
export const cells = (cs) => list(cs.map(cell));
export const either = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}` : `${items[0]}`);

/** A real position where `id` is the solver's next move. */
export function position(puzzle, id) {
  const { state, step } = replayTo(puzzle, id);
  return { puzzle, state, step, after: applyStep(state, step) };
}

/** Wash whole houses: { cell: ['base' | 'cover', ...] }. */
export function tint(base = [], cover = []) {
  const tints = {};
  const add = (units, kind) => {
    for (const u of units) for (const c of UNITS[u]) (tints[c] ??= []).push(kind);
  };
  add(base, 'base');
  add(cover, 'cover');
  return tints;
}

/** { cell: 'yes' | 'no' } for the "what if the digit goes here" view. */
export const truth = (yes, no) => ({
  ...Object.fromEntries(no.map((c) => [c, 'no'])),
  ...Object.fromEntries(yes.map((c) => [c, 'yes'])),
});

/** Cells of unit `u` that are filled, and the cells holding digit `d` anywhere. */
export const filledIn = (state, u) => UNITS[u].filter((c) => state.vals[c]);
export const placedCells = (state, d) => state.vals.flatMap((v, c) => (v === d ? [c] : []));

export const candidates = (state, c) => digitsOf(state.cands[c]);

/**
 * Every way to fill the slots without a clash. Each slot is a list of
 * [cell, digit] options; two picks clash if they use the same cell, or put the
 * same digit in cells that see each other.
 */
export function arrangements(slots, picked = []) {
  if (picked.length === slots.length) return [picked];
  return slots[picked.length]
    .filter(([c, d]) => picked.every(([pc, pd]) => pc !== c && !(pd === d && SEES[pc][c])))
    .flatMap((option) => arrangements(slots, [...picked, option]));
}

/** "**8** from r1c2 and r1c3; **9** from r2c1" */
export function eliminationText(eliminations) {
  const byDigit = new Map();
  for (const { cell: c, digit } of eliminations) byDigit.set(digit, [...(byDigit.get(digit) ?? []), cellName(c)]);
  return [...byDigit].sort(([x], [y]) => x - y).map(([d, cs]) => `${b(d)} from ${list(cs)}`).join('; ');
}

/**
 * If removing candidates opened up an *easier* move, name it. (Nothing easier
 * was available before, so it really is thanks to this step.)
 */
export function unlockedBy(step, after) {
  const next = findStep(after);
  const rank = (id) => TECHNIQUES.findIndex((t) => t.id === id);
  return next && rank(next.id) < rank(step.id) ? next : null;
}

/** The closing "strike these out" page shared by every elimination technique. */
export function eliminationPage({ step, after }, { title, text, view, done }) {
  const next = unlockedBy(step, after);
  return {
    title,
    text: [...text, `Remove ${eliminationText(step.eliminations)}.`],
    view: { ...view, crossed: step.eliminations },
    apply: {
      button: 'Remove them',
      undo: 'Put them back',
      view: { removed: true },
      done: [done, ...(next ? [`That opens up the solver's next move, a simpler one: ${b(next.name)}.`] : [])],
    },
  };
}

/** The closing "write it in" page shared by the singles. */
export function placementPage({ step }, { title, text, view, done }) {
  const [{ cell: c, digit }] = step.placements;
  return {
    title,
    text,
    view,
    apply: { button: `Place the ${digit}`, undo: 'Take it back', view: { placed: { [c]: digit }, show: [], struck: [] }, done: [done] },
  };
}

export const houseName = (u) => b(unitName(u));
/** The same, to open a sentence. */
export const HouseName = (u) => b(capitalize(unitName(u)));
