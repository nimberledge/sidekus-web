// Naked and Hidden subsets (pairs, triples, quads) in any row, column or box.
import { UNITS } from '../puzzle.js';
import {
  ALL_UNITS, bit, popcount, digitsOf, maskOfDigits, cellList, digitList, unitName,
  emptyCells, combinations, eliminationsOf, hasPlaced, numWord, capitalize,
} from './state.js';

const SIZE_NAME = { 2: 'Pair', 3: 'Triple', 4: 'Quad' };
// Base ratings follow Sudoku Explainer: naked 3.0 / 3.6 / 5.0, hidden +0.4.
const NAKED_RATING = { 2: 30, 3: 36, 4: 50 };
const HIDDEN_RATING = { 2: 34, 3: 40, 4: 54 };

/** n cells in a house whose candidates together are only n digits. */
export function nakedSubset(state, n) {
  for (const u of ALL_UNITS) {
    const empty = emptyCells(state, u);
    if (empty.length <= n) continue; // nothing left to eliminate from
    const pool = empty.filter((c) => {
      const k = popcount(state.cands[c]);
      return k >= 2 && k <= n;
    });
    for (const group of combinations(pool, n)) {
      const union = group.reduce((m, c) => m | state.cands[c], 0);
      if (popcount(union) !== n) continue;
      const rest = empty.filter((c) => !group.includes(c));
      const eliminations = eliminationsOf(state, rest, union);
      if (!eliminations.length) continue;
      const digits = digitsOf(union);
      const name = `Naked ${SIZE_NAME[n]}`;
      return {
        id: `naked-${SIZE_NAME[n].toLowerCase()}`,
        name,
        rating: NAKED_RATING[n],
        placements: [],
        eliminations,
        cells: group,
        houses: [u],
        digits,
        summary: `${name}: ${digitList(digits)} in ${cellList(group)}`,
        why:
          `In ${unitName(u)}, the cells ${cellList(group)} between them can only hold ${digitList(digits)}. ` +
          `${capitalize(numWord(n))} cells and ${numWord(n)} digits means each digit is used up inside those cells, ` +
          `so ${digitList(digits)} can be removed from every other cell in ${unitName(u)}.`,
      };
    }
  }
  return null;
}

/** n digits in a house that only fit in the same n cells. */
export function hiddenSubset(state, n) {
  for (const u of ALL_UNITS) {
    const cells = UNITS[u];
    // For each unplaced digit: which positions (0-8) inside the house can still take it.
    const spots = new Map();
    for (let d = 1; d <= 9; d++) {
      if (hasPlaced(state, u, d)) continue;
      let pos = 0;
      for (let i = 0; i < 9; i++) if (state.cands[cells[i]] & bit(d)) pos |= 1 << i;
      const k = popcount(pos);
      if (k >= 2 && k <= n) spots.set(d, pos);
    }
    for (const group of combinations([...spots.keys()], n)) {
      const union = group.reduce((m, d) => m | spots.get(d), 0);
      if (popcount(union) !== n) continue;
      const hostCells = cells.filter((_, i) => union & (1 << i));
      const mask = maskOfDigits(group);
      // Everything in those cells that isn't one of the hidden digits goes.
      const eliminations = [];
      for (const cell of hostCells) {
        const extra = state.cands[cell] & ~mask;
        for (const digit of digitsOf(extra)) eliminations.push({ cell, digit });
      }
      if (!eliminations.length) continue;
      const name = `Hidden ${SIZE_NAME[n]}`;
      return {
        id: `hidden-${SIZE_NAME[n].toLowerCase()}`,
        name,
        rating: HIDDEN_RATING[n],
        placements: [],
        eliminations,
        cells: hostCells,
        houses: [u],
        digits: group,
        summary: `${name}: ${digitList(group)} in ${cellList(hostCells)}`,
        why:
          `In ${unitName(u)}, the digits ${digitList(group)} can only go in ${cellList(hostCells)}. ` +
          `${capitalize(numWord(n))} digits that only fit in ${numWord(n)} cells must fill them, ` +
          `so every other candidate in ${cellList(hostCells)} can be removed.`,
      };
    }
  }
  return null;
}
