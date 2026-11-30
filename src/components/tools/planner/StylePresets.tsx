import React from 'react';
import type { FontId } from '../../../lib/paper/geometry';
import { resolveTheme, type StyleChoice } from '../../../lib/paper/style';
import { THEMES, type ThemeId } from '../../../lib/records/theme';

interface Preset { id: string; label: string; theme: ThemeId; font: FontId }

/** Ready-made pairs of a colour theme and a typeface. */
export const STYLE_PRESETS: Preset[] = [
  { id: 'soft', label: 'Soft gray', theme: 'gray', font: 'sans' },
  { id: 'ocean', label: 'Clean ocean', theme: 'ocean', font: 'rounded' },
  { id: 'forest', label: 'Classic forest', theme: 'forest', font: 'serif' },
  { id: 'sunset', label: 'Warm handwriting', theme: 'sunset', font: 'hand' },
  { id: 'rose', label: 'Elegant rose', theme: 'rose', font: 'elegant' },
  { id: 'teal', label: 'Fresh teal', theme: 'teal', font: 'rounded' },
  { id: 'night', label: 'Midnight', theme: 'night', font: 'sans' },
  { id: 'royal', label: 'Royal purple', theme: 'royal', font: 'elegant' },
  { id: 'sepia', label: 'Sepia journal', theme: 'sepia', font: 'serif' },
  { id: 'type', label: 'Typewriter', theme: 'classic', font: 'mono' },
];

const FAMILY: Record<FontId, string> = { sans: 'Helvetica, Arial, sans-serif', serif: '"Times New Roman", Times, serif', mono: '"Courier New", Courier, monospace', rounded: 'Poppins, Helvetica, Arial, sans-serif', elegant: '"Playfair Display", Georgia, serif', hand: 'Caveat, "Comic Sans MS", cursive' };

/** One tap sets the colours and the font together; the separate pickers under "Ink and lines" stay for fine tuning. */
export const StylePresets: React.FC<{ value: StyleChoice; onChange: (patch: { theme: ThemeId; font: FontId }) => void }> = ({ value, onChange }) => {
  const theme = resolveTheme(value).id;
  const font = value.font ?? 'sans';
  return (
    <div>
      <p className="text-xs font-bold text-slate-900">Colours and font</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {STYLE_PRESETS.map((item) => {
          const colours = THEMES[item.theme];
          const active = theme === item.theme && font === item.font;
          return (
            <button key={item.id} type="button" aria-pressed={active} onClick={() => onChange({ theme: item.theme, font: item.font })} className={`flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left ${active ? 'border-orange-400 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white" style={{ background: colours.accent, fontFamily: FAMILY[item.font] }} aria-hidden="true">Aa</span>
              <span className="text-xs font-semibold text-slate-900">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
