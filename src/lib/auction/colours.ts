/** A colour for each team, shown as a stripe on its seat, its final card and the all-teams view. */
export const TEAM_COLOURS = ['#ea580c', '#0284c7', '#16a34a', '#9333ea', '#e11d48', '#0d9488', '#ca8a04', '#475569'];
export const teamColour = (index: number): string => TEAM_COLOURS[index % TEAM_COLOURS.length]!;
