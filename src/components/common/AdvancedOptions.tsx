import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Keeps the settings most people never touch out of the way, behind a plain link.
 * The fields inside stay mounted while hidden, so their values are kept and the tool works the same either way.
 */
export const AdvancedOptions: React.FC<{ children: React.ReactNode; showLabel?: string; hideLabel?: string; defaultOpen?: boolean }> = ({ children, showLabel = 'Show advanced options', hideLabel = 'Hide advanced options', defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  const panel = useId();
  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} className="inline-flex min-h-9 items-center gap-1 text-left text-sm font-semibold text-orange-800 underline decoration-orange-300 underline-offset-4 hover:text-orange-900">
        {open ? hideLabel : showLabel}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div id={panel} hidden={!open} className="pt-2">{children}</div>
    </div>
  );
};
