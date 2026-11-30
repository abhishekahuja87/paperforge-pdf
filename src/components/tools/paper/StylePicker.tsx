import React from 'react';
import type { FontId } from '../../../lib/paper/geometry';
import { resolveTheme, type StyleChoice } from '../../../lib/paper/style';
import { FONTS, THEMES, type ThemeId } from '../../../lib/records/theme';
import { SelectField } from '../../common/CalcKit';

/**
 * Colour and font, shared by every printable maker. Colours are a compact row of swatches (two dots: the ink and the
 * accent) with the chosen name shown above, so 14 colours take two short rows instead of a long list. The font is a
 * drop-down; `beside` puts another short field (such as line thickness) next to it on the same row.
 */
export const StylePicker: React.FC<{ value: StyleChoice; onChange: (patch: { theme: ThemeId } | { font: FontId }) => void; beside?: React.ReactNode }> = ({ value, onChange, beside }) => {
  const current = resolveTheme(value).id;
  const themes = Object.entries(THEMES) as [ThemeId, { label: string; ink: string; accent: string }][];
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
        <p className="mt-1 text-[11px] text-slate-500">Colours print coloured titles and light shading; grey and black use the least ink.</p>
      </div>
      <div className={beside ? 'grid grid-cols-2 gap-3' : ''}>
        <SelectField label="Font" value={value.font ?? 'sans'} onChange={(font) => onChange({ font: font as FontId })} options={(Object.entries(FONTS) as [FontId, { label: string }][]).map(([id, item]) => ({ value: id, label: item.label }))} />
        {beside}
      </div>
    </div>
  );
};
