import { useEffect, useRef, useState } from 'react';
import { awardTask, pointsFor, pointsWord } from '../../app/profile';
import { WindowsEngine, WindowsProjector } from '../../tools/windows';
import { fullName, tasks, type TaskHistory } from './tasks';

type Check =
  | { kind: 'missing'; items: string[] }
  | { kind: 'done'; points: number; added: number };

export function SandboxLesson({ lessonId }: { lessonId: string }) {
  const [taskIndex, setTaskIndex] = useState(0);
  const [failed, setFailed] = useState(0);
  const [check, setCheck] = useState<Check | null>(null);
  const task = tasks[taskIndex];
  const solved = check?.kind === 'done';
  const history = useRef<TaskHistory>({ seenInBin: new Set() });

  /* The check needs to know what was deleted, because a restored file looks as if it was never deleted. */
  useEffect(() => {
    const remember = () =>
      WindowsEngine.state().bin.kids.forEach((node) =>
        history.current.seenInBin.add(fullName(node)),
      );
    remember();
    return WindowsEngine.subscribe(remember);
  }, []);

  const startTask = (index: number) => {
    WindowsEngine.toolbar('reset');
    history.current = { seenInBin: new Set() };
    setTaskIndex(index);
    setFailed(0);
    setCheck(null);
  };

  const verify = () => {
    const state = WindowsEngine.state();
    if (!state.root) return;
    const missing = task.actions
      .filter((action) => !action.done(state, history.current))
      .map((action) => action.text);
    if (missing.length) {
      setFailed(failed + 1);
      setCheck({ kind: 'missing', items: missing });
      return;
    }
    const points = pointsFor(failed);
    const added = awardTask(lessonId, taskIndex, points);
    setCheck({ kind: 'done', points, added });
  };

  return (
    <div className="lesson">
      <section className="card task">
        <div className="task-head">
          <span className="step-no">
            Завдання {taskIndex + 1} з {tasks.length}
          </span>
          <h2>{task.title}</h2>
        </div>
        <ol className="task-list">
          {task.actions.map((action) => (
            <li key={action.text}>{action.text}</li>
          ))}
        </ol>
        <div className="actions">
          <button
            type="button"
            className="btn"
            disabled={solved}
            onClick={verify}
          >
            Перевірити виконання
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => startTask(taskIndex)}
          >
            Почати завдання знову
          </button>
          {solved && (
            <button
              type="button"
              className="btn"
              onClick={() => startTask((taskIndex + 1) % tasks.length)}
            >
              {taskIndex === tasks.length - 1
                ? 'Повернутися до завдання 1'
                : 'Наступне завдання'}
            </button>
          )}
        </div>
        {check?.kind === 'missing' && (
          <div className="msg bad">
            Ще не виконано:
            <ul>
              {check.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
        {check?.kind === 'done' && (
          <p className="msg good">
            Завдання виконано!{' '}
            {check.added === check.points
              ? `Ти отримуєш ${check.points} ${pointsWord(check.points)}.`
              : check.added > 0
                ? `Результат кращий, ніж минулого разу: +${check.added} ${pointsWord(check.added)}.`
                : 'Бали за це завдання вже зараховано раніше.'}
          </p>
        )}
      </section>
      <WindowsProjector
        controller={WindowsEngine}
        sub={null}
        onPresetChange={() => {}}
      />
    </div>
  );
}
