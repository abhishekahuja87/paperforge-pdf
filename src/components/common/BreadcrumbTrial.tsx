import React, { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

/**
 * Trial (2026-12-25, local dev server only, pinned preview pages): looks for the breadcrumb and the "Stays in your
 * browser" line above the title. A built site always shows "trail". Remove the switcher and the unused looks once one
 * is chosen.
 */
export const CRUMB_TRIALS = [
  { id: 'trail', name: 'A. Trail, then the promise' },
  { id: 'split', name: 'B. Trail left, green badge right' },
  { id: 'home', name: 'C. Home icon and slashes' },
  { id: 'below', name: 'D. Promise under the description' },
] as const;
export type CrumbTrial = (typeof CRUMB_TRIALS)[number]['id'];

const KEY = 'crumb-layout-trial';
const listeners = new Set<() => void>();
const read = (): CrumbTrial => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'trail';
  const saved = window.localStorage.getItem(KEY);
  return CRUMB_TRIALS.find((trial) => trial.id === saved)?.id ?? 'trail';
};
let current: CrumbTrial = read();
const setTrial = (id: CrumbTrial) => { current = id; window.localStorage.setItem(KEY, id); listeners.forEach((listener) => listener()); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function useCrumbTrial(): CrumbTrial {
  return useSyncExternalStore(subscribe, () => current, () => 'trail' as CrumbTrial);
}

export const CrumbTrialSwitcher: React.FC<{ trial: CrumbTrial }> = ({ trial }) => (
  <div role="group" aria-label="Try breadcrumb looks" className="fixed bottom-3 left-1/2 z-[60] flex max-w-[96vw] -translate-x-1/2 gap-1 overflow-x-auto rounded-xl bg-stone-900 p-1 shadow-xl print:hidden">
    {CRUMB_TRIALS.map(({ id, name }) => (
      <button key={id} type="button" aria-pressed={trial === id} onClick={() => setTrial(id)} className={`min-h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold ${trial === id ? 'bg-white text-stone-900' : 'text-stone-200 hover:bg-stone-700'}`}>{name}</button>
    ))}
  </div>
);

/**
 * All tools › topic › this tool. The tool's own name (before any ":") is the last, unlinked step and is left out on a
 * phone, where the trail would wrap. It matches the BreadcrumbList in the page data.
 */
export const ToolCrumbs: React.FC<{ trial: CrumbTrial; allTools: string; parent: { path: string; label: string } | null; title: string }> = ({ trial, allTools, parent, title }) => {
  const slashes = trial === 'home';
  const sep = slashes
    ? <span aria-hidden="true" className="text-stone-300">/</span>
    : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />;
  const link = 'rounded transition hover:text-orange-800 hover:underline hover:underline-offset-2';
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 print:hidden">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-semibold text-stone-500">
        <li>
          <Link to="/" className={`${link} inline-flex items-center gap-1`}>
            {slashes && <Home className="h-3.5 w-3.5" aria-hidden="true" />}
            {allTools}
          </Link>
        </li>
        {parent && <li className="flex min-w-0 items-center gap-1.5">{sep}<Link to={parent.path} className={link}>{parent.label}</Link></li>}
        <li className="hidden min-w-0 items-center gap-1.5 sm:flex">{sep}<span aria-current="page" className="truncate text-stone-800">{title.split(':')[0]}</span></li>
      </ol>
    </nav>
  );
};
