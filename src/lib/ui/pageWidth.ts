import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Tool layout trials (2026-12-25), on the local dev server only and only on the pages in TRIAL_PATHS. A built site always
 * shows "today", so nothing here changes the live site.
 *  today    the current page
 *  rail     header's width (1280px), the live preview pinned on the right down to the end of the page
 *  compact  the same, with the options in one tight column (one below the other) and more room around the preview
 *  split30, split25, split22  the whole window: the live preview takes the right 30%, 25% or 22% and stays pinned,
 *           the options and everything below them use the rest
 */
export const TOOL_TRIALS = [
  { id: 'today', name: 'Today' },
  { id: 'rail', name: 'Pinned preview' },
  { id: 'compact', name: 'Pinned + compact' },
  { id: 'split30', name: 'Split: preview 30%' },
  { id: 'split25', name: 'Split: preview 25%' },
  { id: 'split22', name: 'Split: preview 22%' },
] as const;
export type ToolTrial = (typeof TOOL_TRIALS)[number]['id'];

const TRIAL_PATHS = new Set(['/printable-paper-maker']);
const KEY = 'tool-layout-trial';
const listeners = new Set<() => void>();
const read = (): ToolTrial => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'today';
  const saved = window.localStorage.getItem(KEY);
  return TOOL_TRIALS.find((trial) => trial.id === saved)?.id ?? 'split25';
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
  const trial = useToolTrial();
  return trial === 'today' ? 'max-w-6xl' : SPLIT_WIDTH[trial] ? 'max-w-none' : 'max-w-7xl';
}

const SPLIT_WIDTH: Partial<Record<ToolTrial, string>> = { split30: 'max(30vw, 20rem)', split25: 'max(25vw, 18rem)', split22: 'max(22vw, 17rem)' };
/** Split trials: the preview column's width as a share of the window, or null in the other layouts. */
export function useSplitWidth(): string | null {
  return SPLIT_WIDTH[useToolTrial()] ?? null;
}
/** Split trials: ToolLayout sets --rail-w on the page box; everything below the tool leaves room for it. */
export const SPLIT_PAGE = 'relative lg:[&>*:not(header):not(.tool-workshop-controls)]:pr-[calc(var(--rail-w)+2rem)]';
export const SPLIT_COLUMN = 'lg:absolute lg:bottom-8 lg:right-4 lg:w-[var(--rail-w)] print:static';
/** The soft frame with room around the live preview (compact and split trials). */
export const PREVIEW_FRAME = 'lg:rounded-2xl lg:bg-stone-100 lg:p-3 lg:ring-1 lg:ring-stone-200';

/** Both pinned trials keep the live preview on the right down to the end of the page; the guide sits beside it. */
export function usePreviewRail(): boolean {
  return useToolTrial() !== 'today';
}

/** ToolLayout's page box when the preview rail is on: everything below the tool leaves room for the preview column and the gap. */
export const PREVIEW_RAIL_PAGE = 'relative lg:[&>*:not(header):not(.tool-workshop-controls)]:pr-[27rem]';
export const PREVIEW_RAIL_PAGE_ROOMY = 'relative lg:[&>*:not(header):not(.tool-workshop-controls)]:pr-[31rem]';
/** The maker's preview column when the rail is on: from its place beside the options down to the bottom of the page. */
export const PREVIEW_RAIL_COLUMN = 'lg:absolute lg:bottom-8 lg:right-4 lg:w-[26rem] print:static';
/** Compact trial: a wider column, so the panel sits in a soft frame with room around it. */
export const PREVIEW_RAIL_COLUMN_ROOMY = 'lg:absolute lg:bottom-8 lg:right-4 lg:w-[29rem] print:static';
