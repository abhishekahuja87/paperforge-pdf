import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Tool layout trials (2026-12-25), on the local dev server only and only on the pages in TRIAL_PATHS. A built site always
 * shows "today", the current layout, so nothing here changes the live site.
 *  today    the current page
 *  columns  one screen: a list of steps, the chosen step's options, the preview
 *  print    one screen like a print window: every option as one short row (label left, choice right)
 *  single   one screen: the numbered steps, only one open at a time, all titles always visible
 *  icons    one screen like a design app: a thin bar of step icons, one step's options, a larger preview
 */
export const TOOL_TRIALS = [
  { id: 'today', name: 'Today' },
  { id: 'columns', name: 'C. Three columns' },
  { id: 'print', name: 'D. Print window' },
  { id: 'single', name: 'E. One step open' },
  { id: 'icons', name: 'F. Icon bar' },
] as const;
export type ToolTrial = (typeof TOOL_TRIALS)[number]['id'];

// The paper maker and its paper pages, so picking another paper keeps the trial.
const TRIAL_PATHS = new Set(['/printable-paper-maker', '/dot-grid-paper-generator', '/graph-paper-generator', '/cornell-notes-template', '/hexagon-graph-paper-generator', '/calligraphy-practice-sheet-generator', '/cross-stitch-pattern-grid-generator']);
const KEY = 'tool-layout-trial';
const listeners = new Set<() => void>();
const read = (): ToolTrial => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'today';
  const saved = window.localStorage.getItem(KEY);
  return TOOL_TRIALS.find((trial) => trial.id === saved)?.id ?? 'print';
};
let current: ToolTrial = read();

export function setToolTrial(id: ToolTrial): void {
  current = id;
  window.localStorage.setItem(KEY, id);
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export const isTrialPage = (pathname: string): boolean => import.meta.env.DEV && TRIAL_PATHS.has(pathname.replace(/\/+$/, '') || '/');

/** The trial shown on this page ("today" everywhere else and on the built site). */
export function useToolTrial(): ToolTrial {
  const { pathname } = useLocation();
  const trial = useSyncExternalStore(subscribe, () => current, () => 'today' as ToolTrial);
  return isTrialPage(pathname) ? trial : 'today';
}

/** Tailwind max-width class for a wide tool page: the header's width (1280px) in the trials, max-w-6xl otherwise. */
export function useWidePageClass(): string {
  return useToolTrial() === 'today' ? 'max-w-6xl' : 'max-w-7xl';
}

/** In every trial the tool is exactly one screen tall on a computer: the window less the sticky header and a small gap. */
export const ONE_SCREEN_HEIGHT = 'lg:h-[calc(100vh-5.5rem)]';
