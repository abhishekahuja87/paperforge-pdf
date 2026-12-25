import React, { useEffect, useId, useState } from 'react';
import { ChevronDown, Maximize2, Minimize2 } from 'lucide-react';
import { MakerStepButtons, useMakerSteps } from './MakerSteps';
import { useCompact } from './compact';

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
  /**
   * Adds a Full screen button beside the heading, for sections that show the pages (a page grid, or a page to draw
   * or tap on), so they can be worked on large. Escape or Close full screen goes back.
   */
  fullScreen?: boolean;
  children: React.ReactNode;
}

/** Open or closed by name, for this page load only (not saved), so a fresh visit always starts from the defaults. */
const remembered = new Map<string, boolean>();

/**
 * One numbered group of options in a maker (1. What to make, 2. Dates ...). It opens and closes with its heading,
 * shows a summary of the current choice while closed, and keeps its fields mounted, so values never reset.
 * Shared by the printable makers: change the look here, not in each tool.
 */
export const MakerSection: React.FC<Props> = ({ step, title, summary, openOnDesktop = false, openAlways = false, rememberAs, className = '', fullScreen = false, children }) => {
  const [open, setOpenState] = useState(() => (rememberAs !== undefined ? remembered.get(rememberAs) : undefined) ?? (openAlways || (openOnDesktop && isWide())));
  const setOpen = (value: boolean) => {
    setOpenState(value);
    if (rememberAs !== undefined) remembered.set(rememberAs, value);
  };
  const panel = useId();
  const [big, setBig] = useState(false);
  // Full screen covers the page, so the page behind must not scroll, and Escape closes it.
  useEffect(() => {
    if (!big) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setBig(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = before; window.removeEventListener('keydown', onKey); };
  }, [big]);
  // Trials (see MakerSteps): one step open at a time, one step shown at a time, or the compact print-window rows.
  const steps = useMakerSteps();
  const compact = useCompact();
  const isOpen = steps?.single ? steps.active === step : open;
  const shown = isOpen || big;
  const name = title.replace(/^\d+[.)]\s+/, '');
  // Trial: one step at a time on a computer (see MakerSteps). The section registers its name and summary for the picker.
  const register = steps?.register;
  const summaryText = typeof summary === 'string' ? summary : '';
  useEffect(() => {
    if (!register) return undefined;
    register(step, { name, summary: summaryText });
    return () => register(step, null);
  }, [register, step, name, summaryText]);
  if (steps?.stepped) {
    // Kept in the page while another step shows, so typed values never reset.
    return (
      <section hidden={steps.active !== step} aria-label={name} className={`rounded-xl border border-slate-200 bg-white ${className}`}>
        <h2 className="flex min-h-12 items-center gap-3 px-4 py-2.5 text-sm font-bold text-slate-900"><span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-700 text-[11px] font-bold text-white">{step}</span>{name}</h2>
        <div className="border-t border-slate-100 px-4 pb-4 pt-3">{children}</div>
        <MakerStepButtons step={step} />
      </section>
    );
  }
  if (compact) {
    // Print window: no open and close, a small heading and the rows below it.
    return (
      <section aria-label={name} className={`rounded-xl border border-slate-200 bg-white ${className}`}>
        <h2 className="flex items-center gap-2 px-3 pt-2.5 text-[11px] font-bold uppercase tracking-wide text-slate-500"><span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-700 text-[10px] text-white">{step}</span>{name}</h2>
        <div className="px-3 pb-2.5 pt-1.5">{children}</div>
      </section>
    );
  }

  const heading = (
    <h2 className={fullScreen ? 'min-w-0 flex-1' : undefined}>
      <button
        type="button"
        aria-expanded={shown}
        aria-controls={panel}
        onClick={() => { if (big) setBig(false); else if (steps?.single) steps.setActive(isOpen ? 0 : step); else setOpen(!open); }}
        className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50"
      >
        <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${shown ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{step}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-slate-900">{name}</span>
          {summary && !shown && <span className="block truncate text-[11px] font-normal text-slate-500">{summary}</span>}
        </span>
        {!big && <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />}
      </button>
    </h2>
  );

  return (
    // Open: fills the grid row, so two sections side by side end at the same line. Closed: only as tall as its heading.
    // Full screen: the same section fixed over the whole window, and the page holders inside may grow.
    <section
      role={big ? 'dialog' : undefined}
      aria-modal={big ? true : undefined}
      aria-label={big ? name : undefined}
      className={big
        ? 'fixed inset-0 z-[70] overflow-auto bg-white'
        : `overflow-hidden rounded-xl border border-slate-200 bg-white ${isOpen ? '' : 'lg:self-start'} ${className}`}
    >
      {fullScreen ? (
        <div className={`flex items-center gap-2 pr-3 ${big ? 'sticky top-0 z-10 border-b border-slate-200 bg-white' : ''}`}>
          {heading}
          {shown && (
            <button type="button" onClick={() => setBig(!big)} aria-pressed={big} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              {big ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
              {big ? 'Close full screen' : 'Full screen'}
            </button>
          )}
        </div>
      ) : heading}
      <div
        id={panel}
        hidden={!shown}
        className={big ? 'mx-auto max-w-5xl px-4 pb-8 pt-3 [&_div]:!max-w-none' : 'border-t border-slate-100 px-4 pb-4 pt-3'}
      >
        {children}
      </div>
    </section>
  );
};

export default MakerSection;
