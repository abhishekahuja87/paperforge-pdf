import React from 'react';
import { SIZE_IDS, SIZE_LABEL, type ScreenSizes, type SizeId } from '../../../lib/screens/sizes';

const ROWS: Array<{ key: keyof ScreenSizes; label: string }> = [
  { key: 'text', label: 'Words' },
  { key: 'picture', label: 'Pictures' },
  { key: 'timer', label: 'Timer' },
];

/**
 * Small / Medium / Large / Extra large for the words, pictures and timer on the big screen.
 * Each tool shows only the rows that apply to it (a board with no timer leaves Timer out).
 */
export const SizePicker: React.FC<{ value: ScreenSizes; onChange: (sizes: ScreenSizes) => void; show?: Array<keyof ScreenSizes> }> = ({ value, onChange, show = ['text', 'picture', 'timer'] }) => (
  <fieldset className="space-y-1.5">
    <legend className="text-xs font-bold text-stone-700">Size on the screen</legend>
    {ROWS.filter((row) => show.includes(row.key)).map((row) => (
      <div key={row.key} role="radiogroup" aria-label={`${row.label} size`} className="flex items-center gap-2">
        <span className="w-16 shrink-0 text-xs text-stone-600">{row.label}</span>
        <div className="grid flex-1 grid-cols-4 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {SIZE_IDS.map((id: SizeId) => (
            <label key={id} title={SIZE_LABEL[id]} className={`flex min-h-8 cursor-pointer items-center justify-center border-l border-stone-200 text-xs font-bold first:border-l-0 ${value[row.key] === id ? 'bg-orange-700 text-white' : 'text-stone-700 hover:bg-orange-50'}`}>
              <input type="radio" name={`size-${row.key}`} value={id} checked={value[row.key] === id} onChange={() => onChange({ ...value, [row.key]: id })} className="sr-only" />
              <span aria-hidden="true">{id.toUpperCase()}</span>
              <span className="sr-only">{SIZE_LABEL[id]}</span>
            </label>
          ))}
        </div>
      </div>
    ))}
  </fieldset>
);
