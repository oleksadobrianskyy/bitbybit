import { buildSolution, makeMistake, type Mistake } from './solution';

/** Lengths of the numbers in the «Самостійно» tasks: from easy to harder. */
const SELF_LENGTHS = [4, 5, 6];
/** Lengths of the numbers in the «Знайди помилку» tasks. */
const FIND_LENGTHS = [5, 6];

export interface BinaryTasks {
  self: string[];
  find: { binary: string; mistake: Mistake }[];
}

function randomBinary(length: number, taken: Set<string>): string {
  for (;;) {
    let binary = '1';
    for (let i = 1; i < length; i++) binary += Math.random() < 0.5 ? '0' : '1';
    /* a number of only ones or only one 1 teaches little */
    const ones = [...binary].filter((d) => d === '1').length;
    if (ones > 1 && ones < length && !taken.has(binary)) {
      taken.add(binary);
      return binary;
    }
  }
}

function generate(): BinaryTasks {
  const taken = new Set<string>();
  return {
    self: SELF_LENGTHS.map((length) => randomBinary(length, taken)),
    find: FIND_LENGTHS.map((length) => {
      const binary = randomBinary(length, taken);
      return { binary, mistake: makeMistake(buildSolution(binary)) };
    }),
  };
}

/*
 * New numbers every time the topic page is opened or the site is reloaded,
 * so that pupils sitting next to each other get different tasks.
 */
let current = generate();

export function newTasks(): BinaryTasks {
  current = generate();
  return current;
}

export function tasks(): BinaryTasks {
  return current;
}

export const SELF_COUNT = SELF_LENGTHS.length;
export const FIND_COUNT = FIND_LENGTHS.length;

export const DEMO_DEFAULT = '101101';
