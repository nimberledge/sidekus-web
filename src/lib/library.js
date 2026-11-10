import starter from '../data/starter.json';
import daily from '../data/nyt-daily.json';
import { mergeNyt } from './nytsync.js';

// Two NYT sources, merged by id:
//  - nyt-daily.json: committed, appended to by the scheduled GitHub Action.
//  - nyt.json: optional local back-catalogue (gitignored). Vite resolves a glob
//    to {} when the file doesn't exist, so the app works with or without it.
const archiveModules = import.meta.glob('../data/nyt.json', { eager: true, import: 'default' });
const archive = Object.values(archiveModules)[0] ?? [];

export const STARTER = starter;

/**
 * The NYT puzzles baked into this build, newest first. The running app layers whatever it last
 * synced from the network on top of this (see useNytLibrary in hooks.js).
 */
export const NYT_BUNDLED = mergeNyt(archive, daily);

/** What a fresh install opens with: the latest NYT puzzle, else the first starter. */
export const DEFAULT_PUZZLE = NYT_BUNDLED[0] ?? STARTER[0];

export const DIFFICULTIES = [
  { label: 'Easy', clues: 38 },
  { label: 'Medium', clues: 32 },
  { label: 'Hard', clues: 27 },
  { label: 'Brutal', clues: 23 },
];
