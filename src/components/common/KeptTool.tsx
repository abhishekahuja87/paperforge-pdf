import React, { useState } from 'react';
import { clearKept } from '../../lib/persist/useKeptState';
import { ClearSavedButton } from './ClearSavedButton';

/**
 * Wraps a tool whose inputs use `useKeptState`: adds the one "Clear saved" button and the note, in the same place for every tool.
 * Clearing removes what was kept and rebuilds the tool from its defaults.
 */
export function withKept(tool: string, Inner: React.FC): React.FC {
  const Wrapped: React.FC = () => {
    const [round, setRound] = useState(0);
    return (
      <>
        <Inner key={round} />
        <div className="mt-3 flex flex-wrap items-center gap-3 print:hidden">
          <ClearSavedButton onClear={() => { clearKept(tool); setRound((n) => n + 1); }} />
          <p className="text-xs text-slate-600">What you type and choose is saved in this browser only, so a refresh keeps it. Clear saved removes it.</p>
        </div>
      </>
    );
  };
  Wrapped.displayName = `Kept(${tool})`;
  return Wrapped;
}
