import React from 'react';
import type { SizeStep } from '../../../lib/board/paint';
import { ChoiceButtons, fieldClass, NumberField } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { PhotoField } from './PhotoEditor';

export interface Extra { ticker: string; clock: boolean; text: SizeStep; seconds: number; logo: string; backdrop: string }
export const extraSummary = (extra: Extra, ownTime = false): string => [ownTime ? '' : `${extra.seconds} seconds each`, extra.ticker.trim() ? 'Moving line' : 'No moving line', extra.clock ? 'Clock' : ''].filter(Boolean).join(' · ');

/** The step both boards share: how long a screen stays, the moving line, the clock, the size of the words, the logo and a background photo. */
export const ExtraFields: React.FC<{ value: Extra; onChange: (changes: Partial<Extra>) => void; hint: string; /** The tool asks for the seconds elsewhere. */ ownTime?: boolean }> = ({ value, onChange, hint, ownTime = false }) => {
  return (
    <div className="space-y-4">
      <label className="block text-xs font-semibold text-slate-700">Moving line at the bottom (optional)<input value={value.ticker} maxLength={300} placeholder={hint} onChange={(event) => onChange({ ticker: event.target.value })} className={fieldClass} /></label>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {!ownTime && <NumberField label="Seconds for each screen" value={value.seconds} min={3} max={300} onChange={(seconds) => onChange({ seconds })} />}
        <div><p className="mb-1.5 text-xs font-semibold text-slate-700">Size of the words</p><ChoiceButtons label="Size of the words" value={value.text} onChange={(text) => onChange({ text: text as SizeStep })} options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Normal' }, { value: 'l', label: 'Large' }]} /></div>
      </div>
      <Toggle label="Clock and date" hint="On the live screen only. A pen drive file has no clock, because it would be wrong." checked={value.clock} onChange={(clock) => onChange({ clock })} />
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <PhotoField label="Logo (optional)" add="Add a logo" value={value.logo} onChange={(logo) => onChange({ logo })} />
        <PhotoField label="Your photo behind the board (optional)" add="Add a photo" value={value.backdrop} onChange={(backdrop) => onChange({ backdrop })} />
      </div>
    </div>
  );
};
