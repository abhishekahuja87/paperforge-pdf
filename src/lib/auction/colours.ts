/** A colour for each team, shown as a stripe on its seat, its final card and the all-teams view. */
export const TEAM_COLOURS = ['#ea580c', '#0284c7', '#16a34a', '#9333ea', '#e11d48', '#0d9488', '#ca8a04', '#475569'];
export const teamColour = (index: number): string => TEAM_COLOURS[index % TEAM_COLOURS.length]!;

/** Very light tag colours, one for each position (kept in the order the positions are listed, so a colour does not change when the auction order does). */
const TONES = [
  'border-sky-200 bg-sky-100 text-sky-800',
  'border-rose-200 bg-rose-100 text-rose-800',
  'border-emerald-200 bg-emerald-100 text-emerald-800',
  'border-amber-200 bg-amber-100 text-amber-800',
  'border-violet-200 bg-violet-100 text-violet-800',
  'border-teal-200 bg-teal-100 text-teal-800',
  'border-fuchsia-200 bg-fuchsia-100 text-fuchsia-800',
  'border-lime-200 bg-lime-100 text-lime-800',
];
const NEUTRAL = 'border-slate-200 bg-slate-100 text-slate-700';
export function positionTone(positions: string[], set: string): string {
  const index = positions.indexOf(set);
  return set && index >= 0 ? TONES[index % TONES.length]! : NEUTRAL;
}
