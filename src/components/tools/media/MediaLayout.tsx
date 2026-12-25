import React, { useState } from 'react';
import { Film, Music, Pause, Play } from 'lucide-react';
import { FullScreenButton, LargeView } from '../../common/LargeView';
import { STICKY_TOP } from '../../common/MakerPreview';
import { PinnedPanel } from '../../common/PinnedPanel';
import { formatFileSize } from '../../../lib/pdf/fileName';

/**
 * The layout of the audio and video tools, the same idea as the printable makers, display tools and developer tools:
 * numbered option sections on the left, and on the right a sticky panel with what the person will get (a live preview
 * of the video, a sample to listen to) and the main button. The panel column is the same width on every media tool.
 * `panelFirst` puts the panel above the options on a phone, for tools where the preview is the point (video makers).
 */
export const MediaLayout: React.FC<{ options: React.ReactNode; panel: React.ReactNode; panelFirst?: boolean; narrow?: boolean }> = ({ options, panel, panelFirst = false, narrow = false }) => (
  // `narrow`: for tools whose panel only holds the main button and the saved file (most PDF tools), so the options and page previews get the room.
  <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${narrow ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]'}`}>
    <div className={`min-w-0 space-y-2.5 ${panelFirst ? 'order-2 lg:order-1' : ''}`}>{options}</div>
    <div className={`min-w-0 ${panelFirst ? 'order-1 lg:order-2' : ''}`}>{panel}</div>
  </div>
);

interface PanelProps {
  /** The label beside the green dot. */
  title?: string;
  /** A short quiet line on the right of the label, such as "0:15 sample". */
  status?: React.ReactNode;
  /** Shown in red when something went wrong. */
  error?: React.ReactNode;
  children?: React.ReactNode;
  /** The main button, always in the same place so nothing jumps when the result appears below it. */
  action?: React.ReactNode;
  /** The result and anything after the main button (Start again). */
  extras?: React.ReactNode;
  /** The preview again, drawn large for the Full screen view (a button appears beside the label when it is given). */
  large?: React.ReactNode;
  largeTitle?: string;
}

/** The right-hand panel of a media tool: "Live preview", the preview, the main button, then the result. */
export const MediaPanel: React.FC<PanelProps> = ({ title = 'Live preview', status, error, children, action, extras, large, largeTitle }) => {
  const [big, setBig] = useState(false);
  return (
  <PinnedPanel>
    <div className={`space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky ${STICKY_TOP} lg:z-10 print:static`}>
      <div className="flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-600" />
          {title}
        </span>
        <span className="ml-auto flex items-center gap-2">{status && <span role="status" aria-live="polite" className="text-right">{status}</span>}{large && <FullScreenButton onClick={() => setBig(true)} />}</span>
      </div>
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-800">{error}</p>}
      {children}
      {action}
      {extras}
    </div>
    {big && large && <LargeView title={largeTitle ?? title} onClose={() => setBig(false)}>{large}</LargeView>}
  </PinnedPanel>
  );
};

/** The white card that holds the start screen (choose a file), the same card as the PDF and developer tools. */
export const MediaStartCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section className="min-w-0 space-y-4 rounded-[1.75rem] border border-stone-200 bg-[var(--theme-surface)] p-4 shadow-[0_24px_70px_-48px_var(--theme-card-shadow-color)] sm:p-6">{children}</section>
);

/** The chosen file above the options: name, length and size, and Change. */
export const MediaFileBar: React.FC<{ name: string; facts: string[]; video?: boolean; onChange: () => void; changeLabel?: string }> = ({ name, facts, video = false, onChange, changeLabel = 'Change' }) => {
  const Icon = video ? Film : Music;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-700"><Icon className="h-4 w-4" aria-hidden="true" /></span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-stone-900" title={name}>{name}</p>
          <p className="text-xs text-stone-500">{facts.filter(Boolean).join(' • ')}</p>
        </div>
      </div>
      <button type="button" onClick={onChange} className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-stone-600 transition hover:bg-stone-200 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">{changeLabel}</button>
    </div>
  );
};

export const fileFacts = (seconds: string, size: number): string[] => [seconds, formatFileSize(size)];

/** A quiet second button in the panel (Save picture, Pause). */
export const mediaSecond = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40';

/**
 * The play row under every video preview: a round play or pause button, the time slider and the time. One look on every
 * video tool, and a round icon so Make video stays the only big orange button in the panel.
 */
export const PreviewScrubber: React.FC<{
  playing: boolean; onToggle: () => void; max: number; value: number; onSeek: (seconds: number) => void;
  disabled?: boolean; playLabel?: string; pauseLabel?: string; label?: string;
}> = ({ playing, onToggle, max, value, onSeek, disabled = false, playLabel = 'Play', pauseLabel = 'Pause', label = 'Preview time' }) => (
  <div className="flex items-center gap-3">
    <button type="button" onClick={onToggle} disabled={disabled} aria-label={playing ? pauseLabel : playLabel} title={playing ? pauseLabel : playLabel} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-700 text-white hover:bg-orange-800 disabled:opacity-40">
      {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />}
    </button>
    <input type="range" min={0} max={Math.max(max, 0.05)} step={0.05} value={Math.min(value, max)} disabled={disabled} aria-label={label} onChange={(event) => onSeek(Number(event.target.value))} className="w-full accent-orange-700" />
    <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-700">{Math.min(value, max).toFixed(1)}s</span>
  </div>
);

export default MediaLayout;
