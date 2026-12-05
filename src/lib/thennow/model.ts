/** The moments of a "then and now" video and the rules that arrange them in time. No browser code, so it can be tested alone. */

export const MAX_MOMENTS = 4;
export const MIN_MOMENTS = 2;

export type LayoutId = 'split' | 'steps';
export type ThemeId = 'light' | 'dark' | 'news';
export type EndId = 'longest' | 'shortest';

export interface Moment {
  /** yyyy-mm-dd from a date field, or empty. */
  date: string;
  caption: string;
  source: string;
}

export interface ThenNowOptions {
  title: string;
  layout: LayoutId;
  theme: ThemeId;
  /** Split screen: end with the longest clip (shorter ones hold their last picture) or with the shortest. */
  end: EndId;
  /** Show captions in quote marks and ask for a source for every moment. */
  quotes: boolean;
  /** Show the gap ("5 months later") between moments. */
  gaps: boolean;
  /** Fill each box with the picture (crops the edges) instead of showing the whole picture. */
  fill: boolean;
  /** Seconds a photo stays on screen. */
  photoSeconds: number;
}

/** What the video needs to know about each moment's picture or clip, in seconds. A photo or an empty moment has length 0. */
export interface MomentLength { clip: boolean; seconds: number }

export const emptyMoment = (): Moment => ({ date: '', caption: '', source: '' });

const parseDate = (text: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "12 Jun 2026", or an empty string when there is no valid date. */
export function dateLabel(text: string): string {
  const date = parseDate(text);
  return date ? `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}` : '';
}

/**
 * How long between two dates, in plain words: "9 days later", "5 months later", "1 year 3 months later". Dates in either order give the same words.
 * Returns an empty string when either date is missing or the two are the same day.
 */
export function gapText(from: string, to: string): string {
  const a = parseDate(from), b = parseDate(to);
  if (!a || !b) return '';
  const [first, second] = a <= b ? [a, b] : [b, a];
  const days = Math.round((second.getTime() - first.getTime()) / 86_400_000);
  if (days <= 0) return '';
  if (days < 45) return `${days} ${days === 1 ? 'day' : 'days'} later`;
  let months = (second.getUTCFullYear() - first.getUTCFullYear()) * 12 + (second.getUTCMonth() - first.getUTCMonth());
  if (second.getUTCDate() < first.getUTCDate()) months -= 1;
  months = Math.max(1, months);
  const years = Math.floor(months / 12), rest = months % 12;
  const parts = [] as string[];
  if (years) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (rest) parts.push(`${rest} ${rest === 1 ? 'month' : 'months'}`);
  return `${parts.join(' ')} later`;
}

/** The order the moments are shown in: by date when every moment has one (equal dates keep the order they were typed), otherwise as typed. */
export function orderOf(moments: Moment[]): number[] {
  const indexes = moments.map((_, i) => i);
  if (moments.length < 2 || !moments.every((moment) => parseDate(moment.date))) return indexes;
  return indexes.sort((x, y) => parseDate(moments[x]!.date)!.getTime() - parseDate(moments[y]!.date)!.getTime() || x - y);
}

/** True when a moment has something to show: a picture, a clip or a caption. */
export const momentUsed = (moment: Moment, hasMedia: boolean) => hasMedia || moment.caption.trim() !== '';

/** Names the moments that still need a source when the tool is set to quotes. Empty when all is well. */
export function missingSources(moments: Moment[], hasMedia: boolean[], quotes: boolean): number[] {
  if (!quotes) return [];
  return moments.flatMap((moment, i) => (momentUsed(moment, !!hasMedia[i]) && moment.source.trim() === '' ? [i] : []));
}

export const GAP_SECONDS = 2.4;
export const INTRO_SECONDS = 1;
export const OUTRO_SECONDS = 1;

export interface Segment { /** Index into the moments. */ moment: number; start: number; end: number }
export interface Timeline {
  duration: number;
  /** Split screen: one entry per moment, all starting together after the intro. Steps: one after another. */
  segments: Segment[];
  /** Steps only: the gap cards between two moments, as [from, to, start, end]. */
  gaps: { from: number; to: number; start: number; end: number }[];
}

/** Lays the moments out in time. `order` is the order they are shown in and `lengths` is by moment index. */
export function timelineOf(order: number[], lengths: MomentLength[], options: Pick<ThenNowOptions, 'layout' | 'end' | 'photoSeconds' | 'gaps'>): Timeline {
  const secondsOf = (index: number) => (lengths[index]?.clip ? Math.max(0.5, lengths[index]!.seconds) : options.photoSeconds);
  if (order.length === 0) return { duration: 0, segments: [], gaps: [] };
  if (options.layout === 'split') {
    const lens = order.map(secondsOf);
    const clips = order.filter((index) => lengths[index]?.clip).map(secondsOf);
    const body = clips.length === 0 ? Math.max(...lens) : options.end === 'shortest' ? Math.min(...clips) : Math.max(...clips);
    const segments = order.map((moment) => ({ moment, start: INTRO_SECONDS, end: INTRO_SECONDS + body }));
    return { duration: INTRO_SECONDS + body + OUTRO_SECONDS, segments, gaps: [] };
  }
  const segments: Segment[] = [], gaps: Timeline['gaps'] = [];
  let t = INTRO_SECONDS;
  order.forEach((moment, i) => {
    if (i > 0 && options.gaps) { gaps.push({ from: order[i - 1]!, to: moment, start: t, end: t + GAP_SECONDS }); t += GAP_SECONDS; }
    const length = secondsOf(moment);
    segments.push({ moment, start: t, end: t + length }); t += length;
  });
  return { duration: t + OUTRO_SECONDS, segments, gaps };
}
