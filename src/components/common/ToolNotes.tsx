import React from 'react';
import { Info } from 'lucide-react';

/**
 * The one place for a tool's small print: what is saved in this browser, how to print, and what the tool leaves out
 * (holidays, tax rules and so on). It goes once, at the end of the tool, under the options and the preview, so these
 * notes are never scattered between the fields. Use it in every tool instead of loose grey lines or several Note boxes.
 * Warnings that depend on what the person chose (a margin too small, a limit crossed) stay next to that field.
 */
export const ToolNotes: React.FC<{ items: React.ReactNode[]; title?: string }> = ({ items, title = 'Good to know' }) => {
  const shown = items.filter(Boolean);
  if (shown.length === 0) return null;
  return (
    <aside aria-label={title} className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 print:hidden">
      <h2 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
        <Info className="h-3.5 w-3.5 text-orange-700" aria-hidden="true" />
        {title}
      </h2>
      <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-[11px] leading-relaxed text-slate-600 lg:grid-cols-2">
        {shown.map((item, index) => (
          <li key={index} className="flex gap-2"><span aria-hidden="true" className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-slate-400" /><span>{item}</span></li>
        ))}
      </ul>
    </aside>
  );
};

export default ToolNotes;
