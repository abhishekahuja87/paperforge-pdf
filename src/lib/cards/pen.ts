import type { Item } from '../paper/geometry';

export type Pt = [number, number];

/**
 * A small drawing pen. Pictures are designed in a square from -1 to 1 (up is negative) and the pen scales them into millimetres,
 * so the same drawing can be a big colouring picture or a small corner decoration.
 */
export interface Pen {
  items: Item[];
  path: (points: Pt[], closed?: boolean) => void;
  circle: (u: number, v: number, r: number) => void;
  dot: (u: number, v: number, r: number) => void;
  ellipse: (u: number, v: number, rx: number, ry: number, turn?: number) => void;
  arc: (u: number, v: number, r: number, from: number, to: number) => void;
  curve: (a: Pt, b: Pt, c: Pt, d: Pt) => void;
  star: (u: number, v: number, outer: number, inner: number, points?: number, turn?: number) => void;
  heart: (u: number, v: number, size: number) => void;
  line: (a: Pt, b: Pt) => void;
}

const r3 = (value: number): number => Math.round(value * 1000) / 1000;
const rad = (deg: number): number => (deg * Math.PI) / 180;

export function makePen(cx: number, cy: number, scale: number, color: string, weight: number): Pen {
  const items: Item[] = [];
  const X = (u: number): number => r3(cx + u * scale);
  const Y = (v: number): number => r3(cy + v * scale);
  const seg = (a: Pt, b: Pt): void => { items.push({ t: 'line', x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), w: weight, c: color }); };
  const path = (points: Pt[], closed = false): void => {
    for (let i = 0; i + 1 < points.length; i += 1) seg(points[i], points[i + 1]);
    if (closed && points.length > 2) seg(points[points.length - 1], points[0]);
  };
  const arcPoints = (u: number, v: number, rx: number, ry: number, from: number, to: number, turn = 0): Pt[] => {
    const count = Math.max(6, Math.ceil(Math.abs(to - from) / 8));
    const points: Pt[] = [];
    for (let i = 0; i <= count; i += 1) {
      const angle = rad(from + ((to - from) * i) / count);
      const x = rx * Math.cos(angle); const y = ry * Math.sin(angle);
      const t = rad(turn);
      points.push([u + x * Math.cos(t) - y * Math.sin(t), v + x * Math.sin(t) + y * Math.cos(t)]);
    }
    return points;
  };
  return {
    items,
    path,
    line: seg,
    circle: (u, v, r) => { items.push({ t: 'ring', x: X(u), y: Y(v), r: r3(r * scale), w: weight, c: color }); },
    dot: (u, v, r) => { items.push({ t: 'dot', x: X(u), y: Y(v), r: r3(Math.max(0.5, r * scale)), c: color }); },
    ellipse: (u, v, rx, ry, turn = 0) => path(arcPoints(u, v, rx, ry, 0, 360, turn), true),
    arc: (u, v, r, from, to) => path(arcPoints(u, v, r, r, from, to)),
    curve: (a, b, c, d) => {
      const points: Pt[] = [];
      for (let i = 0; i <= 18; i += 1) {
        const t = i / 18; const m = 1 - t;
        points.push([m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t * t * t * d[0], m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t * t * t * d[1]]);
      }
      path(points);
    },
    star: (u, v, outer, inner, points = 5, turn = -90) => {
      const list: Pt[] = [];
      for (let i = 0; i < points * 2; i += 1) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = rad(turn + (i * 180) / points);
        list.push([u + radius * Math.cos(angle), v + radius * Math.sin(angle)]);
      }
      path(list, true);
    },
    heart: (u, v, size) => {
      const list: Pt[] = [];
      for (let i = 0; i < 48; i += 1) {
        const t = (i / 48) * Math.PI * 2;
        const x = 16 * Math.sin(t) ** 3;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        list.push([u + (x / 17) * size, v - (y / 17) * size + size * 0.1]);
      }
      path(list, true);
    },
  };
}
