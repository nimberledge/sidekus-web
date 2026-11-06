import starter from '../data/starter.json';
import daily from '../data/nyt-daily.json';

// Two NYT sources, merged by id:
//  - nyt-daily.json: committed, appended to by the scheduled GitHub Action.
//  - nyt.json: optional local back-catalogue (gitignored). Vite resolves a glob
//    to {} when the file doesn't exist, so the app works with or without it.
const archiveModules = import.meta.glob('../data/nyt.json', { eager: true, import: 'default' });
const archive = Object.values(archiveModules)[0] ?? [];

export const STARTER = starter;

const byId = new Map();
for (const p of [...archive, ...daily]) byId.set(p.id, p);
// Ids are `nyt-hard-YYYY-MM-DD`, so a plain string sort is a date sort. Newest first.
export const NYT = [...byId.values()].sort((a, b) => (a.id < b.id ? 1 : -1));

/** What a fresh install opens with: the latest NYT puzzle, else the first starter. */
export const DEFAULT_PUZZLE = NYT[0] ?? STARTER[0];

export const DIFFICULTIES = [
  { label: 'Easy', clues: 38 },
  { label: 'Medium', clues: 32 },
  { label: 'Hard', clues: 27 },
  { label: 'Brutal', clues: 23 },
];
