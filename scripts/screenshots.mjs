// Regenerates the README screenshots in docs/screenshots/ from the production build.
//
//   npm run screenshots        # builds, then runs this
//
// Serves dist/ with Vite's preview server, seeds localStorage with a game in progress (so the
// shots don't depend on whatever you were playing), and captures phone, tablet and Learn views
// in WebKit (the engine behind iOS Safari and the home-screen app), in dark mode. Needs Playwright's WebKit:
// `npx playwright install webkit` once.
import { mkdirSync, readFileSync } from 'node:fs';
import { preview } from 'vite';
import { webkit, devices } from 'playwright';
import { solve } from '../src/lib/solver.js';
import { possibleMask } from '../src/lib/auto.js';

const root = new URL('..', import.meta.url);
const outDir = new URL('docs/screenshots/', root);
mkdirSync(outDir, { recursive: true });

// --- a game in progress on the newest bundled NYT puzzle --------------------------------------
const [latest] = JSON.parse(readFileSync(new URL('src/data/nyt-daily.json', root)));
const solution = solve(Array.from(latest.puzzle, Number));
const vals = Array.from(latest.puzzle, Number);
const zeros = () => new Array(81).fill(0);
const present = { vals, top: zeros(), center: zeros(), bottom: zeros(), grid: zeros(), color: zeros(), excluded: zeros() };
// Fill the top three rows' empties (a believable early position), then pencil-mark part of the rest.
for (let i = 0; i < 27; i++) if (!vals[i] && i % 4 !== 1) vals[i] = solution[i];
for (let i = 27; i < 81; i++) {
  if (vals[i]) continue;
  const m = possibleMask(vals, i);
  if (i < 54 && i % 3 === 0) present.center[i] = m;
  else if (i >= 54 && i % 5 === 0) present.top[i] = m & 0b000001111;
}
present.color[60] = 8;
present.color[70] = 8;
present.color[33] = 5;
const current = { meta: { id: latest.id, name: latest.name, puzzle: latest.puzzle }, present, ms: 754000, hinted: false };
const learned = Object.fromEntries(['full-house', 'hidden-single', 'hidden-single-line', 'naked-single', 'pointing'].map((s) => [s, 1]));

const seed = (store) => {
  localStorage.clear();
  for (const [k, v] of Object.entries(store)) localStorage.setItem(`sidekus:v1:${k}`, JSON.stringify(v));
};

// --- shots --------------------------------------------------------------------------------------
const server = await preview({ root: new URL('.', root).pathname, logLevel: 'silent', preview: { port: 4317, strictPort: false } });
const base = server.resolvedUrls.local[0];
const browser = await webkit.launch();
const phone = { ...devices['iPhone 14'], deviceScaleFactor: 2 };
const tablet = { ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1 };

async function shot(name, device, hash, act = async () => {}) {
  const ctx = await browser.newContext({ ...device, colorScheme: 'dark' }); // the app follows the system theme by default
  await ctx.addInitScript(seed, { current, learned, nytSync: { extra: [], at: Date.now() } });
  const page = await ctx.newPage();
  await page.goto(base + hash);
  await page.waitForTimeout(600);
  await act(page);
  await page.waitForTimeout(250);
  await page.screenshot({ path: new URL(`${name}.png`, outDir).pathname });
  await ctx.close();
  console.log(`docs/screenshots/${name}.png`);
}

const tapCell = async (page, c) => {
  const box = await page.locator('svg.board').boundingBox();
  const k = box.width / 908;
  await page.mouse.click(box.x + (4 + ((c % 9) + 0.5) * 100) * k, box.y + (4 + (((c / 9) | 0) + 0.5) * 100) * k);
};

await shot('phone-play', phone, '#/', (p) => tapCell(p, 40));
await shot('phone-hint', phone, '#/', async (p) => {
  await p.keyboard.press('h');
  await p.keyboard.press('h');
});
await shot('tablet-landscape', tablet, '#/', (p) => tapCell(p, 50));
await shot('how-to-play', phone, '#/how');
await shot('learn', phone, '#/learn');
await shot('exercise', phone, '#/learn/x-wing?try=1', (p) => p.getByText('Show me').click());

await browser.close();
await server.close();
