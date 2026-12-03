import { addDays, parseIso } from './dates';
import type { Mark } from './types';

/** What a day carries: a label (only on the first day of a range) and a colour. */
/** `lane` keeps one mark on the same line of a stack on every day it covers, so overlapping marks show side by side. */
export interface MarkDay { label: string; color: string; lane: number }

const iso = (date: Date): string => date.toISOString().slice(0, 10);

/** Spreads the marks over the days they cover, keyed by YYYY-MM-DD. A range keeps its label on the first day only. */
export function buildMarkMap(marks: Mark[] | undefined): Map<string, MarkDay[]> {
  const map = new Map<string, MarkDay[]>();
  if (!marks) return map;
  for (const mark of marks.slice(0, 600)) {
    const start = parseIso(mark.start);
    if (!start) continue;
    const end = mark.end ? parseIso(mark.end) : null;
    const days = end && end.getTime() >= start.getTime() ? Math.min(400, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1) : 1;
    const keys = Array.from({ length: days }, (_, i) => iso(addDays(start, i)));
    // The first lane that is free on every day of this mark.
    let lane = 0;
    while (keys.some((key) => map.get(key)?.some((item) => item.lane === lane))) lane += 1;
    keys.forEach((key, i) => {
      const list = map.get(key) ?? [];
      list.push({ label: i === 0 ? mark.label : '', color: mark.color, lane });
      list.sort((a, b) => a.lane - b.lane);
      map.set(key, list);
    });
  }
  return map;
}

/** National days that fall on the same date every year in India. Festivals that move with the moon are left to a calendar file. */
export const NATIONAL_DAYS: { month: number; day: number; label: string }[] = [
  { month: 1, day: 1, label: "New Year's Day" },
  { month: 1, day: 26, label: 'Republic Day' },
  { month: 4, day: 14, label: 'Ambedkar Jayanti' },
  { month: 5, day: 1, label: 'May Day' },
  { month: 8, day: 15, label: 'Independence Day' },
  { month: 10, day: 2, label: 'Gandhi Jayanti' },
  { month: 12, day: 25, label: 'Christmas' },
];

/** The national days of one year as marks. */
export const nationalDayMarks = (year: number, color: string): Mark[] =>
  NATIONAL_DAYS.map((item) => ({ start: `${year}-${String(item.month).padStart(2, '0')}-${String(item.day).padStart(2, '0')}`, label: item.label, color }));
