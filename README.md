# sidekus-web

Mobile-first React port of [sidekus](../sidekus): a sudoku interface built around drag-to-select and several kinds of pencil-marking. Installable as a PWA and works offline.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run dev:lan    # same, reachable from your phone on the same wifi
npm test           # solver + game-logic tests
npm run build      # static site in dist/
```

## Using it

- **Drag** across cells to select them (a tap selects one). **Multi** keeps adding to the selection; Ctrl/Shift-click does the same on desktop.
- Modes: **Digit**, **Top**, **Center**, **Bottom** pencil marks (three independent layers, three colours), and **Color** for cell shading.
- **Auto** (NYT-style auto candidates) fills every empty cell with the digits its row, column and box allow, using Grid marks if enabled (pick another in Settings). Entering a mark in that mode strikes or restores a candidate; your own marks of that kind are hidden, not deleted.
- Pencil marks toggle: if every selected cell already has the mark it's removed, otherwise it's added to all of them.
- **Erase** peels one layer per press: digit, then marks, then colour.
- Menu tabs: **Puzzle** (show timer, enable hints, show the Auto button, reset), **New** (random puzzles generated with a unique solution, or paste your own: 81 cells, `.` or `0` for blank), **Library**, **Learn** (interactive lessons), **Stats** (solve history; `*` marks a solve where a hint was used) and **Settings**.
- Settings: light / dark / system theme, show repeats, highlight matching digits, auto-remove pencil marks.
- Progress, timer, settings and solve history are saved in `localStorage`.
- Opening the app on a new day shows a banner offering the latest NYT puzzle. Each puzzle keeps its own progress and timer (the 40 most recent are parked in `localStorage`), so switching never loses a half-finished grid.

Desktop keys: `1-9` in the current mode, `Shift+digit` top, `Alt+digit` center, `Alt+Shift+digit` bottom, `Space` cycles mode, `Backspace` erase, arrows move (Shift extends), `Ctrl+Z` / `Ctrl+Y` undo / redo.

## Adding another pencil-mark kind

1. Add its id to `MARK_KINDS` in `src/lib/game.js` (state, undo/redo, erase and persistence pick it up automatically).
2. Add a colour token (`--mark-<id>`) and `.m.<id>` / `.mode-<id>` / `.pad-<id>` rules in `src/styles.css`, in both themes.
3. Render it in `MarkText` and `Cell` in `src/components/Board.jsx`, and add a tab in `src/components/Controls.jsx`.

## Puzzle data

`node scripts/build-puzzles.mjs [path/to/sidekus/data]` rebuilds the libraries from the original `data/` folder and checks every puzzle has exactly one solution.

- `src/data/starter.json` ships with the app.
- `src/data/nyt-daily.json` is appended to every day by the `Scrape NYT Hard` GitHub Action (`scripts/scrape-nyt.mjs`, scheduled every 3 hours at :17 UTC, also runnable by hand from the Actions tab). Each puzzle is checked for a unique solution that matches NYT's own before it is saved. The newest entry is the default puzzle on a fresh install.
- The history in `nyt-daily.json` (2023-05-13 onward) was backfilled with `node scripts/backfill-nyt.mjs <folder>` from [Abbe98/nyt-sudoku-scraper](https://github.com/Abbe98/nyt-sudoku-scraper). Every dated puzzle is kept, even though NYT re-serves puzzles: 482 of the 1,273 repeat an earlier date's puzzle (Tuesday repeats Monday almost every week; others come back months later). Dates in that archive were scrape dates, so a few can be a day off; the daily scraper uses NYT's own `print_date`, replaces a stored entry if NYT disagrees, and is authoritative from here on.
- **Sync NYT** (Menu → Library) starts the scrape workflow by hand, via the Vercel function `api/sync-nyt.js`. It needs `GITHUB_DISPATCH_TOKEN` set in the Vercel project: a fine-grained GitHub token limited to this repo, with Actions read and write. It skips if a run started in the last 5 minutes.
- **Syncing on the phone.** A home-screen PWA only picks up new code when its service worker updates, which iOS does late and unreliably, so the app doesn't depend on that for puzzles. Each build also publishes `nyt-daily.json` next to the app (`publishDaily` in `vite.config.js`; never precached by the service worker). The app fetches it on launch and when you come back to it (at most every 30 minutes), and **Menu → Library → Sync library** forces it. New puzzles are cached in `localStorage` (`sidekus:v1:nytSync`), so they survive offline launches. A new puzzle therefore shows up once the scrape commit has been deployed (Vercel builds on every push); a failed or offline sync just keeps what you have.
- `src/data/nyt.json` is an optional local back-catalogue (the older scraped archive). It is **gitignored**, so it is not pushed or deployed unless you remove that line in `.gitignore`. The app works without it.

## Deploying (Vercel)

It's a plain Vite static site: framework preset **Vite**, build command `npm run build`, output directory `dist`.
