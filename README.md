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
- Pencil marks toggle: if every selected cell already has the mark it's removed, otherwise it's added to all of them.
- **Erase** peels one layer per press: digit, then marks, then colour.
- Menu: random puzzles (generated with a unique solution), paste your own (81 cells, `.` or `0` for blank), puzzle library, solve history, settings.
- Settings: light / dark / system theme, show repeats, highlight matching digits, auto-remove pencil marks.
- Progress, timer, settings and solve history are saved in `localStorage`.

Desktop keys: `1-9` in the current mode, `Shift+digit` top, `Alt+digit` center, `Alt+Shift+digit` bottom, `Space` cycles mode, `Backspace` erase, arrows move (Shift extends), `Ctrl+Z` / `Ctrl+Y` undo / redo.

## Adding another pencil-mark kind

1. Add its id to `MARK_KINDS` in `src/lib/game.js` (state, undo/redo, erase and persistence pick it up automatically).
2. Add a colour token (`--mark-<id>`) and `.m.<id>` / `.mode-<id>` / `.pad-<id>` rules in `src/styles.css`, in both themes.
3. Render it in `MarkText` and `Cell` in `src/components/Board.jsx`, and add a tab in `src/components/Controls.jsx`.

## Puzzle data

`node scripts/build-puzzles.mjs [path/to/sidekus/data]` rebuilds the libraries from the original `data/` folder and checks every puzzle has exactly one solution.

- `src/data/starter.json` ships with the app.
- `src/data/nyt-daily.json` is appended to every day by the `Scrape NYT Hard` GitHub Action (`scripts/scrape-nyt.mjs`, scheduled 06:17 UTC, also runnable by hand from the Actions tab). Each puzzle is checked for a unique solution that matches NYT's own before it is saved. The newest entry is the default puzzle on a fresh install.
- `src/data/nyt.json` is an optional local back-catalogue (the older scraped archive). It is **gitignored**, so it is not pushed or deployed unless you remove that line in `.gitignore`. The app works without it.

## Deploying (Vercel)

It's a plain Vite static site: framework preset **Vite**, build command `npm run build`, output directory `dist`.
