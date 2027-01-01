/** All site data is kept under this prefix; the origin can be shared with other GitHub Pages sites. */
const PREFIX = 'bitbybit.';

/** Browser storage can be unavailable (private mode, file://), so every access is guarded. */
export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* The lesson still works without saving. */
  }
}

/** Deletes everything the site saved: points, lesson session and any cached responses. */
export function clearSiteStorage(): void {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      Object.keys(storage)
        .filter((key) => key.startsWith(PREFIX))
        .forEach((key) => storage.removeItem(key));
    } catch {
      /* Storage is unavailable, nothing was saved. */
    }
  }
  try {
    caches
      ?.keys()
      .then((names) =>
        names
          .filter((name) => name.startsWith(PREFIX))
          .forEach((name) => caches.delete(name)),
      )
      .catch(() => {});
  } catch {
    /* Cache Storage is unavailable. */
  }
}
