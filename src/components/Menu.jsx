import { useMemo, useState } from 'react';
import { STARTER } from '../lib/library.js';
import { TIERS } from '../lib/generate.js';
import { parsePuzzle } from '../lib/puzzle.js';
import { countSolutions } from '../lib/solver.js';
import { formatTime } from '../lib/puzzle.js';
import { MODES } from '../lib/game.js';
import { canDisable, toggleMode } from '../lib/modes.js';

const TABS = ['New', 'Library', 'Stats', 'Settings'];
const NYT_PAGE = 40;

const MODE_INFO = {
  digit: { label: 'Digit', hint: 'Enter numbers' },
  top: { label: 'Top', hint: 'Small marks along the top edge' },
  center: { label: 'Center', hint: 'Marks in the middle of the cell' },
  bottom: { label: 'Bottom', hint: 'Small marks along the bottom edge' },
  grid: { label: 'Grid', hint: 'NYT style: each digit has its own spot' },
  color: { label: 'Color', hint: 'Colour cells to track patterns' },
};

function Toggle({ label, hint, value, onChange, disabled = false }) {
  return (
    <label className={"row toggle" + (disabled ? ' locked' : '')}>
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" checked={value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function syncLine(syncedAt, status, newest) {
  if (status.state === 'syncing') return 'Syncing…';
  const when = syncedAt
    ? `Last synced ${new Date(syncedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
    : 'Not synced yet';
  const head = status.message ? `${status.message} · ` : '';
  return `${head}${when}${newest ? ` · newest: ${newest.name}` : ''}`;
}

export default function Menu({ open, onClose, settings, updateSettings, onLoad, onRestart, solves, inProgress, busy, onGenerate, nyt, syncedAt, syncStatus, onSync }) {
  const [tab, setTab] = useState('New');
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');
  const [nytShown, setNytShown] = useState(NYT_PAGE);

  const solvedIds = useMemo(() => new Set(solves.map((s) => s.id)), [solves]);

  if (!open) return null;

  const playPasted = () => {
    const puzzle = parsePuzzle(pasted);
    if (!puzzle) {
      setError('Need exactly 81 cells: digits 1-9, with . or 0 for blanks.');
      return;
    }
    const n = countSolutions(Array.from(puzzle, Number), 2);
    if (n === 0) {
      setError('That puzzle has no solution - check for a typo.');
      return;
    }
    setError('');
    setPasted('');
    onLoad({ id: `paste-${Date.now()}`, name: n > 1 ? 'Pasted (multiple solutions)' : 'Pasted puzzle', puzzle });
  };

  const list = (items, limit) =>
    items.slice(0, limit).map((p) => (
      <button key={p.id} className="row pick" onClick={() => onLoad(p)}>
        <span>{p.name}</span>
        {solvedIds.has(p.id) ? (
          <b className="tick">solved</b>
        ) : (
          inProgress.has(p.id) && <b className="tick prog">in progress</b>
        )}
      </button>
    ));

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <div className="tabs">
            {TABS.map((t) => (
              <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          <button className="close" onClick={onClose} aria-label="Close menu">
            ✕
          </button>
        </div>

        <div className="sheet-body">
          {tab === 'New' && (
            <>
              <h3>Random puzzle</h3>
              <div className="grid-btns">
                {TIERS.map((d) => (
                  <button key={d.label} disabled={busy} onClick={() => onGenerate(d)}>
                    {d.label}
                    <small>{d.blurb}</small>
                  </button>
                ))}
              </div>
              {busy && <p className="muted">Generating…</p>}

              <h3>Paste your own</h3>
              <textarea
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                placeholder={'27..138..\n8..2.439.\n...'}
                rows={5}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
              {error && <p className="error">{error}</p>}
              <button className="primary" onClick={playPasted} disabled={!pasted.trim()}>
                Play
              </button>

              <h3>This puzzle</h3>
              <button onClick={onRestart}>Restart from the beginning</button>

              <h3>Learn</h3>
              <a className="row pick" href="#/learn/x-wing">
                <span>
                  X-Wing
                  <small>A bite-sized interactive lesson</small>
                </span>
              </a>
            </>
          )}

          {tab === 'Library' && (
            <>
              <button className="primary" onClick={onSync} disabled={syncStatus.state === 'syncing'}>
                {syncStatus.state === 'syncing' ? 'Syncing…' : 'Sync library'}
              </button>
              <p className={syncStatus.state === 'error' ? 'error' : 'muted'} role="status">
                {syncLine(syncedAt, syncStatus, nyt[0])}
              </p>

              <h3>Starter puzzles</h3>
              {list(STARTER, STARTER.length)}
              {nyt.length > 0 && (
                <>
                  <h3>NYT Hard archive ({nyt.length})</h3>
                  {list(nyt, nytShown)}
                  {nytShown < nyt.length && (
                    <button onClick={() => setNytShown((n) => n + NYT_PAGE)}>Show more</button>
                  )}
                </>
              )}
            </>
          )}

          {tab === 'Stats' && (
            <>
              <h3>Solves ({solves.length})</h3>
              {solves.length === 0 && <p className="muted">Nothing yet - finish a puzzle and it shows up here.</p>}
              {solves.slice(0, 50).map((s, k) => (
                <div className="row" key={`${s.id}-${s.date}-${k}`}>
                  <span>
                    {s.name}
                    <small>{new Date(s.date).toLocaleDateString()}</small>
                  </span>
                  <b>{formatTime(s.ms)}</b>
                </div>
              ))}
            </>
          )}

          {tab === 'Settings' && (
            <>
              <h3>Theme</h3>
              <div className="seg">
                {['system', 'light', 'dark'].map((t) => (
                  <button key={t} className={settings.theme === t ? 'on' : ''} onClick={() => updateSettings({ theme: t })}>
                    {t[0].toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
              <h3>Entry modes</h3>
              <p className="muted">
                Hide the modes you don't use. Digit and at least one pencil-mark mode stay on. Marks you've already placed
                in a hidden mode still show.
              </p>
              {MODES.map((id) => {
                const on = settings.modes.includes(id);
                const locked = on && !canDisable(settings.modes, id);
                const hint = !locked ? MODE_INFO[id].hint : id === 'digit' ? 'Always on' : 'Your last pencil-mark mode: keep at least one';
                return (
                  <Toggle
                    key={id}
                    label={MODE_INFO[id].label}
                    hint={hint}
                    value={on}
                    disabled={locked}
                    onChange={() => updateSettings({ modes: toggleMode(settings.modes, id) })}
                  />
                );
              })}
              <h3>Assists</h3>
              <Toggle
                label="Show repeats"
                hint="Turn digits red when they clash in a row, column or box"
                value={settings.showConflicts}
                onChange={(v) => updateSettings({ showConflicts: v })}
              />
              <Toggle
                label="Highlight matching digits"
                hint="Tint every copy of the selected digit"
                value={settings.highlightMatches}
                onChange={(v) => updateSettings({ highlightMatches: v })}
              />
              <Toggle
                label="Hint button"
                hint="Points at where to look for the next logical step"
                value={settings.hints}
                onChange={(v) => updateSettings({ hints: v })}
              />
              <Toggle
                label="Auto-remove pencil marks"
                hint="Placing a digit clears it from peers' marks"
                value={settings.autoRemove}
                onChange={(v) => updateSettings({ autoRemove: v })}
              />
              <h3>Keyboard</h3>
              <p className="muted">
                1-9 enter in the current mode · Shift+digit top · Alt+digit center · Alt+Shift+digit bottom · H hint · Space
                cycles mode (hidden ones are skipped) · Backspace erases · arrows move (Shift extends) · Ctrl+Z / Ctrl+Y undo / redo · Ctrl+click
                multi-select
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
