// One-off import of archived `nyt-hard-YYYY-MM-DD.sdk` files into src/data/nyt-daily.json.
//
//   node scripts/backfill-nyt.mjs <folder-of-sdk-files>
//
// Every puzzle is validated (81 cells, exactly one solution). Existing entries
// win over incoming ones, so re-running is safe and never rewrites history.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { entryFromSdk } from './nyt-parse.mjs';

const src = process.argv[2];
if (!src) {
  console.error('usage: node scripts/backfill-nyt.mjs <folder-of-sdk-files>');
  process.exit(2);
}
const dir = resolve(src);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'nyt-daily.json');

const byId = new Map((existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : []).map((p) => [p.id, p]));
const before = byId.size;
const rejected = [];
const conflicts = [];
const seenPuzzles = new Set([...byId.values()].map((p) => p.puzzle));
let repeats = 0;
let seen = 0;

for (const file of readdirSync(dir).sort()) {
  let entry;
  try {
    entry = entryFromSdk(file, readFileSync(join(dir, file), 'utf8'));
  } catch (e) {
    rejected.push(`${file}: ${e.message}`);
    continue;
  }
  if (!entry) continue; // not a puzzle file
  seen++;
  const have = byId.get(entry.id);
  if (have) {
    if (have.puzzle !== entry.puzzle) conflicts.push(entry.id); // same date, different puzzle: dates may be misaligned
    continue;
  }
  // Keep every dated entry. NYT re-serves puzzles (Tuesday repeats Monday almost every week, and old
  // ones come back months later), and dropping a repeat would delete that day's puzzle from the library.
  if (seenPuzzles.has(entry.puzzle)) repeats++;
  byId.set(entry.id, entry);
  seenPuzzles.add(entry.puzzle);
}

const merged = [...byId.values()].sort((a, b) => (a.id < b.id ? 1 : -1)); // newest first
writeFileSync(OUT, `${JSON.stringify(merged, null, 1)}\n`);
console.log(
  `scanned ${seen} puzzle files, added ${merged.length - before} (${repeats} re-run an earlier puzzle), ` +
    `total ${merged.length}, rejected ${rejected.length}`,
);
for (const r of rejected) console.log('  rejected', r);
if (conflicts.length) console.log(`WARNING: ${conflicts.length} dates already had a DIFFERENT puzzle (kept the existing one):`, conflicts.join(', '));
