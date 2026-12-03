import { COLOR_COUNT } from '../lib/game.js';

const MODE_TABS = [
  { id: 'digit', label: 'Digit' },
  { id: 'top', label: 'Top' },
  { id: 'center', label: 'Center' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'grid', label: 'Grid' },
  { id: 'color', label: 'Color' },
];

export default function Controls({
  mode,
  modes,
  setMode,
  onPress,
  remaining,
  multi,
  setMulti,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onErase,
  showAuto,
  autoOn,
  onAuto,
  showHint,
  hintActive,
  onHint,
}) {
  const nums = Array.from({ length: COLOR_COUNT }, (_, k) => k + 1);
  const tabs = MODE_TABS.filter((t) => modes.includes(t.id));
  return (
    <div className="controls">
      <div className="modes" role="tablist" aria-label="Entry mode" style={{ '--tabs': tabs.length }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={mode === t.id}
            className={`mode mode-${t.id}${mode === t.id ? ' on' : ''}`}
            onClick={() => setMode(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={`pad pad-${mode}`}>
        {nums.map((n) =>
          mode === 'color' ? (
            <button key={n} className={`key swatch col${n}`} aria-label={`Colour ${n}`} onClick={() => onPress(n)} />
          ) : (
            <button
              key={n}
              className={`key${mode === 'digit' && remaining[n] <= 0 ? ' done' : ''}`}
              onClick={() => onPress(n)}
            >
              {n}
              {mode === 'digit' && remaining[n] > 0 && remaining[n] < 9 && <i>{remaining[n]}</i>}
            </button>
          ),
        )}
      </div>

      <div className="actions" style={{ '--n': 4 + (showAuto ? 1 : 0) + (showHint ? 1 : 0) }}>
        <button onClick={onUndo} disabled={!canUndo}>
          Undo
        </button>
        <button onClick={onRedo} disabled={!canRedo}>
          Redo
        </button>
        <button onClick={onErase}>Erase</button>
        <button className={multi ? 'on' : ''} aria-pressed={multi} onClick={() => setMulti(!multi)}>
          Multi
        </button>
        {showAuto && (
          <button className={autoOn ? 'on' : ''} aria-pressed={autoOn} aria-label="Auto candidates" onClick={onAuto}>
            Auto
          </button>
        )}
        {showHint && (
          <button className={hintActive ? 'on' : ''} aria-pressed={hintActive} onClick={onHint}>
            Hint
          </button>
        )}
      </div>
    </div>
  );
}
