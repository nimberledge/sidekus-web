// Data for the X-Wing lesson, derived from the real solver rather than hand-drawn:
// we replay a puzzle until the human solver's first X-Wing and read the pattern
// (digit, base/cover lines, corners, eliminations, explanation) off that step.
import { UNITS } from '../lib/puzzle.js';
import { applyStep, createState, findStep } from '../lib/human/index.js';

// Found by scanning the sudokuwiki top-50000 for a clean, row-based X-Wing with
// three eliminations (a 4 X-Wing). Any puzzle that reaches an X-Wing would do.
export const XWING_PUZZLE = '070008020480060000000001008510004000060050040000900052300800000000090073040700080';

/** Replay `puzzle` with the human solver until the next step is `id`. Returns the state just before it, and the step. */
export function replayTo(puzzle, id) {
  let state = createState(puzzle);
  if (!state) throw new Error('puzzle is not valid');
  for (let guard = 0; guard < 500; guard++) {
    const step = findStep(state);
    if (!step) break;
    if (step.id === id) return { state, step };
    state = applyStep(state, step);
  }
  throw new Error(`${id} never comes up in this puzzle`);
}

/** Everything the lesson needs to draw and narrate an X-Wing. */
export function buildXWingLesson(puzzle = XWING_PUZZLE) {
  const { state, step } = replayTo(puzzle, 'x-wing');
  const [b1, b2, c1, c2] = step.houses; // two base lines, then the two cover lines
  const digit = step.digits[0];

  // Corners = the digit's candidates in the base lines, which are exactly the four cells of the rectangle.
  const cornersIn = (base) => step.cells.filter((c) => UNITS[base].includes(c));
  const [a1, a2] = cornersIn(b1);
  const [d1, d2] = cornersIn(b2);
  if (!a1 || !a2 || !d1 || !d2 || step.cells.length !== 4) throw new Error('unexpected X-Wing shape');

  // "If a1 is the digit": the diagonal corner is too, and the other diagonal can't be. Mirror for a2.
  const opposite = (corner) => {
    const cover = UNITS[c1].includes(corner) ? c2 : c1;
    return [d1, d2].find((c) => UNITS[cover].includes(c));
  };
  const scenarios = [a1, a2].map((corner) => {
    const diag = opposite(corner);
    const yes = [corner, diag];
    return { corner, yes, no: step.cells.filter((c) => !yes.includes(c)) };
  });

  const after = applyStep(state, step);
  return {
    puzzle,
    state,
    after,
    step,
    digit,
    base: [b1, b2],
    cover: [c1, c2],
    corners: step.cells,
    scenarios,
    eliminated: step.eliminations.map((e) => e.cell),
    unlocks: findStep(after), // what the solver can do next thanks to the X-Wing
  };
}
