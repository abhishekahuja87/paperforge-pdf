import React from 'react';
import { RotateCcw } from 'lucide-react';
import { lookOf, type Paint } from '../../../lib/board/looks';
import type { Face } from '../../../lib/board/text';
import { ColorField } from '../../common/ColorPicker';
import { fieldClass } from '../../common/FieldKit';

const COLOURS: Array<{ key: 'bg' | 'bg2' | 'tag' | 'accent' | 'ink' | 'box'; label: string }> = [{ key: 'bg', label: 'Background' }, { key: 'bg2', label: 'Side panel' }, { key: 'tag', label: 'Tags and bars' }, { key: 'accent', label: 'Prices' }, { key: 'ink', label: 'Words' }, { key: 'box', label: 'Boxes' }];
const FACES: Array<{ value: Face; label: string }> = [{ value: 'rounded', label: 'Modern' }, { value: 'elegant', label: 'Elegant' }, { value: 'hand', label: 'Handwriting' }, { value: 'marker', label: 'Marker pen' }, { value: 'sans', label: 'Plain' }];

/** Colours and lettering of the person's own, over the chosen design. */
export const ColourFields: React.FC<{ look: string; paint: Paint; onChange: (paint: Paint) => void }> = ({ look, paint, onChange }) => {
  const now = lookOf({ look, paint }), hex = (value: string | undefined) => (value && /^#.{6}$/.test(value) ? value : ''), changed = Object.values(paint).some(Boolean);
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Your own colours</p>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {COLOURS.map(({ key, label }) => <div key={key} className="flex items-center gap-2"><ColorField label={label} value={hex(now[key]) || (key === 'tag' ? now.accent : key === 'bg2' ? hex(now.tag) || now.accent : now.bg)} onChange={(colour) => onChange({ ...paint, [key]: colour })} /><span className="text-xs text-slate-700">{label}</span></div>)}
        </div>
      </div>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {([['title', 'Letters of the headings'], ['body', 'Letters of the items']] as const).map(([key, label]) => <label key={key} className="block text-xs font-semibold text-slate-700">{label}<select value={now[key]} onChange={(event) => onChange({ ...paint, [key]: event.target.value as Face })} className={fieldClass}>{FACES.map((face) => <option key={face.value} value={face.value}>{face.label}</option>)}</select></label>)}
      </div>
      {changed && <button type="button" onClick={() => onChange({})} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"><RotateCcw className="h-4 w-4" aria-hidden="true" />Back to the colours of the design</button>}
    </div>
  );
};
