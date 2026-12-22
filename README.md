# Sidekus

**The daily NYT Hard sudoku, with the pencil marks it deserves.** Sidekus lives on your phone's home screen, works offline, and has no ads, accounts or tracking. I built it for myself and play it every day.

**[Play it →](https://sidekus-web.vercel.app)**

<p>
  <img src="docs/screenshots/phone-play.png" width="250" alt="A game in progress: digits, Top and Center pencil marks, coloured cells">
  <img src="docs/screenshots/phone-hint.png" width="250" alt="A hint: the highlighted box and the explanation under the board">
  <img src="docs/screenshots/lesson.png" width="250" alt="A Learn lesson: the X-Wing, step by step">
</p>

## Why you'll like it

- **A new puzzle every day.** The latest NYT Hard is offered when you open the app, and the archive goes back to May 2023. Leave one half-finished and it's still there, timer and all, when you come back.
- **Pencil marks that keep up with you.** Drag across cells and mark them all at once. Top, center, bottom and NYT-style marks each get their own layer, plus nine colours for chasing chains. Or tap **Auto** and let it fill in the candidates.
- **Hints that teach.** The first press shows you where to look, the second explains the technique and why it works. The board is never filled in for you.
- **Lessons on real puzzles.** 14 step-by-step walkthroughs, from Full House to XY-Wing, each on a position from a real puzzle.
- **More when you want it.** Random puzzles from Easy to Brutal, graded by the hardest technique they need, or paste in your own.

## Put it on your phone

1. Open [sidekus-web.vercel.app](https://sidekus-web.vercel.app) on your phone.
2. **iPhone:** in Safari, tap Share, then **Add to Home Screen**. **Android:** in Chrome, open the menu, then **Install app** or **Add to Home screen**.
3. Open it from the home screen. After that first launch it works without a connection; you only need to be online to pick up new puzzles.

Your games, times and settings stay on your device. That also means they don't move between devices.

<p>
  <img src="docs/screenshots/learn.png" width="250" alt="The Learn page with progress per level">
  <img src="docs/screenshots/how-to-play.png" width="250" alt="How to play">
</p>

The installed app is designed for portrait. It also runs in any desktop or tablet browser, where a wide window puts the controls beside the board and the keyboard works too:

<p>
  <img src="docs/screenshots/tablet-landscape.png" width="520" alt="Wide layout in a tablet browser: board on the left, controls on the right">
</p>

## All the details

- **Drag** across cells to select them (a tap selects one). **Multi** keeps adding to the selection; Ctrl/Shift-click does the same on desktop.
- Modes: **Digit**, **Top**, **Center**, **Bottom** and **Grid** pencil marks (four independent layers; Grid is NYT style, each digit in a fixed spot), and **Color** for cell shading. A fresh install shows Digit, Top, Center and Color; Bottom and Grid are switched on in Settings.
- **Auto** (NYT-style auto candidates, off by default) fills every empty cell with the digits its row, column and box allow, in Center marks (pick another kind in Settings). Entering a mark in that mode strikes or restores a candidate; your own marks of that kind are hidden, not deleted. The button can be hidden in Menu → Puzzle.
- Pencil marks toggle: if every selected cell already has the mark it's removed, otherwise it's added to all of them.
- **Erase** peels one layer per press: digit, then marks, then colour.
- **Hint** points at the next logical step: where to look first, then why, then the step after. It never edits the board and ignores pencil marks. The board keeps its size while a hint shows: with hints enabled a strip under it is kept free, and the hint bar grows into the free space and scrolls if needed.
- Random puzzles come in four tiers by the hardest technique needed: Easy, Medium, Hard and Brutal.
- Menu tabs: **Puzzle** (show timer, enable hints, show the Auto button, reset), **New** (random puzzles generated with a unique solution, or paste your own: 81 cells, `.` or `0` for blank), **Library**, **Learn** (How to play, and the lessons with your progress), **Stats** (solve history; `*` marks a solve where a hint was used; Reset puzzle clears that) and **Settings**.
- **How to play** (`#/how`) shows every board style (selection, digits, each pencil-mark kind, colours, Auto, the hint overlay) drawn with the game's own cell renderer, plus the buttons and keys.
- **Learn** (`#/learn`): each lesson walks through a technique on a real position. Pressing the last page's button (Place the digit / Remove them) marks the lesson done (saved in `localStorage` as `learned`); the Learn page and the menu show progress.
- Settings: light / dark / system theme, which entry modes are shown, which marks display auto candidates, show repeats (on by default), highlight matching digits, auto-remove pencil marks.
- Progress, timer, settings and solve history are saved in `localStorage`.
- Layout: the board takes all the space the header and controls leave, and stays square so taps land on the cell you see. The installed app asks for portrait (`orientation` in `vite.config.js`); in a browser window at least 640px wide and wider than it is tall, the controls move to the right of the board.
- Opening the app on a new day shows a banner offering the latest NYT puzzle. It sits over the header, next to the menu button, so it doesn't change the board's size. Each puzzle keeps its own progress and timer (the 40 most recent are parked in `localStorage`), so switching never loses a half-finished grid.

Desktop keys: `1-9` in the current mode, `Shift+digit` top, `Alt+digit` center, `Alt+Shift+digit` bottom, `Space` cycles mode, `Backspace` erase, `H` hint, `Esc` clears the hint and selection, arrows move (Shift extends), `Ctrl+Z` / `Ctrl+Y` undo / redo.

## Run it locally

A React port of my desktop app, sidekus, built with Vite. It uses Node 26: the version is set once, in `engines` in `package.json`, and GitHub Actions and Vercel both read it from there.

```
npm install
npm run dev        # http://localhost:5173
npm run dev:lan    # same, reachable from your phone on the same wifi
npm test           # solver + game-logic tests
npm run build      # static site in dist/
npm run screenshots  # rebuild, then regenerate docs/screenshots/ (Playwright WebKit)
```

Playwright is a dev dependency for the screenshots (and for checking the layout on phone, tablet and desktop shapes). The first time, fetch its browser with `npx playwright install webkit`. The script serves the production build, seeds a game in progress in `localStorage`, and captures each view, so the images don't depend on whatever you were playing.

## Code layout

- `src/lib/` is the game logic, free of React: state and undo (`game.js`), auto candidates (`auto.js`), hints (`hint.js`), the generator (`generate.js`) and the technique-by-technique solver (`human/`).
- `src/components/` is the board, controls, hint bar and menu.
- `src/learn/` holds the lessons (`#/learn`) and How to play (`#/how`). `lessons.js` is the catalogue; each example is derived from the solver on a real puzzle.
- `api/` is the one server function, for Sync NYT.

## Adding another pencil-mark kind

1. Add its id to `MARK_KINDS` in `src/lib/game.js` (state, undo/redo, erase and persistence pick it up automatically).
2. Add a colour token (`--mark-<id>`) and `.m.<id>` / `.mode-<id>` / `.pad-<id>` rules in `src/styles.css`, in both themes.
3. Render it in `MarkText` and `Cell` in `src/components/Board.jsx`, and add a tab in `src/components/Controls.jsx`.

## Puzzle data

`node scripts/build-puzzles.mjs [path/to/sidekus/data]` rebuilds the libraries from the original `data/` folder and checks every puzzle has exactly one solution.

- `src/data/starter.json` ships with the app.
- `src/data/nyt-daily.json` is appended to every day by the `Scrape NYT Hard` GitHub Action (`scripts/scrape-nyt.mjs`, scheduled every 3 hours at :17 UTC, also runnable by hand from the Actions tab). GitHub often delays or drops scheduled runs, so use **Sync NYT** if a puzzle is missing. Each puzzle is checked for a unique solution that matches NYT's own before it is saved. The newest entry is the default puzzle on a fresh install.
- The history in `nyt-daily.json` (2023-05-13 onward) was backfilled with `node scripts/backfill-nyt.mjs <folder>` from [Abbe98/nyt-sudoku-scraper](https://github.com/Abbe98/nyt-sudoku-scraper). Every dated puzzle is kept, even though NYT re-serves puzzles: 482 of the 1,273 repeat an earlier date's puzzle (Tuesday repeats Monday almost every week; others come back months later). Dates in that archive were scrape dates, so a few can be a day off; the daily scraper uses NYT's own `print_date`, replaces a stored entry if NYT disagrees, and is authoritative from here on.
- **Sync NYT** (Menu → Library) starts the scrape workflow by hand, via the Vercel function `api/sync-nyt.js`. The button is disabled once the library holds the puzzle for today's date on the device (local time zone), so it can't trigger runs that would find nothing. It needs `GITHUB_DISPATCH_TOKEN` set in the Vercel project: a fine-grained GitHub token limited to this repo, with Actions read and write. It skips if a run started in the last 5 minutes (server side, for everyone). Each device also locks the button for 15 minutes after the server answers, remembered across app restarts (so a PWA relaunch doesn't reset it).
- **Syncing on the phone.** A home-screen PWA only picks up new code when its service worker updates, which iOS does late and unreliably, so the app doesn't depend on that for puzzles. Each build also publishes `nyt-daily.json` next to the app (`publishDaily` in `vite.config.js`; never precached by the service worker). The app fetches it on launch and when you come back to it (at most every 30 minutes), and **Menu → Library → Sync library** forces it. New puzzles are cached in `localStorage` (`sidekus:v1:nytSync`), so they survive offline launches. A new puzzle therefore shows up once the scrape commit has been deployed (Vercel builds on every push); a failed or offline sync just keeps what you have.
- `src/data/nyt.json` is an optional local back-catalogue (the older scraped archive). It is **gitignored**, so it is not pushed or deployed unless you remove that line in `.gitignore`. The app works without it.

## Deploying (Vercel)

It's a plain Vite static site: framework preset **Vite**, build command `npm run build`, output directory `dist`. Vercel also serves `api/sync-nyt.js`; set `GITHUB_DISPATCH_TOKEN` (see Puzzle data) and redeploy. When the token expires, Sync NYT reports that it couldn't start: make a new one and redeploy. The function doesn't run under `npm run dev`.

## License

The code is [MIT licensed](LICENSE). The license doesn't cover the New York Times puzzles in `src/data/nyt-daily.json`, which aren't mine to license. Sidekus isn't affiliated with The New York Times.
