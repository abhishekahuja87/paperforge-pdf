import React from 'react';
import { ChevronLeft, ChevronRight, Monitor } from 'lucide-react';
import { STICKY_TOP } from '../../common/MakerPreview';
import { THEME_STYLES } from '../../../lib/screens/themes';
import type { Theme, TimedSlide } from '../../../lib/screens/timed';

/**
 * The layout of the big-screen (display) tools, the same idea as the printable makers: numbered option sections on the
 * left, and on the right a sticky panel with a small picture of the screen, a one-line summary and the main
 * "Show on screen" button. On a phone the panel comes first and only step 1 starts open.
 */
export const ScreenLayout: React.FC<{ options: React.ReactNode; panel: React.ReactNode }> = ({ options, panel }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
    <div className="order-2 min-w-0 space-y-2.5 lg:order-1">{options}</div>
    <div className="order-1 min-w-0 lg:order-2">{panel}</div>
  </div>
);

interface PanelProps {
  /** The small screen picture (for example SlidePreview), drawn 16:9. */
  preview: React.ReactNode;
  /** One line such as "9 items on 2 screens, about 20 seconds a round". */
  summary?: React.ReactNode;
  /** The main button (Show on screen, Start, Spin…). */
  action: React.ReactNode;
  /** Controls used while the screen is running or beside the main button (Next, scores…). */
  extras?: React.ReactNode;
  page?: { index: number; count: number; onChange: (index: number) => void };
}

const pagerButton = 'inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white disabled:opacity-40';

/** The right-hand panel of a display tool: "Screen preview", the picture, the summary and the main button. */
export const ScreenPanel: React.FC<PanelProps> = ({ preview, summary, action, extras, page }) => (
  <div className="space-y-3 lg:h-full">
    <div className={`space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky ${STICKY_TOP} lg:z-10`}>
      <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-600 motion-safe:animate-pulse" />
          Screen preview
        </span>
        {page && page.count > 1 && (
          <span className="ml-auto flex items-center gap-1">
            <button type="button" aria-label="Previous screen" disabled={page.index === 0} onClick={() => page.onChange(Math.max(0, page.index - 1))} className={pagerButton}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
            <span className="tabular-nums">{page.index + 1} / {page.count}</span>
            <button type="button" aria-label="Next screen" disabled={page.index >= page.count - 1} onClick={() => page.onChange(Math.min(page.count - 1, page.index + 1))} className={pagerButton}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          </span>
        )}
      </div>
      <div className="relative aspect-video w-full overflow-hidden rounded-lg shadow-inner" style={{ containerType: 'inline-size' }}>{preview}</div>
      {summary && <p className="text-xs text-slate-600">{summary}</p>}
      {action}
      {extras}
    </div>
  </div>
);

/** A small, simplified picture of one timed slide in the screen colours: chip, title, note, picture or rows, and what is next. */
export const SlidePreview: React.FC<{ slide?: TimedSlide; theme: Theme; empty?: string }> = ({ slide, theme, empty = 'Add something to show.' }) => {
  const style = THEME_STYLES[slide?.theme ?? theme];
  if (!slide) return <div className={`flex h-full flex-col items-center justify-center gap-2 p-4 text-center ${style.surface}`}><Monitor className="h-6 w-6 opacity-60" aria-hidden="true" /><p className="text-xs opacity-80">{empty}</p></div>;
  const rows = slide.rows ?? [];
  return (
    <div className={`flex h-full flex-col gap-[2cqw] p-[4cqw] ${style.surface}`}>
      {slide.chip && <span className={`self-start rounded-full px-[2cqw] py-[0.5cqw] font-bold uppercase tracking-wide ${style.chip}`} style={{ fontSize: '2.6cqw' }}>{slide.chip}</span>}
      <p className="font-black leading-tight" style={{ fontSize: rows.length ? '5.5cqw' : '7cqw' }}>{slide.title}</p>
      {slide.note && <p className={style.muted} style={{ fontSize: '3.4cqw' }}>{slide.note}</p>}
      {slide.image && !rows.length && <img src={slide.image} alt="" className="min-h-0 flex-1 self-center rounded object-contain" />}
      {rows.length > 0 && (
        <ul className="min-h-0 flex-1 space-y-[1cqw] overflow-hidden">
          {rows.slice(0, 6).map((row, index) => (
            <li key={index} className={`flex items-baseline justify-between gap-[2cqw] rounded border px-[2cqw] py-[0.8cqw] ${style.card}`} style={{ fontSize: '3.4cqw' }}>
              <span className="min-w-0 truncate font-semibold">{row.left}{row.sub && <span className={`ml-[1.5cqw] font-normal ${style.muted}`}>{row.sub}</span>}</span>
              {row.right && <span className={`shrink-0 font-bold ${style.accent}`}>{row.right}</span>}
            </li>
          ))}
          {rows.length > 6 && <li className={style.muted} style={{ fontSize: '3cqw' }}>+{rows.length - 6} more</li>}
        </ul>
      )}
      {slide.next && <p className={`mt-auto ${style.muted}`} style={{ fontSize: '3cqw' }}>Next: {slide.next}</p>}
    </div>
  );
};

/** The main "Show on screen" button of a display tool. */
export const ShowButton: React.FC<{ onClick: () => void; disabled?: boolean; label?: string; icon?: React.ReactNode }> = ({ onClick, disabled = false, label = 'Show on screen', icon }) => (
  <button type="button" onClick={onClick} disabled={disabled} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 text-sm font-bold text-white shadow-sm hover:bg-orange-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500">
    {icon}{label}
  </button>
);

export default ScreenLayout;
