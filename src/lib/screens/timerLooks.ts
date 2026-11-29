/** The looks of the full-screen countdown. Pure data, so the picker, the player and the saved settings agree. */
export type LookId = 'ring' | 'neon' | 'clean' | 'fill' | 'digits';

export const LOOKS: Array<{ id: LookId; label: string; blurb: string }> = [
  { id: 'ring', label: 'Colour ring', blurb: 'Bright colour for each phase, with a ring that empties around the time.' },
  { id: 'neon', label: 'Neon', blurb: 'Dark screen with a glowing ring. Easy on the eyes in a dim room.' },
  { id: 'clean', label: 'Clean', blurb: 'White screen with a coloured ring. Good in bright light and on a projector.' },
  { id: 'fill', label: 'Rising colour', blurb: 'The screen fills with colour as the time passes, with big numbers.' },
  { id: 'digits', label: 'Big numbers', blurb: 'Just huge numbers on a flat colour. The simplest to read from far away.' },
];

export const LOOK_IDS: LookId[] = LOOKS.map((look) => look.id);
export const readLook = (value: unknown): LookId => (LOOK_IDS.includes(value as LookId) ? (value as LookId) : 'ring');

/** Colours of each phase for the looks that draw their own colours. */
export const PHASE_COLOUR = {
  work: { neon: '#4ade80', clean: '#16a34a' },
  rest: { neon: '#38bdf8', clean: '#2563eb' },
  ready: { neon: '#fbbf24', clean: '#ea580c' },
} as const;
