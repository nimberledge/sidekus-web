// Which lessons have been finished (the last page's Place / Remove button pressed). Stored as { slug: timestamp }.
import { load, save } from '../lib/storage.js';
import { LESSONS } from './lessons.js';

const KEY = 'learned';

/** Set of lesson slugs that are done (unknown slugs from older builds are ignored). */
export function loadDone() {
  const saved = load(KEY, {});
  return new Set(LESSONS.map((l) => l.slug).filter((s) => saved && typeof saved === 'object' && saved[s]));
}

export function markDone(slug) {
  const saved = load(KEY, {});
  if (saved?.[slug]) return;
  save(KEY, { ...(saved && typeof saved === 'object' ? saved : {}), [slug]: Date.now() });
}
