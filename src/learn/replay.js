// Lessons are derived from real positions: replay a puzzle with the human solver
// until the technique being taught first comes up.
import { applyStep, createState, findStep } from '../lib/human/index.js';

/** Replay `puzzle` until the next step is `id`. Returns the state just before it, and the step. */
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
