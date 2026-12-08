import test from 'node:test';
import assert from 'node:assert/strict';
import { extrasOver, fetchRemoteNyt, hasTodaysPuzzle, isEntry, mergeNyt, nytToday } from '../src/lib/nytsync.js';

const P1 = '0'.repeat(80) + '1';
const P2 = '0'.repeat(80) + '2';
const e = (date, puzzle = P1) => ({ id: `nyt-hard-${date}`, name: date, puzzle });

const respond = (body, ok = true, status = 200) => async () => ({ ok, status, json: async () => body });

test('isEntry accepts a well-formed entry and rejects the rest', () => {
  assert.equal(isEntry(e('2026-11-09')), true);
  assert.equal(isEntry(null), false);
  assert.equal(isEntry({ ...e('2026-11-09'), puzzle: '123' }), false);
  assert.equal(isEntry({ ...e('2026-11-09'), puzzle: 'x'.repeat(81) }), false);
  assert.equal(isEntry({ ...e('2026-11-09'), id: 'whatever' }), false);
  assert.equal(isEntry({ ...e('2026-11-09'), name: 5 }), false);
});

test('mergeNyt sorts newest first and lets later lists win', () => {
  const merged = mergeNyt([e('2026-11-07'), e('2026-11-08')], [e('2026-11-09'), e('2026-11-08', P2)]);
  assert.deepEqual(merged.map((p) => p.id.slice(-5)), ['11-09', '11-08', '11-07']);
  assert.equal(merged[1].puzzle, P2);
});

test('extrasOver keeps only new or changed entries', () => {
  const base = [e('2026-11-07'), e('2026-11-08')];
  const remote = [e('2026-11-09'), e('2026-11-08', P2), e('2026-11-07')];
  assert.deepEqual(extrasOver(base, remote).map((p) => p.id.slice(-5)), ['11-09', '11-08']);
});

test('fetchRemoteNyt returns valid entries and drops malformed ones', async () => {
  const out = await fetchRemoteNyt({ fetchFn: respond([e('2026-11-09'), { id: 'junk' }]) });
  assert.deepEqual(out, [e('2026-11-09')]);
});

test('fetchRemoteNyt busts caches', async () => {
  let seen;
  await fetchRemoteNyt({
    url: 'https://example.test/x.json',
    now: () => 42,
    fetchFn: async (url, opts) => {
      seen = { url, opts };
      return { ok: true, json: async () => [e('2026-11-09')] };
    },
  });
  assert.equal(seen.url, 'https://example.test/x.json?t=42');
  assert.equal(seen.opts.cache, 'no-store');
});

test('fetchRemoteNyt rejects on HTTP errors, bad shapes and empty lists', async () => {
  await assert.rejects(fetchRemoteNyt({ fetchFn: respond(null, false, 503) }), /503/);
  await assert.rejects(fetchRemoteNyt({ fetchFn: respond({ nope: 1 }) }), /unexpected/);
  await assert.rejects(fetchRemoteNyt({ fetchFn: respond([{ id: 'junk' }]) }), /no puzzles/);
});

test('fetchRemoteNyt propagates network failures', async () => {
  await assert.rejects(
    fetchRemoteNyt({
      fetchFn: async () => {
        throw new TypeError('Failed to fetch');
      },
    }),
    /Failed to fetch/,
  );
});

test('nytToday uses New York time', () => {
  // 03:00 UTC on Dec 9 is still Dec 8 in New York.
  assert.equal(nytToday(Date.parse('2026-12-09T03:00:00Z')), '2026-12-08');
  assert.equal(nytToday(Date.parse('2026-12-09T06:00:00Z')), '2026-12-09');
});

test("hasTodaysPuzzle: locked once NY's date (or a later one) is in the library", () => {
  const now = Date.parse('2026-12-08T15:00:00Z'); // Dec 8 in New York
  assert.equal(hasTodaysPuzzle([e('2026-12-08')], now), true);
  assert.equal(hasTodaysPuzzle([e('2026-12-09')], now), true); // tomorrow's posted the evening before
  assert.equal(hasTodaysPuzzle([e('2026-12-07')], now), false);
  assert.equal(hasTodaysPuzzle([], now), false);
});
