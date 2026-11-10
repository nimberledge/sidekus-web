import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HINT_HOUSE, HINT_MESSAGES, HINT_PRIMARY, HINT_TARGET, advanceHint, computeHint, hintOverlay,
} from '../src/lib/hint.js';
import { PEERS } from '../src/lib/puzzle.js';
import { solve } from '../src/lib/solver.js';

const NYT = JSON.parse(readFileSync(new URL('../src/data/nyt-daily.json', import.meta.url), 'utf8'));
const digits = (puzzle) => Array.from(puzzle, Number);
const count = (overlay, code) => overlay.reduce((n, v) => n + (v === code ? 1 : 0), 0);

test('a fresh puzzle gets a hint that agrees with the true solution', () => {
  for (const { puzzle } of NYT.slice(0, 60)) {
    const vals = digits(puzzle);
    const solution = solve(vals);
    const hint = computeHint(vals);
    assert.equal(hint.ok, true, `no hint for ${puzzle}`);
    assert.equal(hint.n, 0);
    for (const { cell, digit } of hint.step.placements) assert.equal(solution[cell], digit);
    for (const { cell, digit } of hint.step.eliminations) assert.notEqual(solution[cell], digit);
  }
});

test('level 1 points at the pattern without revealing where marks go; level 2 adds those', () => {
  // Find an elimination step so there is something to reveal.
  let step = null;
  for (const { puzzle } of NYT) {
    let h = computeHint(digits(puzzle));
    for (let i = 0; i < 30 && h.ok && !step; i++) {
      if (h.step.eliminations.length) step = h.step;
      else h = advanceHint(h);
    }
    if (step) break;
  }
  assert.ok(step, 'expected an elimination step somewhere in the archive');

  const one = hintOverlay(step, 1);
  const two = hintOverlay(step, 2);
  assert.equal(count(one, HINT_PRIMARY), new Set(step.cells).size);
  assert.equal(count(one, HINT_TARGET), 0, 'level 1 does not show the target cells');
  assert.ok(count(two, HINT_TARGET) > 0, 'level 2 does');
  // The pattern's own cells are never overwritten by a target or house wash.
  for (const c of step.cells) {
    assert.equal(one[c], HINT_PRIMARY);
    assert.equal(two[c], HINT_PRIMARY);
  }
  // Every elimination cell is marked at level 2 (as a target, or as part of the pattern).
  for (const { cell } of step.eliminations) assert.ok(two[cell] === HINT_TARGET || two[cell] === HINT_PRIMARY);
});

test('overlay: houses are washed, except for a naked single (it sits in three at once)', () => {
  const fake = (id, houses) => ({ id, houses, cells: [0], eliminations: [], placements: [{ cell: 0, digit: 1 }] });
  const hidden = hintOverlay(fake('hidden-single-box', [18]), 1);
  assert.equal(count(hidden, HINT_HOUSE), 8, 'a box of nine minus the highlighted cell');
  assert.equal(count(hidden, HINT_PRIMARY), 1);
  const naked = hintOverlay(fake('naked-single', [0, 9, 18]), 1);
  assert.equal(count(naked, HINT_HOUSE), 0);
  assert.equal(count(naked, HINT_PRIMARY), 1);
});

test('advanceHint walks the chain: each step is sound and the board state moves on', () => {
  const vals = digits(NYT[0].puzzle);
  const solution = solve(vals);
  let hint = computeHint(vals);
  let reachedPlacement = false;
  for (let i = 0; i < 80 && hint.ok; i++) {
    assert.equal(hint.n, i);
    for (const { cell, digit } of hint.step.placements) {
      assert.equal(solution[cell], digit);
      reachedPlacement = true;
    }
    for (const { cell, digit } of hint.step.eliminations) assert.notEqual(solution[cell], digit);
    const next = advanceHint(hint);
    if (!next.ok) {
      assert.ok(['end', 'stuck'].includes(next.reason));
      break;
    }
    assert.notDeepEqual(next.state.cands, hint.state.cands, 'the virtual board changed');
    hint = next;
  }
  assert.ok(reachedPlacement, 'walking the chain reaches a placement');
});

test('hints refuse sensibly on bad boards', () => {
  const vals = digits(NYT[0].puzzle);
  const solution = solve(vals);
  const empty = vals.findIndex((v) => !v);

  // repeated digit in a row
  const clash = vals.slice();
  clash[empty] = vals.find((v, i) => v && PEERS[empty].includes(i));
  assert.deepEqual(computeHint(clash), { ok: false, reason: 'conflict' });

  // a wrong digit that doesn't clash with anything visible
  const wrong = vals.slice();
  for (let d = 1; d <= 9; d++) {
    if (d !== solution[empty] && !PEERS[empty].some((p) => vals[p] === d)) {
      wrong[empty] = d;
      break;
    }
  }
  assert.notEqual(wrong[empty], 0, 'test setup: found a quietly wrong digit');
  assert.equal(computeHint(wrong).reason, 'wrong');

  // already solved
  assert.deepEqual(computeHint(solution), { ok: false, reason: 'solved' });

  // every reason has a message
  for (const reason of ['conflict', 'wrong', 'stuck', 'solved', 'end']) assert.ok(HINT_MESSAGES[reason]);
});

test('after filling in a hinted digit, the next hint is still valid', () => {
  const vals = digits(NYT[0].puzzle);
  const solution = solve(vals);
  const a = computeHint(vals);
  // Fill in the hinted placement (if it is one); the board stays solvable, so hints keep working.
  const place = a.step.placements[0];
  const moved = vals.slice();
  if (place) moved[place.cell] = solution[place.cell];
  const b = computeHint(moved);
  assert.ok(b.ok || b.reason === 'solved');
});
