// Locked candidates: Pointing (box -> line) and Claiming (line -> box).
import { BOX_UNITS, ROW_UNITS, COL_UNITS, CELL_UNITS, capitalize, cellList, unitName, cellsWith } from './state.js';

const LINES = [...ROW_UNITS, ...COL_UNITS];

/**
 * All of d's candidates in `source` sit in the overlap with `target`, so d must
 * go in that overlap and can be removed from the rest of `target`.
 *   pointing: source = box,  target = row/column that the box's candidates line up on
 *   claiming: source = line, target = box that the line's candidates all fall in
 */
function locked(state, kind, rating) {
  const sources = kind === 'pointing' ? BOX_UNITS : LINES;
  for (const source of sources) {
    for (let d = 1; d <= 9; d++) {
      const spots = cellsWith(state, source, d);
      if (spots.length < 2) continue;
      const shared = CELL_UNITS[spots[0]].filter(
        (u) => u !== source && (kind === 'pointing' ? u < 18 : u >= 18) && spots.every((c) => CELL_UNITS[c].includes(u)),
      );
      for (const target of shared) {
        const targets = cellsWith(state, target, d).filter((c) => !spots.includes(c));
        if (!targets.length) continue;
        const name = `${kind === 'pointing' ? 'Pointing' : 'Claiming'} ${spots.length === 2 ? 'Pair' : 'Triple'}`;
        const why =
          kind === 'pointing'
            ? `In ${unitName(source)}, ${d} can only go in ${cellList(spots)}, which all lie in ${unitName(target)}. ` +
              `${capitalize(unitName(source))} needs a ${d} and it has to be in one of those cells, so ${unitName(target)}'s ` +
              `${d} is spoken for: no other cell in ${unitName(target)} can be ${d}.`
            : `In ${unitName(source)}, ${d} can only go in ${cellList(spots)}, which all lie in ${unitName(target)}. ` +
              `So ${unitName(source)}'s ${d} will be inside ${unitName(target)}, which means ${unitName(target)}'s ` +
              `${d} is used up there: no other cell in ${unitName(target)} can be ${d}.`;
        return {
          id: kind,
          name,
          rating,
          placements: [],
          eliminations: targets.map((cell) => ({ cell, digit: d })),
          cells: spots,
          houses: [source, target],
          digits: [d],
          summary: `${name}: remove ${d} from ${cellList(targets)}`,
          why,
        };
      }
    }
  }
  return null;
}

export const pointing = (state) => locked(state, 'pointing', 26);
export const claiming = (state) => locked(state, 'claiming', 28);
