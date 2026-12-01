import React from 'react';
import { THEMES, type Theme } from '../../../lib/screens/timed';
import { THEME_STYLES, THEME_SWATCH } from '../../../lib/screens/themes';

const GROUPS: Array<{ label: string; light: boolean }> = [{ label: 'Light', light: true }, { label: 'Dark and bold', light: false }];

/**
 * The screen colours to choose from, in two rows: light screens with dark words, then dark and bold ones.
 * Each swatch shows "Aa" in that screen's own colours. Used by every big-screen tool, the quiz and the workout slideshow.
 */
export const ThemePicker: React.FC<{ value: Theme; onChange: (theme: Theme) => void; label?: string; name: string }> = ({ value, onChange, label = 'Screen colour', name }) => (
  <fieldset className="space-y-1.5">
    <legend className="text-xs font-bold text-stone-700">{label}: <span className="font-semibold text-stone-600">{THEMES.find((theme) => theme.id === value)?.label}</span></legend>
    {GROUPS.map((group) => (
      <div key={group.label} role="radiogroup" aria-label={`${label}, ${group.label.toLowerCase()}`} className="flex flex-wrap items-center gap-1.5">
        <span className="w-12 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-stone-500">{group.light ? 'Light' : 'Dark'}</span>
        {THEMES.filter((theme) => theme.light === group.light).map((theme) => (
          <label key={theme.id} title={theme.label} className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border text-[11px] font-black transition ${THEME_SWATCH[theme.id]} ${THEME_STYLES[theme.id].surface} ${value === theme.id ? 'border-orange-500 ring-2 ring-orange-500 ring-offset-2' : 'border-stone-300 hover:ring-2 hover:ring-orange-300'}`}>
            <input type="radio" name={name} value={theme.id} checked={value === theme.id} onChange={() => onChange(theme.id)} className="sr-only" />
            <span aria-hidden="true">Aa</span>
            <span className="sr-only">{theme.label}</span>
          </label>
        ))}
      </div>
    ))}
  </fieldset>
);
