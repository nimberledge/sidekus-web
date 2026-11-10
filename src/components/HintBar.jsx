// The strip under the board while a hint is showing.
//   level 1: just "look here" (the board shows the highlight)
//   level 2: the technique's name and the plain-English reason
export default function HintBar({ hint, onWhy, onNext, onClose }) {
  const { step, level, n } = hint;
  return (
    <div className="hint-bar" role="status">
      <div className="hint-text">
        {level === 1 ? (
          <>Look at the highlighted cells.</>
        ) : (
          <>
            {n > 0 && <em>Assuming the earlier steps are done: </em>}
            <b>{step.name}.</b> {step.why}
          </>
        )}
      </div>
      <div className="hint-actions">
        {level === 1 ? <button onClick={onWhy}>Why?</button> : <button onClick={onNext}>Next step ›</button>}
        <button className="x" aria-label="Close hint" onClick={onClose}>
          ✕
        </button>
      </div>
    </div>
  );
}
