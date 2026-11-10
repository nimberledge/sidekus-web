// Basic fish: X-Wing (2), Swordfish (3), Jellyfish (4). No fins yet.
import { UNITS } from '../puzzle.js';
import {
  ROW_UNITS, COL_UNITS, bit, popcount, cellList, unitName, list, combinations, numWord, capitalize,
} from './state.js';

const FISH_NAME = { 2: 'X-Wing', 3: 'Swordfish', 4: 'Jellyfish' };
const FISH_ID = { 2: 'x-wing', 3: 'swordfish', 4: 'jellyfish' };
const FISH_RATING = { 2: 32, 3: 38, 4: 52 };

/**
 * Digit d sits in only n cover lines across n base lines, so those base lines
 * use up d in those cover lines and the rest of each cover line loses d.
 */
export function fish(state, n) {
  for (const baseUnits of [ROW_UNITS, COL_UNITS]) {
    const coverBase = baseUnits === ROW_UNITS ? 9 : 0; // offset of the crossing units
    for (let d = 1; d <= 9; d++) {
      // For each base line: bitmask of crossing positions that can still take d.
      const lines = [];
      for (const u of baseUnits) {
        let pos = 0;
        UNITS[u].forEach((c, i) => {
          if (state.cands[c] & bit(d)) pos |= 1 << i;
        });
        const k = popcount(pos);
        if (k >= 2 && k <= n) lines.push({ u, pos });
      }
      for (const group of combinations(lines, n)) {
        const union = group.reduce((m, l) => m | l.pos, 0);
        if (popcount(union) !== n) continue;
        const baseSet = group.map((l) => l.u);
        const coverSet = [];
        const eliminations = [];
        for (let i = 0; i < 9; i++) {
          if (!(union & (1 << i))) continue;
          const cover = coverBase + i;
          coverSet.push(cover);
          for (const c of UNITS[cover]) {
            if (state.cands[c] & bit(d) && !baseSet.some((b) => UNITS[b].includes(c))) {
              eliminations.push({ cell: c, digit: d });
            }
          }
        }
        if (!eliminations.length) continue;
        const cells = group.flatMap((l) => UNITS[l.u].filter((c) => state.cands[c] & bit(d)));
        const name = FISH_NAME[n];
        const baseKind = baseUnits === ROW_UNITS ? 'rows' : 'columns';
        const coverKind = baseUnits === ROW_UNITS ? 'columns' : 'rows';
        return {
          id: FISH_ID[n],
          name,
          rating: FISH_RATING[n],
          placements: [],
          eliminations,
          cells,
          houses: [...baseSet, ...coverSet],
          digits: [d],
          summary: `${name} on ${d}: ${list(baseSet.map(unitName))} / ${list(coverSet.map(unitName))}`,
          why:
            `In ${list(baseSet.map(unitName))}, ${d} can only go in ${list(coverSet.map(unitName))}. ` +
            `${capitalize(numWord(n))} ${baseKind} need ${numWord(n)} ${d}s, and they can only put them in those ${numWord(n)} ${coverKind}, ` +
            `so every other ${d} in ${list(coverSet.map(unitName))} can be removed: ` +
            `${cellList(eliminations.map((e) => e.cell))}.`,
        };
      }
    }
  }
  return null;
}
