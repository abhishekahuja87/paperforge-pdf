/**
 * Typed text laid out as handwriting on ruled paper. The handwriting is an open handwriting typeface drawn as outlines; to stop it looking
 * like a font, every word gets a tiny change of size, height and ink, and each line drifts a little. The same random seed gives the same
 * page every time, so the preview does not shimmer while typing. A different seed gives a different "hand".
 */
import type { Item, Sheet } from '../paper/geometry';
import { outlineWidth, type HandId, type OutlineFace } from '../paper/outlineFont';
import { PAGE_SIZES } from '../paper/types';

export type PaperKind = 'ruled' | 'squared' | 'plain';
export type Neatness = 'neat' | 'natural' | 'messy';
export type PenSize = 'small' | 'medium' | 'large';
export type PageId = 'a4' | 'a5' | 'letter';

export interface HandwritingSettings {
  text: string;
  /** One line at the top of the first page, such as a name and date. */
  header: string;
  paper: PaperKind;
  page: PageId;
  /** Distance between the lines, in millimetres. */
  spacing: number;
  neatness: Neatness;
  size: PenSize;
  ink: string;
  marginLine: boolean;
  seed: number;
  /** Which handwriting. 'hand' is the flowing one the planners use. */
  font: 'hand' | HandId;
}

export const INKS: { id: string; label: string; color: string }[] = [
  { id: 'blue', label: 'Blue pen', color: '#1c3f9e' },
  { id: 'black', label: 'Black pen', color: '#202020' },
  { id: 'navy', label: 'Dark blue', color: '#14307a' },
  { id: 'pencil', label: 'Pencil', color: '#5a5a5a' },
  { id: 'green', label: 'Green pen', color: '#1f6b3a' },
];

export const DEFAULT_HANDWRITING: HandwritingSettings = { text: '', header: '', paper: 'ruled', page: 'a4', spacing: 8, neatness: 'natural', size: 'medium', ink: 'blue', marginLine: true, seed: 7, font: 'hand' };
export const HAND_STYLES: { id: 'hand' | HandId; label: string }[] = [
  { id: 'hand', label: 'Flowing' }, { id: 'hw-kalam', label: 'Casual' }, { id: 'hw-patrick', label: 'Neat print' }, { id: 'hw-indie', label: 'Round and friendly' },
  { id: 'hw-handlee', label: 'Playful' }, { id: 'hw-beanie', label: 'Quick scrawl' }, { id: 'hw-shadows', label: 'Slim and tall' },
];
export const MAX_PAGES = 40;
export const MAX_CHARS = 8000;

const LEVEL: Record<Neatness, number> = { neat: 0.12, natural: 1.1, messy: 2.7 };
const FACTOR: Record<PenSize, number> = { small: 2.15, medium: 2.5, large: 2.9 };
const RULE = '#bcd0ea';
const MARGIN = '#e9a3a3';
const GRID = '#d6e2f3';

/** A small, repeatable random number generator. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const round = (value: number) => Math.round(value * 100) / 100;

/** The colour a little paler, as the pen runs out and presses lighter. */
function pale(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, '0')).join('')}`;
}

export interface HandwritingResult { sheets: Sheet[]; /** Characters this handwriting has no letter for (they print as a question mark). */ missing: string[]; /** True when the text did not fit in the pages allowed. */ cut: boolean }

/** Characters in the text that the typeface cannot draw. */
export function missingLetters(text: string, face: OutlineFace): string[] {
  const out = new Set<string>();
  for (const ch of Array.from(text)) if (!/\s/.test(ch) && !face.glyphs.has(ch)) out.add(ch);
  return [...out];
}

export function buildHandwriting(settings: HandwritingSettings, face: OutlineFace): HandwritingResult {
  const { width, height } = PAGE_SIZES[settings.page];
  const level = LEVEL[settings.neatness];
  const rand = random(settings.seed * 7919 + 13);
  const spread = (amount: number) => (rand() * 2 - 1) * amount;
  const spacing = Math.min(12, Math.max(6, settings.spacing));
  const size = spacing * FACTOR[settings.size];
  const ink = INKS.find((item) => item.id === settings.ink)?.color ?? INKS[0]!.color;
  const left = settings.marginLine ? 24 : 14;
  const right = width - 10;
  const bottom = 14;
  const text = settings.text.slice(0, MAX_CHARS).replace(/\r/g, '').replace(/\t/g, '  ');
  const spaceWidth = outlineWidth(face, ' ', size) || size * 0.12;

  // Break the text into lines of words that fit between the margins.
  const lines: { words: { text: string; width: number }[]; last: boolean }[] = [];
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) { lines.push({ words: [], last: true }); continue; }
    let row: { text: string; width: number }[] = []; let used = 0;
    const flush = (last: boolean) => { lines.push({ words: row, last }); row = []; used = 0; };
    for (const word of words) {
      let piece = word;
      // A word longer than a whole line is broken into pieces.
      while (outlineWidth(face, piece, size) > right - left) {
        let cut = piece.length - 1;
        while (cut > 1 && outlineWidth(face, piece.slice(0, cut), size) > right - left) cut -= 1;
        if (row.length) flush(false);
        row = [{ text: piece.slice(0, cut), width: outlineWidth(face, piece.slice(0, cut), size) }]; flush(false);
        piece = piece.slice(cut);
      }
      const w = outlineWidth(face, piece, size);
      if (row.length && used + spaceWidth + w > right - left) flush(false);
      used += (row.length ? spaceWidth : 0) + w; row.push({ text: piece, width: w });
    }
    flush(true);
  }

  const sheets: Sheet[] = [];
  let cut = false;
  let at = 0;
  const firstTop = settings.header.trim() ? 34 : 24;
  while ((at < lines.length || sheets.length === 0) && sheets.length < MAX_PAGES) {
    const first = sheets.length === 0;
    const top = first ? firstTop : 22;
    const items: Item[] = [];
    const count = Math.max(1, Math.floor((height - bottom - top) / spacing) + 1);
    if (settings.paper === 'ruled') for (let i = 0; i < count; i += 1) { const y = round(top + i * spacing); items.push({ t: 'line', x1: 6, y1: y, x2: width - 6, y2: y, w: 0.22, c: RULE }); }
    if (settings.paper === 'squared') {
      for (let x = 10; x <= width - 10; x += 5) items.push({ t: 'line', x1: x, y1: 10, x2: x, y2: height - 10, w: 0.15, c: GRID });
      for (let y = 10; y <= height - 10; y += 5) items.push({ t: 'line', x1: 10, y1: y, x2: width - 10, y2: y, w: 0.15, c: GRID });
    }
    if (settings.marginLine && settings.paper !== 'plain') items.push({ t: 'line', x1: 19, y1: 0, x2: 19, y2: height, w: 0.3, c: MARGIN });
    if (first && settings.header.trim()) items.push({ t: 'text', x: left, y: round(top - spacing * 0.95 - 4), size: round(size * 0.95), text: settings.header.trim().slice(0, 80), c: ink, font: settings.font });
    for (let i = 0; i < count && at < lines.length; i += 1, at += 1) {
      const line = lines[at]!;
      const base = top + i * spacing - spacing * 0.2;
      const drift = spread(0.55 * level);
      let x = left + Math.abs(spread(0.9 * level));
      const extra = 0;
      line.words.forEach((word) => {
        const sz = size * (1 + spread(0.045 * level));
        items.push({ t: 'text', x: round(x), y: round(base + drift * ((x - left) / (right - left)) * 2 + spread(0.4 * level)), size: round(sz), text: word.text, c: pale(ink, Math.max(0, Math.min(0.32, rand() * 0.14 * level))), font: settings.font });
        x += word.width * (sz / size) + spaceWidth * (1 + spread(0.22 * level)) + extra;
      });
    }
    sheets.push({ width, height, area: { x: 0, y: 0, w: width, h: height }, fixed: items, pageNumber: null });
  }
  if (at < lines.length) cut = true;
  return { sheets, missing: missingLetters(text, face), cut };
}
