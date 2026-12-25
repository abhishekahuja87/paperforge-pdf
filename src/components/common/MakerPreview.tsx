import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePinnedPreview } from '../../lib/ui/pageWidth';
import { ChevronLeft, ChevronRight, Download, Maximize2, Printer, X } from 'lucide-react';

/** Space kept for the sticky site header plus a small gap. The header is about 57 px tall. */
export const STICKY_TOP = 'lg:top-[4.5rem]';
/** Height a preview may use on a wide screen so the label, the page and the buttons all fit in the window. */
export const PREVIEW_HEIGHT = 'calc(100vh - 15.75rem)';

interface Props {
  /** For example "297 × 210 mm". */
  size: string;
  page?: { index: number; count: number; onChange: (index: number) => void };
  /** The page drawing. Give its id to the print rule of the tool. */
  children: React.ReactNode;
  /** The one-row actions (see MakerActions). */
  actions: React.ReactNode;
  /** Small options under the buttons, such as the print credit and Clear saved. */
  extras?: React.ReactNode;
  /** Notes shown under the panel; they are not sticky, so the panel never grows taller than the window. */
  notes?: React.ReactNode;
  /**
   * The page again, drawn to fill the screen (for example a SheetPreview with `fitHeight` and its own id). When given,
   * a Full screen button opens it on its own, with the pager and nothing else around it.
   */
  fullView?: React.ReactNode;
  /** A small control in the label row, before the pager (for example Front and Back). */
  controls?: React.ReactNode;
}

const pagerButton = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white disabled:opacity-40';

/**
 * The page on its own over the whole window: a dark backdrop, the page as large as fits, the page size, Previous and
 * Next, and Close. Esc closes it, the arrow keys turn pages. It also asks the browser for real full screen where it can
 * (not on iPhone), and leaving browser full screen closes it too.
 */
const FullView: React.FC<{ size: string; page?: Props['page']; onClose: () => void; children: React.ReactNode }> = ({ size, page, onClose, children }) => {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const turn = useRef(page);
  useEffect(() => { turn.current = page; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    const element = box.current;
    let wentFull = false;
    if (element && typeof element.requestFullscreen === 'function') {
      element.requestFullscreen().then(() => { wentFull = true; }).catch(() => undefined);
    }
    const onKey = (event: KeyboardEvent) => {
      const p = turn.current;
      if (event.key === 'Escape') onClose();
      else if (p && event.key === 'ArrowRight') p.onChange(Math.min(p.count - 1, p.index + 1));
      else if (p && event.key === 'ArrowLeft') p.onChange(Math.max(0, p.index - 1));
    };
    // Leaving browser full screen (Esc in most browsers) closes the view as well.
    const onFull = () => { if (wentFull && !document.fullscreenElement) onClose(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFull);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFull);
      document.body.style.overflow = overflow;
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      opener?.focus();
    };
  }, [onClose]);
  return createPortal(
    <div ref={box} role="dialog" aria-modal="true" aria-label="Full screen preview" className="fixed inset-0 z-[100] flex flex-col bg-slate-800 print:hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-200">
        <span className="truncate">{size}</span>
        {page && page.count > 1 && (
          <span className="flex items-center gap-1.5 text-slate-800">
            <button type="button" aria-label="Previous page" disabled={page.index === 0} onClick={() => page.onChange(Math.max(0, page.index - 1))} className={pagerButton}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
            <span className="tabular-nums text-slate-200">Page {Math.min(page.index, page.count - 1) + 1} of {page.count}</span>
            <button type="button" aria-label="Next page" disabled={page.index >= page.count - 1} onClick={() => page.onChange(Math.min(page.count - 1, page.index + 1))} className={pagerButton}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          </span>
        )}
        <button ref={close} type="button" onClick={onClose} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-slate-900 hover:bg-slate-100">
          <X className="h-4 w-4" aria-hidden="true" />Close
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-3 pb-3">
        <div className="w-full">{children}</div>
      </div>
    </div>,
    document.body,
  );
};

/**
 * The right-hand column of a printable maker: the label with the page size and pager, the live page, and the actions.
 * On a wide screen it stays in view below the sticky header while the options scroll; it is kept shorter than the
 * window, because a sticky box taller than the window scrolls away and hid its own label.
 */
export const MakerPreview: React.FC<Props> = ({ size, page, children, actions, extras, notes, fullView, controls }) => {
  // Pinned pages use the size scale in lib/ui/controls.ts: 16px inside the panel, 12px between its rows (trial, 25 Dec).
  const pinned = usePinnedPreview();
  const [full, setFull] = useState(false);
  const closeFull = React.useCallback(() => setFull(false), []);
  return (
  // h-full: the wrapper fills the tall grid column, which is the room the sticky panel moves in.
  <div className="space-y-3 lg:h-full">
    <div className={`${pinned ? 'space-y-3 p-4' : 'space-y-2.5 p-3'} rounded-xl border border-slate-200 bg-white shadow-sm lg:sticky ${STICKY_TOP} lg:z-10 print:static`}>
      {/* One row on a computer. On a narrow phone with large text, the pager and Full screen move together to the next line instead of squeezing. */}
      <div className={`flex ${pinned ? 'min-h-9' : 'min-h-8'} flex-wrap items-center gap-x-2 gap-y-1.5 ${pinned ? 'text-xs' : 'text-[11px]'} text-slate-600`}>
        <span className="flex min-w-0 items-center gap-2">
          {/* Plain bold green, with a pulsing dot, so people see at once that the page below follows their choices. */}
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
            <span aria-hidden="true" className={`h-2 w-2 rounded-full bg-emerald-600 ${pinned ? '' : 'motion-safe:animate-pulse'}`} />
            Live preview
          </span>
          <span className="hidden truncate text-slate-500 min-[400px]:inline">{size}</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
        {controls}
        {fullView && (
          <button type="button" onClick={() => setFull(true)} aria-label="Full screen" title="See the page on its own, as large as your screen allows" className={`order-2 inline-flex ${pinned ? 'h-9' : 'h-8'} shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100`}>
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">Full screen</span>
          </button>
        )}
        {page && page.count > 1 && (
          <span className="flex shrink-0 items-center gap-1">
            <button type="button" aria-label="Previous page" disabled={page.index === 0} onClick={() => page.onChange(Math.max(0, page.index - 1))} className={pinned ? pagerButton : pagerButton.replace('h-9 w-9', 'h-8 w-8')}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
            <span className="tabular-nums" aria-label={`Page ${Math.min(page.index, page.count - 1) + 1} of ${page.count}`}><span className="sm:hidden lg:inline">{Math.min(page.index, page.count - 1) + 1} / {page.count}</span><span className="hidden sm:inline lg:hidden">Page {Math.min(page.index, page.count - 1) + 1} of {page.count}</span></span>
            <button type="button" aria-label="Next page" disabled={page.index >= page.count - 1} onClick={() => page.onChange(Math.min(page.count - 1, page.index + 1))} className={pinned ? pagerButton : pagerButton.replace('h-9 w-9', 'h-8 w-8')}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          </span>
        )}
        </span>
      </div>
      {children}
      {actions}
      {extras && <div className="flex flex-wrap items-center gap-x-4 gap-y-1">{extras}</div>}
    </div>
    {notes && <div className="space-y-1 px-1 text-[11px] text-slate-500">{notes}</div>}
    {full && fullView && <FullView size={size} page={page} onClose={closeFull}>{fullView}</FullView>}
  </div>
  );
};

/** A square icon-only button beside Download (Print, Share), so Download keeps the width for its label and page count. */
export const iconButton = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-60';

/** Shared look of the secondary buttons in the action row. */
export const actionButton = 'inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 sm:flex-none sm:px-4';

/**
 * mainLabel and mainIcon replace "Download PDF" for a tool whose main action is different (for example Print for price tags);
 * countLabel names what the count badge counts (pages by default).
 * Download, Print and Share on one row (below 380 px, Download gets its own row and Print and Share the next). Download is the main action and takes the spare width.
 * Between 380 and 640 px, where it shares the row, it says just "Download" without the page count, so the word is never cut.
 */
/** Look of Print and Share inside the joined button of `MakerActions joined`; give it to the ShareFileButton too. */
export const joinedIconButton = 'inline-flex w-10 shrink-0 items-center justify-center bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-60';

export const MakerActions: React.FC<{ onDownload: () => void; busy?: boolean; pages?: number; onPrint?: () => void; share?: React.ReactNode; mainLabel?: string; mainIcon?: React.ComponentType<{ className?: string }>; disabled?: boolean; countLabel?: string; joined?: boolean }> = ({ onDownload, busy = false, pages = 1, onPrint, share, mainLabel, mainIcon: MainIcon = Download, disabled = false, countLabel = 'pages', joined = false }) => joined ? (
  // joined (pinned preview pages, 25 Dec): one row on every screen. Download is the big main button; Print and Share
  // form one outlined button split by a line, a few pixels to its right. Give the ShareFileButton `joinedIconButton`.
  // 40px tall like the choice and Save settings buttons in the options (trial 25 Dec; was 48px, then 44px).
  // Pair it with <ClearSavedButton compact slim /> so Start again matches.
  <div className="flex min-h-10 items-stretch gap-2">
    <button type="button" onClick={onDownload} disabled={busy || disabled} className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white shadow-sm hover:bg-orange-800 disabled:opacity-60">
      <MainIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {/* With several pages the word Download goes (the icon says it), so the page count always fits: "PDF (18 pages)", or just "18" on a narrow phone. */}
      <span className="truncate">{busy ? 'Building...' : mainLabel ?? (pages > 1 ? 'PDF' : 'Download PDF')}</span>
      {!busy && pages > 1 && <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold tabular-nums">{pages}<span className="max-[359px]:hidden"> {countLabel}</span></span>}
    </button>
    {(onPrint || share) && (
      <div role="group" aria-label="Print or share" className="flex shrink-0 divide-x divide-slate-300 overflow-hidden rounded-lg border border-slate-300 shadow-sm">
        {onPrint && <button type="button" onClick={onPrint} className={joinedIconButton} title="Print the page shown" aria-label="Print"><Printer className="h-4 w-4" aria-hidden="true" /></button>}
        {share}
      </div>
    )}
  </div>
) : (
  <div className="flex flex-col gap-2 sm:flex-row sm:flex-nowrap sm:items-stretch">
    <button type="button" onClick={onDownload} disabled={busy || disabled} className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-3 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-60">
      <MainIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {/* On phones Download has its own full row, so its whole name and page count always fit. */}
      <span className="truncate">{busy ? 'Building...' : mainLabel ? mainLabel : <>Download<span> PDF</span></>}</span>
      {!busy && pages > 1 && <span className="shrink-0 rounded-full bg-white/20 px-1.5 text-[11px] font-semibold">{pages} {countLabel}</span>}
    </button>
    {/* On a phone the main button has its own full-width row and the small buttons share the row below, equal in width; from sm up they sit beside it. */}
    {(onPrint || share) && (
      <div className="flex gap-2 max-sm:[&>*]:h-11 max-sm:[&>*]:min-w-0 max-sm:[&>*]:flex-1 max-sm:[&>*]:w-auto">
        {onPrint && <button type="button" onClick={onPrint} className={iconButton} title="Print the page shown"><Printer className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Print</span></button>}
        {share}
      </div>
    )}
  </div>
);
