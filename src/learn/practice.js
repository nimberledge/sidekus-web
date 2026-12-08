// "Your turn" exercises: the rules for checking a player's move. Pure, so the tests can check it.
//
// A practice position is a real puzzle replayed until the lesson's technique is the solver's next
// move (see exercises.js). Two kinds:
//   place: the player puts the right digit in a cell the technique solves (any instance counts)
//   strike: the player strikes candidates; done once every elimination of one instance is struck
import { solve } from '../lib/solver.js';
import { TECHNIQUES } from '../lib/human/index.js';
import { CELL_UNITS, bit, cellsWith, emptyCells } from '../lib/human/state.js';
import { replayTo } from './replay.js';

const byId = Object.fromEntries(TECHNIQUES.map((t) => [t.id, t]));

/** The starting position and everything needed to check moves on it. */
export function practicePosition(exercise) {
  const { state, step } = replayTo(exercise.puzzle, exercise.technique);
  const solution = solve(Array.from(exercise.puzzle, Number));
  return { ...exercise, state, step, solution, instances: exercise.place ? [step] : instancesAt(state, exercise.technique) };
}

/**
 * Every instance of an elimination technique the solver can find here, one after another: find one,
 * strike its eliminations, look again. (Later ones may lean on earlier ones; all are sound.)
 */
export function instancesAt(state, technique) {
  const { find } = byId[technique];
  const out = [];
  let cands = state.cands.slice();
  for (let guard = 0; guard < 30; guard++) {
    const step = find({ vals: state.vals, cands });
    if (!step || !step.eliminations.length) break;
    out.push(step);
    cands = cands.slice();
    for (const { cell, digit } of step.eliminations) cands[cell] &= ~bit(digit);
  }
  return out;
}

/** Can `technique` alone put `digit` in `cell` on this position? */
export function solvesBy(state, technique, cell, digit) {
  if (state.vals[cell] || !(state.cands[cell] & bit(digit))) return false;
  const only = (u) => {
    const cs = cellsWith(state, u, digit);
    return cs.length === 1 && cs[0] === cell;
  };
  const [row, col, box] = CELL_UNITS[cell];
  switch (technique) {
    case 'full-house':
      return CELL_UNITS[cell].some((u) => emptyCells(state, u).length === 1);
    case 'hidden-single-box':
      return only(box);
    case 'hidden-single-line':
      return only(row) || only(col);
    case 'naked-single':
      return state.cands[cell] === bit(digit);
    default:
      return false;
  }
}

/**
 * What a placement means here:
 *   'done'   right digit, and the lesson's technique finds it
 *   'other'  right digit, but found some other way
 *   'wrong'  not the solution
 */
export function judgePlacement(pos, cell, digit) {
  if (pos.solution[cell] !== digit) return 'wrong';
  return solvesBy(pos.state, pos.technique, cell, digit) ? 'done' : 'other';
}

/** True if striking `digit` from `cell` would remove the solution. */
export const strikesSolution = (pos, cell, digit) => pos.solution[cell] === digit;

/** The instance whose eliminations are all struck, or null. `struck[cell]` is a mask of struck digits. */
export function completedInstance(pos, struck) {
  return pos.instances.find((s) => s.eliminations.every(({ cell, digit }) => struck[cell] & bit(digit))) ?? null;
}
