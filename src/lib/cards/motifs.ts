import type { Item } from '../paper/geometry';
import { makePen, type Pen, type Pt } from './pen';

/** Original outline pictures to colour in, each drawn in a square from -1 to 1. Nothing here copies a cartoon character or a brand. */
export type MotifId = 'cake' | 'diya' | 'rakhi' | 'splash' | 'crescent' | 'tree' | 'flower' | 'medal' | 'book' | 'heart' | 'sun' | 'trophy' | 'firework' | 'balloons' | 'star' | 'rainbow' | 'kite';

export const MOTIFS: { id: MotifId; label: string }[] = [
  { id: 'cake', label: 'Cake' }, { id: 'balloons', label: 'Balloons' }, { id: 'diya', label: 'Diya' }, { id: 'rakhi', label: 'Rakhi' },
  { id: 'splash', label: 'Colour splash' }, { id: 'crescent', label: 'Moon and star' }, { id: 'tree', label: 'Tree' }, { id: 'flower', label: 'Flower' },
  { id: 'medal', label: 'Medal' }, { id: 'book', label: 'Book' }, { id: 'heart', label: 'Heart' }, { id: 'sun', label: 'Sunshine' },
  { id: 'trophy', label: 'Trophy' }, { id: 'firework', label: 'Firework' }, { id: 'star', label: 'Star' }, { id: 'rainbow', label: 'Rainbow' }, { id: 'kite', label: 'Kite' },
];

const box = (pen: Pen, x0: number, y0: number, x1: number, y1: number): void => pen.path([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true);
const sparkle = (pen: Pen, u: number, v: number, r: number): void => { pen.line([u - r, v], [u + r, v]); pen.line([u, v - r], [u, v + r]); };
const flame = (pen: Pen, u: number, v: number, h: number): void => {
  pen.curve([u, v], [u + h * 0.5, v - h * 0.35], [u + h * 0.25, v - h * 0.8], [u, v - h]);
  pen.curve([u, v], [u - h * 0.5, v - h * 0.35], [u - h * 0.25, v - h * 0.8], [u, v - h]);
  pen.ellipse(u, v - h * 0.3, h * 0.12, h * 0.2);
};

const DRAW: Record<MotifId, (pen: Pen) => void> = {
  cake: (pen) => {
    box(pen, -0.85, 0.35, 0.85, 0.8); box(pen, -0.6, -0.1, 0.6, 0.35);
    pen.line([-1, 0.8], [1, 0.8]);
    for (let i = 0; i < 5; i += 1) pen.arc(-0.68 + i * 0.34, 0.35, 0.17, 0, 180);
    for (let i = 0; i < 4; i += 1) pen.arc(-0.45 + i * 0.3, -0.1, 0.15, 0, 180);
    [-0.3, 0, 0.3].forEach((u) => { box(pen, u - 0.05, -0.5, u + 0.05, -0.1); flame(pen, u, -0.55, 0.28); });
    [-0.55, -0.15, 0.25, 0.6].forEach((u) => pen.circle(u, 0.58, 0.07));
    sparkle(pen, -0.85, -0.5, 0.1); sparkle(pen, 0.85, -0.45, 0.12); pen.star(0.78, -0.85, 0.13, 0.06);
  },
  balloons: (pen) => {
    const make = (u: number, v: number, turn: number): void => {
      pen.ellipse(u, v, 0.34, 0.42, turn); pen.path([[u - 0.07, v + 0.45], [u + 0.07, v + 0.45], [u, v + 0.38]], true);
      pen.curve([u, v + 0.45], [u + 0.15, v + 0.7], [u - 0.15, v + 0.85], [u, v + 1.1]);
      pen.arc(u - 0.1, v - 0.12, 0.2, 200, 260);
    };
    make(-0.5, -0.35, -10); make(0.1, -0.5, 5); make(0.55, -0.2, 12);
    pen.star(-0.85, 0.55, 0.14, 0.06); pen.star(0.85, 0.55, 0.1, 0.045); sparkle(pen, 0, 0.6, 0.12);
    [[-0.2, 0.4], [0.75, -0.75], [-0.9, -0.85]].forEach(([u, v]) => pen.circle(u, v, 0.05));
  },
  diya: (pen) => {
    pen.arc(0, 0.05, 0.85, 0, 180); pen.line([-0.85, 0.05], [0.85, 0.05]);
    pen.curve([0.85, 0.05], [0.95, 0.0], [1, -0.05], [1.05, -0.15]); pen.curve([1.05, -0.15], [0.98, -0.02], [0.95, 0.1], [0.82, 0.18]);
    pen.path([[-0.3, 0.88], [0.3, 0.88], [0.35, 0.95], [-0.35, 0.95]], true);
    for (let i = 0; i < 5; i += 1) pen.circle(-0.5 + i * 0.25, 0.4, 0.07);
    pen.arc(0, 0.05, 0.6, 20, 160);
    flame(pen, 0, -0.1, 0.78);
    for (let i = 0; i < 7; i += 1) { const a = (-150 + i * 20) * Math.PI / 180; pen.line([Math.cos(a) * 0.5, -0.5 + Math.sin(a) * 0.5], [Math.cos(a) * 0.68, -0.5 + Math.sin(a) * 0.68]); }
    pen.star(-0.85, -0.6, 0.14, 0.06); pen.star(0.8, -0.7, 0.12, 0.05); sparkle(pen, -0.7, 0.6, 0.1); sparkle(pen, 0.75, 0.55, 0.1);
  },
  rakhi: (pen) => {
    for (let i = 0; i < 8; i += 1) { const a = (i * 45 * Math.PI) / 180; pen.ellipse(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.2, 0.12, i * 45); }
    pen.circle(0, 0, 0.36); pen.circle(0, 0, 0.24); pen.star(0, 0, 0.18, 0.08, 6);
    pen.curve([-0.7, 0.1], [-0.85, 0.2], [-0.95, 0.2], [-1.02, 0.38]); pen.curve([0.7, 0.1], [0.85, 0.2], [0.95, 0.2], [1.02, 0.38]);
    pen.curve([-0.55, 0.5], [-0.65, 0.68], [-0.8, 0.7], [-0.92, 0.88]); pen.curve([0.55, 0.5], [0.65, 0.68], [0.8, 0.7], [0.92, 0.88]);
    [[-0.88, 0.2], [0.88, 0.2], [-0.76, 0.72], [0.76, 0.72]].forEach(([u, v]) => pen.circle(u, v, 0.07));
    pen.heart(0, -0.92, 0.12); sparkle(pen, -0.85, -0.7, 0.1); sparkle(pen, 0.85, -0.7, 0.1);
  },
  splash: (pen) => {
    pen.star(0, 0, 0.78, 0.46, 12, -90); pen.circle(0, 0, 0.3); pen.circle(0, 0, 0.14); pen.star(0, 0, 0.24, 0.12, 8);
    for (let i = 0; i < 12; i += 1) { const a = (i * 30 + 15) * Math.PI / 180; pen.ellipse(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.07, 0.11, i * 30 + 105); }
    [[-0.95, -0.4], [0.95, 0.45], [-0.6, 0.95], [0.5, -0.98]].forEach(([u, v]) => pen.circle(u, v, 0.08));
  },
  crescent: (pen) => {
    pen.arc(0, 0, 0.8, 50.1, 309.9); pen.arc(0.3, 0, 0.65, 70.9, 289.1);
    pen.star(0.52, -0.05, 0.3, 0.13, 5);
    pen.path([[-0.2, -0.95], [0, -1.05]]); sparkle(pen, 0.8, -0.75, 0.12); sparkle(pen, -0.85, 0.8, 0.1); pen.star(0.85, 0.7, 0.12, 0.05);
    [[-0.95, -0.3], [0.2, 0.9], [0.95, 0.2]].forEach(([u, v]) => pen.circle(u, v, 0.05));
  },
  tree: (pen) => {
    pen.path([[0, -0.85], [-0.4, -0.35], [-0.2, -0.35], [-0.55, 0.1], [-0.3, 0.1], [-0.72, 0.62], [0.72, 0.62], [0.3, 0.1], [0.55, 0.1], [0.2, -0.35], [0.4, -0.35]], true);
    box(pen, -0.15, 0.62, 0.15, 0.9); pen.star(0, -0.95, 0.17, 0.07);
    [[-0.1, -0.1], [0.2, 0.25], [-0.35, 0.35], [0.0, 0.45], [0.3, -0.4]].forEach(([u, v]) => pen.circle(u, v, 0.07));
    pen.curve([-0.28, -0.2], [-0.1, -0.05], [0.1, -0.15], [0.26, 0.0]);
    box(pen, 0.45, 0.65, 0.85, 0.95); pen.line([0.65, 0.65], [0.65, 0.95]); pen.line([0.45, 0.8], [0.85, 0.8]);
    sparkle(pen, -0.85, -0.3, 0.1); sparkle(pen, 0.85, -0.2, 0.12); pen.star(-0.8, 0.8, 0.12, 0.05);
  },
  flower: (pen) => {
    for (let i = 0; i < 8; i += 1) { const a = (i * 45 * Math.PI) / 180; pen.ellipse(Math.cos(a) * 0.45, -0.3 + Math.sin(a) * 0.45, 0.26, 0.15, i * 45); }
    pen.circle(0, -0.3, 0.2); [[0, -0.3], [0.08, -0.22], [-0.08, -0.36]].forEach(([u, v]) => pen.dot(u, v, 0.02));
    pen.curve([0, 0.15], [0.1, 0.45], [-0.1, 0.7], [0, 1]); pen.curve([0.02, 0.15], [0.12, 0.45], [-0.08, 0.7], [0.02, 1]);
    pen.curve([0.02, 0.6], [0.3, 0.35], [0.6, 0.4], [0.7, 0.3]); pen.curve([0.7, 0.3], [0.62, 0.6], [0.3, 0.7], [0.02, 0.6]);
    pen.curve([-0.02, 0.75], [-0.3, 0.5], [-0.6, 0.55], [-0.7, 0.45]); pen.curve([-0.7, 0.45], [-0.62, 0.75], [-0.3, 0.85], [-0.02, 0.75]);
    pen.heart(0.75, -0.8, 0.12); sparkle(pen, -0.85, -0.85, 0.1);
  },
  medal: (pen) => {
    pen.path([[-0.4, -1], [-0.1, -0.35], [0.1, -0.35], [-0.2, -1]], true); pen.path([[0.4, -1], [0.1, -0.35], [-0.1, -0.35], [0.2, -1]], true);
    pen.circle(0, 0.28, 0.62); pen.circle(0, 0.28, 0.48); pen.star(0, 0.28, 0.38, 0.17, 5);
    sparkle(pen, -0.9, 0.0, 0.1); sparkle(pen, 0.9, 0.0, 0.1); pen.star(0.85, 0.8, 0.12, 0.05); pen.star(-0.85, 0.8, 0.12, 0.05);
  },
  book: (pen) => {
    pen.curve([0, -0.35], [-0.3, -0.55], [-0.65, -0.55], [-0.95, -0.4]); pen.curve([0, -0.35], [0.3, -0.55], [0.65, -0.55], [0.95, -0.4]);
    pen.line([-0.95, -0.4], [-0.95, 0.5]); pen.line([0.95, -0.4], [0.95, 0.5]); pen.line([0, -0.35], [0, 0.6]);
    pen.curve([-0.95, 0.5], [-0.65, 0.4], [-0.3, 0.4], [0, 0.6]); pen.curve([0.95, 0.5], [0.65, 0.4], [0.3, 0.4], [0, 0.6]);
    [-0.15, 0.0, 0.15, 0.3].forEach((v) => { pen.line([-0.8, v - 0.15], [-0.2, v - 0.05]); pen.line([0.2, v - 0.05], [0.8, v - 0.15]); });
    pen.path([[0.55, -0.95], [0.7, -0.8], [0.35, -0.45], [0.2, -0.6]], true); pen.path([[0.7, -0.8], [0.85, -0.95]]);
    pen.star(-0.7, -0.85, 0.15, 0.06); sparkle(pen, -0.2, -0.95, 0.1); sparkle(pen, 0.0, 0.9, 0.1);
  },
  heart: (pen) => {
    pen.heart(0, -0.05, 0.85); pen.heart(0, -0.05, 0.62);
    pen.heart(-0.85, -0.8, 0.14); pen.heart(0.85, -0.7, 0.12); pen.heart(0.75, 0.85, 0.1);
    sparkle(pen, -0.85, 0.7, 0.12); sparkle(pen, 0.0, -0.95, 0.09);
  },
  sun: (pen) => {
    pen.circle(0, 0, 0.5);
    for (let i = 0; i < 14; i += 1) { const a = (i * 360 / 14) * Math.PI / 180; pen.line([Math.cos(a) * 0.68, Math.sin(a) * 0.68], [Math.cos(a) * (i % 2 ? 0.88 : 1), Math.sin(a) * (i % 2 ? 0.88 : 1)]); }
    pen.dot(-0.18, -0.12, 0.05); pen.dot(0.18, -0.12, 0.05); pen.arc(0, 0.02, 0.28, 20, 160);
    pen.circle(-0.3, 0.12, 0.06); pen.circle(0.3, 0.12, 0.06);
  },
  trophy: (pen) => {
    pen.curve([-0.55, -0.7], [-0.55, 0.0], [-0.3, 0.2], [-0.12, 0.25]); pen.curve([0.55, -0.7], [0.55, 0.0], [0.3, 0.2], [0.12, 0.25]);
    pen.line([-0.55, -0.7], [0.55, -0.7]);
    pen.arc(-0.55, -0.42, 0.25, 90, 270); pen.arc(0.55, -0.42, 0.25, -90, 90);
    pen.path([[-0.12, 0.25], [-0.12, 0.6]]); pen.path([[0.12, 0.25], [0.12, 0.6]]);
    pen.path([[-0.4, 0.6], [0.4, 0.6], [0.5, 0.78], [-0.5, 0.78]], true); box(pen, -0.62, 0.78, 0.62, 0.92);
    pen.star(0, -0.3, 0.26, 0.11, 5); sparkle(pen, -0.9, -0.9, 0.1); sparkle(pen, 0.9, -0.85, 0.12); pen.star(0.85, 0.3, 0.1, 0.045);
  },
  firework: (pen) => {
    const burst = (u: number, v: number, r: number, count: number): void => {
      for (let i = 0; i < count; i += 1) { const a = (i * 2 * Math.PI) / count; pen.line([u + Math.cos(a) * r * 0.35, v + Math.sin(a) * r * 0.35], [u + Math.cos(a) * r * 0.8, v + Math.sin(a) * r * 0.8]); pen.circle(u + Math.cos(a) * r, v + Math.sin(a) * r, r * 0.07); }
      pen.star(u, v, r * 0.2, r * 0.09, 5);
    };
    burst(0, -0.1, 0.62, 12); burst(-0.7, 0.62, 0.3, 8); burst(0.7, 0.55, 0.34, 8);
    sparkle(pen, 0.8, -0.8, 0.1); sparkle(pen, -0.85, -0.75, 0.1);
  },
  star: (pen) => {
    pen.star(0, -0.02, 0.86, 0.38, 5); pen.star(0, -0.02, 0.46, 0.2, 5);
    pen.star(-0.88, -0.7, 0.16, 0.07); pen.star(0.88, -0.6, 0.12, 0.05); pen.star(0.8, 0.8, 0.14, 0.06);
    sparkle(pen, -0.85, 0.7, 0.12); sparkle(pen, 0.0, -1.0, 0.08); pen.circle(-0.95, 0.15, 0.05);
  },
  rainbow: (pen) => {
    [0.92, 0.74, 0.56, 0.38].forEach((r) => pen.arc(0, 0.45, r, 180, 360));
    [-1, 1].forEach((side) => {
      const u = side * 0.78; const v = 0.62;
      pen.arc(u - 0.14, v, 0.1, 90, 270); pen.arc(u, v - 0.1, 0.17, 180, 360); pen.arc(u + 0.14, v, 0.1, 270, 450); pen.line([u - 0.14, v + 0.1], [u + 0.14, v + 0.1]);
    });
    pen.heart(0, 0.2, 0.14); sparkle(pen, -0.5, -0.8, 0.1); sparkle(pen, 0.55, -0.85, 0.1); pen.star(0, -0.95, 0.1, 0.045);
  },
  kite: (pen) => {
    const diamond = (u: number, v: number, k: number): void => {
      pen.path([[u, v - 0.9 * k], [u + 0.5 * k, v - 0.1 * k], [u, v + 0.55 * k], [u - 0.5 * k, v - 0.1 * k]], true);
      pen.line([u, v - 0.9 * k], [u, v + 0.55 * k]); pen.line([u - 0.5 * k, v - 0.1 * k], [u + 0.5 * k, v - 0.1 * k]);
    };
    diamond(-0.15, -0.1, 0.95); diamond(0.72, -0.7, 0.35);
    pen.curve([-0.15, 0.45], [0.1, 0.65], [-0.4, 0.8], [-0.1, 1.0]);
    [[0.0, 0.62], [-0.2, 0.78]].forEach(([u, v]) => { pen.path([[u - 0.08, v - 0.05], [u + 0.08, v + 0.05]]); pen.path([[u - 0.08, v + 0.05], [u + 0.08, v - 0.05]]); });
    sparkle(pen, -0.9, 0.5, 0.1); pen.star(0.85, 0.2, 0.1, 0.045);
  },
};

export function motifItems(id: MotifId, cx: number, cy: number, size: number, color: string, weight: number, turn = false): Item[] {
  const pen = makePen(cx, cy, size / 2, color, weight);
  DRAW[id](pen);
  if (!turn) return pen.items;
  // Turned half way round (the back of a top-fold card is upside down).
  const flip = (x: number): number => Math.round((2 * cx - x) * 1000) / 1000;
  const flipY = (y: number): number => Math.round((2 * cy - y) * 1000) / 1000;
  return pen.items.map((item): Item => {
    if (item.t === 'line') return { ...item, x1: flip(item.x1), y1: flipY(item.y1), x2: flip(item.x2), y2: flipY(item.y2) };
    if (item.t === 'dot' || item.t === 'ring') return { ...item, x: flip(item.x), y: flipY(item.y) };
    return item;
  });
}

export type { Pt };
