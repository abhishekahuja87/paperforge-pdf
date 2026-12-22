import React from 'react';
import type { SheetTemplate } from '../../../lib/records/types';

/** A row of ready-made looks. Picking one fills in the colours, typeface, lines and the sheet's own options; `current` lists what is set now. */
export const TemplatePicker: React.FC<{ templates: SheetTemplate[]; activeId: string | undefined; current: string; onPick: (template: SheetTemplate) => void }> = ({ templates, activeId, current, onPick }) => (
  <div className="mb-4">
    <p className="mb-1.5 text-xs font-semibold text-slate-700">Ready-made looks</p>
    <div role="group" aria-label="Templates" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {templates.map((template) => {
        const active = template.id === activeId;
        return (
          <button
            key={template.id}
            type="button"
            aria-pressed={active}
            onClick={() => onPick(template)}
            className={`min-h-16 rounded-lg border px-3 py-2 text-left transition ${active ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
          >
            <span className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">{template.label}</span>
              {template.grey && <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-semibold text-slate-600">Black and white</span>}
            </span>
            <span className="mt-1 block text-[11px] leading-4 text-slate-500">{template.hint}</span>
          </button>
        );
      })}
    </div>
    <p className="mt-2 text-xs text-slate-700"><span className="font-semibold">Set now:</span> {current}</p>
    <p className="mt-0.5 text-[11px] text-slate-500">Picking one fills in the colour, typeface, lines, border and text size. Change any of them below.</p>
  </div>
);
