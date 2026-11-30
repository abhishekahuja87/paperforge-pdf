import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * A drop-in for `useState` that keeps a plain value (text, number, yes/no) in this browser, so a refresh does not wipe it.
 * Nothing is written until the person changes the value. A saved value of the wrong type is ignored.
 * For a value that can only be one of a few words, pass `allowed` so an old or damaged copy cannot break the page.
 * Use it only for settings and typed numbers or text of low value. Never for passwords, files, photos, names of people,
 * addresses, money records, health or ID details.
 * The tool must be wrapped with `withKept` (see KeptTool) so it has one "Clear saved" button and a note.
 */
const PREFIX = 'mdu_kept_';
const slot = (tool: string, name: string) => `${PREFIX}${tool}_${name}_v1`;

export function useKeptState<T extends string | number | boolean>(tool: string, name: string, initial: T, allowed?: readonly T[]): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(slot(tool, name));
      if (raw === null) return initial;
      const saved = JSON.parse(raw) as unknown;
      if (typeof saved !== typeof initial) return initial;
      if (typeof saved === 'string' && saved.length > 500) return initial;
      if (typeof saved === 'number' && !Number.isFinite(saved)) return initial;
      if (allowed && !allowed.includes(saved as T)) return initial;
      return saved as T;
    } catch { return initial; }
  });
  const set: Dispatch<SetStateAction<T>> = useCallback((next) => {
    setValue((old) => {
      const result = typeof next === 'function' ? (next as (previous: T) => T)(old) : next;
      try { window.localStorage.setItem(slot(tool, name), JSON.stringify(result)); } catch { /* storage full or blocked: skip */ }
      return result;
    });
  }, [tool, name]);
  return [value, set];
}

/** Removes everything a tool kept. */
export function clearKept(tool: string): void {
  try {
    const own = `${PREFIX}${tool}_`;
    for (const key of Object.keys(window.localStorage)) if (key.startsWith(own)) window.localStorage.removeItem(key);
  } catch { /* ignore */ }
}
