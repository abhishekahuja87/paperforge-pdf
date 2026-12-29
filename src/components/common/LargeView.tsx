import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';

/** The small "Full screen" button beside a panel's green label, the same as the printables. */
export const FullScreenButton: React.FC<{ onClick: () => void; title?: string }> = ({ onClick, title = 'See it on its own, as large as your screen allows' }) => (
  <button type="button" onClick={onClick} aria-label="Full screen" title={title} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">Full screen</span>
  </button>
);

/**
 * A preview on its own over the whole window, for previews that are longer than one screen (a Word document, slides,
 * spreadsheet sheets, a result table). It is drawn at the end of the page (a portal) above the site header, so the
 * Close bar is never hidden; the content scrolls inside. Esc and Close shut it and focus goes back to the button.
 * Like the printables' full view, it asks the browser for real full screen where it can (not on iPhone).
 */
export const LargeView: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; actions?: React.ReactNode; /** Use the whole window, for a video. */ wide?: boolean }> = ({ title, onClose, children, actions, wide = false }) => {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const done = useRef(onClose);
  useEffect(() => { done.current = onClose; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    let wentFull = false;
    const element = box.current;
    if (element && typeof element.requestFullscreen === 'function') element.requestFullscreen().then(() => { wentFull = true; }).catch(() => undefined);
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') done.current(); };
    const onFull = () => { if (wentFull && !document.fullscreenElement) done.current(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFull);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFull);
      document.body.style.overflow = overflow;
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      opener?.focus();
    };
  }, []);
  return createPortal(
    <div ref={box} role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[100] flex flex-col bg-slate-800 print:hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2 text-xs text-slate-200">
        <span className="min-w-0 truncate font-semibold">{title}</span>
        <span className="flex shrink-0 items-center gap-2">
          {actions}
          <button ref={close} type="button" onClick={() => done.current()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-slate-900 hover:bg-slate-100">
            <X className="h-4 w-4" aria-hidden="true" />Close
          </button>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-3 pb-6" style={{ touchAction: 'pan-x pan-y pinch-zoom' }}>
        <div className={`mx-auto w-full ${wide ? '' : 'max-w-5xl'}`}>{children}</div>
      </div>
    </div>,
    document.body,
  );
};

/** A picture of a preview canvas taken when Full screen opens, drawn as large as the screen allows. */
export const CanvasCopy: React.FC<{ source: React.RefObject<HTMLCanvasElement | null>; label: string }> = ({ source, label }) => {
  const [src] = React.useState(() => { try { return source.current?.toDataURL() ?? ''; } catch { return ''; } });
  return src ? <img src={src} alt={label} className="mx-auto block h-auto max-w-full rounded bg-white shadow" /> : null;
};

export default LargeView;
