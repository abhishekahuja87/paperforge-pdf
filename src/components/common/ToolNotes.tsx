import React, { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { useFocusMode } from '../../lib/focusMode';

/**
 * The one place for a tool's small print: what is saved in this browser, how to print, and what the tool leaves out
 * (holidays, tax rules and so on). It goes once, at the end of the tool, under the options and the preview, so these
 * notes are never scattered between the fields. Use it in every tool instead of loose grey lines or several Note boxes.
 * Warnings that depend on what the person chose (a margin too small, a limit crossed) stay next to that field.
 */
const isWide = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches;

export const ToolNotes: React.FC<{ items: React.ReactNode[]; title?: string; folded?: boolean; openOnDesktop?: boolean }> = ({ items, title = 'Good to know', folded = false, openOnDesktop = true }) => {
  const { active: focusOn } = useFocusMode();
  // openOnDesktop (the default since 25 Dec): like the numbered sections, open on a laptop and closed (one line) on a phone.
  const [open, setOpen] = useState(() => openOnDesktop && isWide());
  const shown = items.filter(Boolean);
  // Focus mode hides everything around the tool, the small print included.
  if (focusOn || shown.length === 0) return null;
  // folded (trial on the planner): a closed line at the end of the options, the same shape as a section heading, so the
  // notes take one line until someone opens them.
  if (folded) {
    return (
      <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="group overflow-hidden rounded-xl border border-slate-200 bg-white print:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <Info className="h-4 w-4 shrink-0 text-stone-500" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-sm font-bold text-slate-900">{title} <span className="text-xs font-normal text-slate-500">· {shown.length} {shown.length === 1 ? 'note' : 'notes'}</span></span>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <ul className="space-y-1.5 border-t border-slate-100 px-4 pb-4 pt-3 text-xs leading-relaxed text-slate-600">
          {shown.map((item, index) => (
            <li key={index} className="flex gap-2"><span aria-hidden="true" className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-slate-400" /><span>{item}</span></li>
          ))}
        </ul>
      </details>
    );
  }
  return (
    <aside aria-label={title} className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 print:hidden">
      <h2 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
        <Info className="h-3.5 w-3.5 text-stone-500" aria-hidden="true" />
        {title}
      </h2>
      <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
        {shown.map((item, index) => (
          <li key={index} className="flex gap-2"><span aria-hidden="true" className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-slate-400" /><span>{item}</span></li>
        ))}
      </ul>
    </aside>
  );
};

export default ToolNotes;
