import { useSyncExternalStore } from 'react';
import { clearSiteStorage, readJson, writeJson } from './storage';

const KEY = 'bitbybit.profile';

interface StudentProfile {
  lessonPoints: Record<string, number>;
  /** Best result for each task, key "<lessonId>/<task number>". */
  taskPoints?: Record<string, number>;
}

const listeners = new Set<() => void>();
let profile: StudentProfile = readJson<StudentProfile>(KEY, {
  lessonPoints: {},
});

function update(next: StudentProfile) {
  profile = next;
  listeners.forEach((listener) => listener());
}

export function getPoints(lessonId: string): number {
  return profile.lessonPoints[lessonId] ?? 0;
}

export function setPoints(lessonId: string, points: number): void {
  update({
    ...profile,
    lessonPoints: { ...profile.lessonPoints, [lessonId]: points },
  });
  writeJson(KEY, profile);
}

export function addPoints(lessonId: string, points: number): void {
  setPoints(lessonId, getPoints(lessonId) + points);
}

/**
 * A task counts once: solving it again adds points only when the result is better.
 * Returns how many points were added.
 */
export function awardTask(
  lessonId: string,
  task: number | string,
  points: number,
): number {
  const key = `${lessonId}/${task}`;
  const best = profile.taskPoints?.[key] ?? 0;
  if (points <= best) return 0;
  profile = {
    ...profile,
    taskPoints: { ...profile.taskPoints, [key]: points },
  };
  addPoints(lessonId, points - best);
  return points - best;
}

/** Removes all points and the saved lesson session. */
export function clearAllPoints(): void {
  clearSiteStorage();
  update({ lessonPoints: {} });
}

function useProfile(): StudentProfile {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => profile,
  );
}

export function useLessonPoints(lessonId: string): number {
  return useProfile().lessonPoints[lessonId] ?? 0;
}

/** Best result for one task of a lesson, 0 when it is not solved yet. */
export function useTaskPoints(lessonId: string, task: number | string): number {
  return useProfile().taskPoints?.[`${lessonId}/${task}`] ?? 0;
}

export function useTotalPoints(lessonIds?: string[]): number {
  const { lessonPoints } = useProfile();
  return Object.entries(lessonPoints)
    .filter(([id]) => !lessonIds || lessonIds.includes(id))
    .reduce((total, [, points]) => total + points, 0);
}

/** Points for finishing a task worth `max` points: every mistake takes one point, at least one is left. */
export function pointsFor(mistakes: number, max = 3): number {
  return Math.max(1, max - mistakes);
}

export function pointsWord(points: number): string {
  const last = points % 10,
    lastTwo = points % 100;
  if (last === 1 && lastTwo !== 11) return 'бал';
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'бали';
  return 'балів';
}
