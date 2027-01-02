/**
 * Step-by-step conversion of a binary number to decimal, written the way it is written in a school notebook:
 * 101101₂ = 1·2⁵ + 0·2⁴ + 1·2³ + 1·2² + 0·2¹ + 1·2⁰
 *         = 1·32 + 0·16 + 1·8 + 1·4 + 0·2 + 1·1
 *         = 32 + 0 + 8 + 4 + 0 + 1 = 45₁₀
 */

/** What the student writes at each step after the number itself. */
export type Part = 'positions' | 'exponents' | 'powers' | 'products' | 'sum';

export interface Step {
  title: string;
  /** What the step adds to the notebook; the first step only writes the number. */
  part: Part | null;
  /** Hint shown after a wrong answer in the «Самостійно» mode. */
  hint: string;
}

export interface Solution {
  binary: string;
  digits: number[];
  /** Number of the digit's place, counted from the right starting with 0. */
  positions: number[];
  /** Power of two written in the expanded form (equals the position in a correct solution). */
  exponents: number[];
  /** Value of the power of two in every term. */
  powers: number[];
  products: number[];
  sum: number;
}

export const MAX_DIGITS = 16;

export const steps: Step[] = [
  {
    title: 'Записуємо число',
    part: null,
    hint: '',
  },
  {
    title: 'Нумеруємо розряди',
    part: 'positions',
    hint: 'Розряди нумерують справа наліво, а крайній правий має номер 0.',
  },
  {
    title: 'Записуємо розгорнуту форму',
    part: 'exponents',
    hint: 'Цифри переписуй з числа по черзі, а показник степеня двійки дорівнює номеру розряду цієї цифри.',
  },
  {
    title: 'Обчислюємо степені двійки',
    part: 'powers',
    hint: 'Обчисли 2 у вказаному степені: 2⁰ = 1, 2¹ = 2, 2² = 4, 2³ = 8, і кожен наступний степінь удвічі більший.',
  },
  {
    title: 'Обчислюємо доданки',
    part: 'products',
    hint: 'Помнож цифру на число після неї: 1 · 8 = 8, а 0 · 8 = 0.',
  },
  {
    title: 'Додаємо',
    part: 'sum',
    hint: 'Додай усі доданки з попереднього рядка.',
  },
];

export function buildSolution(binary: string): Solution {
  const digits = [...binary].map(Number);
  const positions = digits.map((_, index) => digits.length - 1 - index);
  const powers = positions.map((position) => 2 ** position);
  const products = digits.map((digit, index) => digit * powers[index]);
  return {
    binary,
    digits,
    positions,
    exponents: [...positions],
    powers,
    products,
    sum: products.reduce((total, value) => total + value, 0),
  };
}

/** Returns an error message, or null when the statement is a valid binary number. */
export function checkStatement(value: string): string | null {
  const text = value.trim();
  if (!text) return 'Введи двійкове число.';
  if (!/^[01]+$/.test(text))
    return 'Двійкове число може містити лише цифри 0 і 1.';
  if (text.length > MAX_DIGITS)
    return `Введи число, що має не більше ${MAX_DIGITS} цифр.`;
  return null;
}

/** A random statement from the site: 5–7 digits, starting with 1. */
export function randomStatement(previous?: string): string {
  for (;;) {
    const length = 5 + Math.floor(Math.random() * 3);
    let binary = '1';
    for (let i = 1; i < length; i++) binary += Math.random() < 0.5 ? '0' : '1';
    if (binary !== previous) return binary;
  }
}

/** A place in the notebook: one number of a row, or the sum. */
export type Target =
  { part: Exclude<Part, 'sum'>; index: number } | { part: 'sum' };

export function sameTarget(a: Target, b: Target): boolean {
  return (
    a.part === b.part && (a.part === 'sum' || a.index === (b as typeof a).index)
  );
}

export interface Mistake {
  target: Target;
  value: number;
}

/** One typical mistake for the «Знайди помилку» mode. */
export function makeMistake(solution: Solution): Mistake {
  const count = solution.digits.length;
  const any = () => Math.floor(Math.random() * count);
  const shift = (value: number) =>
    value === 0 || Math.random() < 0.5 ? value + 1 : value - 1;
  const ones = solution.digits.flatMap((d, i) => (d ? [i] : []));
  let kind = Math.floor(Math.random() * 5);
  /* a wrong power matters only for the digit 1 */
  if (kind === 1 && !ones.length) kind = 0;
  switch (kind) {
    case 0: {
      const index = any();
      return {
        target: { part: 'positions', index },
        value: shift(solution.positions[index]),
      };
    }
    case 1: {
      const index = ones[Math.floor(Math.random() * ones.length)];
      return {
        target: { part: 'exponents', index },
        value: shift(solution.exponents[index]),
      };
    }
    case 4: {
      /* 2ᵏ worked out as 2·k, or one power too far */
      const index = any();
      const k = solution.exponents[index];
      return {
        target: { part: 'powers', index },
        value: k >= 3 ? 2 * k : 2 ** (k + 1),
      };
    }
    case 2: {
      const index = any();
      const weight = 2 ** solution.positions[index];
      return {
        target: { part: 'products', index },
        /* 1·2ᵏ written as 0, or 0·2ᵏ written as 2ᵏ */
        value: solution.digits[index] ? 0 : weight,
      };
    }
    default: {
      const zero = solution.digits.indexOf(0);
      return {
        target: { part: 'sum' },
        value:
          zero >= 0
            ? solution.sum + 2 ** solution.positions[zero]
            : solution.sum - 1,
      };
    }
  }
}

/** The solution as the student sees it: one mistake, and the later values follow from it. */
export function withMistake(solution: Solution, mistake: Mistake): Solution {
  const { target } = mistake;
  const at = (part: Part, index: number) =>
    target.part === part && 'index' in target && target.index === index;
  const positions = solution.positions.map((value, index) =>
    at('positions', index) ? mistake.value : value,
  );
  const exponents = positions.map((value, index) =>
    at('exponents', index) ? mistake.value : value,
  );
  const powers = exponents.map((value, index) =>
    at('powers', index) ? mistake.value : 2 ** value,
  );
  const products = solution.digits.map((digit, index) =>
    at('products', index) ? mistake.value : digit * powers[index],
  );
  const sum =
    target.part === 'sum'
      ? mistake.value
      : products.reduce((total, value) => total + value, 0);
  return { ...solution, positions, exponents, powers, products, sum };
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = (value: number) =>
  [...String(value)].map((ch) => SUPERSCRIPT[Number(ch)]).join('');

/** Explanation under the notebook for the «Показати» mode. */
export function explain(solution: Solution, step: number): string {
  const { binary, positions, products, sum } = solution;
  switch (step) {
    case 0:
      return `Записуємо число ${binary}₂. Переведемо його в десяткову систему числення.`;
    case 1:
      return `Нумеруємо розряди справа наліво, починаючи з 0. Найстарший розряд має номер ${positions[0]}.`;
    case 2:
      return 'Записуємо розгорнуту форму: кожну цифру множимо на 2 у степені номера її розряду.';
    case 3:
      return (
        'Обчислюємо степені двійки: ' +
        positions.map((k) => `2${sup(k)} = ${2 ** k}`).join(', ') +
        '.'
      );
    case 4:
      return 'Множимо кожну цифру на степінь двійки: цифра 1 залишає число, а цифра 0 дає 0.';
    default:
      return `Додаємо доданки: ${products.join(' + ')} = ${sum}. Відповідь: ${binary}₂ = ${sum}₁₀.`;
  }
}

/** What was wrong, shown after the student found the mistake. */
export function explainMistake(solution: Solution, mistake: Mistake): string {
  const { target } = mistake;
  if (target.part === 'sum')
    return `Помилка в сумі: ${solution.products.join(' + ')} = ${solution.sum}, а не ${mistake.value}.`;
  const i = target.index;
  const k = solution.positions[i];
  if (target.part === 'positions')
    return `Помилка в номері розряду: ця цифра стоїть у розряді ${k}, а не ${mistake.value}.`;
  if (target.part === 'powers')
    return `Помилка в степені двійки: 2${sup(solution.exponents[i])} = ${solution.powers[i]}, а не ${mistake.value}.`;
  if (target.part === 'exponents')
    return `Помилка в показнику степеня: цифра розряду ${k} множиться на 2${sup(k)}, а не на 2${sup(mistake.value)}.`;
  return `Помилка в доданку: ${solution.digits[i]}·${solution.powers[i]} = ${solution.products[i]}, а не ${mistake.value}.`;
}
