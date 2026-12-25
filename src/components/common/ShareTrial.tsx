import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Ellipsis, Flag, Link2, Share2 } from 'lucide-react';
import { copyText } from '../../lib/browserTools';

/**
 * Trial (2026-12-25, local dev server only, pinned preview pages): where "Share this tool" and "Report a problem" go
 * instead of the tile under the tool. A built site always shows "today". Remove this file and its uses in ToolLayout
 * once one is chosen.
 */
export const SHARE_TRIALS = [
  { id: 'today', name: 'Today: tile under the tool' },
  { id: 'buttons', name: 'A. Buttons beside Pin' },
  { id: 'menu', name: 'B. More menu' },
  { id: 'links', name: 'C. Small links at the top' },
  { id: 'end', name: 'D. Tile at the end of the page' },
] as const;
export type ShareTrial = (typeof SHARE_TRIALS)[number]['id'];

const KEY = 'share-layout-trial';
const listeners = new Set<() => void>();
const read = (): ShareTrial => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'today';
  const saved = window.localStorage.getItem(KEY);
  return SHARE_TRIALS.find((trial) => trial.id === saved)?.id ?? 'buttons';
};
let current: ShareTrial = read();
const setTrial = (id: ShareTrial) => { current = id; window.localStorage.setItem(KEY, id); listeners.forEach((listener) => listener()); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function useShareTrial(on: boolean): ShareTrial {
  const trial = useSyncExternalStore(subscribe, () => current, () => 'today' as ShareTrial);
  return import.meta.env.DEV && on ? trial : 'today';
}

export const ShareTrialSwitcher: React.FC<{ trial: ShareTrial }> = ({ trial }) => (
  <div role="group" aria-label="Try where share and report go" className="fixed bottom-3 left-1/2 z-[60] flex max-w-[96vw] -translate-x-1/2 gap-1 overflow-x-auto rounded-xl bg-stone-900 p-1 shadow-xl print:hidden">
    {SHARE_TRIALS.map(({ id, name }) => (
      <button key={id} type="button" aria-pressed={trial === id} onClick={() => setTrial(id)} className={`min-h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold ${trial === id ? 'bg-white text-stone-900' : 'text-stone-200 hover:bg-stone-700'}`}>{name}</button>
    ))}
  </div>
);

/** The same two actions as ShareToolBar: share (or copy) the page address, and open the contact page about this tool. */
function useShareActions(title: string) {
  const [copied, setCopied] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      if (canShare) { await navigator.share({ title, url }); return; }
      await copyText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { /* closed without sharing, or copying was refused */ }
  };
  const report = () => navigate(`/contact?tool=${encodeURIComponent(title)}&path=${encodeURIComponent(pathname)}`);
  const shareLabel = copied ? 'Link copied' : canShare ? 'Share' : 'Copy link';
  const ShareIcon = canShare ? Share2 : Link2;
  return { share, report, shareLabel, ShareIcon };
}

const headerButton = 'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-500 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 print:hidden';

/** A: Share and Report as two more buttons in the row with Pin and Focus mode. */
export const ShareHeaderButtons: React.FC<{ title: string }> = ({ title }) => {
  const { share, report, shareLabel, ShareIcon } = useShareActions(title);
  return (
    <>
      <button type="button" onClick={() => void share()} className={headerButton}><ShareIcon className="h-3.5 w-3.5" aria-hidden="true" />{shareLabel}</button>
      <button type="button" onClick={report} className={headerButton} title="Report a problem or suggest an idea"><Flag className="h-3.5 w-3.5" aria-hidden="true" />Report</button>
    </>
  );
};

/** B: one "More" button after Focus mode that opens a small menu with both actions. */
export const ShareMoreMenu: React.FC<{ title: string }> = ({ title }) => {
  const { share, report, shareLabel, ShareIcon } = useShareActions(title);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const item = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-stone-800 hover:bg-stone-100';
  return (
    <div ref={box} className="relative print:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="More" title="More" className={`${headerButton} px-2.5`}><Ellipsis className="h-4 w-4" aria-hidden="true" /></button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1.5 w-64 rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg">
          <button type="button" role="menuitem" onClick={() => { void share(); }} className={item}><ShareIcon className="h-4 w-4 text-stone-500" aria-hidden="true" />{shareLabel === 'Share' ? 'Share this tool' : shareLabel}</button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); report(); }} className={item}><Flag className="h-4 w-4 text-stone-500" aria-hidden="true" />Report a problem or suggest an idea</button>
        </div>
      )}
    </div>
  );
};

/** C: two quiet text links at the right end of the row with the back link and "Stays in your browser". */
export const ShareTopLinks: React.FC<{ title: string }> = ({ title }) => {
  const { share, report, shareLabel, ShareIcon } = useShareActions(title);
  const link = 'inline-flex items-center gap-1 text-xs font-semibold text-stone-500 transition hover:text-orange-800 print:hidden';
  return (
    <span className="ml-auto flex items-center gap-3">
      <button type="button" onClick={() => void share()} className={link}><ShareIcon className="h-3.5 w-3.5" aria-hidden="true" />{shareLabel === 'Share' ? 'Share this tool' : shareLabel}</button>
      <span aria-hidden="true" className="text-stone-300">·</span>
      <button type="button" onClick={report} className={link}><Flag className="h-3.5 w-3.5" aria-hidden="true" />Report a problem</button>
    </span>
  );
};
