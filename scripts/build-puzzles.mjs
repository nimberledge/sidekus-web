// Builds the puzzle libraries from the original sidekus data folder.
//
//   node scripts/build-puzzles.mjs [path/to/sidekus/data]
//
// Writes:
//   src/data/starter.json  non-NYT puzzles (committed, shipped with the app)
//   src/data/nyt.json      NYT Hard archive (GITIGNORED - see .gitignore)
//
// Every puzzle is validated: 81 cells and exactly one solution.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePuzzle } from '../src/lib/puzzle.js';
import { countSolutions } from '../src/lib/solver.js';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(process.argv[2] ?? join(here, '..', '..', 'sidekus', 'data'));
const outDir = join(here, '..', 'src', 'data');
mkdirSync(outDir, { recursive: true });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const starter = [];
const nyt = [];
const skipped = [];

for (const file of readdirSync(dataDir).sort()) {
  if (!/\.(txt|sdk)$/.test(file)) continue;
  const puzzle = parsePuzzle(readFileSync(join(dataDir, file), 'utf8'));
  if (!puzzle) {
    skipped.push(`${file}: not 81 cells`);
    continue;
  }
  const n = countSolutions(Array.from(puzzle, Number), 2);
  if (n !== 1) {
    skipped.push(`${file}: ${n === 0 ? 'no solution' : 'multiple solutions'}`);
    continue;
  }
  const id = file.replace(/\.(txt|sdk)$/, '');
  const m = /^nyt-hard-(\d{4})-(\d{2})-(\d{2})$/.exec(id);
  if (m) nyt.push({ id, name: `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`, puzzle });
  else starter.push({ id, name: id.replace(/^med(\d+)$/, 'Medium $1').replace(/^example(\d+)$/, 'Example $1'), puzzle });
}

nyt.sort((a, b) => (a.id < b.id ? 1 : -1)); // newest first
writeFileSync(join(outDir, 'starter.json'), JSON.stringify(starter, null, 1));
if (nyt.length) writeFileSync(join(outDir, 'nyt.json'), JSON.stringify(nyt));

console.log(`starter: ${starter.length}   nyt: ${nyt.length}   skipped: ${skipped.length}`);
for (const s of skipped) console.log('  skipped', s);
