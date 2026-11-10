// Human-logic solver. Techniques are tried easiest-first; the first one that
// finds something produces the next step. Every step carries an explanation.
//
//   const state = createState(puzzleString);
//   const step  = findStep(state);            // next easiest move, or null
//   const next  = applyStep(state, step);
//   const run   = solveLogically(puzzleString); // whole solve, step by step
import { createState, applyStep, isSolved, isContradiction } from './state.js';
import { fullHouse, lastDigit, hiddenSingleBox, hiddenSingleLine, nakedSingle } from './singles.js';
import { pointing, claiming } from './intersections.js';
import { nakedSubset, hiddenSubset } from './subsets.js';
import { fish } from './fish.js';
import { xyWing, xyzWing } from './wings.js';
import { turbot } from './patterns.js';

export { createState, applyStep, isSolved, isContradiction };

/**
 * Registry, easiest first. `rating` is x10 Sudoku Explainer style (the ratings
 * follow kyoyama-kazusa/Sudoku). Ties keep the order listed here.
 */
export const TECHNIQUES = [
  { id: 'full-house', name: 'Full House', rating: 10, find: fullHouse },
  { id: 'last-digit', name: 'Last Digit', rating: 11, find: lastDigit },
  { id: 'hidden-single-box', name: 'Hidden Single (box)', rating: 12, find: hiddenSingleBox },
  { id: 'hidden-single-line', name: 'Hidden Single (row/column)', rating: 15, find: hiddenSingleLine },
  { id: 'naked-single', name: 'Naked Single', rating: 23, find: nakedSingle },
  { id: 'pointing', name: 'Pointing Pair/Triple', rating: 26, find: pointing },
  { id: 'claiming', name: 'Claiming Pair/Triple', rating: 28, find: claiming },
  { id: 'naked-pair', name: 'Naked Pair', rating: 30, find: (s) => nakedSubset(s, 2) },
  { id: 'x-wing', name: 'X-Wing', rating: 32, find: (s) => fish(s, 2) },
  { id: 'hidden-pair', name: 'Hidden Pair', rating: 34, find: (s) => hiddenSubset(s, 2) },
  { id: 'naked-triple', name: 'Naked Triple', rating: 36, find: (s) => nakedSubset(s, 3) },
  { id: 'swordfish', name: 'Swordfish', rating: 38, find: (s) => fish(s, 3) },
  { id: 'hidden-triple', name: 'Hidden Triple', rating: 40, find: (s) => hiddenSubset(s, 3) },
  { id: 'skyscraper', name: 'Skyscraper', rating: 40, find: (s) => turbot(s, 'skyscraper') },
  { id: 'two-string-kite', name: 'Two-String Kite', rating: 41, find: (s) => turbot(s, 'two-string-kite') },
  { id: 'xy-wing', name: 'XY-Wing', rating: 42, find: xyWing },
  { id: 'turbot-fish', name: 'Turbot Fish', rating: 42, find: (s) => turbot(s, 'turbot-fish') },
  { id: 'xyz-wing', name: 'XYZ-Wing', rating: 44, find: xyzWing },
  { id: 'naked-quad', name: 'Naked Quad', rating: 50, find: (s) => nakedSubset(s, 4) },
  { id: 'jellyfish', name: 'Jellyfish', rating: 52, find: (s) => fish(s, 4) },
  { id: 'hidden-quad', name: 'Hidden Quad', rating: 54, find: (s) => hiddenSubset(s, 4) },
];

/** Subset of TECHNIQUES by id, keeping registry order. */
export const techniquesWith = (ids) => TECHNIQUES.filter((t) => ids.includes(t.id));

/** The next easiest step available from `state`, or null if the enabled techniques are stuck. */
export function findStep(state, { techniques = TECHNIQUES } = {}) {
  for (const t of techniques) {
    const step = t.find(state);
    if (step) return step;
  }
  return null;
}

/**
 * Solve with human techniques only.
 * Returns { solved, invalid, steps, state, hardest }:
 *   steps    every step taken, in order
 *   state    the final state (the stuck position if not solved)
 *   hardest  the highest-rated step used (the puzzle's difficulty), or null
 * `onStep(step, stateBefore)` runs before each step is applied (used for verification).
 */
export function solveLogically(grid, { techniques = TECHNIQUES, onStep = null } = {}) {
  let state = typeof grid === 'object' && grid.vals ? grid : createState(grid);
  if (!state) return { solved: false, invalid: true, steps: [], state: null, hardest: null };
  const steps = [];
  let hardest = null;
  while (!isSolved(state)) {
    const step = findStep(state, { techniques });
    if (!step) break;
    if (onStep) onStep(step, state);
    state = applyStep(state, step);
    steps.push(step);
    if (!hardest || step.rating > hardest.rating) hardest = step;
    if (isContradiction(state)) return { solved: false, invalid: true, steps, state, hardest };
  }
  return { solved: isSolved(state), invalid: false, steps, state, hardest };
}
