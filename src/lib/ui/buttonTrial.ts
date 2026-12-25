import { useSyncExternalStore } from 'react';

/**
 * Trial (2026-12-25): ways to arrange the buttons around the live preview, on the local dev server only. A built site
 * always shows "today". Remove this file, ButtonTrialSwitcher and the trial branches in PaperMaker once one is chosen.
 */
export const BUTTON_TRIALS = [
  { id: 'today', name: 'Today' },
  { id: 'mix', name: 'E. Mix: Download + joined Print/Share' },
  { id: 'top', name: 'A. Small tools on top' },
  { id: 'labels', name: 'B. Labelled buttons' },
  { id: 'bar', name: 'C. Joined bar + footer' },
  { id: 'pair', name: 'D. Download and Print side by side' },
] as const;
export type ButtonTrial = (typeof BUTTON_TRIALS)[number]['id'];

const KEY = 'button-layout-trial';
const listeners = new Set<() => void>();
const read = (): ButtonTrial => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'today';
  const saved = window.localStorage.getItem(KEY);
  return BUTTON_TRIALS.find((trial) => trial.id === saved)?.id ?? 'mix';
};
let current: ButtonTrial = read();

export function setButtonTrial(id: ButtonTrial): void {
  current = id;
  window.localStorage.setItem(KEY, id);
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** The arrangement to show; "today" on the built site or when `on` is false. */
export function useButtonTrial(on: boolean): ButtonTrial {
  const trial = useSyncExternalStore(subscribe, () => current, () => 'today' as ButtonTrial);
  return import.meta.env.DEV && on ? trial : 'today';
}
