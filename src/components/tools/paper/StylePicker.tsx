import React from 'react';
import type { FontId } from '../../../lib/paper/geometry';
import { resolveTheme, type StyleChoice } from '../../../lib/paper/style';
import { FONTS, THEMES, type ThemeId } from '../../../lib/records/theme';
import type { Weight } from '../../../lib/paper/types';
import { compactLabel, compactRow, compactSelect, useCompact } from '../../common/compact';

/** Look of a simple choice button (font, line thickness): the same in every printable maker. */
export const choiceButton = (active: boolean): string =>
  `min-h-10 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${active ? 'border-orange-400 bg-orange-50 text-orange-900 ring-1 ring-orange-200' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;

/** Plain names for the line thickness choices, used on the buttons and in section summaries. */
export const LINE_LABEL: Record<Weight, string> = { hairline: 'Thin', normal: 'Normal', bold: 'Thick' };

/** Thin, Normal and Thick as three buttons with one short hint: the same in every printable maker. */
export const LinePicker: React.FC<{ value: Weight; onChange: (weight: Weight) => void }> = ({ value, onChange }) => useCompact() ? (
  <label className={compactRow}><span className={compactLabel}>Lines</span>
    <select value={value} onChange={(event) => onChange(event.target.value as Weight)} className={compactSelect}>
      {(Object.keys(LINE_LABEL) as Weight[]).map((weight) => <option key={weight} value={weight}>{LINE_LABEL[weight]}</option>)}
    </select>
  </label>
) : (
  <div>
    <p className="mb-1.5 text-xs font-semibold text-slate-700">Lines</p>
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Line thickness">
      {(Object.keys(LINE_LABEL) as Weight[]).map((weight) => (
        <button key={weight} type="button" aria-pressed={value === weight} onClick={() => onChange(weight)} className={choiceButton(value === weight)}>{LINE_LABEL[weight]}</button>
      ))}
    </div>
    <p className="mt-1 text-[11px] text-slate-500">Thin suits small handwriting; Thick shows up better on a light printer.</p>
  </div>
);

/** Screen fonts that look like each printed typeface, so a font button shows its own style. */
const LOOK: Record<FontId, string> = {
  sans: 'Helvetica, Arial, sans-serif',
  serif: '"Times New Roman", Times, serif',
  mono: '"Courier New", Courier, monospace',
  rounded: 'Poppins, "Segoe UI", Helvetica, Arial, sans-serif',
  elegant: '"Playfair Display", Georgia, serif',
  hand: 'Caveat, "Segoe Print", "Comic Sans MS", cursive',
};

/** "Clean sans (Helvetica)" becomes "Clean sans": the button shows the style, so the font name is not needed. */
const shortName = (label: string): string => label.replace(/\s*\(.*\)\s*$/, '');

/**
 * Colour and font, shared by every printable maker, kept plain: one row of round colour buttons (ink and accent),
 * then one button per font, written in that font. The chosen colour's name shows above the swatches.
 */
export const StylePicker: React.FC<{ value: StyleChoice; onChange: (patch: { theme: ThemeId } | { font: FontId }) => void; beside?: React.ReactNode }> = ({ value, onChange, beside }) => {
  const current = resolveTheme(value).id;
  const font = value.font ?? 'sans';
  const themes = Object.entries(THEMES) as [ThemeId, { label: string; ink: string; accent: string }][];
  const fonts = Object.entries(FONTS) as [FontId, { label: string }][];
  const compact = useCompact();
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Colour: <span className="font-normal text-slate-600">{THEMES[current]?.label}</span></p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Colour">
          {themes.map(([id, theme]) => (
            <button
              key={id}
              type="button"
              aria-pressed={current === id}
              aria-label={theme.label}
              title={theme.label}
              onClick={() => onChange({ theme: id })}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${current === id ? 'border-orange-600 ring-2 ring-orange-200' : 'border-slate-200 hover:border-slate-400'}`}
            >
              <span className="flex h-5 w-5 overflow-hidden rounded-full" aria-hidden="true"><span className="h-full w-1/2" style={{ background: theme.ink }} /><span className="h-full w-1/2" style={{ background: theme.accent }} /></span>
            </button>
          ))}
        </div>
      </div>
      {/* beside: for a section as wide as the options column (meal planner trial), the colours take one row and
          another short choice, such as Lines, sits next to the fonts. */}
      <div className={beside && !compact ? 'grid gap-x-6 gap-y-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : compact ? 'space-y-2' : ''}>
      {compact ? (
        <label className={compactRow}><span className={compactLabel}>Font</span>
          <select value={font} onChange={(event) => onChange({ font: event.target.value as FontId })} className={compactSelect}>
            {fonts.map(([id, item]) => <option key={id} value={id}>{shortName(item.label)}</option>)}
          </select>
        </label>
      ) : (
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Font</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Font">
          {fonts.map(([id, item]) => (
            <button key={id} type="button" aria-pressed={font === id} title={item.label} onClick={() => onChange({ font: id })} className={choiceButton(font === id)} style={{ fontFamily: LOOK[id] }}>
              {shortName(item.label)}
            </button>
          ))}
        </div>
      </div>
      )}
      {beside}
      </div>
    </div>
  );
};
