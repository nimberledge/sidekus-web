// The "Your turn" exercises: every lesson has one, on a fresh position, and the move checks hold up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/learn/lessons.js';
import { EXERCISES } from '../src/learn/exercises.js';
import { BUILDERS } from '../src/learn/build.js';
import { completedInstance, judgePlacement, practicePosition, strikesSolution } from '../src/learn/practice.js';
import { countSolutions } from '../src/lib/solver.js';
import { bit } from '../src/lib/human/state.js';

const POS = Object.fromEntries(LESSONS.map((l) => [l.slug, practicePosition(EXERCISES[l.slug])]));

test('every lesson has an exercise on a unique puzzle different from the lesson', () => {
  for (const { slug } of LESSONS) {
    const ex = EXERCISES[slug];
    assert.ok(ex, slug);
    assert.equal(countSolutions(Array.from(ex.puzzle, Number), 2), 1, slug);
    assert.notEqual(ex.puzzle, BUILDERS[slug]().puzzle, slug);
    assert.equal(POS[slug].step.id, ex.technique, slug);
  }
});

test('the solver step is accepted; a wrong digit and a correct digit found another way are told apart', () => {
  for (const [slug, pos] of Object.entries(POS).filter(([, p]) => p.place)) {
    const [{ cell, digit }] = pos.step.placements;
    assert.equal(judgePlacement(pos, cell, digit), 'done', slug);
    const wrong = pos.solution[cell] === 9 ? 1 : pos.solution[cell] + 1;
    assert.equal(judgePlacement(pos, cell, wrong), 'wrong', slug);
  }
  // Naked single position: no hidden single in a box exists there, so any other correct digit is 'other'.
  const ns = POS['naked-single'];
  const other = ns.state.vals.findIndex((v, c) => !v && judgePlacement(ns, c, ns.solution[c]) === 'other');
  assert.ok(other >= 0);
});

test('striking every elimination of the step completes it; striking a solution digit is caught', () => {
  for (const [slug, pos] of Object.entries(POS).filter(([, p]) => !p.place)) {
    assert.ok(pos.instances.length >= 1, slug);
    const struck = new Array(81).fill(0);
    assert.equal(completedInstance(pos, struck), null, slug);
    for (const { cell, digit } of pos.step.eliminations) {
      assert.equal(strikesSolution(pos, cell, digit), false, `${slug}: eliminations are never the answer`);
      struck[cell] |= bit(digit);
    }
    assert.equal(completedInstance(pos, struck), pos.instances[0], slug);
    const c = pos.state.vals.findIndex((v) => !v);
    assert.equal(strikesSolution(pos, c, pos.solution[c]), true);
  }
});
