import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/sync-nyt.js';
import { SCRAPE_COOLDOWN_MS, cooldownLeft, requestScrape } from '../src/lib/nytsync.js';

async function call({ method = 'POST', token = 'test', lastRun = null } = {}) {
  const realFetch = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push(init.method ?? 'GET');
    return { ok: true, json: async () => ({ workflow_runs: lastRun ? [{ created_at: lastRun }] : [] }) };
  };
  if (token) process.env.GITHUB_DISPATCH_TOKEN = token;
  else delete process.env.GITHUB_DISPATCH_TOKEN;
  const out = { sent };
  const res = { status: (c) => ((out.code = c), res), json: (b) => ((out.body = b), res) };
  try {
    await handler({ method }, res);
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.GITHUB_DISPATCH_TOKEN;
  }
  return out;
}

test('starts the workflow when the last run is old', async () => {
  const out = await call({ lastRun: '2020-01-01T00:00:00Z' });
  assert.equal(out.code, 202);
  assert.deepEqual(out.sent, ['GET', 'POST']);
});

test('does not start another run inside the cooldown', async () => {
  const out = await call({ lastRun: new Date().toISOString() });
  assert.deepEqual([out.body.status, out.sent], ['recent', ['GET']]);
});

test('refuses GETs and a missing token without calling GitHub', async () => {
  for (const [opts, code] of [[{ method: 'GET' }, 405], [{ token: null }, 503]]) {
    const out = await call(opts);
    assert.deepEqual([out.code, out.sent], [code, []]);
  }
});

test('the button reports failure rather than throwing', async () => {
  const { message, counted } = await requestScrape({ fetchFn: async () => { throw new Error('offline'); } });
  assert.match(message, /Couldn't start/);
  assert.equal(counted, false);
});

test('only an answer from the server starts the cool-down', async () => {
  const reply = (status) => async () => ({ ok: true, json: async () => ({ status }) });
  assert.equal((await requestScrape({ fetchFn: reply('started') })).counted, true);
  assert.equal((await requestScrape({ fetchFn: reply('recent') })).counted, true);
  assert.equal((await requestScrape({ fetchFn: reply('nope') })).counted, false);
});

test('cooldownLeft counts down, and ignores nothing / expired / future timestamps', () => {
  const now = 1_000_000_000_000;
  assert.equal(cooldownLeft(now, now), SCRAPE_COOLDOWN_MS);
  assert.equal(cooldownLeft(now - 60_000, now), SCRAPE_COOLDOWN_MS - 60_000);
  assert.equal(cooldownLeft(now - SCRAPE_COOLDOWN_MS, now), 0);
  assert.equal(cooldownLeft(null, now), 0);
  assert.equal(cooldownLeft(now + 5000, now), 0);
});
