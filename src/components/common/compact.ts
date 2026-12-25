import { createContext, useContext } from 'react';

/**
 * Trial (2026-12-25, "print dialog" layout): inside this context the shared fields draw as one short row each, the
 * label on the left and the choice on the right, like a browser's print window, so all of a maker's options fit
 * beside the preview in one screen. Off everywhere else, so nothing changes outside the trial.
 */
export const CompactContext = createContext(false);
export const useCompact = (): boolean => useContext(CompactContext);
export const compactRow = 'flex min-h-9 items-center gap-3 text-xs font-semibold text-slate-700';
export const compactLabel = 'w-32 shrink-0 leading-4';
export const compactSelect = 'min-h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-900';
