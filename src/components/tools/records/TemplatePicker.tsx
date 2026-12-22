import React from 'react';
import { THEMES } from '../../../lib/records/theme';
import type { SheetTemplate } from '../../../lib/records/types';

/** A row of ready-made looks. Picking one sets the colours, typeface, border, accent and size; each can still be changed below. */
export const TemplatePicker: React.FC<{ templates: SheetTemplate[]; activeId: string | undefined; onPick: (template: SheetTemplate) => void }> = ({ templates, activeId, onPick }) => (
  <div className="mb-4">
    <p className="mb-1.5 text-xs font-semibold text-slate-700">Start from a template</p>
    <div role="group" aria-label="Templates" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {templates.map((template) => {
        const theme = THEMES[template.look.theme];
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
              <span aria-hidden="true" className="flex shrink-0 overflow-hidden rounded-full border border-slate-300">
                <span className="h-4 w-4" style={{ background: theme.accent }} />
                <span className="h-4 w-4" style={{ background: theme.tint }} />
              </span>
              <span className="text-xs font-bold text-slate-900">{template.label}</span>
              {template.grey && <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-semibold text-slate-600">Greyscale</span>}
            </span>
            <span className="mt-1 block text-[11px] leading-4 text-slate-500">{template.hint}</span>
          </button>
        );
      })}
    </div>
    <p className="mt-1.5 text-[11px] text-slate-500">Each one only sets the look. You can change any colour, line or option afterwards.</p>
  </div>
);
