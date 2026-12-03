// NYT-style auto candidates: every empty cell shows each digit not already placed in its
// row, column or box. Nothing cleverer. The marks are derived, never stored, so the
// player's own marks are left alone; only candidates struck by hand ('excluded') are saved.
import { MARK_KINDS } from './game.js';
import { CELLS, PEERS } from './puzzle.js';

/** The mark kind that displays auto candidates: the player's pick if enabled, else Grid, else the first enabled. */
export function autoMarkKind(modes, preferred) {
  const on = MARK_KINDS.filter((k) => modes.includes(k));
  if (on.includes(preferred)) return preferred;
  return on.includes('grid') ? 'grid' : on[0];
}

/** 9-bit mask of the digits row/column/box allow in cell `i` (0 if the cell is filled). */
export function possibleMask(vals, i) {
  if (vals[i]) return 0;
  let mask = 0x1ff;
  for (const p of PEERS[i]) if (vals[p]) mask &= ~(1 << (vals[p] - 1));
  return mask;
}

/** What to draw: per cell, the possible digits minus the ones struck by hand. */
export const candidateMasks = (vals, excluded) =>
  Array.from({ length: CELLS }, (_, i) => possibleMask(vals, i) & ~excluded[i]);
