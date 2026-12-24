import type { Item, Sheet } from '../paper/geometry';
import { motifItems, type MotifId } from './motifs';
import { makePen } from './pen';

export type Fold = 'side' | 'top';
export type Frame = 'none' | 'line' | 'dots' | 'scallop';
export type Inside = 'none' | 'lines' | 'message';
export type Line = 'fine' | 'normal' | 'thick';
export type CardSize = 'a5' | 'a6';
export type EnvelopeSize = 'a6' | 'square10' | 'square14' | 'a5';

export const LINE_MM: Record<Line, number> = { fine: 0.35, normal: 0.6, thick: 0.9 };
export const INK = '#737373';
const GUIDE = '#c7c7c7';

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

const foldLine = (x1: number, y1: number, x2: number, y2: number): Item => ({ t: 'line', x1, y1, x2, y2, w: 0.4, c: CREASE, dash: [4, 2] });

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
export function buildCardSheets(s: CardSettings): { outside: Sheet; inside: Sheet | null; steps: Sheet } {
  const steps = buildCardSteps(s.fold);
  // The folded card is A5 (from an A4 sheet) or A6 (from an A5 sheet).
  const big = s.size === 'a5';
  const long = big ? 297 : 210; const short = big ? 210 : 148;
  if (s.fold === 'side') {
    const width = long; const height = short; const half = width / 2;
    const front: Panel = { x: half, y: 0, w: half, h: height };
    const outside: Item[] = [...coverItems(s, front), foldLine(half, 0, half, height), text(half, 5, 7.5, 'fold here', '#a8a8a8', 'middle')];
    outside.push(...motifItems(s.motif, half / 2, height * 0.45, Math.min(half, height) * 0.32, INK, LINE_MM[s.line]));
    outside.push({ t: 'text', x: round(half / 2), y: round(height - 18), size: 9, text: s.from.trim() ? `Made by ${s.from.trim()}` : 'Made by me', c: '#555555', anchor: 'middle', font: 'rounded' });
    let inside: Sheet | null = null;
    if (s.inside !== 'none') {
      const items: Item[] = [foldLine(half, 0, half, height), text(half, 5, 7.5, 'fold here', '#a8a8a8', 'middle')];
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
        items.push(text(right.x + right.w / 2, 18, 8, 'write your message on the lines', '#a8a8a8', 'middle'));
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
    return { outside: sheet(width, height, outside), inside, steps };
  }
  // Top-fold: a portrait sheet folded across the middle. The front is the lower half; the upside-down back is the upper half.
  const width = short; const height = long; const half = height / 2;
  const front: Panel = { x: 0, y: half, w: width, h: half };
  const items: Item[] = [...coverItems(s, front), foldLine(0, half, width, half), text(6, half - 2, 7.5, 'fold here', '#a8a8a8')];
  items.push(...motifItems(s.motif, width / 2, half / 2, Math.min(width, half) * 0.32, INK, LINE_MM[s.line], true));
  return { outside: sheet(width, height, items), inside: null, steps };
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
  const cut = (a: [number, number], b: [number, number]): Item => ({ t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], w: 0.5, c: CUT });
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
  items.push(label(cx, y1 + bottomDepth * 0.5, '2  fold up and glue'), label(cx, y0 - topDepth * 0.3, '3  fold down last, then seal'));
  items.push(label(x0 - side / 2, (y0 + y1) / 2, '1  fold'), label(x1 + side / 2, (y0 + y1) / 2, '1  fold'));
  items.push(...scissors(16, 16, 0.8), text(26, 14, 8, 'cut round the', CUT), text(26, 19, 8, 'red line', CUT));
  items.push(seg(20, height - 10, 34, height - 10, 0.5, CUT), text(37, height - 8.5, 8, 'cut', CUT), seg(55, height - 10, 69, height - 10, 0.4, CREASE, [4, 2]), text(72, height - 8.5, 8, 'fold', CREASE), text(96, height - 8.5, 8, 'Fold every flap backwards, away from you.', '#a8a8a8'));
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
  items.push(text(width / 2, height - 13, 8, 'Colour the picture. Trace the grey letters with a pen.', '#a8a8a8', 'middle'));
  if (s.name) {
    items.push({ t: 'text', x: round(width * 0.14), y: round(height - 20), size: 11, text: 'My name:', c: '#555555', font: 'rounded' });
    items.push({ t: 'line', x1: round(width * 0.14 + 26), y1: round(height - 20.5), x2: round(width * 0.86), y2: round(height - 20.5), w: 0.3, c: '#9a9a9a' });
  }
  return sheet(width, height, items);
}

// ---------------------------------------------------------------------------------------------------------
// Pop-up card: one A4 sheet with two slits across the fold. The strip between the slits is pushed through to make a box that stands up.

export type PopUp = 'cake' | 'gift' | 'heart' | 'star';
export const POPUPS: { id: PopUp; label: string }[] = [{ id: 'cake', label: 'Cake' }, { id: 'gift', label: 'Gift box' }, { id: 'heart', label: 'Heart' }, { id: 'star', label: 'Star' }];
export interface PopUpSettings { motif: MotifId; greeting: string; popup: PopUp; line: Line }

const CUT = '#d62828';
const CREASE = '#2a6fdb';
const text = (x: number, y: number, size: number, value: string, c = '#555555', anchor: 'start' | 'middle' | 'end' = 'start', bold = false): Item => ({ t: 'text', x: round(x), y: round(y), size, text: value, c, anchor, bold, font: 'rounded' });
const seg = (x1: number, y1: number, x2: number, y2: number, w: number, c: string, dash?: [number, number]): Item => ({ t: 'line', x1: round(x1), y1: round(y1), x2: round(x2), y2: round(y2), w, c, dash });

/** A pair of scissors with the blades pointing down from (x, y). */
function scissors(x: number, y: number, s = 1, c = CUT): Item[] {
  const items: Item[] = [];
  for (const side of [-1, 1]) {
    items.push({ t: 'ring', x: round(x + side * 3.4 * s), y: round(y - 7.5 * s), r: round(2.3 * s), w: 0.6, c });
    items.push(seg(x + side * 3.4 * s, y - 5.4 * s, x - side * 1.6 * s, y + 8 * s, 0.7, c));
    items.push(seg(x + side * 3.4 * s, y - 5.4 * s, x + side * 1.2 * s, y - 0.2 * s, 0.7, c));
  }
  items.push({ t: 'dot', x: round(x), y: round(y), r: 0.7, c });
  return items;
}

/** One letter under another, for a word written down the page. */
const stacked = (x: number, y: number, word: string, c: string): Item[] => Array.from(word).map((ch, i) => text(x, y + i * 4.6, 10, ch, c, 'middle', true));

function popupFaces(kind: PopUp, x1: number, x2: number, c: number, d: number, weight: number): Item[] {
  const pen = makePen(0, 0, 1, INK, weight);
  const mid = (x1 + x2) / 2; const w = x2 - x1;
  if (kind === 'cake') {
    const n = 8; const r = w / n / 2;
    for (let i = 0; i < n; i += 1) pen.arc(x1 + r + i * 2 * r, c, r, 0, 180);
    [[0.18, 0.55], [0.4, 0.8], [0.62, 0.5], [0.82, 0.78], [0.3, 0.35], [0.7, 0.3]].forEach(([u, v]) => pen.circle(x1 + w * u, c + d * v, 1.8));
    [-17, 0, 17].forEach((dx) => { pen.circle(mid + dx, c - d / 2, 3.6); pen.dot(mid + dx, c - d / 2, 0.9); });
    pen.line([x1 + 4, c - d * 0.82], [x2 - 4, c - d * 0.82]);
  } else if (kind === 'gift') {
    pen.line([mid - 4, c], [mid - 4, c + d]); pen.line([mid + 4, c], [mid + 4, c + d]);
    pen.line([mid - 4, c - d], [mid - 4, c]); pen.line([mid + 4, c - d], [mid + 4, c]);
    pen.ellipse(mid - 9, c - d / 2, 8, 4.5, -25); pen.ellipse(mid + 9, c - d / 2, 8, 4.5, 25); pen.circle(mid, c - d / 2, 2.6);
    pen.star(x1 + 12, c + d * 0.5, 4, 1.8); pen.star(x2 - 12, c + d * 0.5, 4, 1.8);
  } else if (kind === 'heart') {
    pen.heart(mid, c + d * 0.48, 15); pen.heart(x1 + 9, c + d * 0.3, 4); pen.heart(x2 - 9, c + d * 0.7, 4);
    [-18, 0, 18].forEach((dx) => pen.circle(mid + dx, c - d / 2, 3));
  } else {
    pen.star(mid, c + d * 0.5, 15, 6.5, 5); pen.star(x1 + 9, c + d * 0.25, 4, 1.8); pen.star(x2 - 9, c + d * 0.75, 4, 1.8);
    [-18, 0, 18].forEach((dx) => pen.star(mid + dx, c - d / 2, 5, 2.2, 5));
  }
  return pen.items;
}

/** Page 1 of a pop-up card: colour it, cut the two red lines, fold it in half and push the strip through. */
export function buildPopupCard(s: PopUpSettings): Sheet {
  const W = 210; const H = 297; const c = H / 2; const d = 34; const x1 = 71; const x2 = 139; const mid = W / 2;
  const weight = LINE_MM[s.line];
  const items: Item[] = [];
  // Back wall (top half): greeting to trace and the picture.
  items.push(...greetingItems(s.greeting, { x: 0, y: 0, w: W, h: c }, 6, 24, 22));
  items.push(...motifItems(s.motif, mid, 70, 46, INK, weight));
  // The strip that pops up: its two halves.
  items.push(...popupFaces(s.popup, x1, x2, c, d, weight));
  // Lines: cut (red dashes + scissors), fold (blue), creases (grey).
  items.push(seg(0, c, x1, c, 0.5, CREASE, [4, 2]), seg(x2, c, W, c, 0.5, CREASE, [4, 2]), seg(x1, c, x2, c, 0.4, CREASE, [4, 2]));
  items.push(seg(x1, c - d, x2, c - d, 0.35, '#8a8a8a', [1.5, 1.5]), seg(x1, c + d, x2, c + d, 0.35, '#8a8a8a', [1.5, 1.5]));
  for (const x of [x1, x2]) items.push(seg(x, c - d, x, c + d, 0.7, CUT, [4, 2]));
  items.push(...scissors(x1, c - d - 12, 0.9), ...scissors(x2, c - d - 12, 0.9));
  items.push(...stacked(x1 - 6, c - d + 6, 'CUT', CUT), ...stacked(x2 + 6, c - d + 6, 'CUT', CUT));
  // Little helpers written on the page.
  items.push(text(6, c - 2, 8, 'fold the card here', CREASE), text(x1 - 4 - 12, c - d / 2 + 2, 8, 'top', '#8a8a8a', 'end'), text(x1 - 4 - 12, c + d / 2 + 2, 8, 'front', '#8a8a8a', 'end'));
  items.push(text(x2 + 18, c - d / 2 + 2, 8, 'colour the top', '#8a8a8a'), text(x2 + 18, c + d / 2 + 2, 8, 'colour the front', '#8a8a8a'));
  items.push(text(mid, c - d - 12, 8, 'cut only on the red lines', CUT, 'middle'));
  items.push(text(mid, c + d + 10, 8, 'the grey dotted lines are creases', '#8a8a8a', 'middle'));
  // Floor: space for a message and a name.
  items.push(text(mid, c + d + 38, 11, 'Write your message on the cover', '#555555', 'middle'));
  items.push(seg(32, 262, W - 32, 262, 0.3, '#9a9a9a'), text(32, 270, 9, 'From:', '#555555'));
  // Key.
  items.push(seg(20, 285, 34, 285, 0.7, CUT, [4, 2]), text(37, 286.5, 8, 'cut', CUT), seg(60, 285, 74, 285, 0.5, CREASE, [4, 2]), text(77, 286.5, 8, 'fold', CREASE), seg(98, 285, 112, 285, 0.35, '#8a8a8a', [1.5, 1.5]), text(115, 286.5, 8, 'crease', '#8a8a8a'));
  return sheet(W, H, items);
}

const wrapLines = (value: string, max: number): string[] => wrapWords(value, max);

/** A small side view: the back wall goes up, the floor goes forward, and the box stands where they meet. */
function sideView(x: number, y: number, k: number, box: boolean, arrow: boolean): Item[] {
  const items: Item[] = [seg(x, y, x, y - 24 * k, 0.8, INK), seg(x, y, x + 30 * k, y, 0.8, INK)];
  if (box) items.push(seg(x, y - 12 * k, x + 12 * k, y - 12 * k, 0.8, CUT), seg(x + 12 * k, y - 12 * k, x + 12 * k, y, 0.8, CUT));
  if (arrow) items.push(seg(x + 28 * k, y - 22 * k, x + 18 * k, y - 8 * k, 0.6, CREASE), seg(x + 18 * k, y - 8 * k, x + 18 * k, y - 13 * k, 0.6, CREASE), seg(x + 18 * k, y - 8 * k, x + 23 * k, y - 9 * k, 0.6, CREASE));
  return items;
}

interface Step { head: string; body: string; art: (x: number, y: number) => Item[] }

/** A how-to page: up to six small pictures with a few words each, in kid-friendly steps. */
function stepsPage(title: string, subtitle: string, steps: Step[], footers: string[]): Sheet {
  const W = 210; const H = 297;
  const items: Item[] = [text(W / 2, 20, 22, title, '#4a4a4a', 'middle', true), text(W / 2, 29, 10, subtitle, '#808080', 'middle')];
  steps.forEach((step, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const x = 14 + col * 98; const y = 40 + row * 76;
    items.push({ t: 'ring', x: round(x + 5), y: round(y + 5), r: 5, w: 0.8, c: CUT }, text(x + 5, y + 8.6, 12, String(i + 1), CUT, 'middle', true), text(x + 14, y + 8, 13, step.head, '#4a4a4a', 'start', true));
    items.push(...step.art(x + 2, y + 20));
    wrapLines(step.body, 38).slice(0, 3).forEach((line, j) => items.push(text(x, y + 64 + j * 4.6, 9, line, '#707070')));
  });
  footers.forEach((line, i) => items.push(text(W / 2, 275 + i * 8, 10, line, '#808080', 'middle')));
  return sheet(W, H, items);
}

/** Page 2 of the pop-up card: six small pictures with a few words each. */
export function buildPopupSteps(): Sheet {
  const steps: Step[] = [
    { head: 'Colour it first', body: 'It is easier to colour the page while it is flat. Colour the picture, the top and the front.', art: (x, y) => [seg(x + 8, y + 26, x + 38, y + 6, 4, '#e0a030'), seg(x + 38, y + 6, x + 42, y + 2, 4, '#555555'), { t: 'rect', x: x + 46, y: y + 6, w: 26, h: 20, c: '#ffffff' }, ...[0, 1, 2].map((i): Item => seg(x + 48, y + 9 + i * 6, x + 70, y + 9 + i * 6, 0.6, '#9a9a9a'))] },
    { head: 'Cut the red lines', body: 'Cut only on the two red dashed lines. Stop where the line stops.', art: (x, y) => [seg(x + 8, y, x + 72, y, 0.7, INK), seg(x + 72, y, x + 72, y + 34, 0.7, INK), seg(x + 72, y + 34, x + 8, y + 34, 0.7, INK), seg(x + 8, y + 34, x + 8, y, 0.7, INK), seg(x + 8, y + 17, x + 72, y + 17, 0.5, CREASE, [3, 1.5]), seg(x + 30, y + 7, x + 30, y + 27, 0.9, CUT, [3, 1.5]), seg(x + 50, y + 7, x + 50, y + 27, 0.9, CUT, [3, 1.5]), ...scissors(x + 40, y - 4, 0.8)] },
    { head: 'Fold it in half', body: 'Fold along the blue line, with the pictures on the inside. Press the fold flat.', art: (x, y) => [seg(x + 4, y + 6, x + 34, y + 6, 0.7, INK), seg(x + 34, y + 6, x + 34, y + 34, 0.7, INK), seg(x + 34, y + 34, x + 4, y + 34, 0.7, INK), seg(x + 4, y + 34, x + 4, y + 6, 0.7, INK), seg(x + 4, y + 20, x + 34, y + 20, 0.5, CREASE, [3, 1.5]), seg(x + 40, y + 20, x + 52, y + 20, 0.8, CREASE), seg(x + 49, y + 17, x + 52, y + 20, 0.8, CREASE), seg(x + 49, y + 23, x + 52, y + 20, 0.8, CREASE), seg(x + 56, y + 20, x + 76, y + 20, 0.7, INK), seg(x + 76, y + 20, x + 76, y + 34, 0.7, INK), seg(x + 76, y + 34, x + 56, y + 34, 0.7, INK), seg(x + 56, y + 34, x + 56, y + 20, 0.7, INK)] },
    { head: 'Make the creases', body: 'With the card still folded, push the strip forward, then back. This makes it bend in the right places.', art: (x, y) => [seg(x + 10, y + 10, x + 70, y + 10, 0.7, INK), seg(x + 70, y + 10, x + 70, y + 32, 0.7, INK), seg(x + 70, y + 32, x + 10, y + 32, 0.7, INK), seg(x + 10, y + 32, x + 10, y + 10, 0.7, INK), seg(x + 30, y + 10, x + 30, y + 18, 0.9, CUT), seg(x + 50, y + 10, x + 50, y + 18, 0.9, CUT), seg(x + 30, y + 18, x + 50, y + 18, 0.5, '#8a8a8a', [1.5, 1.5]), seg(x + 40, y + 4, x + 40, y + 16, 0.7, CREASE), seg(x + 37, y + 7, x + 40, y + 4, 0.7, CREASE), seg(x + 43, y + 7, x + 40, y + 4, 0.7, CREASE)] },
    { head: 'Push the strip through', body: 'Open the card a little. Push the strip toward you, like pushing a door open. A box appears.', art: (x, y) => sideView(x + 12, y + 34, 1.3, true, true) },
    { head: 'Close, press, open', body: 'Close the card and press it flat so the box learns its shape. Open it, and it stands up!', art: (x, y) => [seg(x + 6, y + 30, x + 38, y + 30, 0.8, INK), seg(x + 6, y + 30, x + 6, y + 12, 0.8, INK), seg(x + 6, y + 12, x + 38, y + 12, 0.8, INK), seg(x + 38, y + 12, x + 38, y + 30, 0.8, INK), seg(x + 44, y + 21, x + 54, y + 21, 0.8, CREASE), seg(x + 51, y + 18, x + 54, y + 21, 0.8, CREASE), seg(x + 51, y + 24, x + 54, y + 21, 0.8, CREASE), ...sideView(x + 58, y + 32, 0.6, true, false)] },
  ];
  return stepsPage('How to make your pop-up card', 'Ask a grown-up to help with the scissors. Go slowly.', steps, ['Lost? Look at the picture on page 1: red = cut, blue = fold, grey dots = crease.', 'The pop-up box is made from the strip between the red lines.']);
}

const crayonArt = (x: number, y: number): Item[] => [seg(x + 8, y + 26, x + 38, y + 6, 4, '#e0a030'), seg(x + 38, y + 6, x + 42, y + 2, 4, '#8a8a8a'), ...[0, 1, 2].map((i): Item => seg(x + 48, y + 9 + i * 6, x + 70, y + 9 + i * 6, 0.6, '#9a9a9a'))];
const arrowRight = (x: number, y: number): Item[] => [seg(x, y, x + 12, y, 0.8, CREASE), seg(x + 9, y - 3, x + 12, y, 0.8, CREASE), seg(x + 9, y + 3, x + 12, y, 0.8, CREASE)];
const box = (x: number, y: number, w: number, h: number, c = INK, dash?: [number, number]): Item[] => [seg(x, y, x + w, y, 0.7, c, dash), seg(x + w, y, x + w, y + h, 0.7, c, dash), seg(x + w, y + h, x, y + h, 0.7, c, dash), seg(x, y + h, x, y, 0.7, c, dash)];

/** A card sheet being folded: before, an arrow, and after. */
function foldArt(x: number, y: number, side: boolean): Item[] {
  if (side) return [...box(x + 4, y + 6, 40, 28), seg(x + 24, y + 6, x + 24, y + 34, 0.5, CREASE, [3, 1.5]), ...arrowRight(x + 48, y + 20), ...box(x + 64, y + 6, 20, 28)];
  return [...box(x + 4, y + 2, 28, 36), seg(x + 4, y + 20, x + 32, y + 20, 0.5, CREASE, [3, 1.5]), ...arrowRight(x + 38, y + 20), ...box(x + 54, y + 20, 28, 18)];
}

/** The how-to page for the greeting card. */
export function buildCardSteps(fold: Fold): Sheet {
  const side = fold === 'side';
  const steps: Step[] = [
    { head: 'Colour the picture', body: 'Use pencils, crayons or felt pens. Colour everything inside the lines.', art: (x, y) => crayonArt(x, y) },
    { head: 'Trace the grey letters', body: 'Go over the light grey words with a darker pen. Press gently and go slowly.', art: (x, y) => [text(x + 4, y + 22, 40, 'Hi!', '#c7c7c7', 'start', true), seg(x + 6, y + 30, x + 60, y + 30, 0.9, '#555555', [3, 2])] },
    { head: 'Fold the card', body: side ? 'Fold the sheet in half along the dashed line, with the picture on the outside. Press the fold flat.' : 'Fold the sheet in half along the dashed line, with the picture on the outside. Press the fold flat.', art: (x, y) => foldArt(x, y, side) },
    { head: side ? 'Write inside' : 'Write your message', body: side ? 'Open the card and write on the lines, or trace the grey words. Add a drawing on the left.' : 'Open the card and write your message inside, then sign your name.', art: (x, y) => [...box(x + 4, y + 4, 34, 30), ...box(x + 38, y + 4, 34, 30), ...[0, 1, 2, 3].map((i): Item => seg(x + 42, y + 12 + i * 6, x + 68, y + 12 + i * 6, 0.5, '#9a9a9a'))] },
    { head: 'Make an envelope', body: 'Use the Envelope Template page on this site. Choose the size of your card.', art: (x, y) => [...box(x + 6, y + 8, 46, 28), seg(x + 6, y + 8, x + 29, y + 24, 0.7, INK), seg(x + 52, y + 8, x + 29, y + 24, 0.7, INK), ...box(x + 60, y + 14, 16, 22, CUT, [2, 1.5])] },
  ];
  return stepsPage('How to make your greeting card', 'Ask a grown-up to help with the scissors, and take your time.', steps, [side ? 'Printing the inside? Put page 1 back in the printer and print page 2 on the back.' : 'The top half is the back of the card. It is upside down on purpose.', 'The dashed line is where the card folds.']);
}

/** The how-to page for the envelope. */
export function buildEnvelopeSteps(): Sheet {
  const flat = (x: number, y: number): Item[] => [
    ...box(x + 20, y + 10, 28, 20, CREASE, [3, 1.5]),
    seg(x + 20, y + 10, x + 34, y, 0.8, CUT), seg(x + 34, y, x + 48, y + 10, 0.8, CUT),
    seg(x + 20, y + 10, x + 10, y + 14, 0.8, CUT), seg(x + 10, y + 14, x + 10, y + 26, 0.8, CUT), seg(x + 10, y + 26, x + 20, y + 30, 0.8, CUT),
    seg(x + 48, y + 10, x + 58, y + 14, 0.8, CUT), seg(x + 58, y + 14, x + 58, y + 26, 0.8, CUT), seg(x + 58, y + 26, x + 48, y + 30, 0.8, CUT),
    seg(x + 20, y + 30, x + 24, y + 38, 0.8, CUT), seg(x + 24, y + 38, x + 44, y + 38, 0.8, CUT), seg(x + 44, y + 38, x + 48, y + 30, 0.8, CUT)];
  const steps: Step[] = [
    { head: 'Cut the red lines', body: 'Cut around the outside of the shape, on the solid red line. Do not cut the blue dashed lines.', art: (x, y) => [...flat(x, y), ...scissors(x + 72, y + 8, 0.8)] },
    { head: 'Fold every flap back', body: 'Fold along the blue dashed lines. Fold away from you, so the printed side stays on the outside.', art: (x, y) => [...flat(x, y), seg(x + 4, y + 8, x + 4, y + 20, 0.7, CREASE), seg(x + 1, y + 17, x + 4, y + 20, 0.7, CREASE), seg(x + 7, y + 17, x + 4, y + 20, 0.7, CREASE)] },
    { head: 'Glue the sides', body: 'Put glue on the two side flaps. Fold the bottom flap up so it sticks over them. Press and wait a minute.', art: (x, y) => [...box(x + 8, y + 6, 52, 32), seg(x + 8, y + 38, x + 34, y + 22, 0.7, INK), seg(x + 60, y + 38, x + 34, y + 22, 0.7, INK), text(x + 34, y + 33, 8, 'glue', '#8a8a8a', 'middle')] },
    { head: 'Card in, then seal', body: 'Slide your card in, picture first. Then fold the pointed flap down and glue or tape it shut.', art: (x, y) => [...box(x + 4, y + 14, 30, 22, CUT, [2, 1.5]), ...arrowRight(x + 38, y + 25), ...box(x + 54, y + 6, 26, 32), seg(x + 54, y + 6, x + 67, y + 18, 0.7, INK), seg(x + 80, y + 6, x + 67, y + 18, 0.7, INK)] },
  ];
  return stepsPage('How to make your envelope', 'Ask a grown-up to help with the scissors.', steps, ['Red lines are for cutting. Blue dashed lines are for folding.', 'Write the address on the front after it is glued.']);
}
