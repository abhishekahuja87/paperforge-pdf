import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Ellipsis, Flag, Link2, Share2 } from 'lucide-react';
import { copyText } from '../../lib/browserTools';

/** Share (or copy) the page address, which carries nothing the person typed, and open the contact page about this tool. */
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

/**
 * The "⋯" button beside Pin and Focus mode on every tool page (25 Dec, replaces the "Found this useful?" tile under the
 * tool): a small menu with Share this tool (Copy link where the browser cannot share) and Report a problem or suggest an
 * idea. Report is a button, not a link: a link was crawled by Google as a separate page for every tool.
 */
export const ToolMoreMenu: React.FC<{ title: string }> = ({ title }) => {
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
