import React, { useSyncExternalStore } from 'react';
import { usePinnedPreview } from '../../lib/ui/pageWidth';

/**
 * Trial (2026-12-25, local dev server only, pinned preview pages): looks for How to use, the written sections and
 * questions, and Related tools. A built site always shows "today". Remove this file and the unused looks once one is
 * chosen.
 */
export const GUIDE_LOOKS = [
  { id: 'today', name: 'Today: separate cards' },
  { id: 'surface', name: 'B. One card per part' },
  { id: 'stepper', name: 'C. Step line and question list' },
] as const;
export type GuideLook = (typeof GUIDE_LOOKS)[number]['id'];

const KEY = 'guide-look-trial';
const listeners = new Set<() => void>();
const read = (): GuideLook => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'today';
  const saved = window.localStorage.getItem(KEY);
  return GUIDE_LOOKS.find((look) => look.id === saved)?.id ?? 'surface';
};
let current: GuideLook = read();
const setLook = (id: GuideLook) => { current = id; window.localStorage.setItem(KEY, id); listeners.forEach((listener) => listener()); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function useGuideLook(): GuideLook {
  const pinned = usePinnedPreview();
  const look = useSyncExternalStore(subscribe, () => current, () => 'today' as GuideLook);
  return import.meta.env.DEV && pinned ? look : 'today';
}

export const GuideLookSwitcher: React.FC = () => {
  const look = useGuideLook();
  return (
    <div role="group" aria-label="Try looks for the guide" className="fixed bottom-3 left-1/2 z-[60] flex max-w-[96vw] -translate-x-1/2 gap-1 overflow-x-auto rounded-xl bg-stone-900 p-1 shadow-xl print:hidden">
      {GUIDE_LOOKS.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={look === id} onClick={() => setLook(id)} className={`min-h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold ${look === id ? 'bg-white text-stone-900' : 'text-stone-200 hover:bg-stone-700'}`}>{name}</button>
      ))}
    </div>
  );
};
