import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, generateTier, tierIndexOf } from '../src/lib/generate.js';
import { ratePuzzle } from '../src/lib/human/rate.js';
import { TECHNIQUES, techniquesWith } from '../src/lib/human/index.js';
import { countSolutions } from '../src/lib/solver.js';

const mulberry = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const NYT = JSON.parse(readFileSync(new URL('../src/data/nyt-daily.json', import.meta.url), 'utf8'));

test('tiers cover every technique exactly once', () => {
  const ids = TIERS.flatMap((t) => t.ids);
  assert.equal(new Set(ids).size, ids.length, 'a technique is in two tiers');
  assert.deepEqual([...ids].sort(), TECHNIQUES.map((t) => t.id).sort());
});

test('ratePuzzle: counts, hardest and rating are consistent', () => {
  const r = ratePuzzle(NYT[0].puzzle);
  assert.ok(r.solved);
  assert.equal(r.steps, Object.values(r.counts).reduce((a, b) => a + b, 0));
  const hardest = TECHNIQUES.find((t) => t.id === r.hardest);
  assert.equal(r.rating, hardest.rating);
  assert.ok(Object.keys(r.counts).every((id) => TECHNIQUES.find((t) => t.id === id).rating <= r.rating));
});

test('ratePuzzle: unsolved when techniques are restricted', () => {
  const r = ratePuzzle(NYT[0].puzzle, { techniques: techniquesWith(['naked-single']) });
  assert.equal(r.solved, false);
  assert.equal(r.rating, null);
});

test('ratePuzzle: contradictory givens are invalid, not rated', () => {
  const r = ratePuzzle('55' + '0'.repeat(79));
  assert.equal(r.solved, false);
  assert.equal(r.rating, null);
});

for (const tier of TIERS) {
  test(`generateTier(${tier.id}): unique, in tier, and uses only its techniques`, () => {
    const rng = mulberry(11);
    for (let i = 0; i < 4; i++) {
      const g = generateTier(tier, { rng });
      assert.ok(g.exact, `${tier.id} fell back after ${g.attempts} attempts`);
      assert.equal(countSolutions(Array.from(g.puzzle, Number), 2), 1);
      Array.from(g.puzzle).forEach((ch, k) => ch !== '0' && assert.equal(ch, g.solution[k]));
      assert.equal(TIERS[tierIndexOf(ratePuzzle(g.puzzle))].id, tier.id);
      // Solvable with this tier's techniques plus everything easier, and not with the easier tiers alone.
      const upTo = TIERS.slice(0, TIERS.indexOf(tier) + 1).flatMap((t) => t.ids);
      assert.ok(ratePuzzle(g.puzzle, { techniques: techniquesWith(upTo) }).solved);
      if (TIERS.indexOf(tier) > 0) {
        const below = TIERS.slice(0, TIERS.indexOf(tier)).flatMap((t) => t.ids);
        assert.equal(ratePuzzle(g.puzzle, { techniques: techniquesWith(below) }).solved, false);
      }
    }
  });
}

test('generateTier is deterministic for a seed', () => {
  const a = generateTier('hard', { rng: mulberry(5) });
  const b = generateTier('hard', { rng: mulberry(5) });
  assert.deepEqual(a, b);
});

test('generateTier accepts a tier id and rejects unknown ones', () => {
  assert.equal(generateTier('easy', { rng: mulberry(1) }).tier, 'easy');
  assert.throws(() => generateTier('nightmare'), /unknown tier/);
});

test('generateTier gives the nearest tier rather than looping when it cannot hit the target', () => {
  const g = generateTier('brutal', { rng: mulberry(2), maxAttempts: 1 });
  assert.ok(g.attempts <= 1);
  assert.ok(g.exact || g.tier !== 'brutal');
});

test('NYT Hard puzzles rate as Hard or easier', () => {
  const tiers = NYT.slice(0, 200).map((p) => tierIndexOf(ratePuzzle(p.puzzle)));
  assert.ok(tiers.every((t) => t >= 0 && t <= TIERS.findIndex((x) => x.id === 'hard')));
});
