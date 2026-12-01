import React from 'react';
import type { FontId } from '../../../lib/paper/geometry';
import { resolveTheme, type StyleChoice } from '../../../lib/paper/style';
import { FONTS, THEMES, type ThemeId } from '../../../lib/records/theme';

/** Look of a simple choice button (font, line thickness): the same in every printable maker. */
export const choiceButton = (active: boolean): string =>
  `min-h-10 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${active ? 'border-orange-400 bg-orange-50 text-orange-900 ring-1 ring-orange-200' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;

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
export const StylePicker: React.FC<{ value: StyleChoice; onChange: (patch: { theme: ThemeId } | { font: FontId }) => void }> = ({ value, onChange }) => {
  const current = resolveTheme(value).id;
  const font = value.font ?? 'sans';
  const themes = Object.entries(THEMES) as [ThemeId, { label: string; ink: string; accent: string }][];
  const fonts = Object.entries(FONTS) as [FontId, { label: string }][];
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
    </div>
  );
};
