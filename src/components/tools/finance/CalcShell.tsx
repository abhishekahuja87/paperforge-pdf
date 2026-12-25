import React, { useState } from 'react';
import { clearKept } from '../../../lib/persist/useKeptState';
import { useShareContext } from '../../../lib/shareState';
import { MakerSection } from '../../common/MakerSection';
import { StarterChoices, starterSummary, type Starter } from '../../common/StarterChoices';
import { ConfirmButton } from '../shared/ConfirmButton';

/**
 * Shared parts of the money calculators (AGENTS.md, "One look for every tool page"): every calculator is a DevLayout with
 * a Quick start as step 1, its numbers as step 2, any tables as a later step, Good to know at the end, and a pinned Live
 * result with Start again.
 */

/** A ready set of numbers. `values` maps a field name to the text the field gets. */
export interface ValueStarter extends Starter { values: Record<string, string | undefined> }

/** The fields a starter sets (a starter may leave some out, and then keeps what is typed there). */
const setFields = (item: ValueStarter): [string, string][] => Object.entries(item.values).filter((entry): entry is [string, string] => entry[1] !== undefined);

/** Works out which starter the current numbers match (only while every value is the same) and fills them in on a pick. */
export function useValueStarters(starters: ValueStarter[], now: Record<string, string>, set: Record<string, (value: string) => void>) {
  const active = starters.find((item) => setFields(item).every(([key, value]) => now[key] === value))?.id ?? '';
  const pick = (id: string) => {
    const item = starters.find((entry) => entry.id === id);
    if (item) for (const [key, value] of setFields(item)) set[key]?.(value);
  };
  return { starters, active, pick, untouched: active !== '' && active === starters[0]?.id };
}

/** Fills the date words in starter values for today: {today}, {jan1}, {mar31} and {dec31} of this year. */
export function fillDateTokens(starters: ValueStarter[], today: string): ValueStarter[] {
  const year = today.slice(0, 4);
  const dates: Record<string, string> = { '{today}': today, '{jan1}': `${year}-01-01`, '{mar31}': `${year}-03-31`, '{dec31}': `${year}-12-31` };
  return starters.map((item) => ({ ...item, values: Object.fromEntries(Object.entries(item.values).map(([key, value]) => [key, value === undefined ? undefined : dates[value] ?? value])) }));
}

/** Step 1 of a calculator. */
export const QuickStartStep: React.FC<{ starters: ValueStarter[]; active: string; onPick: (id: string) => void; rememberAs: string }> = ({ starters, active, onPick, rememberAs }) => (
  <MakerSection step={1} title="Quick start" summary={starterSummary(starters, active)} openAlways openOnDesktop rememberAs={rememberAs}>
    <StarterChoices starters={starters} active={active} onPick={onPick} />
  </MakerSection>
);

/** The small print every calculator shares, after its own notes. */
export const calcNotes = (...own: string[]): string[] => [
  ...own,
  'Results are estimates for planning, not financial, tax or legal advice.',
  'What you type and choose is kept in this browser only, so a refresh keeps it. Start again clears it.',
  'Everything is worked out in this browser. Nothing is sent anywhere.',
];

/** The last row of the Live result panel. */
export const StartAgainRow: React.FC<{ onStartAgain: () => void; disabled?: boolean }> = ({ onStartAgain, disabled }) => (
  <div data-own-start-again className="flex justify-end print:hidden"><ConfirmButton label="Start again" onConfirm={onStartAgain} disabled={disabled} /></div>
);

/** Start again: clears what the calculator kept (when it keeps anything) and draws it fresh from its defaults. */
export function withStartAgain(tool: string | null, Inner: React.FC<{ onStartAgain: () => void }>): React.FC {
  const Wrapped: React.FC = () => {
    const [round, setRound] = useState(0);
    // On a page with a share link the numbers are also kept by the share store: its reset forgets them and redraws everything.
    const share = useShareContext();
    return <Inner key={round} onStartAgain={() => { if (tool) clearKept(tool); if (share) share.reset(); else setRound((n) => n + 1); }} />;
  };
  Wrapped.displayName = `StartAgain(${tool ?? Inner.displayName ?? 'calculator'})`;
  return Wrapped;
}
