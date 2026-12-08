import { Fragment, useState } from 'react';
import MiniBoard from './MiniBoard.jsx';

/** **bold**, *emphasis* and [[accent]] inside lesson copy. */
function Rich({ text }) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[\[[^\]]+\]\])/).map((part, i) => {
    if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    if (part.startsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.startsWith('[['))
      return (
        <b key={i} className="hl">
          {part.slice(2, -2)}
        </b>
      );
    return <Fragment key={i}>{part}</Fragment>;
  });
}

const Paragraphs = ({ items = [], className }) =>
  items.map((text, i) => (
    <p key={i} className={className}>
      <Rich text={text} />
    </p>
  ));

/** Steps through a built lesson (see common.js for the page format). */
/** `onComplete` runs when the last page's button (Place the digit / Remove them) is pressed. */
export default function StepLesson({ lesson, initialStep = 0, initialToggle = false, onComplete }) {
  const { pages, state } = lesson;
  const last = pages.length - 1;
  const [step, setStep] = useState(Math.min(Math.max(initialStep, 0), last));
  const [toggled, setToggled] = useState(initialToggle);
  const [choice, setChoice] = useState(0);
  const [applied, setApplied] = useState(false);

  const page = pages[step];
  const { toggle, choices, apply } = page;
  const option = choices?.options[choice] ?? choices?.options[0];
  const view = {
    ...page.view,
    ...(toggle && toggled ? toggle.view : null),
    ...option?.view,
    ...(apply && applied ? apply.view : null),
  };

  const go = (i) => {
    setStep(i);
    setChoice(0);
  };

  return (
    <>
      <div className="learn-board">
        <MiniBoard state={state} {...view} />
      </div>

      <section className="learn-card" aria-live="polite">
        <h2>{page.title}</h2>
        <Paragraphs items={page.text} />
        {toggle && (
          <label className="learn-toggle">
            <input type="checkbox" checked={toggled} onChange={(e) => setToggled(e.target.checked)} />
            {toggle.label}
          </label>
        )}
        {choices && (
          <>
            <div className="seg" role="group" aria-label={choices.label}>
              {choices.options.map((o, i) => (
                <button key={i} className={o === option ? 'on' : ''} aria-pressed={o === option} onClick={() => setChoice(i)}>
                  {o.label}
                </button>
              ))}
            </div>
            <Paragraphs items={option.text} />
            <Paragraphs items={choices.after} />
          </>
        )}
        {apply &&
          (!applied ? (
            <button
              className="primary"
              onClick={() => {
                setApplied(true);
                if (step === last) onComplete?.();
              }}
            >
              {apply.button}
            </button>
          ) : (
            <>
              <Paragraphs items={apply.done} className="done" />
              <button onClick={() => setApplied(false)}>{apply.undo}</button>
            </>
          ))}
      </section>

      <nav className="learn-nav" aria-label="Lesson steps">
        <button onClick={() => go(step - 1)} disabled={step === 0}>
          ← Back
        </button>
        <div className="dots" role="tablist">
          {pages.map((_, i) => (
            <button key={i} role="tab" aria-selected={i === step} aria-label={`Step ${i + 1}`} className={i === step ? 'dot on' : 'dot'} onClick={() => go(i)} />
          ))}
        </div>
        <button className="primary" onClick={() => go(step + 1)} disabled={step === last}>
          Next →
        </button>
      </nav>
    </>
  );
}
