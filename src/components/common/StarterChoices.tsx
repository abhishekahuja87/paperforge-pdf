import React from 'react';
import { ChoiceButtons } from './FieldKit';

/** One starter: a label, a one-line hint, and whether the current choices still match it. */
export interface Starter { id: string; label: string; hint: string }

/**
 * The inside of a tool's Quick start step (AGENTS.md, "Before you open a PR for a tool page", point 1): the starters as
 * ChoiceButtons and a one-line hint below. A starter shows as chosen only while the settings still match it (`active`).
 */
export const StarterChoices: React.FC<{ starters: Starter[]; active: string; onPick: (id: string) => void; ownHint?: string }> = ({ starters, active, onPick, ownHint = 'Your own settings. Pick a starter to fill in every choice again.' }) => (
  <div>
    <ChoiceButtons label="Pick a starter" value={active} onChange={onPick} options={starters.map((s) => ({ value: s.id, label: s.label }))} />
    <p className="mt-1.5 text-xs text-slate-500">{starters.find((s) => s.id === active)?.hint ?? ownHint}</p>
  </div>
);

/** The Quick start summary line: the chosen starter's label, or "Your own settings". */
export const starterSummary = (starters: Starter[], active: string): string => starters.find((s) => s.id === active)?.label ?? 'Your own settings';
