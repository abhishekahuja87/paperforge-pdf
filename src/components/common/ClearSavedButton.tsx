import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useRestartTool } from './StartAgain';

/**
 * Clears what a tool kept in this browser and goes back to the defaults. Two taps, so typed text is not lost by accident:
 * the first tap asks, the second clears; it goes back to normal after a few seconds. Orange outline, not a filled button,
 * so it is easy to find but never looks like the main action.
 * `compact` is the version under a maker preview: always labelled "Start again" (whether or not the maker saves
 * anything), grey-outlined like Print and Share, and orange while it waits for the second tap.
 */
export const ClearSavedButton: React.FC<{ onClear: () => void; label?: string; compact?: boolean; slim?: boolean }> = ({ onClear, label, compact = false, slim = false }) => {
  const [sure, setSure] = useState(false);
  // After the tool clears what it saved, the whole tool is drawn again, so photos, logos and anything held only in memory go too.
  const restart = useRestartTool();
  useEffect(() => {
    if (!sure) return undefined;
    const timer = window.setTimeout(() => setSure(false), 4000);
    return () => window.clearTimeout(timer);
  }, [sure]);
  return (
    <button
      type="button"
      onClick={() => { if (sure) { setSure(false); onClear(); restart(); } else setSure(true); }}
      className={compact
        ? `ml-auto inline-flex ${slim ? 'min-h-10 rounded-lg px-3 text-xs' : 'min-h-10 rounded-lg px-4 text-sm'} items-center gap-1.5 border font-semibold ${sure ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`
        : `inline-flex min-h-10 items-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold ${sure ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-orange-400 bg-white text-orange-800 hover:bg-orange-50'}`}
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
      {sure ? (compact ? 'Tap again' : 'Tap again to clear') : label ?? (compact ? 'Start again' : 'Clear saved')}
    </button>
  );
};
