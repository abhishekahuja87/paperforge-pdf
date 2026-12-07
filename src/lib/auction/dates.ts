import type { AuctionState } from './engine';

/** A date typed as YYYY-MM-DD, or an empty text for anything else. */
export const cleanDate = (value: unknown): string => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? value : '');

const parts = (iso: string) => { const [y, m, d] = iso.split('-').map(Number) as [number, number, number]; return { y, m, d }; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "12 Dec 2026", "12–14 Dec 2026" or "28 Dec 2026 – 2 Jan 2027". An end before the start, or no end, gives the start alone. */
export function dateRange(from: string, to: string): string {
  if (!from) return '';
  const a = parts(from);
  const one = `${a.d} ${MONTHS[a.m - 1]} ${a.y}`;
  if (!to || to <= from) return one;
  const b = parts(to);
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${one} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

/** The auction dates and the playing dates for headings, for example "Auction 12–14 Dec 2026 · Matches 20–22 Dec 2026". */
export function eventDates(state: Pick<AuctionState, 'auctionFrom' | 'auctionTo' | 'playFrom' | 'playTo'>): { auction: string; play: string; line: string } {
  const auction = dateRange(state.auctionFrom, state.auctionTo);
  const play = dateRange(state.playFrom, state.playTo);
  return { auction, play, line: [auction && `Auction ${auction}`, play && `Matches ${play}`].filter(Boolean).join(' · ') };
}
