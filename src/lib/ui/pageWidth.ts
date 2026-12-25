import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Tool layout trials (2026-12-25), on the local dev server only and only on the pages in TRIAL_PATHS. A built site always
 * shows "today", the current layout, so nothing here changes the live site.
 *  today      the current page
 *  rail       wider page, the preview pinned on the right to the end of the page
 *  workspace  wider page, the tool exactly one screen tall: options scroll in their own box beside the preview
 *  tabs       wider page, one screen tall, one step at a time chosen from a row of tabs
 *  columns    wider page, one screen tall: a list of steps, the chosen step's options, the preview
 */
export const TOOL_TRIALS = [
  { id: 'today', name: 'Today' },
  { id: 'rail', name: 'Pinned preview' },
  { id: 'workspace', name: 'A. One screen' },
  { id: 'tabs', name: 'B. Step tabs' },
  { id: 'columns', name: 'C. Three columns' },
] as const;
export type ToolTrial = (typeof TOOL_TRIALS)[number]['id'];

const TRIAL_PATHS = new Set(['/printable-paper-maker']);
const KEY = 'tool-layout-trial';
const listeners = new Set<() => void>();
const read = (): ToolTrial => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'today';
  const saved = window.localStorage.getItem(KEY);
  return TOOL_TRIALS.find((trial) => trial.id === saved)?.id ?? 'workspace';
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

/** Rail trial: the preview stays pinned on the right down to the end of the page, the guide sits beside it. */
export function usePreviewRail(): boolean {
  return useToolTrial() === 'rail';
}

/** The trials where the tool is exactly one screen tall. */
export const isOneScreen = (trial: ToolTrial): boolean => trial === 'workspace' || trial === 'tabs' || trial === 'columns';

/** ToolLayout's page box when the preview rail is on: everything below the tool leaves room for the 26rem panel and the gap. */
export const PREVIEW_RAIL_PAGE = 'relative lg:[&>*:not(header):not(.tool-workshop-controls)]:pr-[27rem]';
/** The maker's preview column when the rail is on: from its place beside the options down to the bottom of the page. */
export const PREVIEW_RAIL_COLUMN = 'lg:absolute lg:bottom-8 lg:right-4 lg:w-[26rem] print:static';
/** One-screen trials: the tool's height on a computer, the window less the sticky header and a small gap. */
export const ONE_SCREEN_HEIGHT = 'lg:h-[calc(100vh-5.5rem)]';
