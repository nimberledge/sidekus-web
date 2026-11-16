// Difficulty rating: solve with human techniques (easiest-first) and report the hardest one needed.
import { TECHNIQUES, solveLogically } from './index.js';

const RATING_OF = Object.fromEntries(TECHNIQUES.map((t) => [t.id, t.rating]));

/**
 * Rate a puzzle by the hardest technique its easiest-first human solve needs.
 * Returns {
 *   solved   true if the enabled techniques finish the puzzle
 *   invalid  true if the givens are contradictory
 *   rating   highest step rating (x10), or 0 for a solved-by-nothing/empty run; null if unsolved
 *   hardest  id of the technique that set `rating`, or null
 *   steps    number of steps taken
 *   counts   { techniqueId: times used }
 * }
 * `techniques` restricts the set (an unsolved result then means "needs more than these").
 */
export function ratePuzzle(puzzle, { techniques = TECHNIQUES } = {}) {
  const run = solveLogically(puzzle, { techniques });
  const counts = {};
  for (const s of run.steps) counts[s.id] = (counts[s.id] ?? 0) + 1;
  return {
    solved: run.solved,
    invalid: run.invalid,
    rating: run.solved ? (run.hardest?.rating ?? 0) : null,
    hardest: run.hardest?.id ?? null,
    steps: run.steps.length,
    counts,
  };
}

/** Rating of a technique id (x10), or undefined. */
export const ratingOf = (id) => RATING_OF[id];
