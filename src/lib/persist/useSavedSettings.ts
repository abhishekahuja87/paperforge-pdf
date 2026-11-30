import { useMemo, type Dispatch, type SetStateAction } from 'react';
import { usePersisted } from '../screens/usePersisted';

/**
 * Settings and typed text kept in this browser, so a refresh does not wipe what a person has typed.
 * Nothing is saved until the person changes something. Reset (see `clear`) goes back to the defaults.
 *
 * - `make` builds the defaults (for example today's date).
 * - `fresh` lists keys that always start from the defaults, such as a date that would be stale tomorrow, or a value
 *   that comes from the page address.
 * - A saved value of the wrong type for its key is ignored, so an old or damaged copy cannot break the page.
 * Never use this for passwords, files, photos or personal records: only for plain settings and text of low value.
 */
export function useSavedSettings<T extends object>(key: string, make: () => T, fresh: readonly (keyof T)[] = []): [T, Dispatch<SetStateAction<T>>, () => void] {
  const defaults = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const read = (value: unknown): T | null => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const saved = value as Record<string, unknown>;
    const out = { ...defaults } as Record<string, unknown>;
    for (const name of Object.keys(defaults)) {
      if ((fresh as readonly string[]).includes(name)) continue;
      const mine = (defaults as Record<string, unknown>)[name];
      const theirs = saved[name];
      if (theirs === undefined) continue;
      if (typeof theirs !== typeof mine || Array.isArray(theirs) !== Array.isArray(mine) || (theirs === null) !== (mine === null)) continue;
      out[name] = theirs;
    }
    return out as T;
  };
  const [state, setState] = usePersisted<T>(key, defaults, read);
  return [state, setState, () => setState(make())];
}
