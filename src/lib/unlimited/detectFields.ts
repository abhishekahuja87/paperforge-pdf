/**
 * Finds the places on a PDF page where a person is meant to write, so Make PDF Fillable can propose form fields:
 * - blank lines typed as characters: "Name: ________", dotted leaders "........", and box characters such as ☐;
 * - drawn shapes: a thin horizontal line (write above it), a small square (a tick box) and an empty rectangle of
 *   text-box height (a box to type in).
 * Each guess comes with a name taken from the label beside it ("Name" from "Name:"). Results are fractions (0 to 1) of
 * the page as displayed, the same units the tool uses for fields drawn by hand. Nothing here changes the PDF.
 *
 * The rules are deliberately cautious: page borders, table grids and long paths are ignored, and anything that
 * overlaps an earlier guess is dropped, so the list is a starting point the person reviews, not a final answer.
 */

export type DetectedKind = 'text' | 'check';

export interface DetectedField {
  kind: DetectedKind;
  name: string;
  /** Fractions of the displayed page. */
  x: number; y: number; w: number; h: number;
  /** Several lines are expected (a tall box). */
  multiline: boolean;
}

/** Page space rectangle in PDF points, origin bottom left. */
interface Box { x0: number; y0: number; x1: number; y1: number }

interface TextRun { str: string; x: number; y: number; size: number; width: number }

/** The parts of a pdf.js page this module uses, so it can be tested with a stand-in. */
export interface PageLike {
  getViewport(options: { scale: number }): { width: number; height: number; transform: number[] };
  getTextContent(): Promise<{ items: unknown[] }>;
  getOperatorList(): Promise<{ fnArray: number[]; argsArray: unknown[][] }>;
}

export interface OpsTable { constructPath: number; transform: number; save: number; restore: number; paintFormXObjectBegin: number; paintFormXObjectEnd: number }

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m: Matrix, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

function transformBox(m: Matrix, box: Box): Box {
  const points = [apply(m, box.x0, box.y0), apply(m, box.x1, box.y0), apply(m, box.x0, box.y1), apply(m, box.x1, box.y1)];
  const xs = points.map((p) => p[0]); const ys = points.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

const overlap = (a: Box, b: Box): number => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0); const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
};

/** Bounding boxes of every drawn path in page space, from the operator list. */
export function pathBoxes(ops: { fnArray: number[]; argsArray: unknown[][] }, OPS: OpsTable): Box[] {
  const boxes: Box[] = [];
  let ctm: Matrix = IDENTITY;
  const stack: Matrix[] = [];
  ops.fnArray.forEach((fn, index) => {
    const args = ops.argsArray[index] ?? [];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() ?? IDENTITY;
    else if (fn === OPS.transform) ctm = multiply(ctm, args as unknown as Matrix);
    else if (fn === OPS.paintFormXObjectBegin) { stack.push(ctm); const m = args[0] as unknown as Matrix | null; if (Array.isArray(m) || ArrayBuffer.isView(m)) ctm = multiply(ctm, Array.from(m as ArrayLike<number>) as Matrix); }
    else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() ?? IDENTITY;
    else if (fn === OPS.constructPath) {
      const minMax = args[2] as ArrayLike<number> | null | undefined;
      if (!minMax || minMax.length < 4 || !Number.isFinite(minMax[0])) return;
      boxes.push(transformBox(ctm, { x0: minMax[0]!, y0: minMax[1]!, x1: minMax[2]!, y1: minMax[3]! }));
    }
  });
  return boxes;
}

/** Plain text runs, upright only (rotated text is skipped). */
function textRuns(items: unknown[]): TextRun[] {
  const runs: TextRun[] = [];
  for (const raw of items) {
    const item = raw as { str?: string; transform?: number[]; width?: number };
    if (!item.str || !item.transform || item.str.trim() === '') continue;
    const [a, b, c, d, e, f] = item.transform as Matrix;
    if (Math.abs(b) > 0.01 || Math.abs(c) > 0.01 || a <= 0 || d <= 0) continue;
    runs.push({ str: item.str, x: e, y: f, size: Math.abs(d), width: item.width ?? 0 });
  }
  return runs;
}

/** "Date of birth:" becomes "Date of birth"; empty or odd labels fall back to the given name. */
export function cleanLabel(text: string, fallback: string): string {
  const label = text.replace(/[_.…·…]{2,}/g, ' ').replace(/[:*()[\]]+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = label.split(' ').filter(Boolean).slice(-4).join(' ');
  return words && /[A-Za-z0-9ऀ-ॿ]/.test(words) && words.length <= 40 ? words : fallback;
}

/** The label to the left of a spot on the same line, or to the right for a tick box. */
function labelFor(runs: TextRun[], box: Box, side: 'left' | 'right', exclude?: TextRun): string {
  const mid = (box.y0 + box.y1) / 2;
  const sameLine = runs.filter((run) => run !== exclude && Math.abs(run.y + run.size * 0.35 - mid) < Math.max(6, run.size * 0.9));
  if (side === 'left') {
    const left = sameLine.filter((run) => run.x + run.width <= box.x0 + 2 && box.x0 - (run.x + run.width) < 220).sort((p, q) => (q.x + q.width) - (p.x + p.width));
    return left[0]?.str ?? '';
  }
  const right = sameLine.filter((run) => run.x >= box.x1 - 2 && run.x - box.x1 < 40).sort((p, q) => p.x - q.x);
  return right[0]?.str ?? '';
}

/** Text written above a spot (for a box whose label sits on the line above it). */
function labelAbove(runs: TextRun[], box: Box): string {
  const above = runs.filter((run) => run.y >= box.y1 - 1 && run.y - box.y1 < 22 && run.x < box.x1 && run.x + run.width > box.x0 - 4).sort((p, q) => p.y - q.y);
  return above[0]?.str ?? '';
}

/** Finds likely form fields on one page. */
export async function detectFields(page: PageLike, OPS: OpsTable): Promise<DetectedField[]> {
  const viewport = page.getViewport({ scale: 1 });
  const [content, ops] = await Promise.all([page.getTextContent(), page.getOperatorList()]);
  const runs = textRuns(content.items);
  const found: { kind: DetectedKind; box: Box; label: string; multiline: boolean }[] = [];
  const add = (kind: DetectedKind, box: Box, label: string, multiline = false) => {
    if (box.x1 - box.x0 < 4 || box.y1 - box.y0 < 4) return;
    if (found.some((item) => overlap(item.box, box) > 0.3)) return;
    found.push({ kind, box, label, multiline });
  };

  // 1. Typed blanks: underscores, dotted leaders and box characters inside text runs.
  for (const run of runs) {
    const charWidth = run.str.length ? run.width / run.str.length : run.size * 0.5;
    for (const match of run.str.matchAll(/_{4,}|\.{6,}|…{3,}|[☐□❑▢]/g)) {
      const start = run.x + (match.index ?? 0) * charWidth;
      const end = start + match[0].length * charWidth;
      if (/[☐□❑▢]/.test(match[0])) {
        const side = run.size * 0.8;
        add('check', { x0: start, y0: run.y - run.size * 0.05, x1: start + side, y1: run.y + side * 0.95 }, run.str.slice((match.index ?? 0) + 1).trim() || labelFor(runs, { x0: start, y0: run.y, x1: end, y1: run.y + run.size }, 'right', run));
        continue;
      }
      const before = run.str.slice(0, match.index ?? 0);
      const box = { x0: start, y0: run.y - run.size * 0.15, x1: end, y1: run.y + run.size * 1.05 };
      add('text', box, before.trim() || labelFor(runs, box, 'left', run));
    }
  }

  // 2. Drawn shapes.
  const pageW = viewport.width; const pageH = viewport.height;
  for (const shape of pathBoxes(ops, OPS)) {
    const w = shape.x1 - shape.x0; const h = shape.y1 - shape.y0;
    if (w > pageW * 0.9 || h > pageH * 0.5) continue; // borders, frames and grids
    if (h < 2.5 && w > 40) {
      // A line to write on: the field sits just above it.
      const box = { x0: shape.x0, y0: shape.y0 + 0.5, x1: shape.x1, y1: shape.y0 + 15 };
      add('text', box, labelFor(runs, box, 'left') || labelAbove(runs, box));
    } else if (w >= 6 && w <= 20 && Math.abs(w - h) < Math.max(2, w * 0.25)) {
      add('check', shape, labelFor(runs, shape, 'right'));
    } else if (h >= 12 && w >= 40) {
      // An empty box: skip boxes with text inside, which are labels or table cells already filled.
      const inside = runs.some((run) => run.x >= shape.x0 - 1 && run.x + Math.min(run.width, 4) <= shape.x1 + 1 && run.y >= shape.y0 - 1 && run.y + run.size * 0.6 <= shape.y1 + 1);
      if (inside) continue;
      const pad = Math.min(2, h * 0.1);
      add('text', { x0: shape.x0 + pad, y0: shape.y0 + pad, x1: shape.x1 - pad, y1: shape.y1 - pad }, labelFor(runs, shape, 'left') || labelAbove(runs, shape), h > 34);
    }
  }

  // Display fractions, in reading order (top to bottom, then left to right), with unique names.
  const used = new Map<string, number>();
  const ordered = found.map((item) => {
    const vm = viewport.transform as Matrix;
    const [vx0, vy0] = apply(vm, item.box.x0, item.box.y0);
    const [vx1, vy1] = apply(vm, item.box.x1, item.box.y1);
    return { ...item, x: Math.min(vx0, vx1) / viewport.width, y: Math.min(vy0, vy1) / viewport.height, w: Math.abs(vx1 - vx0) / viewport.width, h: Math.abs(vy1 - vy0) / viewport.height };
  }).filter((item) => item.x >= 0 && item.y >= 0 && item.x + item.w <= 1.001 && item.y + item.h <= 1.001)
    .sort((a, b) => (Math.abs(a.y - b.y) < 0.01 ? a.x - b.x : a.y - b.y));
  return ordered.map((item, index) => {
    const base = cleanLabel(item.label, item.kind === 'check' ? `Tick ${index + 1}` : `Field ${index + 1}`);
    const count = (used.get(base) ?? 0) + 1; used.set(base, count);
    return { kind: item.kind, name: count > 1 ? `${base} ${count}` : base, x: item.x, y: item.y, w: item.w, h: item.h, multiline: item.multiline };
  });
}
