import React from 'react';
import { Check } from 'lucide-react';
import { ConfirmButton } from '../shared/ConfirmButton';

/** A small two-tap text button: the first tap asks, the second does it. */
const InlineReset: React.FC<{ label: string; onConfirm: () => void }> = ({ label, onConfirm }) => {
  const [asked, setAsked] = React.useState(false);
  return <button type="button" onClick={() => { if (asked) { setAsked(false); onConfirm(); } else setAsked(true); }} onBlur={() => setAsked(false)} className={`text-[11px] font-semibold underline ${asked ? 'text-red-700' : 'text-stone-500 hover:text-orange-800'}`}>{asked ? 'Tap again to reset' : label}</button>;
};

export interface Preset { id: string; label: string; blurb: string }

/** Quick-start buttons. The chosen one stays marked "Loaded" so it is clear on a phone that the tap worked. */
export const PresetGrid: React.FC<{ title?: string; hint?: string; presets: Preset[]; active: string | null; onPick: (id: string) => void; /** Wipes what is saved on this device and starts again. Shown as a two-tap button. */ onClear?: () => void; clearLabel?: string; /** One scrolling row of small buttons instead of the grid of cards, for a phone. */ compact?: boolean }> = ({ title = 'Quick start', hint, presets, active, onPick, onClear, clearLabel = 'Clear everything and start again', compact = false }) => (
  <div className="space-y-2">
    {compact ? <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-black text-stone-900">{title}</h2>{onClear && <InlineReset label={clearLabel} onConfirm={onClear} />}</div> : <h2 className="text-sm font-black text-stone-900">{title}</h2>}
    {hint && !compact && <p className="text-xs text-stone-500">{hint}</p>}
    {compact ? (
      <>
        <div role="group" aria-label={title} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:flex-wrap md:overflow-visible">
          {presets.map((preset) => (
            <button key={preset.id} type="button" aria-pressed={active === preset.id} onClick={() => onPick(preset.id)} className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-3.5 text-sm font-bold transition ${active === preset.id ? 'border-orange-600 bg-orange-700 text-white' : 'border-orange-200 bg-white text-stone-800 hover:border-orange-400'}`}>
              {active === preset.id && <Check className="h-4 w-4" aria-hidden="true" />}{preset.label}
            </button>
          ))}
        </div>
        {presets.find((preset) => preset.id === active) && <p className="text-[11px] text-stone-500">{presets.find((preset) => preset.id === active)?.blurb}</p>}
      </>
    ) : (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {presets.map((preset) => (
        <li key={preset.id}>
          <button type="button" aria-pressed={active === preset.id} onClick={() => onPick(preset.id)} className={`h-full w-full rounded-xl border p-3 text-left transition ${active === preset.id ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-200' : 'border-orange-200 bg-white hover:border-orange-400 hover:bg-orange-50'}`}>
            <span className="flex items-center justify-between gap-2 text-sm font-bold text-stone-900">{preset.label}{active === preset.id && <span className="inline-flex items-center gap-1 rounded-full bg-orange-700 px-2 py-0.5 text-[10px] font-bold text-white"><Check className="h-3 w-3" aria-hidden="true" />Loaded</span>}</span>
            <span className="mt-0.5 block text-[11px] leading-4 text-stone-500">{preset.blurb}</span>
          </button>
        </li>
      ))}
    </ul>
    )}
    {onClear && !compact && <ConfirmButton label={clearLabel} confirmLabel="Tap again to clear" onConfirm={onClear} />}
  </div>
);
