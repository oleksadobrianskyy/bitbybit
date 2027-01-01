import type { FileNode, WindowsState } from '../../tools/windows/types';

/** What the sandbox remembers during a task: full names of files and folders that were in the recycle bin. */
export interface TaskHistory {
  seenInBin: Set<string>;
}

/** One action of a task and how to check it in the sandbox file tree. */
export interface TaskAction {
  text: string;
  done(state: WindowsState, history: TaskHistory): boolean;
}

export interface SandboxTask {
  title: string;
  actions: TaskAction[];
}

function child(folder: FileNode | undefined, name: string, ext = '') {
  return folder?.kids.find(
    (node) =>
      node.name === name &&
      node.ext === ext &&
      (ext ? node.kind === 'file' : node.kind === 'dir'),
  );
}

const desktop = (state: WindowsState) => state.desk;
const special = (key: string) => (state: WindowsState) =>
  state.by[state.sp[key]];

const documents = special('docs');
const downloads = special('down');
const pictures = special('pics');

export function fullName(node: FileNode): string {
  return node.ext ? node.name + '.' + node.ext : node.name;
}

const inBin = (state: WindowsState, name: string) =>
  state.bin.kids.some((node) => fullName(node) === name);
const archive = (state: WindowsState) => child(desktop(state), 'Архів');

export const tasks: SandboxTask[] = [
  {
    title: 'Створення і копіювання',
    actions: [
      {
        text: 'Створи на робочому столі папку «Мої файли».',
        done: (state) => !!child(desktop(state), 'Мої файли'),
      },
      {
        text: 'Скопіюй файл «Розклад» (Розклад.png) з робочого стола в папку «Мої файли». Файл має залишитися і на робочому столі.',
        done: (state) =>
          !!child(child(desktop(state), 'Мої файли'), 'Розклад', 'png') &&
          !!child(desktop(state), 'Розклад', 'png'),
      },
    ],
  },
  {
    title: 'Перейменування і переміщення',
    actions: [
      {
        text: 'У папці «Документи» перейменуй файл «Рецепт» (Рецепт.txt) на «Млинці» (Млинці.txt).',
        done: (state) =>
          !!child(documents(state), 'Млинці', 'txt') &&
          !child(documents(state), 'Рецепт', 'txt'),
      },
      {
        text: 'Перемісти файл «Лист_бабусі» (Лист_бабусі.docx) з папки «Документи» на робочий стіл.',
        done: (state) =>
          !!child(desktop(state), 'Лист_бабусі', 'docx') &&
          !child(documents(state), 'Лист_бабусі', 'docx'),
      },
    ],
  },
  {
    title: 'Папки і видалення',
    actions: [
      {
        text: 'Створи в папці «Документи» папку «Домашні завдання».',
        done: (state) => !!child(documents(state), 'Домашні завдання'),
      },
      {
        text: 'Перемісти файл «Лист_бабусі» (Лист_бабусі.docx) з папки «Документи» в папку «Домашні завдання».',
        done: (state) =>
          !!child(
            child(documents(state), 'Домашні завдання'),
            'Лист_бабусі',
            'docx',
          ) && !child(documents(state), 'Лист_бабусі', 'docx'),
      },
      {
        text: 'Видали файл «Інструкція» (Інструкція.pdf) з папки «Завантаження».',
        done: (state) => !child(downloads(state), 'Інструкція', 'pdf'),
      },
    ],
  },
  {
    title: 'Архів і кошик',
    actions: [
      {
        text: 'Створи на робочому столі папку «Архів».',
        done: (state) => !!archive(state),
      },
      {
        text: 'Перемісти папки «8А» і «9А» з робочого стола в папку «Архів».',
        done: (state) =>
          !!child(archive(state), '8А') &&
          !!child(archive(state), '9А') &&
          !child(desktop(state), '8А') &&
          !child(desktop(state), '9А'),
      },
      {
        text: 'Скопіюй файл «Канікули» (Канікули.png) з папки «Зображення» в папку «Архів».',
        done: (state) =>
          !!child(archive(state), 'Канікули', 'png') &&
          !!child(pictures(state), 'Канікули', 'png'),
      },
      {
        text: 'Видали в кошик файли «Рецепт» (Рецепт.txt) і «Лист_бабусі» (Лист_бабусі.docx) з папки «Документи».',
        done: (_, history) =>
          history.seenInBin.has('Рецепт.txt') &&
          history.seenInBin.has('Лист_бабусі.docx'),
      },
      {
        text: 'Відкрий «Кошик» і віднови файл «Лист_бабусі» (Лист_бабусі.docx).',
        done: (state, history) =>
          history.seenInBin.has('Лист_бабусі.docx') &&
          !inBin(state, 'Лист_бабусі.docx'),
      },
      {
        text: 'Перемісти відновлений файл «Лист_бабусі» (Лист_бабусі.docx) з папки «Документи» в папку «Архів».',
        done: (state, history) =>
          history.seenInBin.has('Лист_бабусі.docx') &&
          !!child(archive(state), 'Лист_бабусі', 'docx') &&
          !child(documents(state), 'Лист_бабусі', 'docx'),
      },
      {
        text: 'Видали остаточно файл «Рецепт» (Рецепт.txt) з кошика (очистити кошик).',
        done: (state, history) =>
          history.seenInBin.has('Рецепт.txt') &&
          !inBin(state, 'Рецепт.txt') &&
          !child(documents(state), 'Рецепт', 'txt'),
      },
    ],
  },
];
