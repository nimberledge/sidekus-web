// Single-placement techniques: Full House, Last Digit, Hidden Single, Naked Single.
import { PEERS } from '../puzzle.js';
import {
  ALL, ALL_UNITS, BOX_UNITS, ROW_UNITS, COL_UNITS, CELL_UNITS,
  bit, popcount, lowestDigit, digitsOf, cellName, unitName, list, capitalize,
  emptyCells, cellsWith, hasPlaced, blockers,
} from './state.js';

const LINES = [...ROW_UNITS, ...COL_UNITS];

function placement(id, name, rating, cell, digit, rest) {
  return {
    id, name, rating,
    placements: [{ cell, digit }],
    eliminations: [],
    cells: [cell],
    digits: [digit],
    summary: `${name}: ${cellName(cell)} = ${digit}`,
    ...rest,
  };
}

/** A house with exactly one empty cell: it takes the one digit the house is missing. */
export function fullHouse(state) {
  for (const u of ALL_UNITS) {
    const empty = emptyCells(state, u);
    if (empty.length !== 1) continue;
    const cell = empty[0];
    const digit = lowestDigit(state.cands[cell]);
    if (popcount(state.cands[cell]) !== 1) continue;
    return placement('full-house', 'Full House', 10, cell, digit, {
      houses: [u],
      why:
        `${capitalize(unitName(u))} has only one empty cell left, ${cellName(cell)}. ` +
        `The only digit ${unitName(u)} is missing is ${digit}, so ${cellName(cell)} must be ${digit}.`,
    });
  }
  return null;
}

/** A digit that is already placed eight times: the ninth goes in the one spot left. */
export function lastDigit(state) {
  for (let d = 1; d <= 9; d++) {
    const placed = state.vals.reduce((n, v) => n + (v === d ? 1 : 0), 0);
    if (placed !== 8) continue;
    const row = ROW_UNITS.find((u) => !hasPlaced(state, u, d));
    const col = COL_UNITS.find((u) => !hasPlaced(state, u, d));
    const cell = row * 9 + (col - 9);
    if (state.vals[cell] || !(state.cands[cell] & bit(d))) continue;
    return placement('last-digit', 'Last Digit', 11, cell, d, {
      houses: [row, col],
      why:
        `${d} has already been placed eight times. The only ${unitName(row)} and ${unitName(col)} ` +
        `still missing a ${d} meet at ${cellName(cell)}, so that is where the last ${d} goes.`,
    });
  }
  return null;
}

/** A digit with only one possible cell in a house. `units` picks which houses to scan. */
function hiddenSingle(state, units, id, rating) {
  for (const u of units) {
    for (let d = 1; d <= 9; d++) {
      const spots = cellsWith(state, u, d);
      if (spots.length !== 1) continue;
      const cell = spots[0];
      const others = emptyCells(state, u).filter((c) => c !== cell);
      const evidence = blockers(state, others, d);
      const clauses = evidence.map(({ cell: c, by }) =>
        by === null ? `${cellName(c)} was already ruled out` : `${cellName(c)} sees the ${d} at ${cellName(by)}`,
      );
      return placement(id, 'Hidden Single', rating, cell, d, {
        houses: [u],
        evidence,
        why:
          `Look at where ${d} can go in ${unitName(u)}. ` +
          (clauses.length ? `Every other empty cell is out: ${list(clauses)}. ` : '') +
          `That leaves ${cellName(cell)} as the only place for ${d}.`,
      });
    }
  }
  return null;
}

export const hiddenSingleBox = (state) => hiddenSingle(state, BOX_UNITS, 'hidden-single-box', 12);
export const hiddenSingleLine = (state) => hiddenSingle(state, LINES, 'hidden-single-line', 15);

/** A cell with only one candidate left. */
export function nakedSingle(state) {
  for (let cell = 0; cell < state.cands.length; cell++) {
    if (popcount(state.cands[cell]) !== 1) continue;
    const digit = lowestDigit(state.cands[cell]);
    const seen = digitsOf(ALL & ~bit(digit)).map((d) => {
      const by = PEERS[cell].find((p) => state.vals[p] === d);
      return { digit: d, by: by === undefined ? null : by };
    });
    const clauses = seen.map(({ digit: d, by }) =>
      by === null ? `${d} was ruled out` : `${d} (at ${cellName(by)})`,
    );
    return placement('naked-single', 'Naked Single', 23, cell, digit, {
      houses: CELL_UNITS[cell],
      evidence: seen,
      why:
        `${cellName(cell)} can't be ${list(clauses)}. ` +
        `That leaves ${digit} as the only digit it can be.`,
    });
  }
  return null;
}
