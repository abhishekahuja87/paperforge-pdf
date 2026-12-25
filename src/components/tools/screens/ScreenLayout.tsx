import React from 'react';
import { ChevronLeft, ChevronRight, Monitor } from 'lucide-react';
import { STICKY_TOP } from '../../common/MakerPreview';
import { PinnedPanel } from '../../common/PinnedPanel';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { formatClock, type Theme, type TimedSlide } from '../../../lib/screens/timed';
import { BoardRows } from './BoardRows';
import { MEDIUM_SIZES, PICTURE_VH, SIZE_FACTOR, type ScreenSizes } from '../../../lib/screens/sizes';

/**
 * The layout of the big-screen (display) tools, the same idea as the printable makers: numbered option sections on the
 * left, and on the right a sticky panel with a small picture of the screen, a one-line summary and the main
 * "Show on screen" button. On a phone the panel comes first and only step 1 starts open.
 */
export const ScreenLayout: React.FC<{ options: React.ReactNode; panel: React.ReactNode }> = ({ options, panel }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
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

const pagerButton = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white disabled:opacity-40';

/** The right-hand panel of a display tool: "Screen preview", the picture, the summary and the main button. */
export const ScreenPanel: React.FC<PanelProps> = ({ preview, summary, action, extras, page }) => (
  <PinnedPanel className="space-y-3">
    <div className={`space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky ${STICKY_TOP} lg:z-10 print:static`}>
      <div className="flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-600" />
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
  </PinnedPanel>
);

/** A small, simplified picture of one timed slide in the screen colours: chip, title, note, picture or rows, and what is next. */
export const SlidePreview: React.FC<{ slide?: TimedSlide; theme: Theme; empty?: string; sizes?: ScreenSizes; timer?: boolean }> = ({ slide, theme, empty = 'Add something to show.', sizes = MEDIUM_SIZES, timer = false }) => {
  const style = THEME_STYLES[slide?.theme ?? theme];
  const t = SIZE_FACTOR[sizes.text];
  const em = (cqw: number) => `${(cqw * t).toFixed(2)}cqw`;
  // The preview is a landscape screen, so a picture sits on the left as on the big screen, as tall as the chosen size allows.
  const picture = `${(Math.min(80, PICTURE_VH[sizes.picture] * 1.6) * 0.5625).toFixed(1)}cqw`;
  if (!slide) return <div className={`flex h-full flex-col items-center justify-center gap-2 p-4 text-center ${style.surface}`}><Monitor className="h-6 w-6 opacity-60" aria-hidden="true" /><p className="text-xs opacity-80">{empty}</p></div>;
  const rows = slide.rows ?? [];
  const backdrop = slide.backdrop && <img src={slide.backdrop} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-25" />;
  const clock = timer && slide.seconds > 0 && <p className="self-center font-black leading-none tabular-nums" style={{ fontSize: `${(11 * SIZE_FACTOR[sizes.timer]).toFixed(1)}cqw` }}>{formatClock(slide.seconds)}</p>;
  if (slide.image && !rows.length) {
    // A picture slide: the picture on the left, the words and timer on the right, as on a landscape big screen.
    return (
      <div className={`relative isolate flex h-full items-center gap-[4cqw] p-[4cqw] ${style.surface}`}>
        {backdrop}
        <div className="flex w-1/2 shrink-0 justify-center"><img src={slide.image} alt="" className="max-w-full rounded object-contain" style={{ maxHeight: picture }} /></div>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-[1.5cqw] text-center">
          {slide.chip && <span className={`rounded-full px-[2cqw] py-[0.5cqw] font-bold uppercase tracking-wide ${style.chip}`} style={{ fontSize: em(2.2) }}>{slide.chip}</span>}
          <p className="font-black leading-tight" style={{ fontSize: em(4.6) }}>{slide.title}</p>
          {slide.note && <p className={style.muted} style={{ fontSize: em(2.6) }}>{slide.note}</p>}
          {clock}
          {slide.next && <p className={style.muted} style={{ fontSize: em(2.4) }}>Next: {slide.next}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className={`relative isolate flex h-full flex-col gap-[2cqw] p-[4cqw] ${style.surface}`}>
      {backdrop}
      {slide.chip && <span className={`self-start rounded-full px-[2cqw] py-[0.5cqw] font-bold uppercase tracking-wide ${style.chip}`} style={{ fontSize: em(2.6) }}>{slide.chip}</span>}
      <p className="font-black leading-tight" style={{ fontSize: em(rows.length ? 5.5 : 7) }}>{slide.title}</p>
      {slide.note && <p className={style.muted} style={{ fontSize: em(3.4) }}>{slide.note}</p>}
      {rows.length > 0 && (
        <div className="relative flex min-h-0 flex-1 items-start justify-center overflow-hidden">
          <BoardRows rows={rows} layout={slide.layout} accent={style.accent} muted={style.muted} card={style.card} font={(_min, vw) => em(vw)} pictureWidth={(share) => `${(share * PICTURE_VH[sizes.picture] / 34).toFixed(2)}cqw`} />
        </div>
      )}
      {clock}
      {slide.next && <p className={`mt-auto ${style.muted}`} style={{ fontSize: em(3) }}>Next: {slide.next}</p>}
    </div>
  );
};

/** The main "Show on screen" button of a display tool. */
export const ShowButton: React.FC<{ onClick: () => void; disabled?: boolean; label?: string; icon?: React.ReactNode }> = ({ onClick, disabled = false, label = 'Show on screen', icon }) => (
  <button type="button" onClick={onClick} disabled={disabled} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white shadow-sm hover:bg-orange-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500">
    {icon}{label}
  </button>
);

export default ScreenLayout;
