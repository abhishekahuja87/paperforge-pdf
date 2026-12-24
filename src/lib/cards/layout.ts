import type { Item, Sheet } from '../paper/geometry';
import { motifItems, type MotifId } from './motifs';

export type Fold = 'side' | 'top';
export type Frame = 'none' | 'line' | 'dots' | 'scallop';
export type Inside = 'none' | 'lines' | 'message';
export type Line = 'fine' | 'normal' | 'thick';
export type CardSize = 'a5' | 'a6';
export type EnvelopeSize = 'a6' | 'square10' | 'square14' | 'a5';

export const LINE_MM: Record<Line, number> = { fine: 0.5, normal: 0.8, thick: 1.2 };
export const INK = '#2f2f2f';
const GUIDE = '#c7c7c7';
const FOLD = '#8a8a8a';

export interface CardSettings {
  fold: Fold; size: CardSize; frame: Frame; inside: Inside; line: Line;
  motif: MotifId; greeting: string; message: string; to: string; from: string;
}

const round = (value: number): number => Math.round(value * 1000) / 1000;

/** Splits words over lines so that no line is longer than `max` letters. */
export function wrapWords(text: string, max: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (current && `${current} ${word}`.length > max) { lines.push(current); current = word; } else current = current ? `${current} ${word}` : word;
  }
  if (current) lines.push(current);
  return lines;
}

/** Point size at which `text` fits in `widthMm` (a bold sans letter is about 0.58 of the size wide). */
export const fitSize = (text: string, widthMm: number, wanted: number): number => Math.max(8, Math.min(wanted, widthMm / (Math.max(1, text.length) * 0.58 * 0.3528)));

interface Panel { x: number; y: number; w: number; h: number }

function frameItems(panel: Panel, frame: Frame, weight: number): Item[] {
  if (frame === 'none') return [];
  const inset = 8; const x0 = panel.x + inset; const y0 = panel.y + inset; const x1 = panel.x + panel.w - inset; const y1 = panel.y + panel.h - inset;
  const items: Item[] = [];
  if (frame === 'line') {
    const corners: [number, number][] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    corners.forEach(([x, y], i) => { const [nx, ny] = corners[(i + 1) % 4]; items.push({ t: 'line', x1: x, y1: y, x2: nx, y2: ny, w: weight, c: INK }); });
    return items;
  }
  const step = frame === 'dots' ? 7 : 9;
  const add = (x: number, y: number): void => { items.push(frame === 'dots' ? { t: 'dot', x: round(x), y: round(y), r: 1.1, c: INK } : { t: 'ring', x: round(x), y: round(y), r: 3.4, w: weight, c: INK }); };
  const nx = Math.max(2, Math.round((x1 - x0) / step)); const ny = Math.max(2, Math.round((y1 - y0) / step));
  for (let i = 0; i <= nx; i += 1) { add(x0 + ((x1 - x0) * i) / nx, y0); add(x0 + ((x1 - x0) * i) / nx, y1); }
  for (let j = 1; j < ny; j += 1) { add(x0, y0 + ((y1 - y0) * j) / ny); add(x1, y0 + ((y1 - y0) * j) / ny); }
  return items;
}

/** The big greeting, in light grey letters, so a child can trace over it with a pen. */
function greetingItems(text: string, panel: Panel, top: number, wanted: number, maxHeight = 1000): Item[] {
  const lines = wrapWords(text, 14).slice(0, 3);
  const widest = lines.reduce((a, b) => (b.length > a.length ? b : a), '');
  let size = fitSize(widest, panel.w - 28, wanted);
  // Shrink the letters until every line fits in the room that is left.
  while (size > 8 && size * 0.3528 * 1.25 * lines.length > maxHeight) size -= 1;
  const lineHeight = size * 0.3528 * 1.25;
  return lines.map((line, i): Item => ({ t: 'text', x: round(panel.x + panel.w / 2), y: round(top + lineHeight * (i + 1)), size, text: line, c: GUIDE, bold: true, anchor: 'middle', font: 'rounded' }));
}

const sheet = (width: number, height: number, fixed: Item[]): Sheet => ({ width, height, area: { x: 0, y: 0, w: width, h: height }, fixed, pageNumber: null });

const foldLine = (x1: number, y1: number, x2: number, y2: number): Item => ({ t: 'line', x1, y1, x2, y2, w: 0.3, c: FOLD, dash: [3, 2] });

/** One cover panel: frame, picture, greeting to trace, and "From". */
function coverItems(s: CardSettings, panel: Panel): Item[] {
  const weight = LINE_MM[s.line];
  const items: Item[] = [...frameItems(panel, s.frame, weight)];
  const art = Math.min(panel.w * 0.62, panel.h * 0.5);
  items.push(...motifItems(s.motif, panel.x + panel.w / 2, panel.y + panel.h * 0.33, art, INK, weight));
  items.push(...greetingItems(s.greeting, panel, panel.y + panel.h * 0.58, Math.max(20, panel.w * 0.2), panel.h * 0.3));
  if (s.from.trim()) items.push({ t: 'text', x: round(panel.x + panel.w / 2), y: round(panel.y + panel.h - 15), size: 11, text: `From ${s.from.trim()}`, c: '#555555', bold: false, anchor: 'middle', font: 'rounded' });
  return items;
}

/** Page 1 (outside) and, when chosen, page 2 (inside) of a fold-it-yourself card. */
export function buildCardSheets(s: CardSettings): { outside: Sheet; inside: Sheet | null } {
  // The folded card is A5 (from an A4 sheet) or A6 (from an A5 sheet).
  const big = s.size === 'a5';
  const long = big ? 297 : 210; const short = big ? 210 : 148;
  if (s.fold === 'side') {
    const width = long; const height = short; const half = width / 2;
    const front: Panel = { x: half, y: 0, w: half, h: height };
    const outside: Item[] = [...coverItems(s, front), foldLine(half, 0, half, height)];
    outside.push(...motifItems(s.motif, half / 2, height * 0.45, Math.min(half, height) * 0.32, INK, LINE_MM[s.line]));
    outside.push({ t: 'text', x: round(half / 2), y: round(height - 18), size: 9, text: s.from.trim() ? `Made by ${s.from.trim()}` : 'Made by me', c: '#555555', anchor: 'middle', font: 'rounded' });
    let inside: Sheet | null = null;
    if (s.inside !== 'none') {
      const items: Item[] = [foldLine(half, 0, half, height)];
      const right: Panel = { x: half, y: 0, w: half, h: height };
      const left: Panel = { x: 0, y: 0, w: half, h: height };
      if (s.inside === 'message') {
        const lines = wrapWords(s.message || 'Write your own message here.', 18).slice(0, 6);
        const widest = lines.reduce((a, b) => (b.length > a.length ? b : a), '');
        const size = fitSize(widest, right.w - 30, 16);
        const gap = size * 0.3528 * 1.7;
        lines.forEach((line, i) => items.push({ t: 'text', x: round(right.x + right.w / 2), y: round(36 + gap * i), size, text: line, c: GUIDE, bold: true, anchor: 'middle', font: 'rounded' }));
        items.push(...motifItems(s.motif, left.x + left.w / 2, left.y + left.h / 2, Math.min(left.w, left.h) * 0.5, INK, LINE_MM[s.line]));
      } else {
        const rows = Math.floor((height - 60) / 11);
        for (let i = 0; i < rows; i += 1) items.push({ t: 'line', x1: right.x + 16, y1: round(46 + i * 11), x2: right.x + right.w - 16, y2: round(46 + i * 11), w: 0.3, c: '#9a9a9a' });
        items.push({ t: 'text', x: right.x + 16, y: 34, size: 13, text: s.to.trim() ? `Dear ${s.to.trim()},` : 'Dear', c: '#555555', font: 'rounded' });
        items.push(...frameItems(left, 'line', 0.4).map((item) => (item.t === 'line' ? { ...item, dash: [2.5, 2] as [number, number], c: '#9a9a9a' } : item)));
        items.push({ t: 'text', x: round(left.x + left.w / 2), y: round(left.y + left.h / 2), size: 12, text: 'Draw or stick a picture here', c: '#9a9a9a', anchor: 'middle', font: 'rounded' });
      }
      if (s.inside === 'message' && s.to.trim()) items.push({ t: 'text', x: right.x + 16, y: 24, size: 13, text: `Dear ${s.to.trim()},`, c: '#555555', font: 'rounded' });
      if (s.from.trim()) items.push({ t: 'text', x: right.x + right.w - 16, y: height - 20, size: 12, text: `From ${s.from.trim()}`, c: '#555555', anchor: 'end', font: 'rounded' });
      inside = sheet(width, height, items);
    }
    return { outside: sheet(width, height, outside), inside };
  }
  // Top-fold: a portrait sheet folded across the middle. The front is the lower half; the upside-down back is the upper half.
  const width = short; const height = long; const half = height / 2;
  const front: Panel = { x: 0, y: half, w: width, h: half };
  const items: Item[] = [...coverItems(s, front), foldLine(0, half, width, half)];
  items.push(...motifItems(s.motif, width / 2, half / 2, Math.min(width, half) * 0.32, INK, LINE_MM[s.line], true));
  return { outside: sheet(width, height, items), inside: null };
}

export const ENVELOPES: Record<EnvelopeSize, { label: string; w: number; h: number; sheet: [number, number]; sheetLabel: string }> = {
  a6: { label: 'A6 card (105 × 148 mm)', w: 105, h: 148, sheet: [210, 297], sheetLabel: 'A4' },
  square10: { label: 'Square card (100 × 100 mm)', w: 100, h: 100, sheet: [210, 297], sheetLabel: 'A4' },
  square14: { label: 'Big square card (140 × 140 mm)', w: 140, h: 140, sheet: [210, 297], sheetLabel: 'A4' },
  a5: { label: 'A5 card (148 × 210 mm)', w: 148, h: 210, sheet: [297, 420], sheetLabel: 'A3' },
};

export interface EnvelopeSettings { size: EnvelopeSize; motif: MotifId | 'none'; address: boolean; stamp: boolean; from: boolean; line: Line }

/** A flat envelope. Cut along the solid line, fold every flap backwards along the dashed lines, then glue. */
export function buildEnvelopeSheet(s: EnvelopeSettings): Sheet {
  const spec = ENVELOPES[s.size];
  const [width, height] = spec.sheet;
  const fw = spec.w + 8; const fh = spec.h + 8; // room for the card to slide in
  const side = Math.min(26, fw * 0.25); const topDepth = fw * 0.5; const bottomDepth = fh * 0.34;
  const totalW = fw + side * 2; const totalH = fh + topDepth + bottomDepth;
  const x0 = round((width - totalW) / 2 + side); const x1 = round(x0 + fw);
  const y0 = round((height - totalH) / 2 + topDepth); const y1 = round(y0 + fh);
  const cx = round((x0 + x1) / 2);
  const cut = (a: [number, number], b: [number, number]): Item => ({ t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], w: 0.5, c: '#222222' });
  const items: Item[] = [
    // Top flap (a point), bottom flap and the two side flaps. Solid = cut.
    cut([x0, y0], [cx, round(y0 - topDepth)]), cut([cx, round(y0 - topDepth)], [x1, y0]),
    cut([x0, y1], [round(x0 + fw * 0.12), round(y1 + bottomDepth)]), cut([round(x0 + fw * 0.12), round(y1 + bottomDepth)], [round(x1 - fw * 0.12), round(y1 + bottomDepth)]), cut([round(x1 - fw * 0.12), round(y1 + bottomDepth)], [x1, y1]),
    cut([x0, y0], [round(x0 - side), round(y0 + fh * 0.1)]), cut([round(x0 - side), round(y0 + fh * 0.1)], [round(x0 - side), round(y1 - fh * 0.1)]), cut([round(x0 - side), round(y1 - fh * 0.1)], [x0, y1]),
    cut([x1, y0], [round(x1 + side), round(y0 + fh * 0.1)]), cut([round(x1 + side), round(y0 + fh * 0.1)], [round(x1 + side), round(y1 - fh * 0.1)]), cut([round(x1 + side), round(y1 - fh * 0.1)], [x1, y1]),
    // Dashed = fold, all four edges of the front.
    foldLine(x0, y0, x1, y0), foldLine(x0, y1, x1, y1), foldLine(x0, y0, x0, y1), foldLine(x1, y0, x1, y1),
  ];
  const label = (x: number, y: number, text: string): Item => ({ t: 'text', x: round(x), y: round(y), size: 9, text, c: '#8a8a8a', anchor: 'middle', font: 'rounded' });
  items.push(label(cx, y1 + bottomDepth * 0.55, 'glue the side flaps here'), label(cx, y0 - topDepth * 0.35, 'seal when the card is inside'));
  items.push({ t: 'text', x: round(x0 - side / 2), y: round((y0 + y1) / 2), size: 8, text: 'fold', c: '#8a8a8a', anchor: 'middle', font: 'rounded' });
  // Address side: stamp square, lines for the name and address, and a small picture.
  const weight = LINE_MM[s.line];
  if (s.stamp) {
    items.push({ t: 'line', x1: x1 - 26, y1: y0 + 8, x2: x1 - 8, y2: y0 + 8, w: 0.3, c: '#9a9a9a', dash: [2, 1.5] }, { t: 'line', x1: x1 - 8, y1: y0 + 8, x2: x1 - 8, y2: y0 + 30, w: 0.3, c: '#9a9a9a', dash: [2, 1.5] }, { t: 'line', x1: x1 - 8, y1: y0 + 30, x2: x1 - 26, y2: y0 + 30, w: 0.3, c: '#9a9a9a', dash: [2, 1.5] }, { t: 'line', x1: x1 - 26, y1: y0 + 30, x2: x1 - 26, y2: y0 + 8, w: 0.3, c: '#9a9a9a', dash: [2, 1.5] });
    items.push({ t: 'text', x: x1 - 17, y: y0 + 21, size: 7, text: 'stamp', c: '#9a9a9a', anchor: 'middle', font: 'rounded' });
  }
  if (s.address) {
    const top = round(y0 + fh * 0.5);
    items.push({ t: 'text', x: round(x0 + fw * 0.18), y: top - 3, size: 9, text: 'To', c: '#8a8a8a', font: 'rounded' });
    for (let i = 0; i < 4; i += 1) items.push({ t: 'line', x1: round(x0 + fw * 0.18), y1: round(top + i * 10), x2: round(x1 - fw * 0.12), y2: round(top + i * 10), w: 0.3, c: '#9a9a9a' });
  }
  if (s.from) {
    items.push({ t: 'text', x: round(x0 + 8), y: round(y1 - 22), size: 8, text: 'From', c: '#8a8a8a', font: 'rounded' });
    for (let i = 0; i < 2; i += 1) items.push({ t: 'line', x1: round(x0 + 8), y1: round(y1 - 14 + i * 7), x2: round(x0 + fw * 0.5), y2: round(y1 - 14 + i * 7), w: 0.3, c: '#9a9a9a' });
  }
  if (s.motif !== 'none') items.push(...motifItems(s.motif, round(x0 + Math.min(34, fw * 0.24)), round(y0 + Math.min(34, fw * 0.24)), Math.min(46, fw * 0.34), INK, weight));
  return sheet(width, height, items);
}

export interface ColourSettings { page: 'a4' | 'a5'; motif: MotifId; greeting: string; name: boolean; frame: Frame; line: Line }

/** A single colouring page: one big picture, the greeting in grey letters to trace, and a line for the child's name. */
export function buildColourSheet(s: ColourSettings): Sheet {
  const width = s.page === 'a4' ? 210 : 148; const height = s.page === 'a4' ? 297 : 210;
  const panel: Panel = { x: 0, y: 0, w: width, h: height };
  const weight = LINE_MM[s.line];
  const items: Item[] = [...frameItems(panel, s.frame, weight)];
  items.push(...greetingItems(s.greeting, panel, height * 0.1, Math.max(24, width * 0.22)));
  items.push(...motifItems(s.motif, width / 2, height * 0.54, Math.min(width * 0.9, height * 0.58), INK, weight));
  if (s.name) {
    items.push({ t: 'text', x: round(width * 0.14), y: round(height - 20), size: 11, text: 'My name:', c: '#555555', font: 'rounded' });
    items.push({ t: 'line', x1: round(width * 0.14 + 26), y1: round(height - 20.5), x2: round(width * 0.86), y2: round(height - 20.5), w: 0.3, c: '#9a9a9a' });
  }
  return sheet(width, height, items);
}
