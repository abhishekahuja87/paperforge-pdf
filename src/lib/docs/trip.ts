/** The trip planner in Word: a title band, a day-by-day timeline with a dated badge and an optional photo for each day, a packing checklist, a budget with a total and a share for each person, and bookings. */
import type { Block, Cell, DocImage, DocModel, Para, Run } from '../docx/model';
import type { Region } from '../workbooks/region';
import { designOf, tint } from './designs';
import { P, clean, lines } from './kit';
import T from '../../locales/packs/worddocs.trip.text.en.json';

const D = T.doc;
export interface TripDay { place: string; stay: string; travel: string; todo: string; eat: string; notes: string; photo?: DocImage }
export interface TripMoney { item: string; amount: string }
export interface TripBooking { what: string; ref: string; phone: string }
export interface TripInput {
  name: string; from: string; start: string; travellers: string; days: TripDay[];
  packing: string; budget: TripMoney[]; currency: string; bookings: TripBooking[]; emergency: string;
  writeLines: boolean; design: string; region: Region; credit: string | null;
}

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The date of a day of the trip, or null when the first day is not set. */
export function dayDate(start: string, n: number): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start.trim()); if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + n));
  return Number.isNaN(d.getTime()) ? null : d;
}
/** Fri, 12 Dec, or Fri, Dec 12 where the region writes the month first. */
export const shortDate = (d: Date, region: Region): string => (region.date.startsWith('mm') ? `${WEEK[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}` : `${WEEK[d.getUTCDay()]}, ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`);
const withYear = (d: Date, region: Region): string => `${shortDate(d, region)} ${d.getUTCFullYear()}`;

/** A typed amount as a number; commas and spaces are allowed. */
export const amountOf = (s: string): number => { const n = Number(clean(s).replace(/[,\s]/g, '')); return Number.isFinite(n) ? n : 0; };
export const money = (n: number, sign: string, region: Region): string => `${clean(sign)}${new Intl.NumberFormat(region.lakh ? 'en-IN' : 'en-US', { maximumFractionDigits: 2 }).format(Math.round(n * 100) / 100)}`;
export const tripTotal = (rows: TripMoney[]): number => rows.reduce((a, r) => a + amountOf(r.amount), 0);

const BLANK = '______________________________';

export function buildTrip(i: TripInput): DocModel {
  const d = designOf(i.design), accent = d.accent, soft = tint(accent, 0.9), muted = '6B6B6B';
  const days = i.days, count = days.length, nights = Math.max(0, count - 1);
  const first = dayDate(i.start, 0), last = dayDate(i.start, count - 1);
  const people = Math.floor(amountOf(i.travellers));
  const blocks: Block[] = [];

  // Title band: a small spaced-out label, the trip name in large type, and the facts in one line.
  const facts = [
    first && last ? (count > 1 ? `${withYear(first, i.region)} – ${withYear(last, i.region)}` : withYear(first, i.region)) : '',
    count > 1 ? D.days.replace('{days}', String(count)).replace('{nights}', String(nights)) : D.oneDay,
    people > 1 ? D.travellers.replace('{n}', String(people)) : people === 1 ? D.oneTraveller : '',
    clean(i.from) ? D.from.replace('{place}', clean(i.from)) : '',
  ].filter(Boolean).join('   ·   ');
  blocks.push({ type: 'table', widths: [1], pad: 14, heights: [96], rows: [
    [{ runs: '', fill: accent, valign: 'bottom', edges: { bottom: { color: d.accent2, size: 4 } }, blocks: [
      P(D.kicker, { size: 9.5, caps: true, spacing: 3, bold: true, color: tint(accent, 0.55), after: 2 }),
      P(clean(i.name) || D.untitled, { size: 28, bold: true, color: 'FFFFFF', after: 2 }),
      P(facts || ' ', { size: 10, color: tint(accent, 0.75), after: 10 }),
    ] }],
  ] });
  blocks.push(P('', { after: 6 }));

  // The timeline: a dated badge, the plans with small labels, and the photo when there is one.
  const anyPhoto = days.some((x) => x.photo);
  const widths = anyPhoto ? [1.05, 3.9, 2.25] : [1.05, 6.15];
  const label = (text: string): Run => ({ text: `${text}  `, bold: true, size: 8, caps: true, spacing: 1, color: accent });
  const line = (name: string, value: string): Para | null => {
    const v = clean(value);
    if (!v && !i.writeLines) return null;
    return P([label(name), { text: v || BLANK, color: v ? '262626' : 'BFBFBF' }], { size: 10, after: 3 });
  };
  const rows: Cell[][] = [], heights: (number | undefined)[] = [];
  days.forEach((day, n) => {
    const date = dayDate(i.start, n);
    const badge: Cell = { runs: '', fill: n % 2 ? tint(accent, 0.8) : accent, valign: 'top', align: 'center', blocks: [
      P(D.day, { size: 8, caps: true, spacing: 2, bold: true, color: n % 2 ? accent : 'FFFFFF', before: 6, after: 0, align: 'center' }),
      P(String(n + 1), { size: 30, bold: true, color: n % 2 ? accent : 'FFFFFF', after: 0, align: 'center' }),
      P(date ? shortDate(date, i.region) : ' ', { size: 8, color: n % 2 ? accent : tint(accent, 0.75), after: 6, align: 'center' }),
    ] };
    const plans = lines(day.todo);
    const body: Para[] = [P(clean(day.place) || (i.writeLines ? BLANK : ' '), { size: 13, bold: true, color: clean(day.place) ? '1A1A1A' : 'BFBFBF', before: 4, after: 4 })];
    for (const p of [line(D.stay, day.stay), line(D.travel, day.travel)]) if (p) body.push(p);
    if (plans.length) {
      body.push(P([label(D.todo)], { size: 10, after: 1 }));
      plans.forEach((t, k) => body.push(P([{ text: '›  ', bold: true, color: accent }, { text: t }], { size: 10, indent: 6, after: k === plans.length - 1 ? 4 : 1 })));
    } else { const p = line(D.todo, ''); if (p) body.push(p); }
    for (const p of [line(D.eat, day.eat), line(D.notes, day.notes)]) if (p) body.push(p);
    const edge = { color: n === count - 1 ? 'FFFFFF' : 'D9D9D9', size: 0.75 };
    const main: Cell = { runs: '', blocks: body, edges: { bottom: edge } };
    const row: Cell[] = [badge, main];
    if (anyPhoto) row.push({ runs: '', valign: 'center', align: 'right', edges: { bottom: edge }, blocks: [P(day.photo ? [{ text: '', image: day.photo }] : ' ', { align: 'right', before: 4, after: 4 })] });
    rows.push(row); heights.push(anyPhoto ? 118 : 92);
    // A thin gap between days.
    rows.push(anyPhoto ? [{ runs: '' }, { runs: '' }, { runs: '' }] : [{ runs: '' }, { runs: '' }]); heights.push(6);
  });
  rows.pop(); heights.pop();
  blocks.push({ type: 'table', widths, pad: 8, heights, rows });

  const section = (title: string): Para => P(title, { size: 12, bold: true, caps: true, spacing: 2, color: accent, before: 16, after: 6, keepNext: true, rule: d.accent2 });

  // Packing checklist in three columns.
  const pack = lines(i.packing);
  if (pack.length) {
    blocks.push(section(D.packing));
    const per = Math.ceil(pack.length / 3), cols = [0, 1, 2].map((c) => pack.slice(c * per, c * per + per));
    const packRows: Cell[][] = Array.from({ length: per }, (_, r) => cols.map((col) => ({ runs: col[r] ? [{ text: '☐  ', color: accent, size: 12 }, { text: col[r]! }] : '', size: 10 })));
    blocks.push({ type: 'table', widths: [1, 1, 1], pad: 4, rows: packRows });
  }

  // Budget with a total, the share of each line and the amount for each person.
  const spend = i.budget.filter((r) => clean(r.item) || amountOf(r.amount));
  if (spend.length) {
    const total = tripTotal(spend);
    blocks.push(section(D.budget));
    const head: Cell[] = [D.item, D.amount, '%'].map((h, k) => ({ runs: h, bold: true, color: 'FFFFFF', fill: accent, size: 9.5, align: k ? 'right' : undefined }));
    const body: Cell[][] = spend.map((r, k) => {
      const a = amountOf(r.amount);
      return [{ runs: clean(r.item), fill: k % 2 ? soft : undefined }, { runs: money(a, i.currency, i.region), align: 'right', fill: k % 2 ? soft : undefined }, { runs: total > 0 ? `${Math.round((a / total) * 100)}%` : '', align: 'right', color: muted, fill: k % 2 ? soft : undefined }];
    });
    const thick = { color: accent, size: 1.5 };
    const foot: Cell[][] = [[{ runs: D.total, bold: true, edges: { top: thick } }, { runs: money(total, i.currency, i.region), bold: true, align: 'right', edges: { top: thick } }, { runs: '', edges: { top: thick } }]];
    if (people > 1) foot.push([{ runs: D.perPerson.replace('{n}', String(people)), color: muted }, { runs: money(total / people, i.currency, i.region), align: 'right', color: muted }, { runs: '' }]);
    blocks.push({ type: 'table', widths: [4, 2, 1], pad: 5, header: true, rows: [head, ...body, ...foot] });
  }

  // Bookings and contacts.
  const books = i.bookings.filter((b) => clean(b.what) || clean(b.ref) || clean(b.phone));
  if (books.length) {
    blocks.push(section(D.bookings));
    const head: Cell[] = [D.what, D.ref, D.phone].map((h) => ({ runs: h, bold: true, color: accent, size: 9, edges: { bottom: { color: accent, size: 1 } } }));
    const rows2: Cell[][] = books.map((b) => [clean(b.what), clean(b.ref) || (i.writeLines ? '' : ''), clean(b.phone)].map((t) => ({ runs: t, edges: { bottom: { color: 'D9D9D9', size: 0.5 } } })));
    blocks.push({ type: 'table', widths: [3, 3, 2], pad: 4, header: true, heights: [undefined, ...books.map(() => 22)], rows: [head, ...rows2] });
  }
  if (clean(i.emergency)) blocks.push(P([{ text: '!  ', bold: true, color: 'FFFFFF' }, { text: clean(i.emergency), bold: true, color: 'FFFFFF' }], { fill: 'B42318', size: 10, before: 14, after: 6 }));

  return { title: clean(i.name) || D.untitled, blocks, paper: i.region.paper === 'letter' ? 'letter' : 'a4', font: d.font, size: 10.5, margin: 16, background: d.page, footer: i.credit ?? undefined };
}
