import React from 'react';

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
    <aside aria-label={title} className="mt-4 print:hidden">
      <h2 className="text-xs font-bold text-slate-700">{title}</h2>
      <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-slate-500">
        {shown.map((item, index) => (
          <li key={index} className="flex gap-2"><span aria-hidden="true" className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-slate-400" /><span>{item}</span></li>
        ))}
      </ul>
    </aside>
  );
};

export default ToolNotes;
