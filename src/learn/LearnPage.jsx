import { useMemo } from 'react';
import StepLesson from './StepLesson.jsx';
import { LESSONS } from './lessons.js';
import { BUILDERS } from './build.js';
import { useSettings, useTheme } from '../hooks.js';
import './learn.css';

const LEVELS = [...new Set(LESSONS.map((l) => l.level))];

function LessonLink({ lesson, prefix = '' }) {
  return (
    <a className="learn-link" href={`#/learn/${lesson.slug}`}>
      <b>
        {prefix}
        {lesson.title}
      </b>
      <small>{lesson.blurb}</small>
    </a>
  );
}

function Lesson({ slug, initialStep, initialToggle }) {
  const lesson = useMemo(() => BUILDERS[slug](), [slug]);
  const next = LESSONS[LESSONS.findIndex((l) => l.slug === slug) + 1];
  return (
    <>
      <StepLesson lesson={lesson} initialStep={initialStep} initialToggle={initialToggle} />
      {next && <LessonLink lesson={next} prefix="Next lesson: " />}
      <a className="learn-all" href="#/learn">
        All lessons
      </a>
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
        <a className="back" href="#/" aria-label="Back to the puzzle">
          ← Puzzle
        </a>
        <strong>{entry ? entry.title : 'Learn'}</strong>
        <span />
      </header>
      <main className="learn-body">
        {entry ? (
          <Lesson slug={entry.slug} initialStep={Number(params?.get('step')) || 0} initialToggle={params?.get('marks') === '1'} />
        ) : (
          LEVELS.map((level) => (
            <section key={level} className="learn-card">
              <h2>{level}</h2>
              {LESSONS.filter((l) => l.level === level).map((l) => (
                <LessonLink key={l.slug} lesson={l} />
              ))}
            </section>
          ))
        )}
      </main>
    </div>
  );
}
