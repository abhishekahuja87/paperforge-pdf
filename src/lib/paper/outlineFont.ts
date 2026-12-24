import type { FontId } from './geometry';

/**
 * Extra typefaces drawn as vector shapes. A PDF made without a font library cannot embed a font file, so each letter is stored as a
 * small outline (see public/fonts/outline) and drawn as a path, in the preview, in the printed page and in the PDF alike.
 * The files are only fetched when a visitor picks one of these typefaces. All three typefaces are open fonts (SIL Open Font Licence).
 */
/** The handwriting styles of the Text to Handwriting Pages tool. Each one is a file public/fonts/outline/hw-<name>.json, loaded only when it is picked. */
export type HandId = 'hw-kalam' | 'hw-patrick' | 'hw-indie' | 'hw-handlee' | 'hw-beanie' | 'hw-shadows';
export const HAND_IDS: HandId[] = ['hw-kalam', 'hw-patrick', 'hw-indie', 'hw-handlee', 'hw-beanie', 'hw-shadows'];
export type OutlineId = 'rounded' | 'elegant' | 'hand' | HandId;

export const OUTLINE_IDS: OutlineId[] = ['rounded', 'elegant', 'hand'];
export const isOutline = (id: FontId | HandId | undefined): id is OutlineId => id === 'rounded' || id === 'elegant' || id === 'hand' || (typeof id === 'string' && id.startsWith('hw-'));

interface Glyph { adv: number; ops: string[]; nums: number[] }
/** `boost` makes a typeface with a small x-height (handwriting) read at the same size as the others. */
export interface OutlineFace { upm: number; boost: number; glyphs: Map<string, Glyph> }
const BOOST: Record<OutlineId, number> = { rounded: 1, elegant: 1, hand: 1.2, 'hw-kalam': 1.1, 'hw-patrick': 1.0, 'hw-indie': 1.12, 'hw-handlee': 1.0, 'hw-beanie': 1.4, 'hw-shadows': 0.95 };
export interface OutlineFont { regular: OutlineFace; bold: OutlineFace }

type RawFace = { u: number; g: Record<string, [number, string]> };

const cache = new Map<OutlineId, OutlineFont>();
const pending = new Map<OutlineId, Promise<OutlineFont | undefined>>();
const listeners = new Set<() => void>();

function parseFace(raw: RawFace, boost: number): OutlineFace {
  const glyphs = new Map<string, Glyph>();
  for (const [ch, [adv, d]] of Object.entries(raw.g)) {
    const ops: string[] = [];
    const nums: number[] = [];
    for (const token of d.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g) ?? []) {
      if (/[MLQCZ]/.test(token)) ops.push(token); else nums.push(Number(token));
    }
    glyphs.set(ch, { adv, ops, nums });
  }
  return { upm: raw.u, boost, glyphs };
}

export const getOutline = (id: FontId | HandId | undefined): OutlineFont | undefined => (isOutline(id) ? cache.get(id) : undefined);

/** Fetches a typeface once. Resolves with nothing when it cannot be loaded, and the caller falls back to the plain sans font. */
export function loadOutline(id: FontId | HandId | undefined): Promise<OutlineFont | undefined> {
  if (!isOutline(id)) return Promise.resolve(undefined);
  const known = cache.get(id);
  if (known) return Promise.resolve(known);
  let request = pending.get(id);
  if (!request) {
    request = fetch(`/fonts/outline/${id}.json`)
      .then((response) => (response.ok ? response.json() as Promise<{ r: RawFace; b?: RawFace }> : Promise.reject(new Error('font'))))
      .then((raw) => { const regular = parseFace(raw.r, BOOST[id]); const font = { regular, bold: raw.b ? parseFace(raw.b, BOOST[id]) : regular }; cache.set(id, font); listeners.forEach((listener) => listener()); return font; })
      .catch(() => { pending.delete(id); return undefined; });
    pending.set(id, request);
  }
  return request;
}

/** Calls the listener when any typeface finishes loading, so a preview can redraw. Returns the way to stop listening. */
export function onOutlineLoaded(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const glyphOf = (face: OutlineFace, ch: string): Glyph | undefined => face.glyphs.get(ch) ?? face.glyphs.get('?');
const MM_PER_PT = 25.4 / 72;

/** Width of a line of text in millimetres. Kerning pairs are not applied. */
export function outlineWidth(face: OutlineFace, text: string, sizePt: number): number {
  const scale = (sizePt * MM_PER_PT * face.boost) / face.upm;
  let width = 0;
  for (const ch of Array.from(text)) width += (glyphOf(face, ch)?.adv ?? face.glyphs.get(' ')?.adv ?? 0) * scale;
  return width;
}

const r2 = (value: number) => Math.round(value * 100) / 100;

/** The outline of a line of text as one path in millimetres, measured from the top left of the page. `y` is the baseline. */
export function outlinePath(face: OutlineFace, text: string, sizePt: number, x: number, y: number, anchor: 'start' | 'middle' | 'end' = 'start'): string {
  const scale = (sizePt * MM_PER_PT * face.boost) / face.upm;
  const width = outlineWidth(face, text, sizePt);
  let pen = x - (anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0);
  const parts: string[] = [];
  for (const ch of Array.from(text)) {
    const glyph = glyphOf(face, ch);
    if (!glyph) { pen += (face.glyphs.get(' ')?.adv ?? 0) * scale; continue; }
    let n = 0;
    for (const op of glyph.ops) {
      const pairs = op === 'M' || op === 'L' ? 1 : op === 'Q' ? 2 : op === 'C' ? 3 : 0;
      let segment = op;
      for (let i = 0; i < pairs; i += 1) { segment += `${i ? ' ' : ''}${r2(pen + glyph.nums[n]! * scale)} ${r2(y + glyph.nums[n + 1]! * scale)}`; n += 2; }
      parts.push(segment);
    }
    pen += glyph.adv * scale;
  }
  return parts.join('');
}
