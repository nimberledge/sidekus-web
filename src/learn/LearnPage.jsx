import { useMemo, useState } from 'react';
import StepLesson from './StepLesson.jsx';
import Practice from './Practice.jsx';
import { LESSONS } from './lessons.js';
import { BUILDERS } from './build.js';
import { loadDone } from './progress.js';
import { useSettings, useTheme } from '../hooks.js';
import './learn.css';

const LEVELS = [...new Set(LESSONS.map((l) => l.level))];

function LessonLink({ lesson, prefix = '', done = false }) {
  return (
    <a className={`learn-link${done ? ' done' : ''}`} href={`#/learn/${lesson.slug}`}>
      <span>
        <b>
          {prefix}
          {lesson.title}
        </b>
        <small>{lesson.blurb}</small>
      </span>
      <i className="check" aria-label={done ? 'Done' : 'Not done yet'}>
        {done ? '✓' : ''}
      </i>
    </a>
  );
}

function Lesson({ slug, initialStep, initialToggle, practice }) {
  const lesson = useMemo(() => BUILDERS[slug](), [slug]);
  const entry = LESSONS.find((l) => l.slug === slug);
  const next = LESSONS[LESSONS.findIndex((l) => l.slug === slug) + 1];
  const [phase, setPhase] = useState(practice ? 'try' : 'walk');
  const [done, setDone] = useState(() => loadDone().has(slug));
  return (
    <>
      {phase === 'walk' ? (
        <StepLesson lesson={lesson} initialStep={initialStep} initialToggle={initialToggle} onFinish={() => setPhase('try')} />
      ) : (
        <>
          <Practice lesson={entry} onDone={() => setDone(true)} />
          <button className="learn-all" onClick={() => setPhase('walk')}>
            ← Back to the explanation
          </button>
        </>
      )}
      {next && (done || phase === 'try') && <LessonLink lesson={next} prefix="Next lesson: " />}
      <a className="learn-all" href="#/learn">
        All lessons
      </a>
    </>
  );
}

function Index() {
  const done = useMemo(loadDone, []);
  return (
    <>
      <a className="learn-link learn-how" href="#/how">
        <span>
          <b>How to play</b>
          <small>Selecting, the pencil-mark styles, colours, Auto and Hint.</small>
        </span>
      </a>
      <p className="learn-progress">
        {done.size} of {LESSONS.length} lessons done. Each one ends with a position to solve yourself.
      </p>
      {LEVELS.map((level) => {
        const lessons = LESSONS.filter((l) => l.level === level);
        const n = lessons.filter((l) => done.has(l.slug)).length;
        return (
          <section key={level} className="learn-card">
            <h2>
              {level}
              <small>
                {n}/{lessons.length}
              </small>
            </h2>
            <div className="learn-bar" style={{ '--p': n / lessons.length }} aria-hidden="true" />
            {lessons.map((l) => (
              <LessonLink key={l.slug} lesson={l} done={done.has(l.slug)} />
            ))}
          </section>
        );
      })}
    </>
  );
}

export default function LearnPage({ topic, params }) {
  const [settings] = useSettings();
  useTheme(settings.theme);
  const entry = LESSONS.find((l) => l.slug === topic);

  return (
    <div className="learn">
      <header className="learn-top">
        <a className="back" href={entry ? '#/learn' : '#/'} aria-label={entry ? 'All lessons' : 'Back to the puzzle'}>
          {entry ? '← Lessons' : '← Puzzle'}
        </a>
        <strong>{entry ? entry.title : 'Learn'}</strong>
        <span />
      </header>
      <main className="learn-body">
        {entry ? (
          <Lesson
            slug={entry.slug}
            initialStep={Number(params?.get('step')) || 0}
            initialToggle={params?.get('marks') === '1'}
            practice={params?.get('try') === '1'}
          />
        ) : (
          <Index />
        )}
      </main>
    </div>
  );
}
