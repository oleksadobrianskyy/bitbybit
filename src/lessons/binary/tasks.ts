import type { Mistake } from './solution';

/** Numbers for the «Самостійно» tasks. */
export const selfTasks = ['1011', '11010', '101101'];

/** Solutions with one mistake for the «Знайди помилку» tasks. */
export const findTasks: { binary: string; mistake: Mistake }[] = [
  {
    /* номер розряду: 1101₂, розряд першої цифри записано як 4 */
    binary: '1101',
    mistake: { target: { part: 'positions', index: 0 }, value: 4 },
  },
  {
    /* показник степеня: 1·2¹ записано як 1·2² */
    binary: '10011',
    mistake: { target: { part: 'exponents', index: 3 }, value: 2 },
  },
  {
    /* доданок: 1·2³ записано як 0 */
    binary: '11010',
    mistake: { target: { part: 'products', index: 1 }, value: 0 },
  },
  {
    /* сума: 32 + 0 + 8 + 0 + 2 + 1 записано як 47 */
    binary: '101011',
    mistake: { target: { part: 'sum' }, value: 47 },
  },
];

export const DEMO_DEFAULT = '101101';
