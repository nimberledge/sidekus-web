// Fetches today's NYT Hard sudoku and merges it into src/data/nyt-daily.json.
//
//   node scripts/scrape-nyt.mjs
//
// Idempotent: if the puzzle is already in the file, nothing changes. Exits
// non-zero on any failure so the scheduled GitHub Action goes red instead of
// silently skipping a day.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractGameData, toEntry } from './nyt-parse.mjs';

const URL = 'https://www.nytimes.com/puzzles/sudoku/hard';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'nyt-daily.json');

const res = await fetch(URL, {
  headers: { 'user-agent': 'Mozilla/5.0 (compatible; sidekus-personal-scraper)', accept: 'text/html' },
});
if (!res.ok) throw new Error(`NYT responded ${res.status} ${res.statusText}`);

const entry = toEntry(extractGameData(await res.text()).hard);
const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : [];

if (existing.some((p) => p.id === entry.id)) {
  console.log(`${entry.id} already present, nothing to do`);
} else {
  const merged = [entry, ...existing].sort((a, b) => (a.id < b.id ? 1 : -1)); // newest first
  writeFileSync(OUT, `${JSON.stringify(merged, null, 1)}\n`);
  console.log(`added ${entry.id} (${entry.name}); ${merged.length} total`);
}
