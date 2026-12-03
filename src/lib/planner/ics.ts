import type { Mark } from './types';

/** Reads a calendar file (.ics) in the browser and returns its events as marks. Nothing is sent anywhere. */

const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** "20270314", "20270314T093000", "20270314T093000Z" as a date (YYYY-MM-DD). A time in UTC is shown on the day it falls on in this browser. */
function dateOf(value: string): string | null {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!match) return null;
  const [, y, m, d, hh, mm, ss, z] = match;
  if (z && hh !== undefined) {
    const local = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss ?? 0)));
    return isoOf(local.getFullYear(), local.getMonth() + 1, local.getDate());
  }
  return isoOf(Number(y), Number(m), Number(d));
}

const addDaysIso = (text: string, days: number): string => {
  const [y, m, d] = text.split('-').map(Number) as [number, number, number];
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return next.toISOString().slice(0, 10);
};

const unescapeText = (text: string) => text.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();

export interface IcsResult { marks: Mark[]; skipped: number }

/**
 * Turns the text of a .ics file into marks. Yearly, monthly, weekly and daily repeats are spread over the years from `fromYear` to `toYear`.
 * At most `limit` marks are returned; `skipped` counts events that could not be used.
 */
export function parseIcs(text: string, color: string, fromYear: number, toYear: number, limit = 400): IcsResult {
  // Long lines are folded: a line that starts with a space continues the one before.
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const marks: Mark[] = [];
  let skipped = 0;
  let event: Record<string, string> | null = null;
  const windowStart = `${fromYear}-01-01`;
  const windowEnd = `${toYear}-12-31`;
  const push = (start: string, end: string | undefined, label: string) => { if (marks.length < limit) marks.push({ start, end: end && end > start ? end : undefined, label: label.slice(0, 30), color }); };

  const finish = (e: Record<string, string>) => {
    const startRaw = e.DTSTART; const label = unescapeText(e.SUMMARY ?? '');
    const start = startRaw ? dateOf(startRaw) : null;
    if (!start || !label) { skipped += 1; return; }
    const allDay = !/T/.test(startRaw ?? '');
    const endRaw = e.DTEND ? dateOf(e.DTEND) : null;
    // An all-day end is the day after the last day; a timed event that ends at midnight does not run into the next day.
    let end: string | undefined;
    if (endRaw) end = allDay ? addDaysIso(endRaw, -1) : endRaw > start ? endRaw : undefined;
    const length = end ? Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) : 0;
    const rule = e.RRULE ? Object.fromEntries(e.RRULE.split(';').map((part) => part.split('=') as [string, string])) as Record<string, string> : null;
    if (!rule) { if (end && end < windowStart) return; if (start > windowEnd) return; push(start, end, label); return; }
    const freq = rule.FREQ; const interval = Math.max(1, Number(rule.INTERVAL ?? 1));
    const count = rule.COUNT ? Number(rule.COUNT) : Infinity;
    const until = rule.UNTIL ? dateOf(rule.UNTIL) ?? windowEnd : windowEnd;
    const [sy, sm, sd] = start.split('-').map(Number) as [number, number, number];
    for (let n = 0; n < Math.min(count, 4000) && marks.length < limit; n += 1) {
      let y = sy; let m = sm; let d = sd;
      if (freq === 'YEARLY') y = sy + n * interval;
      else if (freq === 'MONTHLY') { const total = sm - 1 + n * interval; y = sy + Math.floor(total / 12); m = (total % 12) + 1; }
      else if (freq === 'WEEKLY' || freq === 'DAILY') { const moved = new Date(Date.UTC(sy, sm - 1, sd + n * interval * (freq === 'WEEKLY' ? 7 : 1))); y = moved.getUTCFullYear(); m = moved.getUTCMonth() + 1; d = moved.getUTCDate(); }
      else { push(start, end, label); return; }
      const day = isoOf(y, m, d);
      // A date that does not exist (31 in a short month) is skipped, as calendars do.
      if (new Date(Date.UTC(y, m - 1, d)).getUTCDate() !== d) continue;
      if (day > until || day > windowEnd) break;
      if (day >= windowStart || (length > 0 && addDaysIso(day, length) >= windowStart)) push(day, length > 0 ? addDaysIso(day, length) : undefined, label);
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (line === 'BEGIN:VEVENT') { event = {}; continue; }
    if (line === 'END:VEVENT') { if (event) finish(event); event = null; continue; }
    if (!event) continue;
    const colon = line.indexOf(':');
    if (colon < 1) continue;
    const name = (line.slice(0, colon).split(';')[0] ?? '').toUpperCase();
    if (name === 'DTSTART' || name === 'DTEND' || name === 'SUMMARY' || name === 'RRULE') event[name] = line.slice(colon + 1);
  }
  return { marks, skipped };
}
