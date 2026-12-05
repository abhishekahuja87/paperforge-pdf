/**
 * The product comparison video: 2 to 4 products side by side, and a list of things to compare (screen size, battery, price...).
 * Each row is shown one at a time with the values under each product, and an optional note. This file holds the plain data and the rules (who wins a
 * row, how long each part lasts); scene.ts draws it. No browser code here, so it can be checked on its own.
 */
export const MAX_PRODUCTS = 4;
export const MAX_ROWS = 10;
export const MIN_PRODUCTS = 2;

/** How the better product in a row is decided: not at all, the biggest number, the smallest number, or one product picked by hand ('0' to '3'). */
export type BestRule = 'none' | 'higher' | 'lower' | '0' | '1' | '2' | '3';
export interface CompareRow { label: string; values: string[]; note: string; best: BestRule }
export type ThemeId = 'light' | 'dark' | 'orange' | 'ocean';
export type PaceId = 'fast' | 'normal' | 'slow';

export interface CompareOptions {
  title: string; theme: ThemeId; pace: PaceId;
  /** Mark the better value in each row. */
  highlight: boolean;
  /** A table of every row at the end. */
  summary: boolean;
  /** Count how many rows each product won, at the end. */
  score: boolean;
}
export interface CompareModel { names: string[]; rows: CompareRow[]; options: CompareOptions; colours?: string[] }

export const emptyRow = (): CompareRow => ({ label: '', values: ['', '', '', ''], note: '', best: 'none' });
/** A row is used in the video once it has a label or any value. */
export const rowUsed = (row: CompareRow, count: number) => row.label.trim() !== '' || row.values.slice(0, count).some((value) => value.trim() !== '');

/** The first number in a text such as "5.8 inch", "₹12,999" or "1,29,999", or null. */
export function parseNumber(text: string): number | null {
  const cleaned = text.replace(/(\d),(?=\d)/g, '$1');
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isFinite(value) ? value : null;
}

/** The products that win a row. Ties for the biggest or smallest number all win; if every product ties, nobody does. */
export function winnersOf(row: CompareRow, count: number): number[] {
  if (row.best === 'none') return [];
  if (row.best === 'higher' || row.best === 'lower') {
    const numbers = row.values.slice(0, count).map((value) => parseNumber(value));
    const present = numbers.filter((n): n is number => n !== null);
    if (present.length < 2) return [];
    const target = row.best === 'higher' ? Math.max(...present) : Math.min(...present);
    const winners = numbers.map((n, i) => (n === target ? i : -1)).filter((i) => i >= 0);
    return winners.length === present.length ? [] : winners;
  }
  const picked = Number(row.best);
  return picked < count && row.values[picked]?.trim() ? [picked] : [];
}

/** How many rows each product won. */
export function scoreOf(rows: CompareRow[], count: number): number[] {
  const score = new Array<number>(count).fill(0);
  rows.forEach((row) => winnersOf(row, count).forEach((i) => { score[i]! += 1; }));
  return score;
}

/** Seconds on each row at each pace; a row with a note stays a little longer so it can be read. */
export const PACE: Record<PaceId, { row: number; note: number }> = { fast: { row: 2.0, note: 1.2 }, normal: { row: 2.8, note: 1.6 }, slow: { row: 3.8, note: 2.2 } };
export const INTRO = 1.8;

export interface Timeline {
  rows: { index: number; start: number; end: number; hasNote: boolean }[];
  /** The table at the end, then the score. 0 length when switched off. */
  recapStart: number; recapEnd: number; scoreStart: number;
  duration: number;
}

/** Every row that is used, in order, with when it starts and ends. `used` is the list of rows that count. */
export function timelineOf(used: CompareRow[], options: Pick<CompareOptions, 'pace' | 'summary' | 'score'>, hasWinners: boolean): Timeline {
  const pace = PACE[options.pace];
  let t = INTRO;
  const rows = used.map((row, index) => {
    const hasNote = row.note.trim() !== '';
    const length = pace.row + (hasNote ? pace.note : 0);
    const part = { index, start: t, end: t + length, hasNote };
    t += length;
    return part;
  });
  const showTable = options.summary && used.length >= 2;
  const showScore = options.score && hasWinners;
  const recapStart = t;
  let recapEnd = t;
  let scoreStart = t;
  if (showTable) { recapEnd = t + 2 + 0.45 * used.length; scoreStart = recapEnd - 0.2; }
  if (showScore) { recapEnd = (showTable ? recapEnd : t) + 2.4; if (!showTable) scoreStart = t; }
  const duration = Math.max(recapEnd, t + 0.8);
  return { rows, recapStart, recapEnd, scoreStart, duration };
}
