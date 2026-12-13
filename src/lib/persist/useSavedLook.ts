import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { usePersisted } from '../screens/usePersisted';

/** True when `value` has the same shape as `model`: the same kinds of values, checked all the way down. A model of undefined accepts a string or nothing. */
function sameShape(model: unknown, value: unknown): boolean {
  if (model === undefined) return value === undefined || typeof value === 'string';
  if (Array.isArray(model)) return Array.isArray(value) && value.every((item) => model.length === 0 || typeof item === typeof model[0]);
  if (model && typeof model === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    return Object.keys(model).every((name) => sameShape((model as Record<string, unknown>)[name], (value as Record<string, unknown>)[name]));
  }
  return typeof value === typeof model;
}

/**
 * Like `useSavedSettings`, but only the keys in `look` (paper size, colour, font, margins, binding) are kept in this browser.
 * Everything else, such as names, medicines and dates, starts empty on every visit, so nothing personal is stored.
 * Nothing is saved until the person changes something. `enabled` false (for example a shared link) ignores and skips saving.
 * The third value goes back to the defaults and forgets the saved look.
 */
export function useSavedLook<T extends object, K extends keyof T>(key: string, make: () => T, look: readonly K[], enabled = true): [T, Dispatch<SetStateAction<T>>, () => void] {
  const defaults = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const read = (value: unknown): Partial<Pick<T, K>> | null => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const saved = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const name of look as readonly string[]) {
      const mine = (defaults as Record<string, unknown>)[name];
      if (saved[name] === undefined || !sameShape(mine, saved[name])) continue;
      out[name] = saved[name];
    }
    return out as Partial<Pick<T, K>>;
  };
  const [kept, setKept] = usePersisted<Partial<Pick<T, K>>>(key, {}, read);
  const [rest, setRest] = useState<T>(make);
  const settings = enabled ? { ...rest, ...kept } as T : rest;
  const latest = useRef(settings);
  latest.current = settings;
  const setSettings: Dispatch<SetStateAction<T>> = (next) => {
    const value = typeof next === 'function' ? (next as (current: T) => T)(latest.current) : next;
    latest.current = value;
    setRest(value);
    if (!enabled) return;
    const picked: Partial<Pick<T, K>> = {};
    for (const name of look) picked[name] = value[name];
    setKept(picked);
  };
  return [settings, setSettings, () => { setRest(make()); setKept({}); }];
}
