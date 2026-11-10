// Wings: XY-Wing and XYZ-Wing.
import { PEERS } from '../puzzle.js';
import { SEES, bit, popcount, lowestDigit, cellName, cellList } from './state.js';

const peersWith = (state, pivot, pred) => PEERS[pivot].filter((c) => !state.vals[c] && pred(state.cands[c]));

/**
 * Pivot {a,b}; one pincer {a,c} and another {b,c}, both seeing the pivot.
 * Whichever way the pivot goes, one pincer becomes c, so c leaves anything seeing both pincers.
 */
export function xyWing(state) {
  for (let pivot = 0; pivot < 81; pivot++) {
    const pm = state.cands[pivot];
    if (popcount(pm) !== 2) continue;
    const pincers = peersWith(state, pivot, (m) => popcount(m) === 2 && popcount(m & pm) === 1);
    for (const p1 of pincers) {
      for (const p2 of pincers) {
        if (p2 <= p1) continue;
        const m1 = state.cands[p1];
        const m2 = state.cands[p2];
        if ((m1 & pm) === (m2 & pm)) continue; // must use different pivot digits
        const c1 = m1 & ~pm;
        if (c1 !== (m2 & ~pm)) continue; // and share the same outside digit
        const z = lowestDigit(c1);
        const targets = [];
        for (let t = 0; t < 81; t++) {
          if (t === pivot || t === p1 || t === p2) continue;
          if (state.cands[t] & bit(z) && SEES[t][p1] && SEES[t][p2]) targets.push(t);
        }
        if (!targets.length) continue;
        const [a, b] = [lowestDigit(m1 & pm), lowestDigit(m2 & pm)];
        return {
          id: 'xy-wing',
          name: 'XY-Wing',
          rating: 42,
          placements: [],
          eliminations: targets.map((cell) => ({ cell, digit: z })),
          cells: [pivot, p1, p2],
          houses: [],
          digits: [a, b, z],
          summary: `XY-Wing: pivot ${cellName(pivot)}, pincers ${cellName(p1)} and ${cellName(p2)}; remove ${z}`,
          why:
            `${cellName(pivot)} holds ${a} or ${b}. If it's ${a}, ${cellName(p1)} (which sees it and has ${a}) becomes ${z}. ` +
            `If it's ${b}, ${cellName(p2)} becomes ${z}. Either way one of ${cellName(p1)} and ${cellName(p2)} is ${z}, ` +
            `so ${z} can be removed from every cell that sees both: ${cellList(targets)}.`,
        };
      }
    }
  }
  return null;
}

/**
 * Pivot {x,y,z}; pincers {x,z} and {y,z} both seeing the pivot.
 * One of the three cells is always z, so z leaves anything that sees all three.
 */
export function xyzWing(state) {
  for (let pivot = 0; pivot < 81; pivot++) {
    const pm = state.cands[pivot];
    if (popcount(pm) !== 3) continue;
    const pincers = peersWith(state, pivot, (m) => popcount(m) === 2 && (m & pm) === m);
    for (const p1 of pincers) {
      for (const p2 of pincers) {
        if (p2 <= p1) continue;
        const m1 = state.cands[p1];
        const m2 = state.cands[p2];
        if ((m1 | m2) !== pm) continue;
        const common = m1 & m2;
        if (popcount(common) !== 1) continue;
        const z = lowestDigit(common);
        const targets = [];
        for (let t = 0; t < 81; t++) {
          if (t === pivot || t === p1 || t === p2) continue;
          if (state.cands[t] & bit(z) && SEES[t][pivot] && SEES[t][p1] && SEES[t][p2]) targets.push(t);
        }
        if (!targets.length) continue;
        return {
          id: 'xyz-wing',
          name: 'XYZ-Wing',
          rating: 44,
          placements: [],
          eliminations: targets.map((cell) => ({ cell, digit: z })),
          cells: [pivot, p1, p2],
          houses: [],
          digits: [z],
          summary: `XYZ-Wing: pivot ${cellName(pivot)}, pincers ${cellName(p1)} and ${cellName(p2)}; remove ${z}`,
          why:
            `${cellName(pivot)} can be any of its three digits. If it's ${z}, that's a ${z}. If not, ${cellName(p1)} or ` +
            `${cellName(p2)} is forced to ${z}. Either way one of the three cells is ${z}, ` +
            `so ${z} can be removed from every cell that sees all three: ${cellList(targets)}.`,
        };
      }
    }
  }
  return null;
}
