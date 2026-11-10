// Single-digit patterns built from two strong links: Skyscraper, Two-String Kite, Turbot Fish.
//
// A strong link is a house where digit d has exactly two candidate cells (a, b):
// one of them must be d. Take two strong links a=b and c=d where b and c see
// each other. If a isn't d then b is, so c isn't, so d is. Either a or d is the
// digit, so it can be removed from any cell that sees both a and d.
import { ALL_UNITS, SEES, CELL_UNITS, bit, cellName, cellList, unitName, unitKind, cellsWith } from './state.js';

const RATING = { skyscraper: 40, 'two-string-kite': 41, 'turbot-fish': 42 };
const NAME = { skyscraper: 'Skyscraper', 'two-string-kite': 'Two-String Kite', 'turbot-fish': 'Turbot Fish' };

/** Skyscraper: parallel links joined along the perpendicular line. Kite: row link + column link joined in a box. */
function classify(u1, u2, b, c) {
  const k1 = unitKind(u1);
  const k2 = unitKind(u2);
  if (k1 !== 'box' && k2 !== 'box') {
    if (k1 === k2) {
      const crossIdx = k1 === 'row' ? 1 : 0; // CELL_UNITS: [row, col, box]
      return CELL_UNITS[b][crossIdx] === CELL_UNITS[c][crossIdx] ? 'skyscraper' : 'turbot-fish';
    }
    return CELL_UNITS[b][2] === CELL_UNITS[c][2] ? 'two-string-kite' : 'turbot-fish';
  }
  return 'turbot-fish';
}

export function turbot(state, kind) {
  for (let d = 1; d <= 9; d++) {
    const links = [];
    for (const u of ALL_UNITS) {
      const spots = cellsWith(state, u, d);
      if (spots.length === 2) links.push({ u, cells: spots });
    }
    for (let i = 0; i < links.length; i++) {
      for (let j = i + 1; j < links.length; j++) {
        const L1 = links[i];
        const L2 = links[j];
        for (const [a, b] of [L1.cells, [...L1.cells].reverse()]) {
          for (const [c, e] of [L2.cells, [...L2.cells].reverse()]) {
            if (new Set([a, b, c, e]).size !== 4) continue;
            if (!SEES[b][c]) continue;
            if (classify(L1.u, L2.u, b, c) !== kind) continue;
            const targets = [];
            for (let t = 0; t < 81; t++) {
              if (t === a || t === e) continue;
              if (state.cands[t] & bit(d) && SEES[t][a] && SEES[t][e]) targets.push(t);
            }
            if (!targets.length) continue;
            const name = NAME[kind];
            return {
              id: kind,
              name,
              rating: RATING[kind],
              placements: [],
              eliminations: targets.map((cell) => ({ cell, digit: d })),
              cells: [a, b, c, e],
              houses: [L1.u, L2.u],
              digits: [d],
              summary: `${name} on ${d}: ${cellName(a)}, ${cellName(e)}; remove ${d} from ${cellList(targets)}`,
              why:
                `${d} can only go in ${cellName(a)} or ${cellName(b)} in ${unitName(L1.u)}, and only in ${cellName(c)} or ` +
                `${cellName(e)} in ${unitName(L2.u)}. ${cellName(b)} and ${cellName(c)} see each other, so they can't both be ${d}. ` +
                `If ${cellName(a)} isn't ${d}, then ${cellName(b)} is, so ${cellName(c)} isn't, so ${cellName(e)} is. ` +
                `Either ${cellName(a)} or ${cellName(e)} is ${d}, so it can be removed from every cell seeing both: ${cellList(targets)}.`,
            };
          }
        }
      }
    }
  }
  return null;
}
