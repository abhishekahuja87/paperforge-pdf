import React from 'react';
import { TOOL_TRIALS, setToolTrial, useToolTrial } from '../../lib/ui/pageWidth';

/** Floating bar to flip between the tool layout trials. ToolLayout shows it on trial pages, on the local dev server only. */
export const ToolTrialSwitcher: React.FC = () => {
  const trial = useToolTrial();
  return (
    <div role="group" aria-label="Try a layout" className="fixed bottom-3 left-1/2 z-[60] flex max-w-[96vw] -translate-x-1/2 gap-1 overflow-x-auto rounded-xl bg-stone-900 p-1 shadow-xl print:hidden">
      {TOOL_TRIALS.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={trial === id} onClick={() => setToolTrial(id)} className={`min-h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold ${trial === id ? 'bg-white text-stone-900' : 'text-stone-200 hover:bg-stone-700'}`}>
          {name}
        </button>
      ))}
    </div>
  );
};
