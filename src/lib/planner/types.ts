import type { FontId } from '../paper/geometry';
import type { ThemeId } from '../records/theme';
import { PAGE_SIZES, type PageSizeId, type ToneId, type Weight } from '../paper/types';

/** The paper sizes of the planner: the usual ones and a phone screen, for a calendar to use as a wallpaper or send in a chat. */
export type PlannerPage = PageSizeId | 'phone';
export const PLANNER_PAGES: Record<PlannerPage, { label: string; width: number; height: number }> = { ...PAGE_SIZES, phone: { label: 'Phone screen (wallpaper)', width: 90, height: 195 } };

export type PlannerKind = 'month' | 'week' | 'day' | 'year';

export interface PlannerSettings {
  kind: PlannerKind;
  page: PlannerPage;
  landscape: boolean;
  margin: number;
  tone: ToneId;
  /** Optional colour theme and typeface; without them the ink tone and sans are used. */
  theme?: ThemeId;
  font?: FontId;
  weight: Weight;
  /** BCP 47 language for month and weekday names. Only Latin-script languages, which the PDF font can show. */
  locale: string;
  /** 0 = Sunday, 1 = Monday, 6 = Saturday. */
  weekStart: 0 | 1 | 6;
  year: number;
  /** 1 to 12. */
  month: number;
  /** First day for weekly and daily planners, YYYY-MM-DD. */
  startDate: string;
  /** How many months, weeks or days to make. */
  count: number;
  /** A line to print at the top of each page, such as a name or a project. */
  title: string;
  /** A notes area on the page. Every kind has one. */
  notes: boolean;
  /** The look of the page. Only the designs listed for the kind are used; anything else falls back to the classic one. */
  design?: string;
  hours: { from: number; to: number; step: 30 | 60 };
  /** The date numbers of the monthly calendar. Left out means the design's own look. */
  numSize?: NumSize;
  /** A colour such as #c62828 for every date number; empty keeps the design's own colours. */
  numColor?: string;
  /** true or false forces bold or normal; left out keeps the design's own weight. */
  numBold?: boolean;
  numPos?: NumPos;
  numShape?: NumShape;
  /** A narrow column of week numbers beside the month grid. */
  weekNumbers?: boolean;
  /** Small icons on the days of the new moon, first quarter, full moon and last quarter. */
  moon?: boolean;
  /** A cover page in front of the months, and the year at a glance page after them. */
  cover?: boolean;
  overview?: boolean;
  /** Extra margin on one side for binding, with light guide marks for the holes. */
  binding?: 'left' | 'top';
  /** Two upright A5 pages side by side on each landscape A4 sheet, to print and cut in half. */
  twoUp?: boolean;
  /** The weekdays that are shaded as days off (0 = Sunday ... 6 = Saturday). Left out means Saturday and Sunday. */
  weekOff?: number[];
  /** Year at a glance: the first month, 1 to 12. 6 or 7 gives a school year. */
  yearStart?: number;
}

export type NumSize = 'small' | 'medium' | 'large' | 'xlarge';
export type NumPos = 'left' | 'right' | 'center';
export type NumShape = 'none' | 'circle' | 'box';

/** How much bigger or smaller than the design's own size each choice is. */
export const NUM_SCALE: Record<NumSize, number> = { small: 0.8, medium: 1, large: 1.35, xlarge: 1.8 };
export const NUM_SIZES: { id: NumSize; label: string }[] = [{ id: 'small', label: 'Small' }, { id: 'medium', label: 'Medium' }, { id: 'large', label: 'Large' }, { id: 'xlarge', label: 'Extra large' }];
export const NUM_COLORS: { id: string; label: string }[] = [
  { id: '#111111', label: 'Black' }, { id: '#c62828', label: 'Red' }, { id: '#1565c0', label: 'Blue' },
  { id: '#2e7d32', label: 'Green' }, { id: '#6a1b9a', label: 'Purple' }, { id: '#ef6c00', label: 'Orange' },
];

export const LOCALES: { id: string; label: string }[] = [
  { id: 'en', label: 'English' }, { id: 'es', label: 'Español' }, { id: 'fr', label: 'Français' }, { id: 'de', label: 'Deutsch' },
  { id: 'pt', label: 'Português' }, { id: 'it', label: 'Italiano' }, { id: 'nl', label: 'Nederlands' },
];

export const KINDS: { id: PlannerKind; label: string; hint: string }[] = [
  { id: 'month', label: 'Monthly calendar', hint: 'One month per page' },
  { id: 'week', label: 'Weekly planner', hint: 'A week per page' },
  { id: 'day', label: 'Daily planner', hint: 'Schedule, priorities, to-dos' },
  { id: 'year', label: 'Year at a glance', hint: 'All 12 months on one page' },
];

export interface PlannerDesign { id: string; label: string; hint: string }

/** The page designs of each kind. The first is the classic one and the fallback. */
export const DESIGNS: Record<PlannerKind, PlannerDesign[]> = {
  month: [
    { id: 'classic', label: 'Classic grid', hint: 'Boxes with a ruled heading' },
    { id: 'modern', label: 'Modern band', hint: 'Coloured weekday band, shaded weekends' },
    { id: 'minimal', label: 'Minimal', hint: 'Light lines, no boxes' },
    { id: 'photo', label: 'Photo space', hint: 'A frame for a picture or drawing' },
    { id: 'mini', label: 'With mini months', hint: 'Last and next month at the top' },
    { id: 'sidebar', label: 'Month with goals', hint: 'Calendar with goals, to-dos and dates beside it' },
    { id: 'tracker', label: 'Habit tracker', hint: 'Habits down the side, every day across to tick' },
    { id: 'list', label: 'Month as a list', hint: 'Every date on its own line, for a diary or log' },
    { id: 'quarter', label: 'Three months', hint: 'Three months on one page' },
    { id: 'ocean', label: 'Ocean voyage', hint: 'Waves and a sailboat, places to go and things to pack' },
    { id: 'space', label: 'Night sky', hint: 'Stars, a moon and a rocket on a dark page (uses a lot of ink)' },
    { id: 'sunset', label: 'Sunset arches', hint: 'Layered warm arches and a list of intentions' },
    { id: 'garden', label: 'Garden', hint: 'Flowers, with plant, harvest and water lists' },
    { id: 'candy', label: 'Candy pop', hint: 'Bright colours, a different colour for every weekday' },
    { id: 'mono', label: 'Bold mono', hint: 'Black and white with one yellow block and a top 3' },
    { id: 'cafe', label: 'Coffee break', hint: 'A coffee cup, a budget and a shopping list' },
    { id: 'sport', label: 'Fitness', hint: 'Charcoal and orange, with a workout streak tracker' },
    { id: 'lavender', label: 'Lavender', hint: 'Soft purple, self-care checklist and gratitude lines' },
  ],
  week: [
    { id: 'classic', label: 'Lines for each day', hint: 'Space to write for every day' },
    { id: 'hours', label: 'Hourly grid', hint: 'Days across, hours down (landscape)' },
    { id: 'modern', label: 'Modern band', hint: 'Coloured day labels, shaded weekend' },
    { id: 'boxes', label: 'Day boxes', hint: 'Eight boxes: seven days and a notes box' },
    { id: 'focus', label: 'Weekly focus', hint: 'Goals and to-dos beside the days' },
    { id: 'habits', label: 'Week with habits', hint: 'Days, priorities, a habit grid and notes' },
    { id: 'todo', label: 'Daily to-do lists', hint: 'A tick list for every day of the week' },
    { id: 'twoweek', label: 'Two weeks', hint: 'Fourteen days on one page' },
    { id: 'spread', label: 'Two-page week', hint: 'A week over two pages, with room to write' },
  ],
  day: [
    { id: 'classic', label: 'Schedule and to-dos', hint: 'Hours, priorities, to-do list' },
    { id: 'modern', label: 'Modern band', hint: 'The same page with coloured section bands' },
    { id: 'agenda', label: 'Morning, afternoon, evening', hint: 'Three blocks to write in' },
    { id: 'checklist', label: 'Checklist day', hint: 'A big to-do list, gratitude and water' },
  ],
  year: [
    { id: 'classic', label: 'Twelve months', hint: 'All months on one page' },
    { id: 'modern', label: 'Modern band', hint: 'Coloured month bands, shaded weekends' },
    { id: 'grid', label: 'Year grid', hint: 'Months across, dates down (landscape)' },
  ],
};

/** Designs with a picture area where the person's own photo can go. */
export const PHOTO_DESIGNS = new Set(['month:photo', 'month:space', 'month:sunset', 'month:garden', 'month:cafe', 'month:lavender']);

/** Designs that need a landscape page. On a portrait page they print as the classic design. */
export const LANDSCAPE_ONLY = new Set(['week:hours', 'year:grid']);

/** The design in use for the kind, falling back to the classic one. */
export const designOf = (s: Pick<PlannerSettings, 'kind' | 'design'>): string => (DESIGNS[s.kind].some((item) => item.id === s.design) ? (s.design as string) : 'classic');

export const MAX_COUNT: Record<PlannerKind, number> = { month: 24, week: 53, day: 62, year: 1 };

export const defaultPlanner = (now: Date = new Date()): PlannerSettings => ({
  kind: 'month',
  page: 'a4',
  landscape: true,
  margin: 10,
  tone: 'gray',
  weight: 'normal',
  locale: 'en',
  weekStart: 1,
  year: now.getFullYear(),
  month: now.getMonth() + 1,
  startDate: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
  count: 1,
  title: '',
  notes: true,
  hours: { from: 7, to: 21, step: 60 },
});

/** A date or a range of dates marked on the calendar with a short label. Kept in memory only: it can hold names, so it is never saved. */
export interface Mark { start: string; end?: string; label: string; color: string }

export const MARK_COLORS: { id: string; label: string }[] = [
  { id: '#e53935', label: 'Red' }, { id: '#fb8c00', label: 'Orange' }, { id: '#43a047', label: 'Green' },
  { id: '#1e88e5', label: 'Blue' }, { id: '#8e24aa', label: 'Purple' }, { id: '#d81b60', label: 'Pink' },
];

/** The days of the week that are shaded as days off. */
export const daysOff = (s: Pick<PlannerSettings, 'weekOff'>): number[] => s.weekOff ?? [0, 6];
export const isOff = (s: Pick<PlannerSettings, 'weekOff'>, weekday: number): boolean => daysOff(s).includes(weekday);

/** One-tap setups. They set the design and the options that go with it, and keep the paper, colours, language and title already chosen. */
export interface Starter { id: string; label: string; hint: string; patch: Partial<PlannerSettings> }

export const STARTERS: Record<PlannerKind, Starter[]> = {
  month: [
    { id: 'term', label: 'School term', hint: '6 months with goals and to-dos, Sunday off', patch: { design: 'sidebar', count: 6, weekOff: [0], weekNumbers: true, notes: true } },
    { id: 'exam', label: 'Exam month', hint: 'Circled dates and week numbers', patch: { design: 'classic', numShape: 'circle', weekNumbers: true, numSize: 'large', notes: true } },
    { id: 'habit', label: 'Habit month', hint: 'Tick a habit every day', patch: { design: 'tracker' } },
    { id: 'roster', label: 'Shift roster', hint: 'Big numbers, no days shaded', patch: { design: 'modern', weekOff: [], numSize: 'large', numBold: true } },
    { id: 'wall', label: 'Wall calendar', hint: '12 months, big numbers, a space for a photo', patch: { design: 'photo', count: 12, numSize: 'large', landscape: false } },
    { id: 'pack', label: 'Year pack', hint: 'A cover, 12 months and a year page in one PDF', patch: { count: 12, cover: true, overview: true, notes: true } },
  ],
  week: [
    { id: 'study', label: 'Study timetable', hint: 'Days across, hours down, 6:00 to 22:00', patch: { design: 'hours', landscape: true, hours: { from: 6, to: 22, step: 60 } } },
    { id: 'goals', label: 'Weekly goals', hint: 'Goals and to-dos beside the days', patch: { design: 'focus' } },
    { id: 'habits', label: 'Habit week', hint: 'A habit grid for the week', patch: { design: 'habits' } },
  ],
  day: [
    { id: 'busy', label: 'Busy day', hint: 'A schedule in half hours, 6:00 to 22:00', patch: { design: 'classic', hours: { from: 6, to: 22, step: 30 } } },
    { id: 'checklist', label: 'Simple checklist', hint: 'A big to-do list, gratitude and water', patch: { design: 'checklist' } },
  ],
  year: [
    { id: 'school', label: 'School year', hint: 'June to May, months with coloured bands', patch: { design: 'modern', yearStart: 6 } },
    { id: 'finance', label: 'Financial year', hint: 'April to March', patch: { design: 'classic', yearStart: 4 } },
    { id: 'calendar', label: 'Calendar year', hint: 'January to December', patch: { design: 'classic', yearStart: 1 } },
  ],
};

/** What a starter clears first, so choosing one never leaves an option from the last one behind. */
export const STARTER_RESET: Partial<PlannerSettings> = { design: undefined, weekOff: undefined, numSize: undefined, numShape: undefined, numBold: undefined, numPos: undefined, weekNumbers: undefined, moon: undefined, yearStart: undefined, cover: undefined, overview: undefined, count: 1 };

/** Extra margin on the binding side, in mm. */
export const BINDING_MM = 15;
