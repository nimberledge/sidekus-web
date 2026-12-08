// Runtime sync of the NYT library. Pure functions only (no JSON/Vite imports) so Node can test them.
//
// The bundled library only changes when the PWA's service worker installs a new build, which an
// iOS home-screen app does late and unreliably. Every deploy also publishes src/data/nyt-daily.json
// as a plain file next to the app (vite.config.js), and the service worker never precaches it, so
// fetching it always gets the latest deployed list. (The repo is private, so not raw.githubusercontent.)

export const REMOTE_URL = 'nyt-daily.json'; // relative to the page, so it follows wherever the app is hosted

const ID = /^nyt-hard-\d{4}-\d{2}-\d{2}$/;
const CELLS = /^[0-9]{81}$/;

/** Shape check for one library entry. Anything off the network is untrusted, so drop what doesn't fit. */
export function isEntry(p) {
  return !!p && typeof p.id === 'string' && ID.test(p.id) && typeof p.name === 'string' && typeof p.puzzle === 'string' && CELLS.test(p.puzzle);
}

/** Merge lists by id (later lists win) into one newest-first list. Ids are dated, so string order is date order. */
export function mergeNyt(...lists) {
  const byId = new Map();
  for (const list of lists) for (const p of list) byId.set(p.id, p);
  return [...byId.values()].sort((a, b) => (a.id < b.id ? 1 : -1));
}

/** The entries in `remote` that `base` lacks or holds a different puzzle for - all that's worth caching. */
export function extrasOver(base, remote) {
  const have = new Map(base.map((p) => [p.id, p.puzzle]));
  return remote.filter((p) => have.get(p.id) !== p.puzzle);
}

/** Fetches and validates the remote daily list. Throws on any network, HTTP or format problem. */
export async function fetchRemoteNyt({ fetchFn = fetch, url = REMOTE_URL, now = Date.now } = {}) {
  // no-store plus a throwaway query string, so neither the browser nor a CDN hands back yesterday's copy.
  const res = await fetchFn(`${url}?t=${now()}`, { cache: 'no-store', signal: AbortSignal.timeout?.(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('unexpected response');
  const entries = data.filter(isEntry);
  if (!entries.length) throw new Error('no puzzles in response');
  return entries;
}

let nyFormat = null; // building a time-zone formatter is slow (tens of ms on a phone), so build it once
/** Today's date in New York (NYT's own calendar), as YYYY-MM-DD. */
export const nytToday = (now = Date.now()) =>
  (nyFormat ??= new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' })).format(now);

/**
 * True when the library already holds NYT's puzzle for today (New York time) or a later one, so
 * running the scraper can't find anything new. NYT posts a day's puzzle the evening before, so
 * after that this stays true until New York's midnight passes.
 */
export function hasTodaysPuzzle(nyt, now = Date.now()) {
  const newest = nyt[0]?.id.slice('nyt-hard-'.length);
  return !!newest && newest >= nytToday(now);
}

/** Asks the server to run the scraper now (api/sync-nyt.js). Returns the line to show the player. */
export async function requestScrape({ fetchFn = fetch } = {}) {
  try {
    const res = await fetchFn('api/sync-nyt', { method: 'POST', signal: AbortSignal.timeout?.(20000) });
    const { status } = await res.json();
    if (res.ok && status === 'started') return 'NYT sync started. Check back in a minute or two, then press Sync library.';
    if (res.ok && status === 'recent') return 'A sync ran in the last few minutes. Check back shortly, then press Sync library.';
  } catch {
    // offline, no server function (local dev), or a reply that isn't JSON
  }
  return "Couldn't start the NYT sync. Try again later.";
}
