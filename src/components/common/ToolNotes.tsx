import React from 'react';

/**
 * The one place for a tool's small print: what is saved in this browser, how to print, and what the tool leaves out
 * (holidays, tax rules and so on). It goes once, at the end of the tool, under the options and the preview, so these
 * notes are never scattered between the fields. Use it in every tool instead of loose grey lines or several Note boxes.
 * Warnings that depend on what the person chose (a margin too small, a limit crossed) stay next to that field.
 */
export const ToolNotes: React.FC<{ items: React.ReactNode[] }> = ({ items }) => {
  const shown = items.filter(Boolean);
  if (shown.length === 0) return null;
  return (
    <ul className="mt-4 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-slate-500 marker:text-slate-400 print:hidden">
      {shown.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
};

export default ToolNotes;
