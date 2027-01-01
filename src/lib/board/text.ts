import { getOutline, loadOutline, outlinePath, outlineWidth, type OutlineId } from '../paper/outlineFont';

/** Lettering of the TV boards. Three of our open typefaces are drawn as shapes; any other script (Hindi, Tamil, Arabic…) uses the device's own font. */
export type Face = 'sans' | 'rounded' | 'elegant' | 'hand' | 'marker';
const FACE: Record<Exclude<Face, 'sans'>, OutlineId> = { rounded: 'rounded', elegant: 'elegant', hand: 'hand', marker: 'hw-kalam' };
const SYSTEM = 'system-ui, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", "Nirmala UI", sans-serif';
const PT = 72 / 25.4;
type Ctx = CanvasRenderingContext2D;

export const loadFaces = (faces: Face[]): Promise<unknown> => Promise.all([...new Set(faces)].map((face) => (face === 'sans' ? undefined : loadOutline(FACE[face]))));

export const isRtl = (text: string): boolean => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(text);

function outline(face: Face, text: string, bold: boolean) {
  if (face === 'sans') return undefined;
  const font = getOutline(FACE[face]); if (!font) return undefined;
  const chosen = bold ? font.bold : font.regular;
  for (const ch of text) if (ch !== ' ' && !chosen.glyphs.has(ch)) return undefined; // one unknown letter: the whole text uses the device's font
  return chosen;
}
const paths = new Map<string, Path2D>();
const systemFont = (size: number, bold: boolean) => `${bold ? 800 : 500} ${size}px ${SYSTEM}`;

export interface Style { size: number; face: Face; bold?: boolean }

export function widthOf(c: Ctx, text: string, { size, face, bold = false }: Style): number {
  const shape = outline(face, text, bold);
  if (shape) return outlineWidth(shape, text, size * PT);
  c.font = systemFont(size, bold);
  return c.measureText(text).width;
}

/** Draws one line. `y` is the baseline. The colour is the canvas fillStyle. */
export function say(c: Ctx, text: string, x: number, y: number, style: Style, align: 'left' | 'center' | 'right' = 'left', outlined = false): void {
  if (!text) return;
  const { size, face, bold = false } = style, shape = outline(face, text, bold);
  if (shape) {
    const key = `${face}${bold ? 'b' : ''}|${text}`;
    let path = paths.get(key);
    if (!path) { if (paths.size > 600) paths.clear(); path = new Path2D(outlinePath(shape, text, 100 * PT, 0, 0)); paths.set(key, path); }
    const width = outlineWidth(shape, text, size * PT);
    c.save(); c.translate(align === 'center' ? x - width / 2 : align === 'right' ? x - width : x, y); c.scale(size / 100, size / 100);
    if (outlined) { c.lineWidth *= 100 / size; c.stroke(path); } else c.fill(path);
    c.restore();
    return;
  }
  c.font = systemFont(size, bold); c.textAlign = align; c.textBaseline = 'alphabetic'; c.direction = isRtl(text) ? 'rtl' : 'ltr';
  if (outlined) c.strokeText(text, x, y); else c.fillText(text, x, y);
}

/** The largest size up to `style.size` at which the text fits the width. */
export function fit(c: Ctx, text: string, max: number, style: Style, least = 0.4): Style {
  const width = widthOf(c, text, style);
  return width <= max ? style : { ...style, size: style.size * Math.max(least, max / width) };
}

/** Cuts a text that is still too long, with "…" at the end. */
export function clip(c: Ctx, text: string, max: number, style: Style): string {
  if (widthOf(c, text, style) <= max * 1.01) return text;
  let letters = Array.from(text);
  while (letters.length > 1 && widthOf(c, `${letters.join('').trimEnd()}...`, style) > max) letters = letters.slice(0, -1);
  return `${letters.join('').trimEnd()}...`;
}

export function wrap(c: Ctx, text: string, max: number, style: Style): string[] {
  const lines: string[] = [];
  for (const part of text.split(/\r?\n/)) {
    let line = '';
    for (const word of part.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word;
      if (!line || widthOf(c, longer, style) <= max) line = longer; else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Wraps a text into a box and makes it smaller until it fits. */
export function fitBox(c: Ctx, text: string, width: number, height: number, style: Style, spacing = 1.18): { style: Style; lines: string[]; height: number } {
  let now = style;
  for (let turn = 0; turn < 30; turn += 1) {
    const lines = wrap(c, text, width, now), tall = lines.length * now.size * spacing;
    if ((tall <= height && lines.every((line) => widthOf(c, line, now) <= width * 1.01)) || now.size < 14) return { style: now, lines, height: tall };
    now = { ...now, size: now.size * 0.93 };
  }
  const lines = wrap(c, text, width, now);
  return { style: now, lines, height: lines.length * now.size * spacing };
}
