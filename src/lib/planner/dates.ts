/** Small date helpers in UTC, so the result never depends on the visitor's time zone. */

export const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Weekday of the 1st of the month, 0 = Sunday. */
export const firstWeekday = (year: number, month: number): number => new Date(Date.UTC(year, month - 1, 1)).getUTCDay();

export const parseIso = (iso: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
};

export const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * 86_400_000);

/** The first day of the week (as set by the week start) on or before the date. */
export const startOfWeek = (date: Date, weekStart: number): Date => addDays(date, -((date.getUTCDay() - weekStart + 7) % 7));

const formatter = (locale: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  } catch {
    return new Intl.DateTimeFormat('en', { ...options, timeZone: 'UTC' });
  }
};

const cap = (text: string) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

export const monthName = (year: number, month: number, locale: string): string => cap(formatter(locale, { month: 'long' }).format(new Date(Date.UTC(year, month - 1, 1))));
export const weekdayName = (weekday: number, locale: string, style: 'long' | 'short' | 'narrow'): string =>
  cap(formatter(locale, { weekday: style }).format(new Date(Date.UTC(2023, 0, 1 + weekday)))).replace(/\.$/, '');
export const shortDate = (date: Date, locale: string): string => formatter(locale, { day: 'numeric', month: 'short' }).format(date);
export const longDate = (date: Date, locale: string): string => cap(formatter(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date));

/** ISO week number (the week with the year's first Thursday is week 1). */
export const isoWeek = (date: Date): number => {
  const day = (date.getUTCDay() + 6) % 7;
  const thursday = addDays(date, 3 - day);
  const jan1 = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return 1 + Math.floor((thursday.getTime() - jan1) / (7 * 86_400_000));
};

/** Days since the new moon of 6 Jan 2000 divided by the length of a lunation: the whole part counts moons, the rest is the phase. */
const moonAge = (time: number): number => (time - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000 / 29.530588853;

/** 0 new moon, 1 first quarter, 2 full moon, 3 last quarter when one of them falls on this day (UTC), otherwise -1. */
export const moonEvent = (year: number, month: number, day: number): number => {
  const start = moonAge(Date.UTC(year, month - 1, day)) * 4;
  const end = moonAge(Date.UTC(year, month - 1, day + 1)) * 4;
  if (Math.floor(end) === Math.floor(start)) return -1;
  return ((Math.floor(end) % 4) + 4) % 4;
};
