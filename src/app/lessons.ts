export type LessonKind = 'sandbox' | 'steps';

export interface Grade {
  id: string;
  title: string;
  icon: string;
  description: string;
}

export interface Lesson {
  id: string;
  title: string;
  schoolYear: string;
  grade: string;
  topic: string;
  kind: LessonKind;
  icon: string;
  description: string;
}

export const grades: Grade[] = [
  {
    id: '5-6',
    title: '5–6 клас НУШ',
    icon: '🗂️',
    description: 'Файли і папки, робота в навчальній Windows.',
  },
  {
    id: '7-9',
    title: '7–9 клас НУШ',
    icon: '🔢',
    description: 'Кодування даних, двійкова система числення.',
  },
];

export const lessons: Lesson[] = [
  {
    id: 'sandbox-5',
    title: 'Пісочниця Windows',
    schoolYear: '5–6 клас НУШ',
    grade: '5-6',
    topic: 'Операції над файлами і папками',
    kind: 'sandbox',
    icon: '🪟',
    description:
      'Навчальна Windows: створюй, копіюй, переміщуй, перейменовуй і видаляй файли та папки.',
  },
  {
    id: 'binary-7',
    title: 'Двійкове кодування',
    schoolYear: '7–9 клас НУШ',
    grade: '7-9',
    topic: 'Кодування даних',
    kind: 'steps',
    icon: '💡',
    description:
      'Переведення двійкового числа в десяткове крок за кроком: розряди, розгорнута форма, доданки й сума.',
  },
];

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

export function findGrade(id: string): Grade | undefined {
  return grades.find((grade) => grade.id === id);
}

export function lessonsOf(gradeId: string): Lesson[] {
  return lessons.filter((lesson) => lesson.grade === gradeId);
}
