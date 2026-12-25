import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Ellipsis, Flag, Lightbulb, Link2, Share2 } from 'lucide-react';
import { copyText } from '../../lib/browserTools';

const headerButton = 'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-500 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 print:hidden';
const item = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium text-stone-700 outline-none transition hover:bg-stone-100 hover:text-stone-900 focus-visible:bg-stone-100 focus-visible:text-stone-900';
const icon = 'h-4 w-4 shrink-0 text-stone-400';

/**
 * The "⋯" button beside Pin and Focus mode on every tool page (25 Dec, replaces the "Found this useful?" tile under the
 * tool). A compact list in two groups: Share this tool (where the browser can share) and Copy link, then Report a problem
 * and Suggest an idea. The link carries only the page address, never anything typed. Report and Suggest are buttons, not
 * links: a link was crawled by Google as a separate page for every tool. Arrow keys move through the list, Escape closes it.
 */
export const ToolMoreMenu: React.FC<{ title: string }> = ({ title }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const url = () => `${window.location.origin}${window.location.pathname}`;

  useEffect(() => {
    if (!open) return undefined;
    list.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const onDown = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); return; }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const items = [...(list.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === 'ArrowDown' ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
      items[next]?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const share = async () => {
    setOpen(false);
    try { await navigator.share({ title, url: url() }); } catch { /* closed without sharing */ }
  };
  const copy = async () => {
    try {
      await copyText(url());
      setCopied(true);
      window.setTimeout(() => { setCopied(false); setOpen(false); }, 1200);
    } catch { setOpen(false); }
  };
  const contact = () => { setOpen(false); navigate(`/contact?tool=${encodeURIComponent(title)}&path=${encodeURIComponent(pathname)}`); };

  return (
    <div ref={box} className="relative print:hidden">
      <button ref={trigger} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="More" title="Share or report" className={`${headerButton} ${open ? 'border-stone-500 bg-stone-100 text-stone-900' : ''}`}>
        <Ellipsis className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <div ref={list} role="menu" aria-label="More" className="absolute right-0 top-full z-30 mt-1.5 w-52 origin-top-right rounded-xl border border-stone-200 bg-white p-1 shadow-[0_10px_30px_-8px_rgba(28,25,23,0.25)] motion-safe:animate-[menu-pop_120ms_ease-out]">
          {canShare && <button type="button" role="menuitem" onClick={() => void share()} className={item}><Share2 className={icon} aria-hidden="true" />Share this tool</button>}
          <button type="button" role="menuitem" onClick={() => void copy()} className={item}>
            {copied ? <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /> : <Link2 className={icon} aria-hidden="true" />}
            {copied ? <span className="text-emerald-700">Link copied</span> : 'Copy link'}
          </button>
          <div role="separator" className="mx-2 my-1 h-px bg-stone-200" />
          <button type="button" role="menuitem" onClick={contact} className={item}><Flag className={icon} aria-hidden="true" />Report a problem</button>
          <button type="button" role="menuitem" onClick={contact} className={item}><Lightbulb className={icon} aria-hidden="true" />Suggest an idea</button>
        </div>
      )}
    </div>
  );
};
