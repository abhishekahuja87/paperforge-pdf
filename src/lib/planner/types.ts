import type { FontId } from '../paper/geometry';
import type { ThemeId } from '../records/theme';
import type { PageSizeId, ToneId, Weight } from '../paper/types';

export type PlannerKind = 'month' | 'week' | 'day' | 'year';

export interface PlannerSettings {
  kind: PlannerKind;
  page: PageSizeId;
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
}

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
  ],
  week: [
    { id: 'classic', label: 'Lines for each day', hint: 'Space to write for every day' },
    { id: 'hours', label: 'Hourly grid', hint: 'Days across, hours down (landscape)' },
  ],
  day: [{ id: 'classic', label: 'Schedule and to-dos', hint: 'Hours, priorities, to-do list' }],
  year: [{ id: 'classic', label: 'Twelve months', hint: 'All months on one page' }],
};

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
