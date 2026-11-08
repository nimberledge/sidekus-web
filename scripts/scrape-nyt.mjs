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
// Say what NYT served, so a "nothing to do" run in the Actions log can be told apart from a stale page.
console.log(`NYT served ${entry.id} (HTTP ${res.status}) at ${new Date().toISOString()}`);
const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : [];

const have = existing.find((p) => p.id === entry.id);
if (have?.puzzle === entry.puzzle) {
  console.log(`${entry.id} already present, nothing to do`);
} else {
  // NYT's own print_date is authoritative, so if a backfilled entry for this date held a different
  // puzzle (the archive's dates were scrape dates, not print dates), replace it.
  if (have) console.log(`replacing ${entry.id}: the stored puzzle differed from NYT's`);
  const merged = [entry, ...existing.filter((p) => p.id !== entry.id)].sort((a, b) => (a.id < b.id ? 1 : -1));
  writeFileSync(OUT, `${JSON.stringify(merged, null, 1)}\n`);
  console.log(`${have ? 'updated' : 'added'} ${entry.id} (${entry.name}); ${merged.length} total`);
}
