import { useEffect } from 'react';
import {
  findGrade,
  findLesson,
  grades,
  lessonsOf,
  type Grade,
  type Lesson,
} from './lessons';
import { gradeHref, lessonHref, useRoute } from './router';
import {
  clearAllPoints,
  pointsWord,
  useLessonPoints,
  useTotalPoints,
} from './profile';
import { SandboxLesson } from '../lessons/sandbox/SandboxLesson';
import {
  BinaryTool,
  BinaryTopic,
  binaryPage,
  binaryPageTitle,
} from '../lessons/binary/BinaryLesson';

export function App() {
  const route = useRoute();
  const [, section, id = '', ...rest] = route.split('/');
  const lesson = section === 'lesson' ? findLesson(id) : undefined;
  const grade = section === 'grade' ? findGrade(id) : undefined;
  useEffect(() => {
    const title = lesson?.title ?? grade?.title;
    document.title = title
      ? `${title} · BitByBit`
      : 'BitByBit — інформатика крок за кроком';
    window.scrollTo(0, 0);
  }, [route]);
  return (
    <>
      <header className="site-header">
        <a className="logo" href="#/">
          <span className="logo-mark">01</span>
          <span className="logo-text">
            <b>BitByBit</b>
            <small>інформатика крок за кроком</small>
          </span>
        </a>
        <ClearPointsButton />
      </header>
      <main className={`page${lesson ? ' wide' : ''}`}>
        {lesson ? (
          <LessonPage lesson={lesson} path={rest} />
        ) : grade ? (
          <GradePage grade={grade} />
        ) : (
          <Home />
        )}
      </main>
    </>
  );
}

function Home() {
  return (
    <>
      <h1>Оберіть клас</h1>
      <p className="lead">
        Уроки інформатики крок за кроком: можна подивитися розв’язок, розв’язати
        задачу самостійно або знайти помилку.
      </p>
      <div className="tiles">
        {grades.map((grade) => (
          <GradeTile key={grade.id} grade={grade} />
        ))}
      </div>
    </>
  );
}

function ClearPointsButton() {
  const total = useTotalPoints();
  const clear = () => {
    if (window.confirm('Скинути всі бали? Їх не можна буде повернути.'))
      clearAllPoints();
  };
  return (
    <button
      type="button"
      className="header-btn"
      disabled={total === 0}
      onClick={clear}
    >
      Скинути бали
    </button>
  );
}

function GradeTile({ grade }: { grade: Grade }) {
  const items = lessonsOf(grade.id);
  return (
    <a className={`tile tone-${grade.id}`} href={gradeHref(grade.id)}>
      <span className="tile-row">
        <span className="tile-icon" aria-hidden="true">
          {grade.icon}
        </span>
      </span>
      <span className="tile-title">{grade.title}</span>
      <span className="tile-text">{grade.description}</span>
      <span className="chips">
        {[...new Set(items.map((lesson) => lesson.topic))].map((topic) => (
          <span className="chip" key={topic}>
            {topic}
          </span>
        ))}
      </span>
    </a>
  );
}

function GradePage({ grade }: { grade: Grade }) {
  const items = lessonsOf(grade.id);
  const topics = [...new Set(items.map((lesson) => lesson.topic))];
  return (
    <>
      <nav className="crumbs" aria-label="Навігація">
        <a href="#/">Головна</a>
        <span aria-hidden="true">›</span>
        <span>{grade.title}</span>
      </nav>
      <h1>{grade.title}</h1>
      <p className="lead">Оберіть тему й урок.</p>
      {topics.map((topic) => (
        <section className="topic" key={topic}>
          <h2>{topic}</h2>
          <div className="tiles">
            {items
              .filter((lesson) => lesson.topic === topic)
              .map((lesson) => (
                <LessonTile key={lesson.id} lesson={lesson} />
              ))}
          </div>
        </section>
      ))}
    </>
  );
}

function LessonTile({ lesson }: { lesson: Lesson }) {
  const points = useLessonPoints(lesson.id);
  return (
    <a className={`tile tone-${lesson.grade}`} href={lessonHref(lesson.id)}>
      <span className="tile-row">
        <span className="tile-icon" aria-hidden="true">
          {lesson.icon}
        </span>
        <span className="pill">
          {points} {pointsWord(points)}
        </span>
      </span>
      <span className="tile-title">{lesson.title}</span>
      <span className="tile-text">{lesson.description}</span>
    </a>
  );
}

function LessonPage({ lesson, path }: { lesson: Lesson; path: string[] }) {
  const points = useLessonPoints(lesson.id);
  const page = lesson.kind === 'steps' ? binaryPage(path) : null;
  const crumbs = (
    <nav className="crumbs" aria-label="Навігація">
      <a href="#/">Головна</a>
      <span aria-hidden="true">›</span>
      <a href={gradeHref(lesson.grade)}>{lesson.schoolYear}</a>
      <span aria-hidden="true">›</span>
      {page ? (
        <a href={lessonHref(lesson.id)}>{lesson.title}</a>
      ) : (
        <span>{lesson.topic}</span>
      )}
    </nav>
  );
  if (page)
    return (
      <>
        {crumbs}
        <div className="lesson-head">
          <h1>{binaryPageTitle(page)}</h1>
        </div>
        <BinaryTool
          key={path.join('/')}
          lessonId={lesson.id}
          page={page}
          href={(sub) => `${lessonHref(lesson.id)}/${sub}`}
          topicHref={lessonHref(lesson.id)}
        />
      </>
    );
  return (
    <>
      {crumbs}
      <div className="lesson-head">
        <h1>{lesson.title}</h1>
        <span className="pill">
          {points} {pointsWord(points)}
        </span>
      </div>
      {lesson.kind === 'sandbox' ? (
        <SandboxLesson lessonId={lesson.id} />
      ) : (
        <>
          <p className="lead">{lesson.description}</p>
          <BinaryTopic
            lessonId={lesson.id}
            href={(sub) => `${lessonHref(lesson.id)}/${sub}`}
          />
        </>
      )}
    </>
  );
}
