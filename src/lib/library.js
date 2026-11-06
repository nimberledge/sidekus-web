import starter from '../data/starter.json';

// The NYT archive is optional and gitignored (it's the user's scraped data, and
// republishing it on a public host is their call). Vite resolves a glob to {}
// when the file doesn't exist, so the app works with or without it.
const nytModules = import.meta.glob('../data/nyt.json', { eager: true, import: 'default' });

export const STARTER = starter;
export const NYT = Object.values(nytModules)[0] ?? [];

export const DIFFICULTIES = [
  { label: 'Easy', clues: 38 },
  { label: 'Medium', clues: 32 },
  { label: 'Hard', clues: 27 },
  { label: 'Brutal', clues: 23 },
];
