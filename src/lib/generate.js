// Difficulty-aware generation. A puzzle's tier is the hardest technique family the human solver
// needs to finish it, so "Hard" means something about how it plays, not just how many clues it has.
// Strategy: make a unique puzzle (solver.generate), rate it, keep it only if it lands in the
// requested tier. Cheap (about 1 ms per candidate), so rejection sampling is fine on a phone.
import { generate } from './solver.js';
import { ratePuzzle } from './human/rate.js';

/**
 * Easiest first. `clues` is the clue-removal target handed to the underlying generator (it stops
 * at about 27 whatever you ask, so the harder tiers just use a low target). `ids` are the
 * techniques that define the tier; a puzzle belongs to the highest tier of any technique it uses.
 */
export const TIERS = [
  {
    id: 'easy',
    label: 'Easy',
    clues: 34,
    blurb: 'Singles only',
    ids: ['full-house', 'last-digit', 'hidden-single-box', 'hidden-single-line', 'naked-single'],
  },
  { id: 'medium', label: 'Medium', clues: 30, blurb: 'Pointing & claiming', ids: ['pointing', 'claiming'] },
  {
    id: 'hard',
    label: 'Hard',
    clues: 26,
    blurb: 'Pairs, triples, X-Wing',
    ids: ['naked-pair', 'hidden-pair', 'naked-triple', 'hidden-triple', 'x-wing', 'swordfish'],
  },
  {
    id: 'brutal',
    label: 'Brutal',
    clues: 26,
    blurb: 'Wings, skyscrapers, quads',
    ids: ['skyscraper', 'two-string-kite', 'turbot-fish', 'xy-wing', 'xyz-wing', 'naked-quad', 'hidden-quad', 'jellyfish'],
  },
];

const TIER_INDEX = new Map(TIERS.flatMap((t, i) => t.ids.map((id) => [id, i])));

export const tierById = (id) => TIERS.find((t) => t.id === id) ?? null;

/**
 * Index into TIERS for a `ratePuzzle` result, or -1 if the solver can't finish it (harder than
 * anything it knows, or invalid).
 */
export function tierIndexOf(rated) {
  if (!rated.solved) return -1;
  let top = 0;
  for (const id of Object.keys(rated.counts)) top = Math.max(top, TIER_INDEX.get(id) ?? 0);
  return top;
}

/**
 * A unique puzzle in the requested tier (`tier` is a TIERS entry or id).
 * Returns { puzzle, solution, tier, exact, attempts }. If `maxAttempts` candidates all miss, the
 * nearest tier seen is returned with `exact: false` rather than spinning forever.
 * Seedable via `rng`; the same rng sequence gives the same puzzle.
 */
export function generateTier(tier, { rng = Math.random, maxAttempts = 600 } = {}) {
  const target = typeof tier === 'string' ? tierById(tier) : tier;
  if (!target) throw new Error(`unknown tier: ${tier}`);
  const want = TIERS.indexOf(target);
  let best = null;
  let bestGap = Infinity;
  for (let attempts = 1; attempts <= maxAttempts; attempts++) {
    const { puzzle, solution } = generate({ clues: target.clues, rng });
    const got = tierIndexOf(ratePuzzle(puzzle));
    if (got === want) return { puzzle, solution, tier: target.id, exact: true, attempts };
    if (got >= 0 && Math.abs(got - want) < bestGap) {
      bestGap = Math.abs(got - want);
      best = { puzzle, solution, tier: TIERS[got].id, exact: false, attempts };
    }
  }
  return best ?? { ...generate({ clues: target.clues, rng }), tier: null, exact: false, attempts: maxAttempts };
}
