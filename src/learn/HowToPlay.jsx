import { Cell, selectionPath } from '../components/Board.jsx';
import { useSettings, useTheme } from '../hooks.js';
import './learn.css';

// How to play: every way the board can look, drawn with the game's own cell renderer.
const S = 100;
const PAD = 4;
const m = (...ds) => ds.reduce((x, d) => x | (1 << (d - 1)), 0);

/** A row of game cells. Each cell is a partial set of Cell props; `sel` lists selected indexes. */
function Strip({ cells, sel = [], label }) {
  const n = cells.length;
  let thin = '';
  for (let k = 1; k < n; k++) thin += `M${k * S} 0V${S}`;
  return (
    <svg className="demo-strip" viewBox={`0 0 ${n * S + PAD * 2} ${S + PAD * 2}`} role="img" aria-label={label} style={{ '--n': n }}>
      <g transform={`translate(${PAD} ${PAD})`}>
        {cells.map((c, i) => (
          <Cell
            key={i}
            i={i}
            val={0}
            top={0}
            center={0}
            bottom={0}
            grid={0}
            color={0}
            given={false}
            conflict={false}
            selected={sel.includes(i)}
            match={0}
            hint={0}
            {...c}
          />
        ))}
        <path className="grid thin" d={thin} />
        <rect className="grid thick" width={n * S} height={S} />
        <path className="sel-outline" d={selectionPath(sel)} />
      </g>
    </svg>
  );
}

function Item({ title, children, demo }) {
  return (
    <div className="how-item">
      {demo}
      <div>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}

export default function HowToPlay() {
  const [settings] = useSettings();
  useTheme(settings.theme);
  return (
    <div className="learn">
      <header className="learn-top">
        <a className="back" href="#/" aria-label="Back to the puzzle">
          ← Puzzle
        </a>
        <strong>How to play</strong>
        <span />
      </header>
      <main className="learn-body how">
        <section className="learn-card">
          <h2>The rules</h2>
          <p>Fill the grid so every row, column and 3×3 box holds the digits 1 to 9 exactly once.</p>
        </section>

        <section className="learn-card">
          <h2>Selecting cells</h2>
          <Item title="Tap or drag" demo={<Strip cells={[{}, {}, {}, {}, {}]} sel={[1, 2, 3]} label="Three selected cells" />}>
            <p>
              Tap a cell to select it, or drag across cells to select several at once. Whatever you press next goes into
              every selected cell.
            </p>
          </Item>
          <p>
            <b>Multi</b> keeps adding to the selection instead of starting a new one (Ctrl- or Shift-click on a computer).
            Start a drag on a selected cell to take cells out.
          </p>
        </section>

        <section className="learn-card">
          <h2>Digits</h2>
          <Item
            title="Given and yours"
            demo={<Strip cells={[{ val: 5, given: true }, { val: 3 }, { val: 7, conflict: true }, { val: 7, given: true, conflict: true }]} label="Given and entered digits, with a clash" />}
          >
            <p>
              The puzzle's digits are bold; yours are blue. Two of the same digit in a row, column or box turn red (Settings
              → Show repeats).
            </p>
          </Item>
          <Item
            title="Matching digits"
            demo={<Strip cells={[{ val: 4, given: true, match: 1 }, { val: 4, match: 1 }, { center: m(4, 6), match: 2 }, { center: m(2, 8) }]} sel={[0]} label="Matching fours highlighted" />}
          >
            <p>Select a digit and every copy of it is tinted, and so is every cell with it pencilled in.</p>
          </Item>
          <p>The small number on each key counts how many of that digit are still to place.</p>
        </section>

        <section className="learn-card">
          <h2>Pencil marks</h2>
          <p>
            Pick a mode on the bar above the keypad, then press digits. Each mark style is its own layer, so they never
            overwrite each other. Pressing a mark that every selected cell already has removes it.
          </p>
          <Item title="Top" demo={<Strip cells={[{ top: m(1, 2) }, { top: m(1, 2) }, { top: m(3, 5, 8, 9) }]} label="Top marks" />}>
            <p>
              Small, along the top. Handy for "this digit goes in one of these cells of the box": mark the 1 in both
              spots and you know it's one or the other.
            </p>
          </Item>
          <Item title="Center" demo={<Strip cells={[{ center: m(4, 7) }, { center: m(2, 4, 7) }, { center: m(1, 3, 5, 6, 8, 9) }]} label="Center marks" />}>
            <p>In the middle: the digits this cell could still be. They shrink to fit as you add more.</p>
          </Item>
          <Item title="Bottom" demo={<Strip cells={[{ bottom: m(8, 9) }, { bottom: m(6) }, { top: m(1), center: m(4, 7), bottom: m(9) }]} label="Bottom marks" />}>
            <p>A spare layer along the bottom. Off by default: turn it on in Settings → Entry modes.</p>
          </Item>
          <Item title="Grid" demo={<Strip cells={[{ grid: m(1, 5, 9) }, { grid: m(2, 3, 6) }, { grid: m(1, 2, 3, 4, 5, 6, 7, 8, 9) }]} label="Grid marks" />}>
            <p>NYT style: each digit has its own spot in a 3×3 layout. Also off by default.</p>
          </Item>
        </section>

        <section className="learn-card">
          <h2>Colour</h2>
          <Item title="Shade cells" demo={<Strip cells={[{ color: 4, val: 2 }, { color: 8, center: m(3, 6) }, { color: 7 }, { color: 6 }]} label="Coloured cells" />}>
            <p>Colour mode turns the keypad into nine swatches. Useful for chains and for tracking two possibilities at once.</p>
          </Item>
        </section>

        <section className="learn-card">
          <h2>The buttons</h2>
          <p>
            <b>Undo</b> and <b>Redo</b> step through every change. <b>Erase</b> clears one layer per press: digits first,
            then pencil marks, then colour.
          </p>
          <Item title="Auto" demo={<Strip cells={[{ center: m(1, 4, 7) }, { center: m(4, 7) }, { center: m(2, 3, 5, 9) }]} label="Auto candidates" />}>
            <p>
              Fills every empty cell with the digits its row, column and box still allow (in Center marks unless you pick
              another style in Settings). In that mode a digit strikes a candidate out, and pressing it again puts it back.
              Your own marks of that style are hidden while Auto is on, not deleted. Off by default.
            </p>
          </Item>
          <Item
            title="Hint"
            demo={<Strip cells={[{ hint: 1 }, { hint: 3, center: m(2, 5) }, { hint: 3, center: m(2, 5) }, { hint: 2, center: m(2, 5, 8) }]} label="A hint highlight" />}
          >
            <p>
              Press once to see where to look, again for the technique and why it works, and again for the step after it.
              Hints never change the board. A solve where you used one is starred in Stats.
            </p>
          </Item>
        </section>

        <section className="learn-card">
          <h2>Keyboard</h2>
          <p className="how-keys">
            <kbd>1</kbd>–<kbd>9</kbd> current mode · <kbd>Shift</kbd>+digit Top · <kbd>Alt</kbd>+digit Center ·{' '}
            <kbd>Alt</kbd>+<kbd>Shift</kbd>+digit Bottom · <kbd>Space</kbd> next mode · <kbd>Backspace</kbd> erase · arrows
            move (<kbd>Shift</kbd> extends) · <kbd>H</kbd> hint · <kbd>Esc</kbd> clear · <kbd>Ctrl</kbd>+<kbd>Z</kbd> /{' '}
            <kbd>Ctrl</kbd>+<kbd>Y</kbd> undo / redo
          </p>
        </section>

        <a className="learn-link" href="#/learn">
          <span>
            <b>Learn the techniques →</b>
            <small>From a Full House to an XY-Wing, each with a position to try yourself.</small>
          </span>
        </a>
      </main>
    </div>
  );
}
