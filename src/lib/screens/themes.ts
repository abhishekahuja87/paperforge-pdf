import type { Theme } from './timed';

/** The colours of one screen theme, as Tailwind class names, so every big screen uses the same few simple themes. */
export interface ThemeStyle {
  /** Background and text colour of the whole screen. */
  surface: string;
  muted: string;
  accent: string;
  /** A small label chip. */
  chip: string;
  /** A card or row on the screen. */
  card: string;
  /** A round control button. */
  btn: string;
  /** Progress bar fill and its track. */
  bar: string;
  track: string;
  /** The row that is on now and the one that is next (timings board). */
  now: string;
  next: string;
  /** True when the background is white, so text is dark. */
  onLight: boolean;
}

const COLOURED = (surface: string, accent = 'text-yellow-100'): ThemeStyle => ({
  surface: `${surface} text-white`, muted: 'text-white/85', accent, chip: 'bg-black/15 text-white', card: 'border-white/25 bg-black/10', btn: 'bg-black/15 hover:bg-black/25',
  bar: 'bg-white', track: 'bg-black/20', now: 'border-white bg-white text-stone-900', next: 'border-yellow-200 bg-black/20', onLight: false,
});

/** A pale screen with dark words: the background, words, softer words, highlight colour, label chip, cards and the "next" row. */
const PALE = (surface: string, muted: string, accent: string, chip: string, card: string, bar: string, next: string): ThemeStyle => ({
  surface, muted, accent, chip, card, btn: 'bg-black/5 hover:bg-black/10', bar, track: 'bg-black/10', now: 'border-green-600 bg-green-600 text-white', next, onLight: true,
});

/** A dark screen with its own highlight colour. */
const DEEP = (surface: string, muted: string, accent: string, chip: string, card: string, bar: string): ThemeStyle => ({
  surface, muted, accent, chip, card, btn: 'bg-white/10 hover:bg-white/20', bar, track: 'bg-white/10', now: 'border-green-500 bg-green-600 text-white', next: 'border-white/40 bg-white/10', onLight: false,
});

export const THEME_STYLES: Record<Theme, ThemeStyle> = {
  dark: { surface: 'bg-stone-950 text-white', muted: 'text-stone-300', accent: 'text-orange-300', chip: 'bg-white/10 text-orange-200', card: 'border-white/10 bg-white/5', btn: 'bg-white/10 hover:bg-white/20', bar: 'bg-orange-500', track: 'bg-white/10', now: 'border-green-500 bg-green-600 text-white', next: 'border-orange-400 bg-orange-500/20', onLight: false },
  light: { surface: 'bg-white text-stone-900', muted: 'text-stone-600', accent: 'text-orange-700', chip: 'bg-orange-50 text-orange-800', card: 'border-stone-200 bg-stone-50', btn: 'bg-stone-100 hover:bg-stone-200', bar: 'bg-orange-500', track: 'bg-stone-200', now: 'border-green-500 bg-green-600 text-white', next: 'border-orange-400 bg-orange-100', onLight: true },
  cream: PALE('bg-amber-50 text-stone-900', 'text-stone-600', 'text-orange-700', 'bg-orange-100 text-orange-900', 'border-amber-200 bg-white/70', 'bg-orange-500', 'border-orange-400 bg-orange-100'),
  kraft: PALE('bg-[#ead9bb] text-stone-900', 'text-stone-700', 'text-amber-900', 'bg-amber-900/10 text-amber-950', 'border-amber-900/15 bg-white/40', 'bg-amber-800', 'border-amber-800 bg-amber-900/10'),
  mint: PALE('bg-emerald-50 text-emerald-950', 'text-emerald-800', 'text-emerald-700', 'bg-emerald-100 text-emerald-900', 'border-emerald-200 bg-white/70', 'bg-emerald-600', 'border-emerald-500 bg-emerald-100'),
  sky: PALE('bg-sky-50 text-slate-900', 'text-slate-600', 'text-sky-700', 'bg-sky-100 text-sky-900', 'border-sky-200 bg-white/70', 'bg-sky-600', 'border-sky-500 bg-sky-100'),
  blush: PALE('bg-rose-50 text-stone-900', 'text-stone-600', 'text-rose-700', 'bg-rose-100 text-rose-900', 'border-rose-200 bg-white/70', 'bg-rose-500', 'border-rose-400 bg-rose-100'),
  lavender: PALE('bg-violet-50 text-violet-950', 'text-violet-800', 'text-violet-700', 'bg-violet-100 text-violet-900', 'border-violet-200 bg-white/70', 'bg-violet-600', 'border-violet-500 bg-violet-100'),
  lemon: PALE('bg-yellow-50 text-stone-900', 'text-stone-600', 'text-amber-700', 'bg-yellow-200 text-amber-950', 'border-yellow-300 bg-white/70', 'bg-amber-500', 'border-amber-500 bg-yellow-100'),
  midnight: DEEP('bg-slate-900 text-white', 'text-slate-300', 'text-sky-300', 'bg-sky-400/15 text-sky-200', 'border-white/10 bg-white/5', 'bg-sky-400'),
  chalk: DEEP('bg-[#25342d] text-stone-50', 'text-stone-300', 'text-yellow-200', 'bg-white/10 text-yellow-100', 'border-white/20 bg-white/5', 'bg-yellow-200'),
  gold: DEEP('bg-neutral-950 text-amber-50', 'text-amber-100/80', 'text-amber-300', 'bg-amber-300/15 text-amber-200', 'border-amber-300/25 bg-white/5', 'bg-amber-400'),
  orange: COLOURED('bg-orange-600'),
  green: COLOURED('bg-green-800'),
  blue: COLOURED('bg-blue-800'),
  teal: COLOURED('bg-teal-800'),
  purple: COLOURED('bg-violet-800', 'text-amber-200'),
  rose: COLOURED('bg-rose-700'),
  maroon: COLOURED('bg-red-950', 'text-amber-200'),
};

/** Dot colours for the theme picker. */
export const THEME_SWATCH: Record<Theme, string> = {
  light: 'bg-white', cream: 'bg-amber-50', kraft: 'bg-[#ead9bb]', mint: 'bg-emerald-100', sky: 'bg-sky-100', blush: 'bg-rose-100', lavender: 'bg-violet-100', lemon: 'bg-yellow-100',
  dark: 'bg-stone-950', midnight: 'bg-slate-900', chalk: 'bg-[#25342d]', gold: 'bg-neutral-950 ring-2 ring-inset ring-amber-400', orange: 'bg-orange-600', green: 'bg-green-800', blue: 'bg-blue-800',
  teal: 'bg-teal-800', purple: 'bg-violet-800', rose: 'bg-rose-700', maroon: 'bg-red-950',
};
