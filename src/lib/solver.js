// Bitmask backtracking solver (MRV heuristic) + unique-puzzle generator.
import { boxOf, colOf, rowOf, CELLS } from './puzzle.js';

const ALL = 0x1ff;

function popcount(x) {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

function setup(grid) {
  const st = {
    grid: Array.from(grid),
    rows: new Array(9).fill(0),
    cols: new Array(9).fill(0),
    boxes: new Array(9).fill(0),
    solution: null,
  };
  for (let i = 0; i < CELLS; i++) {
    const v = st.grid[i];
    if (!v) continue;
    const bit = 1 << (v - 1);
    const r = rowOf(i), c = colOf(i), b = boxOf(i);
    if (st.rows[r] & bit || st.cols[c] & bit || st.boxes[b] & bit) return null; // contradictory givens
    st.rows[r] |= bit;
    st.cols[c] |= bit;
    st.boxes[b] |= bit;
  }
  return st;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function search(st, limit, rng) {
  let best = -1;
  let bestMask = 0;
  let bestCount = 10;
  for (let i = 0; i < CELLS; i++) {
    if (st.grid[i]) continue;
    const mask = ALL & ~(st.rows[rowOf(i)] | st.cols[colOf(i)] | st.boxes[boxOf(i)]);
    const n = popcount(mask);
    if (n === 0) return 0;
    if (n < bestCount) {
      best = i;
      bestMask = mask;
      bestCount = n;
      if (n === 1) break;
    }
  }
  if (best === -1) {
    if (!st.solution) st.solution = st.grid.slice();
    return 1;
  }
  const digits = [];
  for (let d = 1; d <= 9; d++) if (bestMask & (1 << (d - 1))) digits.push(d);
  if (rng) shuffle(digits, rng);

  const r = rowOf(best), c = colOf(best), b = boxOf(best);
  let total = 0;
  for (const d of digits) {
    const bit = 1 << (d - 1);
    st.grid[best] = d;
    st.rows[r] |= bit;
    st.cols[c] |= bit;
    st.boxes[b] |= bit;
    total += search(st, limit, rng);
    st.grid[best] = 0;
    st.rows[r] &= ~bit;
    st.cols[c] &= ~bit;
    st.boxes[b] &= ~bit;
    if (total >= limit) break;
  }
  return total;
}

/** Number of solutions, stopping early at `limit`. */
export function countSolutions(grid, limit = 2) {
  const st = setup(grid);
  return st ? search(st, limit, null) : 0;
}

/** First solution as an array of digits, or null. */
export function solve(grid, rng = null) {
  const st = setup(grid);
  if (!st) return null;
  search(st, 1, rng);
  return st.solution;
}

/**
 * Random puzzle with a unique solution. `clues` is a target; the generator
 * stops at the first count it can't go below without breaking uniqueness.
 * Clues are removed in symmetric (180°) pairs, so the result looks tidy.
 */
export function generate({ clues = 32, rng = Math.random } = {}) {
  const full = solve(new Array(CELLS).fill(0), rng);
  const puzzle = full.slice();
  let filled = CELLS;
  const order = shuffle(
    Array.from({ length: 41 }, (_, i) => i), // 0..40; 40 is the centre cell (its own mirror)
    rng,
  );
  for (const i of order) {
    if (filled <= clues) break;
    const j = CELLS - 1 - i;
    const a = puzzle[i];
    const b = puzzle[j];
    puzzle[i] = 0;
    puzzle[j] = 0;
    if (countSolutions(puzzle, 2) === 1) {
      filled -= i === j ? 1 : 2;
    } else {
      puzzle[i] = a;
      puzzle[j] = b;
    }
  }
  return { puzzle: puzzle.join(''), solution: full.join('') };
}
