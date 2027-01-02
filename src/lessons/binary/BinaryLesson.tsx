import { useMemo, useState } from 'react';
import {
  awardTask,
  pointsFor,
  pointsWord,
  useTaskPoints,
} from '../../app/profile';
import { Sheet } from './Sheet';
import { DEMO_DEFAULT, findTasks, selfTasks } from './tasks';
import {
  buildSolution,
  checkStatement,
  explain,
  explainMistake,
  sameTarget,
  steps,
  withMistake,
  type Mistake,
  type Part,
  type Solution,
  type Target,
} from './solution';

export type BinaryPage =
  | { mode: 'DEMO' }
  /** task null is the student's own number */
  | { mode: 'SELF_STUDY'; task: number | null }
  | { mode: 'FIND_ERROR'; task: number };

/** Parses the part of the route after the lesson id: show, self/<n>, find/<n>. */
export function binaryPage(path: string[]): BinaryPage | null {
  const [kind, number] = path;
  const task = Number(number);
  if (kind === 'show') return { mode: 'DEMO' };
  if (kind === 'self' && number === 'own')
    return { mode: 'SELF_STUDY', task: null };
  if (kind === 'self' && selfTasks[task]) return { mode: 'SELF_STUDY', task };
  if (kind === 'find' && findTasks[task]) return { mode: 'FIND_ERROR', task };
  return null;
}

export function binaryPageTitle(page: BinaryPage): string {
  if (page.mode === 'DEMO') return 'Показати розв’язання';
  if (page.mode === 'SELF_STUDY')
    return page.task === null
      ? 'Власна умова'
      : `Переведи ${selfTasks[page.task]}₂ у десяткову систему`;
  return `Знайди помилку: ${findTasks[page.task].binary}₂`;
}

/** The topic page: tasks and the free tool, grouped by mode. */
export function BinaryTopic({
  lessonId,
  href,
}: {
  lessonId: string;
  href(path: string): string;
}) {
  return (
    <div className="topic-sections">
      <section>
        <h2>👀 Показати</h2>
        <div className="tiles">
          <a className="tile tone-7-9" href={href('show')}>
            <span className="tile-row">
              <span className="tile-icon" aria-hidden="true">
                💡
              </span>
            </span>
            <span className="tile-title">Двійкове кодування</span>
            <span className="tile-text">
              Введи власне число, і сайт покаже розв’язання крок за кроком.
            </span>
            <span className="btn tile-btn">▶ Показати розв’язання</span>
          </a>
        </div>
      </section>
      <section>
        <h2>✍️ Самостійно</h2>
        <div className="tiles">
          {selfTasks.map((binary, i) => (
            <TaskCard
              key={binary}
              lessonId={lessonId}
              task={`self-${i}`}
              href={href(`self/${i}`)}
              title={
                <>
                  Переведи {binary}
                  <sub>2</sub> у десяткову систему
                </>
              }
              text="Двійкове кодування"
              action="▶ Розв’язати крок за кроком"
            />
          ))}
          <TaskCard
            lessonId={lessonId}
            task="self-own"
            href={href('self/own')}
            title="Власна умова"
            text="Введи своє двійкове число й переведи його сам"
            action="▶ Розв’язати крок за кроком"
            icon="✏️"
          />
        </div>
      </section>
      <section>
        <h2>🔍 Знайди помилку</h2>
        <div className="tiles">
          {findTasks.map(({ binary }, i) => (
            <TaskCard
              key={binary}
              lessonId={lessonId}
              task={`find-${i}`}
              href={href(`find/${i}`)}
              title={
                <>
                  Знайди помилку: {binary}
                  <sub>2</sub>
                </>
              }
              text="У розв’язку є одна помилка"
              action="🔍 Знайти помилку"
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function TaskCard({
  lessonId,
  task,
  href,
  title,
  text,
  action,
  icon = '🔢',
}: {
  lessonId: string;
  task: string;
  href: string;
  title: React.ReactNode;
  text: string;
  action: string;
  icon?: string;
}) {
  const points = useTaskPoints(lessonId, task);
  return (
    <a className="tile tone-7-9" href={href}>
      <span className="tile-row">
        <span className="tile-icon" aria-hidden="true">
          {icon}
        </span>
        {points ? (
          <span className="pill done">
            виконано · {points} {pointsWord(points)}
          </span>
        ) : (
          <span className="pill new">нове</span>
        )}
      </span>
      <span className="tile-title">{title}</span>
      <span className="tile-text">{text}</span>
      <span className="btn tile-btn">{action}</span>
    </a>
  );
}

/** The notebook page of one task or of the free tool. */
export function BinaryTool({
  lessonId,
  page,
}: {
  lessonId: string;
  page: BinaryPage;
}) {
  const [draft, setDraft] = useState(DEMO_DEFAULT);
  const [draftError, setDraftError] = useState<string | null>(null);
  const own = page.mode === 'DEMO' || page.task === null;
  /* with an own number nothing is solved until the student presses the button */
  const [statement, setStatement] = useState<string | null>(
    own
      ? null
      : page.mode === 'SELF_STUDY'
        ? selfTasks[page.task!]
        : findTasks[page.task!].binary,
  );
  const [step, setStep] = useState(page.mode === 'SELF_STUDY' ? 1 : 0);
  const [mistakes, setMistakes] = useState(0);
  const [result, setResult] = useState<{
    points: number;
    added: number;
  } | null>(null);
  const solution = useMemo(
    () => (statement ? buildSolution(statement) : null),
    [statement],
  );
  const taskKey =
    page.mode === 'SELF_STUDY'
      ? `self-${page.task ?? 'own'}`
      : page.mode === 'FIND_ERROR'
        ? `find-${page.task}`
        : null;

  const show = () => {
    const error = checkStatement(draft);
    setDraftError(error);
    if (error) return;
    setStatement(draft.trim());
    setStep(page.mode === 'SELF_STUDY' ? 1 : 0);
    setMistakes(0);
    setResult(null);
  };

  const finish = () => {
    if (!taskKey) return;
    const points = pointsFor(mistakes);
    setResult({ points, added: awardTask(lessonId, taskKey, points) });
  };

  return (
    <div className="tool-shell">
      <aside className="card cfg">
        <h3>⚙️ Умова</h3>
        {own ? (
          <form
            className="own"
            onSubmit={(event) => {
              event.preventDefault();
              show();
            }}
          >
            <label htmlFor="own-number">Двійкове число</label>
            <input
              id="own-number"
              className="field mono"
              inputMode="numeric"
              autoComplete="off"
              value={draft}
              aria-invalid={!!draftError}
              onChange={(event) => setDraft(event.target.value)}
            />
            {draftError && <p className="msg bad">{draftError}</p>}
            <button type="submit" className="btn wide">
              {page.mode === 'DEMO'
                ? '▶ Показати розв’язання'
                : '▶ Розв’язати це число'}
            </button>
          </form>
        ) : (
          <p className="statement mono">
            {statement}
            <sub>2</sub> → ?<sub>10</sub>
          </p>
        )}
        <p className="helper">
          Щоб перевести двійкове число в десяткове, помнож кожну цифру на 2 у
          степені номера її розряду і додай доданки.
        </p>
      </aside>

      <section className="card stage">
        {!solution && (
          <div className="empty">
            {page.mode === 'DEMO'
              ? 'Введи умову ліворуч і натисни «Показати розв’язання», щоб побачити покроковий розбір 👈'
              : 'Введи число ліворуч і натисни «Розв’язати це число», щоб розв’язати його крок за кроком 👈'}
          </div>
        )}
        {solution && page.mode === 'DEMO' && (
          <Demo
            key={statement}
            solution={solution}
            step={step}
            setStep={setStep}
          />
        )}
        {solution && page.mode === 'SELF_STUDY' && (
          <SelfStudy
            key={statement}
            solution={solution}
            step={step}
            setStep={setStep}
            mistakes={mistakes}
            addMistake={() => setMistakes((count) => count + 1)}
            onFinish={finish}
          />
        )}
        {solution && page.mode === 'FIND_ERROR' && (
          <FindError
            solution={solution}
            mistake={findTasks[page.task!].mistake}
            mistakes={mistakes}
            addMistake={() => setMistakes((count) => count + 1)}
            onFinish={finish}
          />
        )}
        {result && (
          <p className="msg good">
            {result.added === result.points
              ? `Ти отримуєш ${result.points} ${pointsWord(result.points)}.`
              : result.added > 0
                ? `Результат кращий, ніж минулого разу: +${result.added} ${pointsWord(result.added)}.`
                : 'Бали за це завдання вже зараховано раніше.'}
          </p>
        )}
      </section>
    </div>
  );
}

function StageHead({
  title,
  onRestart,
  canRestart,
}: {
  title: string;
  onRestart?: () => void;
  canRestart?: boolean;
}) {
  return (
    <div className="stage-head">
      <span className="step-count">{title}</span>
      {onRestart && (
        <button
          type="button"
          className="btn gray sm"
          disabled={!canRestart}
          onClick={onRestart}
        >
          ⟲ Спочатку
        </button>
      )}
    </div>
  );
}

function Explain({ text, done }: { text: string; done?: boolean }) {
  return (
    <div className={`explain${done ? ' done' : ''}`} aria-live="polite">
      <span>
        {done ? '🎉 ' : ''}
        {text}
      </span>
    </div>
  );
}

function Demo({
  solution,
  step,
  setStep,
}: {
  solution: Solution;
  step: number;
  setStep(step: number): void;
}) {
  const last = step === steps.length - 1;
  return (
    <>
      <StageHead
        title={`Крок ${step + 1} з ${steps.length}. ${steps[step].title}`}
        canRestart={step > 0}
        onRestart={() => setStep(0)}
      />
      <Sheet key={step} solution={solution} shown={step} writing={step} />
      <Explain text={explain(solution, step)} done={last} />
      <div className="step-nav">
        <button
          type="button"
          className="btn gray"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
        >
          ← Назад
        </button>
        <button
          type="button"
          className="btn"
          disabled={last}
          onClick={() => setStep(step + 1)}
        >
          Далі →
        </button>
      </div>
    </>
  );
}

function expected(solution: Solution, part: Part, index: number) {
  return part === 'sum' ? solution.sum : solution[part][index];
}

function SelfStudy({
  solution,
  step,
  setStep,
  mistakes,
  addMistake,
  onFinish,
}: {
  solution: Solution;
  /** Row the student fills in now, from 1; steps.length when everything is done. */
  step: number;
  setStep(step: number): void;
  mistakes: number;
  addMistake(): void;
  onFinish(): void;
}) {
  const [values, setValues] = useState<string[]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  const done = step >= steps.length;
  const part = done ? null : steps[step].part!;
  const fields = part === 'sum' ? 1 : solution.digits.length;

  const check = () => {
    if (!part) return;
    const bad = [...Array(fields).keys()].filter(
      (i) =>
        !values[i]?.trim() || Number(values[i]) !== expected(solution, part, i),
    );
    setWrong(bad);
    if (bad.length) {
      addMistake();
      return;
    }
    setValues([]);
    setStep(step + 1);
    if (step + 1 === steps.length) onFinish();
  };

  const prompt = !part
    ? `Правильно! ${solution.binary}₂ = ${solution.sum}₁₀.`
    : wrong.length
      ? (fields > 1
          ? 'Неправильні відповіді позначено червоним. '
          : 'Відповідь неправильна. ') + steps[step].hint
      : {
          positions: 'Впиши номер розряду над кожною цифрою.',
          exponents: 'Впиши показник степеня двійки для кожної цифри.',
          products: 'Обчисли кожен доданок.',
          sum: 'Додай доданки й запиши відповідь.',
        }[part];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        check();
      }}
    >
      <StageHead
        title={
          done
            ? 'Розв’язано'
            : `Крок ${step + 1} з ${steps.length}. ${steps[step].title}`
        }
      />
      <Sheet
        key={step}
        solution={solution}
        shown={step - 1}
        writing={step - 1}
        inputs={
          part
            ? {
                part,
                values,
                wrong,
                onChange: (index, value) => {
                  const next = [...values];
                  next[index] = value;
                  setValues(next);
                  setWrong(wrong.filter((w) => w !== index));
                },
              }
            : undefined
        }
      />
      <Explain text={prompt} done={done} />
      {!done && (
        <div className="step-nav">
          <span className="muted">Помилок: {mistakes}</span>
          <button type="submit" className="btn">
            Перевірити крок ✓
          </button>
        </div>
      )}
    </form>
  );
}

function FindError({
  solution,
  mistake,
  mistakes,
  addMistake,
  onFinish,
}: {
  solution: Solution;
  mistake: Mistake;
  mistakes: number;
  addMistake(): void;
  onFinish(): void;
}) {
  const [found, setFound] = useState(false);
  const [missed, setMissed] = useState<Target[]>([]);
  const shown = found ? solution : withMistake(solution, mistake);

  const pick = (target: Target) => {
    if (found) return;
    if (sameTarget(target, mistake.target)) {
      setFound(true);
      onFinish();
    } else if (!missed.some((m) => sameTarget(m, target))) {
      setMissed([...missed, target]);
      addMistake();
    }
  };

  return (
    <>
      <StageHead title={found ? 'Помилку знайдено' : 'Знайди помилку'} />
      <Sheet
        solution={shown}
        shown={steps.length - 1}
        writing={null}
        picks={{
          missed,
          fixed: found ? mistake.target : null,
          disabled: found,
          onPick: pick,
        }}
      />
      <Explain
        done={found}
        text={
          found
            ? explainMistake(solution, mistake)
            : missed.length
              ? 'Тут помилки немає. Спробуй ще раз.'
              : 'У розв’язку є одна помилка, а подальші обчислення зроблено вже з нею. Натисни на число, де її зроблено.'
        }
      />
      {!found && (
        <div className="step-nav">
          <span className="muted">Помилок: {mistakes}</span>
        </div>
      )}
    </>
  );
}
