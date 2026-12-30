/** Reading a photo of a filled answer sheet. Pure code on pixel data, no browser needed.
 *  1. Find the four black corner squares (the top-left one is the big one).
 *  2. Work out how the photo is tilted and tipped, so any bubble on the sheet can be found in the photo.
 *  3. Prove it: the printed circles must really be where the layout says. If they are not, no marks are given.
 *  4. Follow the paper where it curls: small blocks of circles are nudged to where they really are.
 *  5. Look at each bubble: how much darker is the middle than the paper around it? Anything unclear is marked as doubtful, for a person to check. */
import { BUBBLE_R, MARKERS, MAX_DIGITS, MAX_QUESTIONS, OPTION_PITCH, ROWS_PER_COLUMN, ROW_PITCH, sheetLayout, type Bubble, type SheetLayout, type SheetShape, ROLL_COLUMN_PITCH, ROLL_PITCH } from './layout';

export interface Pixels { data: Uint8ClampedArray | Uint8Array; width: number; height: number }
export interface Mark { /** Index of the filled option, or -1 when none (or more than one) is filled. */ chosen: number; multiple: boolean; scores: number[]; /** True when a person should look: a faint mark, two marks, or a half-rubbed one. */ doubt: boolean }
export interface Scan {
  found: boolean;
  /** The raw fill score of every bubble (0 empty to 1 solid), so the decision can be changed without reading the photo again. */
  answerScores: number[][];
  rollScores: number[][];
  /** Why the sheet could not be read: no corner squares, squares but the circles are not where this sheet should have them, another sheet, or a file that does not open. */
  reason?: 'markers' | 'circles' | 'layout' | 'file';
  /** With reason 'layout': the sheet in the photo was printed with these other settings. */
  shape?: SheetShape;
  /** For each question, false when its circles could not be lined up well (a fold or a strong curl). */
  answerSure: boolean[];
  rollSure: boolean[];
  roll: string;
  answers: Mark[];
  /** Where each bubble is in the photo, for drawing on top of it. */
  answerPoints: Bubble[][];
  rollPoints: Bubble[][];
  corners: Bubble[];
  radius: number;
}
/** How dark the middle of a bubble must be, compared with the paper around it, to count as filled. */
export const SENSITIVITY = { normal: 0.25, light: 0.15, dark: 0.4 } as const;
export type SensitivityId = keyof typeof SENSITIVITY;

interface Blob { x: number; y: number; area: number }

export const emptyScan = (reason: Scan['reason'], layout: SheetLayout): Scan => ({ found: false, reason, answerScores: [], rollScores: [], answerSure: [], rollSure: [], roll: '', answers: layout.answers.map(() => ({ chosen: -1, multiple: false, scores: [], doubt: true })), answerPoints: [], rollPoints: [], corners: [], radius: 0 });

function grayOf(p: Pixels): Uint8Array {
  const out = new Uint8Array(p.width * p.height), d = p.data;
  for (let i = 0, j = 0; i < out.length; i += 1, j += 4) out[i] = (d[j]! * 77 + d[j + 1]! * 150 + d[j + 2]! * 29) >> 8;
  return out;
}

/** Solid dark squares: blobs whose shape is a filled square or disc (a ring, a letter or a line is not). */
function findBlobs(gray: Uint8Array, w: number, h: number): Blob[] {
  const stride = w + 1, integral = new Uint32Array(stride * (h + 1));
  for (let y = 0; y < h; y += 1) { let row = 0; for (let x = 0; x < w; x += 1) { row += gray[y * w + x]!; integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1]! + row; } }
  const half = Math.max(8, Math.round(w / 24)), dark = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    const y0 = Math.max(0, y - half), y1 = Math.min(h, y + half + 1);
    for (let x = 0; x < w; x += 1) {
      const g = gray[y * w + x]!; if (g > 150) continue;
      const x0 = Math.max(0, x - half), x1 = Math.min(w, x + half + 1);
      const sum = integral[y1 * stride + x1]! - integral[y0 * stride + x1]! - integral[y1 * stride + x0]! + integral[y0 * stride + x0]!;
      if (g < (sum / ((x1 - x0) * (y1 - y0))) * 0.72) dark[y * w + x] = 1;
    }
  }
  const minArea = w * h * 0.0001, maxArea = w * h * 0.012, blobs: Blob[] = [], stack = new Int32Array(w * h);
  for (let start = 0; start < dark.length; start += 1) {
    if (dark[start] !== 1) continue;
    let top = 0, n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, minX = w, maxX = 0, minY = h, maxY = 0;
    stack[top++] = start; dark[start] = 2;
    while (top > 0) {
      const at = stack[--top]!, y = (at / w) | 0, x = at - y * w;
      n += 1; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (x > 0 && dark[at - 1] === 1) { dark[at - 1] = 2; stack[top++] = at - 1; }
      if (x < w - 1 && dark[at + 1] === 1) { dark[at + 1] = 2; stack[top++] = at + 1; }
      if (y > 0 && dark[at - w] === 1) { dark[at - w] = 2; stack[top++] = at - w; }
      if (y < h - 1 && dark[at + w] === 1) { dark[at + w] = 2; stack[top++] = at + w; }
    }
    if (n < minArea || n > maxArea) continue;
    const mx = sx / n, my = sy / n, a = sxx / n - mx * mx, b = syy / n - my * my, c = sxy / n - mx * my;
    const mid = (a + b) / 2, spread = Math.sqrt(Math.max(0, ((a - b) / 2) ** 2 + c * c)), l1 = mid + spread, l2 = mid - spread;
    if (l2 <= 0) continue;
    const roundness = Math.sqrt(l2 / l1), solidity = n / (12 * Math.sqrt(l1 * l2)), box = (maxX - minX + 1) * (maxY - minY + 1);
    if (roundness > 0.52 && solidity > 0.8 && solidity < 1.3 && n > box * 0.42) blobs.push({ x: mx, y: my, area: n });
  }
  return blobs;
}

const cross = (o: Bubble, a: Bubble, b: Bubble) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
const dist = (a: Bubble, b: Bubble) => Math.hypot(a.x - b.x, a.y - b.y);

/** The 3 x 3 matrix that carries a point on the sheet (in mm) to the same point in the photo. */
export function homography(from: Bubble[], to: Bubble[]): number[] | null {
  const m: number[][] = [];
  from.forEach((p, i) => { const q = to[i]!; m.push([p.x, p.y, 1, 0, 0, 0, -q.x * p.x, -q.x * p.y, q.x], [0, 0, 0, p.x, p.y, 1, -q.y * p.x, -q.y * p.y, q.y]); });
  for (let col = 0; col < 8; col += 1) {
    let pivot = col; for (let r = col + 1; r < 8; r += 1) if (Math.abs(m[r]![col]!) > Math.abs(m[pivot]![col]!)) pivot = r;
    if (Math.abs(m[pivot]![col]!) < 1e-10) return null;
    [m[col], m[pivot]] = [m[pivot]!, m[col]!];
    for (let r = 0; r < 8; r += 1) { if (r === col) continue; const f = m[r]![col]! / m[col]![col]!; for (let k = col; k < 9; k += 1) m[r]![k]! -= f * m[col]![k]!; }
  }
  return [...Array.from({ length: 8 }, (_, i) => m[i]![8]! / m[i]![i]!), 1];
}
export const project = (h: number[], x: number, y: number): Bubble => { const d = h[6]! * x + h[7]! * y + h[8]!; return { x: (h[0]! * x + h[1]! * y + h[2]!) / d, y: (h[3]! * x + h[4]! * y + h[5]!) / d }; };

/** The blobs on the outer edge of the whole group (its convex hull), biggest first. */
function outermost(blobs: Blob[]): Blob[] {
  const sorted = [...blobs].sort((p, q) => p.x - q.x || p.y - q.y);
  const half = (list: Blob[]) => { const out: Blob[] = []; for (const p of list) { while (out.length > 1 && cross(out[out.length - 2]!, out[out.length - 1]!, p) <= 0) out.pop(); out.push(p); } return out; };
  return [...new Set([...half(sorted), ...half([...sorted].reverse())])].sort((p, q) => q.area - p.area);
}

/** Every set of four dark blobs that could be the corner squares: in the right order, and each as big as that square should be at that place in the photo. */
function cornerSets(blobs: Blob[], w: number, h: number): { corners: Blob[]; matrix: number[] }[] {
  // The squares are the biggest marks, and also the outermost ones: in a slanted photo a near circle can look bigger than a far square.
  const bySize = [...blobs].sort((p, q) => q.area - p.area), pool = [...new Set([...bySize.slice(0, 14), ...outermost(blobs).slice(0, 14)])], from = MARKERS.map((m) => ({ x: m.x, y: m.y })), out: { corners: Blob[]; matrix: number[] }[] = [];
  for (let a = 0; a < pool.length; a += 1) for (let b = a + 1; b < pool.length; b += 1) for (let c = b + 1; c < pool.length; c += 1) for (let d = c + 1; d < pool.length; d += 1) {
    const four = [pool[a]!, pool[b]!, pool[c]!, pool[d]!], cx = four.reduce((s, p) => s + p.x, 0) / 4, cy = four.reduce((s, p) => s + p.y, 0) / 4;
    const ring = [...four].sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
    if (ring.some((p, i) => cross(p, ring[(i + 1) % 4]!, ring[(i + 2) % 4]!) <= 0)) continue;
    const area = cross(ring[0]!, ring[1]!, ring[2]!) / 2 + cross(ring[0]!, ring[2]!, ring[3]!) / 2;
    if (area < w * h * 0.08) continue;
    for (let turn = 0; turn < 4; turn += 1) {
      const corners = [0, 1, 2, 3].map((i) => ring[(turn + i) % 4]!);
      // The top-left square is the big one; after allowing for the slant it can never look clearly smaller than both its neighbours.
      if (corners[0]!.area < Math.min(corners[1]!.area, corners[3]!.area)) continue;
      const matrix = homography(from, corners); if (!matrix) continue;
      const fits = MARKERS.every((m, i) => {
        const o = project(matrix, m.x, m.y), px = project(matrix, m.x + 1, m.y), py = project(matrix, m.x, m.y + 1);
        const size = Math.abs(cross(o, px, py)) * m.size * m.size, ratio = corners[i]!.area / size;
        return ratio > 0.5 && ratio < 1.65;
      });
      if (fits) out.push({ corners, matrix });
    }
  }
  return out;
}

const RING = Array.from({ length: 12 }, (_, k) => ({ x: Math.cos((k / 12) * Math.PI * 2), y: Math.sin((k / 12) * Math.PI * 2) }));
/** How clearly a printed circle is drawn at this place on the sheet: the ink on the circle against the paper just outside it. About 0 where nothing is printed. */
function ringContrast(gray: Uint8Array, w: number, h: number, matrix: number[], x: number, y: number): number {
  let ink = 0, paper = 0;
  for (const k of RING) {
    const on = project(matrix, x + k.x * BUBBLE_R, y + k.y * BUBBLE_R), off = project(matrix, x + k.x * BUBBLE_R * 1.27, y + k.y * BUBBLE_R * 1.27);
    if (off.x < 0 || off.y < 0 || off.x > w - 1 || off.y > h - 1) return 0;
    ink += gray[Math.round(on.y) * w + Math.round(on.x)] ?? 0; paper += gray[Math.round(off.y) * w + Math.round(off.x)] ?? 0;
  }
  return (paper - ink) / Math.max(12 * 25, paper);
}
/** The most one circle may count when lining up. Without it a few filled circles would outweigh many empty ones; too low, and a place between two rows looks as good as the right one. Set for each photo by `setCeiling`. */
let ceiling = 0.12;
const ringLevel = (gray: Uint8Array, w: number, h: number, matrix: number[], x: number, y: number): number => Math.min(ceiling, ringContrast(gray, w, h, matrix, x, y));
/** A printed circle counts as seen above this contrast. */
const RING_SEEN = 0.03;

/** Finds where one block of circles really is, near where it should be (in mm), so a curled sheet is still read in the right place. `empty`: places beside the block where nothing is printed, so the block cannot slip by a whole row or option. */
function nudge(gray: Uint8Array, w: number, h: number, matrix: number[], block: Bubble[], start: Bubble, reach: number, empty: Bubble[] = []): { dx: number; dy: number; seen: number } {
  const score = (dx: number, dy: number) => block.reduce((sum, b) => sum + ringLevel(gray, w, h, matrix, b.x + dx, b.y + dy), 0) / block.length - (empty.length ? empty.reduce((sum, b) => sum + Math.max(0, ringLevel(gray, w, h, matrix, b.x + dx, b.y + dy)), 0) / empty.length : 0) - Math.hypot(dx - start.x, dy - start.y) * 0.006;
  let best = { x: start.x, y: start.y, s: score(start.x, start.y) };
  // The printed line is 0.3 mm wide, so a wider first step could jump over the right place.
  for (const step of [0.3, 0.1]) {
    const cx = best.x, cy = best.y, span = step === 0.3 ? reach : 0.2;
    for (let dx = -span; dx <= span + 1e-6; dx += step) for (let dy = -span; dy <= span + 1e-6; dy += step) { const v = score(cx + dx, cy + dy); if (v > best.s) best = { x: cx + dx, y: cy + dy, s: v }; }
  }
  return { dx: best.x, dy: best.y, seen: block.filter((b) => ringContrast(gray, w, h, matrix, b.x + best.x, b.y + best.y) > RING_SEEN).length / block.length };
}

/** No circle is printed one row above the 0s or one row below the 9s, so the roll number block cannot slip by a row. */
const overRoll = (layout: SheetLayout): Bubble[] => layout.rollDigits.map((col) => ({ x: col[0]!.x, y: col[0]!.y - ROLL_PITCH }));
const underRoll = (layout: SheetLayout): Bubble[] => layout.rollDigits.map((col) => ({ x: col[9]!.x, y: col[9]!.y + ROLL_PITCH }));
/** Measures how strong an empty printed circle is in this photo, and gives back where the roll number block was found. Both the roll numbers and the first answers are searched for first, because curled paper moves every circle away from its place on a flat sheet, and the clearer one counts: a block that is stretched by the curl looks weak even in its best place. */
function setCeiling(gray: Uint8Array, w: number, h: number, matrix: number[], layout: SheetLayout): Bubble {
  ceiling = 0.5;
  const typical = (block: Bubble[], n: { dx: number; dy: number }) => { const levels = block.map((b) => ringContrast(gray, w, h, matrix, b.x + n.dx, b.y + n.dy)).sort((a, b) => a - b); return levels[Math.floor(levels.length / 2)] ?? 0; };
  const roll = layout.rollDigits.flat(), answers = layout.answers.slice(0, 5).flat();
  const rollAt = nudge(gray, w, h, matrix, roll, { x: 0, y: 0 }, 4.2, [...overRoll(layout), ...underRoll(layout)]), answersAt = nudge(gray, w, h, matrix, answers, { x: 0, y: 0 }, 4.5);
  ceiling = Math.max(0.12, Math.min(0.5, Math.max(typical(roll, rollAt), typical(answers, answersAt))));
  return { x: rollAt.dx, y: rollAt.dy };
}
/** Between two circles their edges look a little like a circle too. In the right place, moving half a step sideways or down is always worse; if it is clearly better, the block sits in a gap. */
function inGap(gray: Uint8Array, w: number, h: number, matrix: number[], block: Bubble[], dx: number, dy: number, across = OPTION_PITCH, down = ROW_PITCH): boolean {
  const level = (x: number, y: number) => block.reduce((sum, b) => sum + Math.min(0.5, ringContrast(gray, w, h, matrix, b.x + x, b.y + y)), 0), here = level(dx, dy);
  // Half a step in each direction, the four corners included: the gap between four circles is the most convincing one.
  const near = [-0.6, -0.3, 0, 0.3, 0.6];
  return [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => (i !== 0 || j !== 0) && near.some((a) => near.some((b) => level(dx + i * across / 2 + a, dy + j * down / 2 + b) > here * 1.2))));
}

interface Lined { answers: Bubble[][]; roll: Bubble[][]; answerSure: boolean[]; rollSure: boolean[]; seen: number }
/** Lines up the whole sheet, block by block. Starts next to the corner squares, where the paper is held in place, and works away from them. */
function lineUp(gray: Uint8Array, w: number, h: number, matrix: number[], layout: SheetLayout, rollAt: Bubble): Lined {
  const answers: Bubble[][] = layout.answers.map((row) => row.map((b) => ({ ...b }))), roll: Bubble[][] = layout.rollDigits.map((col) => col.map((b) => ({ ...b })));
  const answerSure = new Array<boolean>(answers.length).fill(false), rollSure = new Array<boolean>(roll.length).fill(false);
  let seen = 0, blocks = 0;
  for (let col = 0; col < layout.columns; col += 1) {
    const first = col * ROWS_PER_COLUMN, last = Math.min(answers.length, first + ROWS_PER_COLUMN); let near = { x: 0, y: 0 };
    for (let end = last, top = true; end > first; end -= 5, top = false) {
      const rows = Array.from({ length: end - Math.max(first, end - 5) }, (_, i) => Math.max(first, end - 5) + i), lowest = layout.answers[end - 1]!;
      const beside = rows.map((q) => { const b = layout.answers[q]![layout.options - 1]!; return { x: b.x + OPTION_PITCH, y: b.y }; }), below = top ? lowest.map((b) => ({ x: b.x, y: b.y + ROW_PITCH })) : [];
      const n = nudge(gray, w, h, matrix, rows.flatMap((q) => layout.answers[q]!), near, top ? 4.5 : 1.5, [...beside, ...below]), sure = n.seen >= 0.7 && !inGap(gray, w, h, matrix, rows.flatMap((q) => layout.answers[q]!), n.dx, n.dy);
      near = { x: n.dx, y: n.dy }; seen += n.seen; blocks += 1;
      rows.forEach((q) => { answers[q] = layout.answers[q]!.map((b) => ({ x: b.x + n.dx, y: b.y + n.dy })); answerSure[q] = sure; });
    }
    // Nothing is printed one row above the first question. A circle there means the whole column slipped by a row.
    // (The letters A, B, C are printed close by, so it only counts when it is nearly as clear as a real circle.)
    const clear = (up: number) => layout.answers[first]!.reduce((sum, b) => sum + ringLevel(gray, w, h, matrix, b.x + near.x, b.y - up + near.y), 0);
    if (clear(ROW_PITCH) > clear(0) * 0.75) for (let q = first; q < last; q += 1) answerSure[q] = false;
  }
  // Curled paper stretches the tall roll number block, so it is followed row by row from its middle. A block that slipped by one row fits nine rows out of ten, so the places one row up and one row down are tried too and the best of the three counts.
  const digitRow = (n: number) => layout.rollDigits.map((col) => col[n]!), rowLevel = (row: Bubble[], at: { dx: number; dy: number }) => row.reduce((sum, b) => sum + ringLevel(gray, w, h, matrix, b.x + at.dx, b.y + at.dy), 0) / row.length;
  const follow = (slip: number) => {
    const rows: { dx: number; dy: number; seen: number }[] = [], middle = nudge(gray, w, h, matrix, digitRow(4), { x: rollAt.x, y: rollAt.y + slip }, 1.2); rows[4] = middle;
    for (const step of [-1, 1]) for (let n = 4 + step, last = middle; n >= 0 && n <= 9; n += step) { last = nudge(gray, w, h, matrix, digitRow(n), { x: last.dx, y: last.dy }, 0.6); rows[n] = last; }
    const levels = rows.map((at, n) => rowLevel(digitRow(n), at)), outside = Math.max(0, rowLevel(overRoll(layout), rows[0]!)) + Math.max(0, rowLevel(underRoll(layout), rows[9]!));
    return { rows, levels, score: levels.reduce((sum, v) => sum + v, 0) - outside };
  };
  const tries = [0, -ROLL_PITCH, ROLL_PITCH].map(follow).sort((a, b) => b.score - a.score), { rows: rollRows, levels: rollLevels, score: rollScore } = tries[0]!;
  // Trusted only when every row is clearly there and the second best place is clearly worse.
  const rollOk = rollRows.every((at, n) => at.seen >= 0.5 && rollLevels[n]! >= ceiling * 0.25) && tries[1]!.score < rollScore * 0.93 && !inGap(gray, w, h, matrix, digitRow(4), rollRows[4]!.dx, rollRows[4]!.dy, ROLL_COLUMN_PITCH, ROLL_PITCH);
  layout.rollDigits.forEach((col, d) => { roll[d] = col.map((b, n) => ({ x: b.x + rollRows[n]!.dx, y: b.y + rollRows[n]!.dy })); rollSure[d] = rollOk; });
  seen += rollRows.reduce((sum, at) => sum + at.seen, 0) / 5; blocks += 2;
  return { answers, roll, answerSure, rollSure, seen: seen / blocks };
}

/** How filled a bubble is, from 0 (empty) to about 1 (solid dark): the middle compared with the paper just outside the circle. */
function fillScore(gray: Uint8Array, w: number, h: number, at: Bubble, r: number): number {
  const sample = (x: number, y: number) => gray[Math.min(h - 1, Math.max(0, Math.round(y))) * w + Math.min(w - 1, Math.max(0, Math.round(x)))]!;
  let sum = 0, n = 0; const inner = r * 0.6, step = Math.max(1, inner / 4);
  for (let dy = -inner; dy <= inner; dy += step) for (let dx = -inner; dx <= inner; dx += step) if (dx * dx + dy * dy <= inner * inner) { sum += sample(at.x + dx, at.y + dy); n += 1; }
  const around: number[] = []; for (let k = 0; k < 8; k += 1) { const t = (k / 8) * Math.PI * 2; around.push(sample(at.x + Math.cos(t) * r * 1.75, at.y + Math.sin(t) * r * 1.75)); }
  around.sort((a, b) => a - b); const paper = Math.max(40, (around[3]! + around[4]!) / 2);
  return Math.max(0, Math.min(1, 1 - sum / Math.max(1, n) / paper));
}

/** Which option is filled, from the scores of one question. Two filled options count as a double mark. A faint mark that stands out clearly (a tick, light pencil) is taken, but marked as doubtful. */
export function decide(scores: number[], sensitivity: SensitivityId): Mark {
  const need = SENSITIVITY[sensitivity], order = scores.map((_, i) => i).sort((a, b) => scores[b]! - scores[a]!), best = scores[order[0]!] ?? 0, second = scores[order[1]!] ?? 0;
  if (best < need) {
    if (sensitivity !== 'dark' && best >= need * 0.4 && best >= second * 2.5) return { chosen: order[0]!, multiple: false, scores, doubt: true };
    return { chosen: -1, multiple: false, scores, doubt: best >= need * 0.4 };
  }
  if (second >= need && second >= best * 0.6) return { chosen: -1, multiple: true, scores, doubt: true };
  return { chosen: order[0]!, multiple: false, scores, doubt: second >= need * 0.8 && second >= best * 0.42 };
}
/** The roll number from the digit scores. A column with no mark, or two, shows as a question mark. */
export const rollFrom = (scores: number[][], sensitivity: SensitivityId): string => scores.map((column) => { const m = decide(column, sensitivity); return m.chosen >= 0 ? String(m.chosen) : '?'; }).join('');

/** How many questions, options and roll number digits the sheet in the photo was printed with, worked out from the circles themselves. */
function shapeOf(gray: Uint8Array, w: number, h: number, matrix: number[]): SheetShape | null {
  const ringAt = (b: Bubble) => ringContrast(gray, w, h, matrix, b.x, b.y) > RING_SEEN;
  const full = sheetLayout({ questions: 25, options: 2, digits: MAX_DIGITS }).rollDigits, last = full.length - 1, shift = nudge(gray, w, h, matrix, full[last]!, { x: 0, y: 0 }, 2);
  // The numbers 0 to 9 are printed beside the first column, so a real column must be about as clear as the last one.
  const clear = full.map((col) => col.reduce((sum, b) => sum + ringLevel(gray, w, h, matrix, b.x + shift.dx, b.y + shift.dy), 0));
  let digits = 0;
  for (let d = last; d >= 0; d -= 1) { if (clear[d]! > clear[last]! * 0.7 && full[d]!.filter((b) => ringAt({ x: b.x + shift.dx, y: b.y + shift.dy })).length >= 7) digits += 1; else break; }
  if (digits < 2) return null;
  for (let columns = MAX_QUESTIONS / ROWS_PER_COLUMN; columns >= 1; columns -= 1) {
    const layout = sheetLayout({ questions: columns * ROWS_PER_COLUMN, options: 2, digits: 2 });
    // The first rows of a column are there whenever the column is (a sheet with fewer rows in it is matched by the count below).
    const offsets = Array.from({ length: columns }, (_, c) => nudge(gray, w, h, matrix, layout.answers.slice(c * ROWS_PER_COLUMN, c * ROWS_PER_COLUMN + 5).flat(), { x: 0, y: 0 }, 2.5, layout.answers[c * ROWS_PER_COLUMN]!.map((b) => ({ x: b.x, y: b.y - ROW_PITCH }))));
    if (offsets.slice(0, -1).some((o) => o.seen < 0.7) || offsets.at(-1)!.seen < 0.15) continue;
    let rows = 0, near = { x: offsets.at(-1)!.dx, y: offsets.at(-1)!.dy }; const extra = [0, 0]; let first = 0;
    for (let r = 0; r < ROWS_PER_COLUMN; r += 1) {
      const row = layout.answers[(columns - 1) * ROWS_PER_COLUMN + r]!, n = nudge(gray, w, h, matrix, row, near, 0.6);
      // In a dim, grainy photo the empty paper below can look a little like circles, so a row must also be about as clear as the first one.
      const clearness = row.reduce((sum, b) => sum + ringLevel(gray, w, h, matrix, b.x + n.dx, b.y + n.dy), 0); if (r === 0) first = clearness;
      if (n.seen < 1 || clearness < first * 0.6) break;
      near = { x: n.dx, y: n.dy }; rows += 1; [1, 3].forEach((more, i) => { if (ringAt({ x: row[1]!.x + more * OPTION_PITCH + n.dx, y: row[1]!.y + n.dy })) extra[i]! += 1; });
    }
    if (rows > 0) return { questions: (columns - 1) * ROWS_PER_COLUMN + rows, options: extra[0]! <= rows / 2 ? 2 : extra[1]! > rows / 2 ? 5 : 4, digits };
  }
  return null;
}

/** How much of the sheet must be seen before any marks are given. Measured in December 2026: real sheets, poor photos included, score 0.93 or more; a wrong place, even in a boldly patterned table, 0.85 or less. */
const SHEET_SEEN = 0.89;

/** Read one photo of a sheet with this shape. */
export function scanSheet(pixels: Pixels, layout: SheetLayout, sensitivity: SensitivityId = 'normal'): Scan {
  const { width: w, height: h } = pixels, gray = grayOf(pixels), sets = cornerSets(findBlobs(gray, w, h), w, h);
  if (!sets.length) return emptyScan('markers', layout);
  const probe = [...layout.rollDigits.flat(), ...layout.answers.flat()].filter((_, i) => i % 3 === 0);
  const ranked = sets.map((set) => ({ ...set, clear: probe.filter((b) => ringContrast(gray, w, h, set.matrix, b.x, b.y) > RING_SEEN).length })).sort((p, q) => q.clear - p.clear).slice(0, 14);
  let best: { corners: Blob[]; matrix: number[]; lined: Lined } | null = null;
  for (const set of ranked) { const lined = lineUp(gray, w, h, set.matrix, layout, setCeiling(gray, w, h, set.matrix, layout)); if (!best || lined.seen > best.lined.seen) best = { corners: set.corners, matrix: set.matrix, lined }; if (lined.seen > 0.9) break; }
  const good = best !== null && best.lined.seen >= SHEET_SEEN;
  // A sheet with more on it than these settings would be read in the wrong places (question 26 as question 1), and one with less has circles missing: say which sheet it is instead.
  for (const set of good ? [best!] : ranked.slice(0, 4)) {
    const rollAt = setCeiling(gray, w, h, set.matrix, layout);
    const shape = shapeOf(gray, w, h, set.matrix); if (!shape) continue;
    const more = shape.questions > layout.questions || shape.options > layout.options || shape.digits > layout.digits, less = shape.questions < layout.questions || shape.options < layout.options || shape.digits < layout.digits;
    if (!more && !less) break;
    // Everything these settings expect is there. "More" in one number and "less" in another is then a misreading of a poor photo, not another sheet.
    if (good && less && (more || best!.lined.seen >= 0.9)) break;
    if (lineUp(gray, w, h, set.matrix, sheetLayout(shape), rollAt).seen >= 0.95) return { ...emptyScan('layout', layout), shape };
  }
  // When a good part of the sheet cannot be lined up, the place is wrong or the paper is badly folded: ask for a new photo rather than guess.
  if (!best || !good || best.lined.answerSure.filter(Boolean).length < layout.questions * 0.75) return emptyScan('circles', layout);
  const { corners, matrix, lined } = best, place = (b: Bubble) => project(matrix, b.x, b.y);
  const pxPerMm = (dist(corners[0]!, corners[1]!) / (MARKERS[1]!.x - MARKERS[0]!.x) + dist(corners[0]!, corners[3]!) / (MARKERS[3]!.y - MARKERS[0]!.y)) / 2;
  // Circles further from the camera are smaller, so the size is worked out at each one.
  const score = (b: Bubble) => { const at = place(b), side = project(matrix, b.x + BUBBLE_R, b.y), down = project(matrix, b.x, b.y + BUBBLE_R); return fillScore(gray, w, h, at, Math.sqrt(Math.abs(cross(at, side, down)))); };
  const answerScores = lined.answers.map((row) => row.map(score)), rollScores = lined.roll.map((column) => column.map(score));
  return { found: true, answerScores, rollScores, answerSure: lined.answerSure, rollSure: lined.rollSure, roll: rollFrom(rollScores, sensitivity), answers: answerScores.map((row) => decide(row, sensitivity)), answerPoints: lined.answers.map((row) => row.map(place)), rollPoints: lined.roll.map((column) => column.map(place)), corners: corners.map((k) => ({ x: k.x, y: k.y })), radius: BUBBLE_R * pxPerMm };
}
