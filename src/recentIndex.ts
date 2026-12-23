/**
 * The saved form of the recent list. Paths are stored relative to the outputs folder,
 * because iOS can move the app's container (and so every absolute path) on an update.
 */
export interface StoredItem { name: string; path: string; size: number; at: number }

function decode(s: string): string {
  try { return decodeURIComponent(s); } catch { return s; }
}

/** Reads the saved list, converting entries from build 3, which stored absolute URIs. */
export function parseIndex(json: string): StoredItem[] {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { return []; }
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((i): StoredItem[] => {
    if (!i || typeof i.name !== 'string') return [];
    const path = typeof i.path === 'string' ? i.path
      : typeof i.uri === 'string' ? decode(i.uri.split('/').pop() ?? '') : '';
    return path ? [{ name: i.name, path, size: Number(i.size) || 0, at: Number(i.at) || 0 }] : [];
  });
}

/** Runs jobs one at a time, so that parallel saves don't overwrite each other's list. */
export function serialQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(job: () => Promise<T>): Promise<T> => {
    const next = tail.then(job, job);
    tail = next.catch(() => {});
    return next;
  };
}
