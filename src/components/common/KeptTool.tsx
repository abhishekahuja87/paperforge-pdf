import React, { useState } from 'react';
import { clearKept } from '../../lib/persist/useKeptState';
import { ClearSavedButton } from './ClearSavedButton';

/**
 * Wraps a tool whose inputs use `useKeptState`: adds the one "Clear saved" button and the note, in the same place for every tool.
 * Clearing removes what was kept and rebuilds the tool from its defaults.
 * With `inPanel`, the tool gets `clearSaved` (the button) and places it itself, last in its result panel, and says what is
 * saved in its own Good to know (`KEPT_NOTE`).
 */
export const KEPT_NOTE = 'What you type and choose is saved in this browser only, so a refresh keeps it. Clear saved removes it.';

export function withKept(tool: string, Inner: React.FC<{ clearSaved?: React.ReactNode }>, { inPanel = false }: { inPanel?: boolean } = {}): React.FC {
  const Wrapped: React.FC = () => {
    const [round, setRound] = useState(0);
    const clear = () => { clearKept(tool); setRound((n) => n + 1); };
    if (inPanel) return <Inner key={round} clearSaved={<ClearSavedButton onClear={clear} />} />;
    return (
      <>
        <Inner key={round} />
        <div className="mt-3 flex flex-wrap items-center gap-3 print:hidden">
          <ClearSavedButton onClear={clear} />
          <p className="text-xs text-slate-600">{KEPT_NOTE}</p>
        </div>
      </>
    );
  };
  Wrapped.displayName = `Kept(${tool})`;
  return Wrapped;
}
