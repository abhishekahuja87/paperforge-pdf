import { DESIGNS, KINDS, LOCALES, NUM_SIZES, PLANNER_PAGES, type NumPos, type NumShape, type NumSize, type PlannerKind, type PlannerSettings } from './types';
import { TONES, WEIGHTS } from '../paper/types';
import { THEMES, FONTS } from '../records/theme';

/** Reads a photo file and returns it as a PNG data address, no larger than `max` pixels on its long side. Rejects when the file is not a picture. */
export async function photoToPng(file: File, max = 1600): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/png');
}

/** Draws the page shown in the preview (an SVG) onto a white canvas and returns it as a PNG file. `widthPx` is the picture width. */
export async function svgToPng(svg: SVGSVGElement, widthPx = 1800): Promise<Blob> {
  const box = svg.viewBox.baseVal;
  const heightPx = Math.round((widthPx * box.height) / box.width);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(widthPx));
  clone.setAttribute('height', String(heightPx));
  clone.removeAttribute('style');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    image.decoding = 'async';
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('picture')); image.src = url; });
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, widthPx, heightPx);
    context.drawImage(image, 0, 0, widthPx, heightPx);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('png'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---- Settings link ----
// The choices travel in the address as a short piece of text, and nothing is sent to a server. Only known keys with allowed values are read.

const clamp = (value: unknown, min: number, max: number): number | undefined => (typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : undefined);
const oneOf = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined => (typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : undefined);

/** Reads a settings object from untrusted text and keeps only the parts that are valid. */
export function sanitizeSettings(raw: unknown): Partial<PlannerSettings> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const out: Partial<PlannerSettings> = {};
  const kind = oneOf<PlannerKind>(r.kind, KINDS.map((item) => item.id));
  if (kind) out.kind = kind;
  const page = oneOf(r.page, Object.keys(PLANNER_PAGES));
  if (page) out.page = page as PlannerSettings['page'];
  if (typeof r.landscape === 'boolean') out.landscape = r.landscape;
  const margin = clamp(r.margin, 4, 30); if (margin !== undefined) out.margin = margin;
  const tone = oneOf(r.tone, Object.keys(TONES)); if (tone) out.tone = tone as PlannerSettings['tone'];
  const theme = oneOf(r.theme, Object.keys(THEMES)); if (theme) out.theme = theme as PlannerSettings['theme'];
  const font = oneOf(r.font, Object.keys(FONTS)); if (font) out.font = font as PlannerSettings['font'];
  const weight = oneOf(r.weight, Object.keys(WEIGHTS)); if (weight) out.weight = weight as PlannerSettings['weight'];
  const locale = oneOf(r.locale, LOCALES.map((item) => item.id)); if (locale) out.locale = locale;
  if (r.weekStart === 0 || r.weekStart === 1 || r.weekStart === 6) out.weekStart = r.weekStart;
  const year = clamp(r.year, 1900, 2200); if (year !== undefined) out.year = year;
  const month = clamp(r.month, 1, 12); if (month !== undefined) out.month = month;
  if (typeof r.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.startDate)) out.startDate = r.startDate;
  const count = clamp(r.count, 1, 62); if (count !== undefined) out.count = count;
  if (typeof r.title === 'string') out.title = r.title.slice(0, 40);
  if (typeof r.notes === 'boolean') out.notes = r.notes;
  if (typeof r.design === 'string' && Object.values(DESIGNS).some((list) => list.some((item) => item.id === r.design))) out.design = r.design;
  const numSize = oneOf<NumSize>(r.numSize, NUM_SIZES.map((item) => item.id)); if (numSize) out.numSize = numSize;
  if (typeof r.numColor === 'string' && (r.numColor === '' || /^#[0-9a-fA-F]{6}$/.test(r.numColor))) out.numColor = r.numColor;
  if (typeof r.numBold === 'boolean') out.numBold = r.numBold;
  const numPos = oneOf<NumPos>(r.numPos, ['left', 'right', 'center']); if (numPos) out.numPos = numPos;
  const numShape = oneOf<NumShape>(r.numShape, ['none', 'circle', 'box']); if (numShape) out.numShape = numShape;
  if (typeof r.weekNumbers === 'boolean') out.weekNumbers = r.weekNumbers;
  if (typeof r.moon === 'boolean') out.moon = r.moon;
  if (Array.isArray(r.weekOff) && r.weekOff.length <= 7 && r.weekOff.every((day) => Number.isInteger(day) && day >= 0 && day <= 6)) out.weekOff = [...new Set(r.weekOff as number[])];
  if (typeof r.cover === 'boolean') out.cover = r.cover;
  if (typeof r.overview === 'boolean') out.overview = r.overview;
  if (typeof r.twoUp === 'boolean') out.twoUp = r.twoUp;
  if (r.binding === 'left' || r.binding === 'top') out.binding = r.binding;
  const yearStart = clamp(r.yearStart, 1, 12); if (yearStart !== undefined) out.yearStart = yearStart;
  return out;
}

const toBase64Url = (text: string): string => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (text: string): string => {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
};

/** The part of the address that carries the choices: only what differs from the starting values, plus the dates. */
export function encodeSettings(settings: PlannerSettings, start: PlannerSettings): string {
  const changed: Record<string, unknown> = {};
  (Object.keys(settings) as (keyof PlannerSettings)[]).forEach((key) => {
    const now = settings[key];
    if (key === 'kind' || key === 'year' || key === 'month' || key === 'startDate' || JSON.stringify(now) !== JSON.stringify(start[key])) changed[key] = now;
  });
  return toBase64Url(JSON.stringify(changed));
}

/** The choices carried by an address (`?s=...`), or nothing when there are none or they cannot be read. */
export function decodeSettings(search: string): Partial<PlannerSettings> | null {
  try {
    const value = new URLSearchParams(search).get('s');
    if (!value || value.length > 4000) return null;
    const parsed = sanitizeSettings(JSON.parse(fromBase64Url(value)));
    return Object.keys(parsed).length > 0 ? parsed : null;
  } catch { return null; }
}
