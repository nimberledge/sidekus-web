// Picks a practice position for each Learn lesson: a real puzzle (not the one the lesson walks
// through) where the lesson's technique is the human solver's next move.
//
//   node scripts/find-exercises.mjs [extra-puzzles.txt]
//
// Sources: the NYT archive, the solver-coverage fixture, and optionally a text file with one
// 81-char puzzle per line. Prints the puzzle string to paste into src/learn/exercises.js.
// Preferences: for singles, no eliminations before the position (so the candidates are just
// what row/column/box allow); for the rest, exactly one instance of the pattern, and few eliminations.
import { readFileSync } from 'node:fs';
import { applyStep, createState, findStep } from '../src/lib/human/index.js';
import { EXERCISES } from '../src/learn/exercises.js';
import { instancesAt } from '../src/learn/practice.js';

const root = new URL('..', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root)));
const extra = process.argv[2] ? readFileSync(process.argv[2], 'utf8').split(/\s+/).filter((l) => /^[0-9.]{81}$/.test(l)) : [];
const pool = [
  ...read('src/data/nyt-daily.json').map((p) => p.puzzle),
  ...read('tests/fixtures/human-coverage.json').puzzles,
  ...extra.map((l) => l.replace(/\./g, '0')),
];
const lessonFiles = ['singles', 'locked', 'subsets', 'fish', 'chains', 'xwing'].map((f) => new URL(`src/learn/${f}.js`, root));
const lessonPuzzles = new Set(lessonFiles.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/'([0-9]{81})'/g)].map((m) => m[1])));

for (const [slug, ex] of Object.entries(EXERCISES)) {
  let best = null;
  for (const puzzle of new Set(pool)) {
    if (lessonPuzzles.has(puzzle)) continue;
    let state = createState(puzzle);
    let clean = true; // no eliminations so far
    for (let guard = 0; state && guard < 400; guard++) {
      const step = findStep(state);
      if (!step) break;
      if (step.id === ex.technique) {
        const n = instancesAt(state, ex.technique).length;
        const elims = step.eliminations.length;
        const score = ex.place ? (clean ? 0 : 100) + guard / 100 : (n === 1 ? 0 : 50 * n) + elims * 2 + guard / 100;
        if (!best || score < best.score) best = { score, puzzle, n, elims, clean, moves: guard };
        break;
      }
      if (step.eliminations.length) clean = false;
      state = applyStep(state, step);
    }
  }
  console.log(slug.padEnd(20), best ? `${best.puzzle}  instances=${best.n} elims=${best.elims} clean=${best.clean} after=${best.moves}` : 'NONE');
}
