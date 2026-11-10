// Shared plumbing for the human-logic solver: candidate state, bit helpers,
// naming helpers for explanations, and applying a step to a state.
//
// A *state* is `{ vals, cands }`:
//   vals[i]  0-9, the digit placed in cell i (0 = empty)
//   cands[i] 9-bit mask of the digits still possible in cell i (0 for filled cells)
// Candidates are derived purely from placed digits, then whittled down by the
// eliminations of earlier steps. Player pencil marks are deliberately ignored.
//
// A *step* (what every technique returns) looks like:
//   {
//     id, name, rating,            // technique id, display name, difficulty (x10, Sudoku Explainer style)
//     placements:   [{cell, digit}],
//     eliminations: [{cell, digit}],
//     cells:  [...],               // the pattern's own cells, for highlighting
//     houses: [...],               // unit indexes involved (0-8 rows, 9-17 cols, 18-26 boxes)
//     digits: [...],               // digits the pattern is about
//     summary: 'Pointing Pair: remove 5 from r1c2, r1c3',
//     why: 'Full explanation in prose',
//     evidence: [...],             // technique-specific structured detail (optional)
//   }
import { CELLS, UNITS, PEERS, rowOf, colOf, boxOf } from '../puzzle.js';

export const ALL = 0x1ff;

export const bit = (d) => 1 << (d - 1);

export function popcount(x) {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

/** Lowest digit (1-9) in a mask. */
export const lowestDigit = (mask) => 32 - Math.clz32(mask & -mask);

export function digitsOf(mask) {
  const out = [];
  for (let d = 1; d <= 9; d++) if (mask & bit(d)) out.push(d);
  return out;
}

export const maskOfDigits = (digits) => digits.reduce((m, d) => m | bit(d), 0);

// ---- geometry -------------------------------------------------------------

export const ROW_UNITS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const COL_UNITS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
export const BOX_UNITS = [18, 19, 20, 21, 22, 23, 24, 25, 26];
export const ALL_UNITS = [...BOX_UNITS, ...ROW_UNITS, ...COL_UNITS]; // boxes first: humans scan them first

export const unitKind = (u) => (u < 9 ? 'row' : u < 18 ? 'column' : 'box');
export const unitName = (u) => `${unitKind(u)} ${(u % 9) + 1}`;
export const CELL_UNITS = Array.from({ length: CELLS }, (_, i) => [rowOf(i), 9 + colOf(i), 18 + boxOf(i)]);

/** SEES[a][b] is true when distinct cells a and b share a row, column or box. */
export const SEES = Array.from({ length: CELLS }, (_, a) => {
  const row = new Array(CELLS).fill(false);
  for (const b of PEERS[a]) row[b] = true;
  return row;
});

/** Does cell `c` lie in unit `u`? */
export const inUnit = (c, u) => CELL_UNITS[c].includes(u);

// ---- naming ---------------------------------------------------------------

export const cellName = (i) => `r${rowOf(i) + 1}c${colOf(i) + 1}`;

/** ['a','b','c'] -> 'a, b and c' */
export function list(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export const cellList = (cells) => list(cells.map(cellName));
export const digitList = (digits) => list(digits.map(String));
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** 2 -> 'two' (for prose where "2 4s" would read badly). */
export const numWord = (n) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? String(n);
export const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---- state ----------------------------------------------------------------

/**
 * Build a state from an 81-char string (or array) of digits, 0/./_ = blank.
 * Returns null if the givens contradict each other or leave a cell with no candidates.
 */
export function createState(grid) {
  const vals =
    typeof grid === 'string'
      ? Array.from(grid, (ch) => (ch >= '1' && ch <= '9' ? Number(ch) : 0))
      : Array.from(grid, (n) => (n >= 1 && n <= 9 ? n : 0));
  if (vals.length !== CELLS) return null;
  const cands = new Array(CELLS).fill(0);
  for (let i = 0; i < CELLS; i++) {
    if (!vals[i]) continue;
    for (const p of PEERS[i]) if (vals[p] === vals[i]) return null;
  }
  for (let i = 0; i < CELLS; i++) {
    if (vals[i]) continue;
    let mask = ALL;
    for (const p of PEERS[i]) if (vals[p]) mask &= ~bit(vals[p]);
    if (!mask) return null;
    cands[i] = mask;
  }
  return { vals, cands };
}

/** Apply a step's placements and eliminations, returning a new state. */
export function applyStep(state, step) {
  const vals = state.vals.slice();
  const cands = state.cands.slice();
  for (const { cell, digit } of step.placements ?? []) {
    vals[cell] = digit;
    cands[cell] = 0;
    const clear = ~bit(digit);
    for (const p of PEERS[cell]) cands[p] &= clear;
  }
  for (const { cell, digit } of step.eliminations ?? []) cands[cell] &= ~bit(digit);
  return { vals, cands };
}

export const isSolved = (state) => state.vals.every((v) => v !== 0);

/** True if some empty cell has run out of candidates (a sign of an unsound step or a broken puzzle). */
export function isContradiction(state) {
  for (let i = 0; i < CELLS; i++) if (!state.vals[i] && !state.cands[i]) return true;
  return false;
}

// ---- helpers shared by techniques ----------------------------------------

/** Cells of unit `u` that are still empty. */
export const emptyCells = (state, u) => UNITS[u].filter((c) => !state.vals[c]);

/** Cells of unit `u` that still have digit `d` as a candidate. */
export const cellsWith = (state, u, d) => UNITS[u].filter((c) => state.cands[c] & bit(d));

/** Does unit `u` already contain a placed `d`? */
export const hasPlaced = (state, u, d) => UNITS[u].some((c) => state.vals[c] === d);

/** Eliminations of every digit in `mask` from each of `cells` that still holds it. */
export function eliminationsOf(state, cells, mask) {
  const out = [];
  for (const cell of cells) {
    const hit = state.cands[cell] & mask;
    if (hit) for (const digit of digitsOf(hit)) out.push({ cell, digit });
  }
  return out;
}

/**
 * Why can't digit `d` go in each of `cells`? For each, `by` is a placed cell
 * that sees it and holds `d`, or null when it was ruled out by an earlier
 * elimination step (so the explanation can say so honestly).
 */
export function blockers(state, cells, d) {
  return cells.map((cell) => {
    const by = PEERS[cell].find((p) => state.vals[p] === d);
    return { cell, by: by === undefined ? null : by };
  });
}

/** Distinct elements of `items`, in first-seen order. */
export const unique = (items) => [...new Set(items)];

/** All k-element combinations of `arr`, as arrays. */
export function* combinations(arr, k, start = 0, acc = []) {
  if (acc.length === k) {
    yield acc.slice();
    return;
  }
  for (let i = start; i <= arr.length - (k - acc.length); i++) {
    acc.push(arr[i]);
    yield* combinations(arr, k, i + 1, acc);
    acc.pop();
  }
}
