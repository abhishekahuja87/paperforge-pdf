import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** True on screens of 1024 px and wider (the two-column layout), read once when the section first appears. */
const isWide = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches;

interface Props {
  step: number;
  title: string;
  /** One short line shown beside the title, so the current choice is visible while the section is closed. */
  summary?: React.ReactNode;
  /** Open at first on a wide screen. Sections start closed on a phone or tablet, so the preview and the save buttons come first. */
  openOnDesktop?: boolean;
  /** Open at first on every screen, for the one or two choices nearly everyone makes (what to make). */
  openAlways?: boolean;
  /**
   * Remembers open or closed under this name while the page is open, so picking an option that moves to another
   * address of the same maker (for example Monthly to Weekly) does not close the section again. A reload starts
   * from the defaults again.
   */
  rememberAs?: string;
  /** Extra classes for the outer box, for example to span both option columns on a wide screen. */
  className?: string;
  children: React.ReactNode;
}

/** Open or closed by name, for this page load only (not saved), so a fresh visit always starts from the defaults. */
const remembered = new Map<string, boolean>();

/**
 * One numbered group of options in a maker (1. What to make, 2. Dates ...). It opens and closes with its heading,
 * shows a summary of the current choice while closed, and keeps its fields mounted, so values never reset.
 * Shared by the printable makers: change the look here, not in each tool.
 */
export const MakerSection: React.FC<Props> = ({ step, title, summary, openOnDesktop = false, openAlways = false, rememberAs, className = '', children }) => {
  const [open, setOpenState] = useState(() => (rememberAs !== undefined ? remembered.get(rememberAs) : undefined) ?? (openAlways || (openOnDesktop && isWide())));
  const setOpen = (value: boolean) => {
    setOpenState(value);
    if (rememberAs !== undefined) remembered.set(rememberAs, value);
  };
  const panel = useId();
  return (
    // Open: fills the grid row, so two sections side by side end at the same line. Closed: only as tall as its heading.
    <section className={`overflow-hidden rounded-xl border border-slate-200 bg-white ${open ? '' : 'lg:self-start'} ${className}`}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen(!open)}
          className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50"
        >
          <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${open ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{step}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900">{title.replace(/^\d+[.)]\s+/, '')}</span>
            {summary && !open && <span className="block truncate text-[11px] font-normal text-slate-500">{summary}</span>}
          </span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h2>
      <div id={panel} hidden={!open} className="border-t border-slate-100 px-4 pb-4 pt-3">{children}</div>
    </section>
  );
};

export default MakerSection;
