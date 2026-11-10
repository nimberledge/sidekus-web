// Hints: ask the human-logic solver for the next easiest step on the player's
// current board and describe where to look. Pure, so it's testable without React.
//
// Pencil marks are ignored: candidates come from the placed digits only. So a
// hint that is an elimination (not a placement) can't be "completed" on the board;
// `advanceHint` lets the player move on to the step after it instead.
import { applyStep, createState, findStep, isSolved } from './human/index.js';
import { UNITS, findConflicts } from './puzzle.js';
import { countSolutions } from './solver.js';

export const HINT_MESSAGES = {
  conflict: 'Some digits repeat in a row, column or box. Fix those first.',
  wrong: "This board can't be completed: a digit is wrong somewhere.",
  stuck: "No hint from here: it needs a technique I don't know yet.",
  solved: 'Already solved!',
  end: "That's as far as I can see from here.",
};

const fail = (reason) => ({ ok: false, reason });

function found(state, n) {
  const step = findStep(state);
  return step ? { ok: true, state, step, n } : fail('stuck');
}

/**
 * Hint for a board of 81 digits (0 = empty).
 * Returns { ok: true, state, step, n } or { ok: false, reason } (a key of HINT_MESSAGES).
 */
export function computeHint(vals) {
  if (findConflicts(vals).some(Boolean)) return fail('conflict');
  const state = createState(vals);
  if (!state) return fail('wrong'); // some cell has no digit left
  if (isSolved(state)) return fail('solved');
  // Steps are only sound on a correct board; on a wrong one they would mislead.
  if (countSolutions(Array.from(vals), 1) === 0) return fail('wrong');
  return found(state, 0);
}

/** The step after `hint`'s, assuming the player has done it. `n` counts how many steps ahead of the board we are. */
export function advanceHint(hint) {
  const state = applyStep(hint.state, hint.step);
  if (isSolved(state)) return fail('end');
  return found(state, hint.n + 1);
}

// Overlay codes for the board.
export const HINT_HOUSE = 1; // a house the pattern lives in (faint wash)
export const HINT_TARGET = 2; // a cell the step removes a mark from (level 2 only)
export const HINT_PRIMARY = 3; // a cell the pattern is made of / the answer cell

/**
 * Per-cell overlay (Uint8Array of 81) for a step.
 *   level 1: the pattern's cells, plus the houses involved. No names, no answer.
 *   level 2: also the cells where marks can be removed.
 */
export function hintOverlay(step, level) {
  const out = new Uint8Array(81);
  // A naked single sits in three houses at once; washing all of them just paints the cross, so skip it.
  if (step.id !== 'naked-single') for (const u of step.houses) for (const c of UNITS[u]) out[c] = HINT_HOUSE;
  if (level >= 2) for (const { cell } of step.eliminations) out[cell] = HINT_TARGET;
  for (const c of step.cells) out[c] = HINT_PRIMARY;
  return out;
}
