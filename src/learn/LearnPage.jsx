import { useMemo, useState } from 'react';
import MiniBoard from './MiniBoard.jsx';
import { buildXWingLesson } from './xwing.js';
import { UNITS } from '../lib/puzzle.js';
import { cellName, unitKind, unitName } from '../lib/human/state.js';
import { useSettings, useTheme } from '../hooks.js';
import './learn.css';

/** Wash a pattern's lines: { cell: ['base'|'cover', ...] }. */
function tintLines(base, cover) {
  const tints = {};
  const add = (units, kind) => {
    for (const u of units) for (const c of UNITS[u]) (tints[c] ??= []).push(kind);
  };
  add(base, 'base');
  add(cover, 'cover');
  return tints;
}

const toMap = (cells, value) => Object.fromEntries(cells.map((c) => [c, value]));

function XWingLesson({ initialStep = 0, initialMarks = false }) {
  const L = useMemo(() => buildXWingLesson(), []);
  const [step, setStep] = useState(Math.min(Math.max(initialStep, 0), 5));
  const [allMarks, setAllMarks] = useState(initialMarks);
  const [scenario, setScenario] = useState(0);
  const [removed, setRemoved] = useState(false);

  const { digit: d, base, cover, corners, scenarios, eliminated } = L;
  const [b1, b2] = base;
  const [c1, c2] = cover;
  const baseKind = `${unitKind(b1)}s`;
  const coverKind = `${unitKind(c1)}s`;
  const rowOne = corners.filter((c) => UNITS[b1].includes(c));
  const sc = scenarios[scenario];

  // What each step shows on the board.
  const view = {
    0: {},
    1: { tints: tintLines([b1], []), rings: rowOne },
    2: { tints: tintLines(base, []), rings: corners },
    3: { tints: tintLines(base, cover), rings: corners },
    4: { tints: tintLines(base, cover), truth: { ...toMap(sc.yes, 'yes'), ...toMap(sc.no, 'no') } },
    5: { tints: tintLines(base, cover), rings: corners, crossed: eliminated, removed },
  }[step];

  const board = removed && step === 5 ? L.after : L.state;
  const dots = [0, 1, 2, 3, 4, 5];

  return (
    <>
      <div className="learn-board">
        <MiniBoard state={board} digit={d} mode={step === 0 && allMarks ? 'all' : 'focus'} {...view} />
      </div>

      <section className="learn-card" aria-live="polite">
        {step === 0 && (
          <>
            <h2>Pick one digit</h2>
            <p>
              X-Wing watches a single digit at a time. Here is every cell where a <b className="hl">{d}</b> could still go.
              The <b className="hit">{d}s</b> already placed are what rule the others out.
            </p>
            <label className="learn-toggle">
              <input type="checkbox" checked={allMarks} onChange={(e) => setAllMarks(e.target.checked)} />
              Show every pencil mark
            </label>
          </>
        )}
        {step === 1 && (
          <>
            <h2>A line with only two spots</h2>
            <p>
              In <b>{unitName(b1)}</b>, the {d} has just two places left: <b>{cellName(rowOne[0])}</b> or <b>{cellName(rowOne[1])}</b>.
              It has to be in one of them.
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <h2>…and its twin</h2>
            <p>
              <b>{unitName(b2)}</b> is in the same boat, and its two spots line up in the very same {coverKind}:{' '}
              <b>{unitName(c1)}</b> and <b>{unitName(c2)}</b>.
            </p>
          </>
        )}
        {step === 3 && (
          <>
            <h2>Four corners</h2>
            <p>
              Those four cells make a rectangle: that&apos;s the X-Wing. Both {baseKind} need a {d}, and the only way to fit them is
              on opposite corners.
            </p>
          </>
        )}
        {step === 4 && (
          <>
            <h2>Two ways it can go</h2>
            <p>There are only two ways to place both {d}s. Try each one:</p>
            <div className="seg" role="group" aria-label="Choose a corner to assume">
              {scenarios.map((s, i) => (
                <button key={s.corner} className={i === scenario ? 'on' : ''} onClick={() => setScenario(i)}>
                  If {cellName(s.corner)} is {d}
                </button>
              ))}
            </div>
            <p>
              Then <b>{cellName(sc.yes[1])}</b> is {d} too, and the other two corners can&apos;t be. Flip the switch: the {d}s just
              swap diagonals, but <b>{unitName(c1)}</b> and <b>{unitName(c2)}</b> get their {d} from the rectangle <em>either way</em>.
            </p>
          </>
        )}
        {step === 5 && (
          <>
            <h2>Nothing else can be {d}</h2>
            <p>{L.step.why}</p>
            {!removed ? (
              <button className="primary" onClick={() => setRemoved(true)}>
                Remove them
              </button>
            ) : (
              <>
                <p className="done">
                  Gone: {eliminated.length} pencil marks, without guessing anything.
                  {L.unlocks && <> The solver can now spot a <b>{L.unlocks.name}</b>.</>}
                </p>
                <button onClick={() => setRemoved(false)}>Put them back</button>
              </>
            )}
          </>
        )}
      </section>

      <nav className="learn-nav" aria-label="Lesson steps">
        <button onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
          ← Back
        </button>
        <div className="dots" role="tablist">
          {dots.map((i) => (
            <button key={i} role="tab" aria-selected={i === step} aria-label={`Step ${i + 1}`} className={i === step ? 'dot on' : 'dot'} onClick={() => setStep(i)} />
          ))}
        </div>
        <button className="primary" onClick={() => setStep((s) => s + 1)} disabled={step === 5}>
          Next →
        </button>
      </nav>
    </>
  );
}

// Add a lesson: write a component like XWingLesson and list it here.
export const TOPICS = {
  'x-wing': { title: 'X-Wing', blurb: 'Two lines, one digit, four corners.', Lesson: XWingLesson },
};

export default function LearnPage({ topic, params }) {
  const [settings] = useSettings();
  useTheme(settings.theme);
  const entry = TOPICS[topic];
  const initialStep = Number(params?.get('step')) || 0;

  return (
    <div className="learn">
      <header className="learn-top">
        <a className="back" href="#/" aria-label="Back to the puzzle">
          ← Puzzle
        </a>
        <strong>Learn{entry ? ` · ${entry.title}` : ''}</strong>
        <span />
      </header>
      <main className="learn-body">
        {entry ? (
          <entry.Lesson initialStep={initialStep} initialMarks={params?.get('marks') === '1'} />
        ) : (
          <section className="learn-card">
            <h2>Lessons</h2>
            {Object.entries(TOPICS).map(([id, t]) => (
              <a key={id} className="learn-link" href={`#/learn/${id}`}>
                <b>{t.title}</b>
                <small>{t.blurb}</small>
              </a>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
