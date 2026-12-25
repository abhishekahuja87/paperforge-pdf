import React, { useState } from 'react';
import { Check, Clipboard } from 'lucide-react';
import { copyText } from '../../../lib/browserTools';
import { FullScreenButton, LargeView } from '../../common/LargeView';
import { STICKY_TOP } from '../../common/MakerPreview';
import { PinnedPanel } from '../../common/PinnedPanel';

/**
 * The layout of the developer and data tools, the same idea as the printable makers and display tools: numbered input
 * and option sections on the left, and on the right a sticky Result panel with the output, Copy or Save and Start again.
 * On a phone the input comes first, because there is nothing to show until something is typed or chosen.
 */
export const DevLayout: React.FC<{ options: React.ReactNode; panel: React.ReactNode }> = ({ options, panel }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
    <div className="min-w-0 space-y-2.5">{options}</div>
    <div className="min-w-0">{panel}</div>
  </div>
);

interface PanelProps {
  /** The label beside the green dot. */
  title?: string;
  /** A short quiet line on the right of the label, such as "Valid JSON · 12 keys". */
  status?: React.ReactNode;
  /** Shown in red when the input has a problem. */
  error?: React.ReactNode;
  children: React.ReactNode;
  /** The main buttons under the result (Copy, Save). */
  actions?: React.ReactNode;
  /** Anything after them, usually Start again. */
  extras?: React.ReactNode;
  /** The result again, drawn large for the Full screen view (a button appears beside the label when it is given). */
  large?: React.ReactNode;
  largeTitle?: string;
}

/** The right-hand panel of a developer tool: "Live result", the output, then its buttons. */
export const ResultPanel: React.FC<PanelProps> = ({ title = 'Live result', status, error, children, actions, extras, large, largeTitle }) => {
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
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      {extras}
    </div>
    {big && large && <LargeView title={largeTitle ?? title} onClose={() => setBig(false)}>{large}</LargeView>}
  </PinnedPanel>
  );
};

/** A read-only block of output text that scrolls inside the panel. */
export const OutputBox: React.FC<{ value: string; placeholder?: string; label: string; mono?: boolean; tall?: boolean }> = ({ value, placeholder = 'The result will appear here.', label, mono = true, tall = false }) => (
  <pre aria-label={label} tabIndex={0} className={`overflow-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 ${mono ? 'font-mono' : 'font-sans text-sm'} ${tall ? 'min-h-48 max-h-[calc(100vh-17rem)]' : 'max-h-[50vh]'}`}>
    {value || <span className="font-sans text-slate-400">{placeholder}</span>}
  </pre>
);

/** The main button of the panel (Copy, Generate), full width. */
export const panelMain = 'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white shadow-sm hover:bg-orange-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500';
/** A second button beside it (Save, Download). */
export const panelSecond = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50';

/** The white card that holds a start screen (choose a file or paste), the same card as the PDF tools. */
export const StartCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section className="min-w-0 space-y-4 rounded-[1.75rem] border border-stone-200 bg-[var(--theme-surface)] p-4 shadow-[0_24px_70px_-48px_var(--theme-card-shadow-color)] sm:p-6">{children}</section>
);

/** The main Copy button of a result panel: orange, full width beside Save, with "Copied" after a tap. */
export const CopyMain: React.FC<{ text: string; label?: string; disabled?: boolean }> = ({ text, label = 'Copy', disabled = false }) => {
  // Remembers which text was copied, so the button says Copied only until the result changes.
  const [done, setDone] = useState<{ text: string; ok: boolean } | null>(null);
  const state = done && done.text === text ? (done.ok ? 'copied' : 'failed') : 'idle';
  const copy = async () => {
    try { await copyText(text); setDone({ text, ok: true }); } catch { setDone({ text, ok: false }); }
  };
  return (
    <button type="button" onClick={() => void copy()} disabled={disabled || !text} className={panelMain}>
      {state === 'copied' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Clipboard className="h-4 w-4" aria-hidden="true" />}
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy blocked: select and copy' : label}
    </button>
  );
};
