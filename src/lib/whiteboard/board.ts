/**
 * A drawing board: pen strokes kept as lines so they can be undone, drawn on a coloured or gridded background.
 * Pen colours are stored as roles ("red", "main"), so changing from a white board to a blackboard keeps what you drew readable.
 */
import { drawAid, type AidSpec } from './aids';

export type BoardId = 'white' | 'chalk' | 'black' | 'grid';
export type ShapeId = 'wide' | 'tall' | 'square';
export type PenRole = 'main' | 'red' | 'green' | 'blue' | 'orange';
export type ToolId = PenRole | 'eraser';
export type WidthId = 'thin' | 'medium' | 'thick';

export const BOARD_SIZE: Record<ShapeId, { width: number; height: number }> = { wide: { width: 1280, height: 720 }, tall: { width: 720, height: 1280 }, square: { width: 960, height: 960 } };
export const PEN_WIDTH: Record<WidthId, number> = { thin: 4, medium: 8, thick: 16 };
export const PEN_ROLES: PenRole[] = ['main', 'red', 'green', 'blue', 'orange'];

interface Look { bg: string; dark: boolean; grid: boolean }
export const BOARDS: Record<BoardId, Look> = {
  white: { bg: '#ffffff', dark: false, grid: false },
  grid: { bg: '#ffffff', dark: false, grid: true },
  chalk: { bg: '#1f3d33', dark: true, grid: false },
  black: { bg: '#111111', dark: true, grid: false },
};
const LIGHT: Record<PenRole, string> = { main: '#111827', red: '#dc2626', green: '#15803d', blue: '#1d4ed8', orange: '#ea580c' };
const DARK: Record<PenRole, string> = { main: '#ffffff', red: '#fca5a5', green: '#86efac', blue: '#93c5fd', orange: '#fdba74' };
export const penColor = (board: BoardId, role: PenRole) => (BOARDS[board].dark ? DARK : LIGHT)[role];

export type ShapeKind = 'line' | 'arrow' | 'rect' | 'circle' | 'triangle';
export const SHAPE_KINDS: ShapeKind[] = ['line', 'arrow', 'rect', 'circle', 'triangle'];
export const TEXT_SIZE = { small: 36, medium: 56, large: 88 } as const;
export type TextSizeId = keyof typeof TEXT_SIZE;

/**
 * One thing on the board. A plain stroke is a pen line. With `shape` it is a clean shape from its first to its second point,
 * with `text` it is a label at its first point, and with `aid` it is a teaching aid centred on its first point.
 */
export interface Stroke { tool: ToolId; width: number; points: [number, number][]; shape?: ShapeKind; fill?: boolean; text?: string; size?: number; aid?: AidSpec }

/** One page of a lesson: what is drawn and the picture behind it. */
export interface Page { strokes: Stroke[]; image: HTMLImageElement | null }

/** The lines on one board, and the picture they make. */
export class Board {
  readonly width: number;
  readonly height: number;
  strokes: Stroke[] = [];
  private ink: HTMLCanvasElement;
  private theme: BoardId = 'white';
  private open: Stroke | null = null;
  private shaping: Stroke | null = null;
  image: HTMLImageElement | null = null;
  /** The laser pointer: where it is and the places it has just been. Never part of the drawing. */
  private laser: { x: number; y: number; t: number }[] = [];

  constructor(width: number, height: number) {
    this.width = width; this.height = height;
    this.ink = document.createElement('canvas'); this.ink.width = width; this.ink.height = height;
  }

  /** Sets which board the pen colours are worked out for, and redraws. */
  setTheme(theme: BoardId): void { this.theme = theme; this.redraw(); }

  private paintSegment(stroke: Stroke, index: number): void {
    const ctx = this.ink.getContext('2d')!;
    const points = stroke.points, erase = stroke.tool === 'eraser';
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = erase ? stroke.width * 4 : stroke.width;
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#000' : penColor(this.theme, stroke.tool);
    ctx.beginPath();
    if (index === 0) { ctx.moveTo(points[0]![0], points[0]![1]); ctx.lineTo(points[0]![0] + 0.01, points[0]![1]); }
    else {
      const a = points[Math.max(0, index - 2)]!, b = points[index - 1]!, c = points[index]!;
      const start = index <= 1 ? a : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.moveTo(start[0]!, start[1]!); ctx.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2);
      if (index === points.length - 1) ctx.lineTo(c[0], c[1]);
    }
    ctx.stroke(); ctx.restore();
  }

  private paintSpecial(stroke: Stroke, ctx: CanvasRenderingContext2D): void {
    const color = stroke.tool === 'eraser' ? '#000' : penColor(this.theme, stroke.tool);
    if (stroke.aid) { drawAid(ctx, stroke.aid, stroke.points[0]![0], stroke.points[0]![1], this.width, this.height, color, stroke.width); return; }
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = stroke.width;
    if (stroke.text !== undefined) {
      ctx.font = `bold ${stroke.size ?? TEXT_SIZE.medium}px system-ui, "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(stroke.text, stroke.points[0]![0], stroke.points[0]![1]); ctx.restore(); return;
    }
    const a = stroke.points[0]!, b = stroke.points[1] ?? a; const left = Math.min(a[0], b[0]), top = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
    ctx.beginPath();
    if (stroke.shape === 'line' || stroke.shape === 'arrow') {
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      if (stroke.shape === 'arrow') { const angle = Math.atan2(b[1] - a[1], b[0] - a[0]); const head = Math.max(14, stroke.width * 3); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - head * Math.cos(angle - 0.45), b[1] - head * Math.sin(angle - 0.45)); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - head * Math.cos(angle + 0.45), b[1] - head * Math.sin(angle + 0.45)); }
    } else if (stroke.shape === 'rect') ctx.rect(left, top, w, h);
    else if (stroke.shape === 'circle') ctx.ellipse(left + w / 2, top + h / 2, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2);
    else { ctx.moveTo(left + w / 2, top); ctx.lineTo(left + w, top + h); ctx.lineTo(left, top + h); ctx.closePath(); }
    if (stroke.fill && stroke.shape !== 'line' && stroke.shape !== 'arrow') { ctx.save(); ctx.globalAlpha = 0.22; ctx.fill(); ctx.restore(); }
    ctx.stroke(); ctx.restore();
  }

  begin(tool: ToolId, width: number, x: number, y: number): void {
    this.open = { tool, width, points: [[x, y]] }; this.strokes.push(this.open); this.paintSegment(this.open, 0);
  }
  extend(x: number, y: number): void {
    if (!this.open) return;
    const last = this.open.points[this.open.points.length - 1]!;
    if (Math.hypot(x - last[0], y - last[1]) < 1.5) return;
    this.open.points.push([x, y]); this.paintSegment(this.open, this.open.points.length - 1);
  }
  finish(): void { this.open = null; }

  /** A clean shape that follows the finger until it is lifted. */
  beginShape(shape: ShapeKind, tool: PenRole, width: number, fill: boolean, x: number, y: number): void { this.shaping = { tool, width, points: [[x, y], [x, y]], shape, fill }; }
  extendShape(x: number, y: number): void { if (this.shaping) this.shaping.points[1] = [x, y]; }
  finishShape(): void {
    const stroke = this.shaping; this.shaping = null; if (!stroke) return;
    const [a, b] = stroke.points as [[number, number], [number, number]];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 6) return;
    this.strokes.push(stroke); this.paintSpecial(stroke, this.ink.getContext('2d')!);
  }
  addText(tool: PenRole, text: string, size: number, x: number, y: number): void {
    const stroke: Stroke = { tool, width: 2, points: [[x, y]], text, size }; this.strokes.push(stroke); this.paintSpecial(stroke, this.ink.getContext('2d')!);
  }
  addAid(tool: PenRole, aid: AidSpec, width: number, x: number, y: number): void {
    const stroke: Stroke = { tool, width, points: [[x, y]], aid }; this.strokes.push(stroke); this.paintSpecial(stroke, this.ink.getContext('2d')!);
  }

  /** The laser pointer follows the finger; `null` hides it. */
  pointLaser(at: [number, number] | null): void { if (!at) { this.laser = []; return; } this.laser.push({ x: at[0], y: at[1], t: performance.now() }); if (this.laser.length > 40) this.laser.shift(); }

  getPage(): Page { return { strokes: this.strokes, image: this.image }; }
  setPage(page: Page): void { this.strokes = page.strokes; this.image = page.image; this.open = null; this.shaping = null; this.redraw(); }
  setImage(image: HTMLImageElement | null): void { this.image = image; }

  private redraw(): void {
    this.ink.getContext('2d')!.clearRect(0, 0, this.width, this.height);
    const ctx = this.ink.getContext('2d')!;
    for (const stroke of this.strokes) {
      if (stroke.shape || stroke.text !== undefined || stroke.aid) { this.paintSpecial(stroke, ctx); continue; }
      for (let n = 0; n < Math.max(1, stroke.points.length); n += 1) this.paintSegment(stroke, n);
    }
  }
  undo(): boolean { if (this.strokes.length === 0) return false; this.strokes.pop(); this.open = null; this.redraw(); return true; }
  clear(): void { this.strokes = []; this.open = null; this.redraw(); }
  add(strokes: Stroke[]): void { this.strokes.push(...strokes); this.redraw(); }

  /** Draws the background and the lines onto a canvas of the same size. */
  compose(ctx: CanvasRenderingContext2D, board: BoardId): void {
    const look = BOARDS[board];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, this.width, this.height);
    if (look.grid) {
      ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = 1; ctx.beginPath();
      const step = Math.round(Math.min(this.width, this.height) / 18);
      for (let x = step; x < this.width; x += step) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, this.height); }
      for (let y = step; y < this.height; y += step) { ctx.moveTo(0, y + 0.5); ctx.lineTo(this.width, y + 0.5); }
      ctx.stroke();
    }
    if (this.image && this.image.naturalWidth) {
      const scale = Math.min(this.width / this.image.naturalWidth, this.height / this.image.naturalHeight);
      const w = this.image.naturalWidth * scale, h = this.image.naturalHeight * scale;
      ctx.drawImage(this.image, (this.width - w) / 2, (this.height - h) / 2, w, h);
    }
    ctx.drawImage(this.ink, 0, 0);
    if (this.shaping) this.paintSpecial(this.shaping, ctx);
    const now = performance.now();
    this.laser = this.laser.filter((dot) => now - dot.t < 700);
    this.laser.forEach((dot, index) => {
      const age = (now - dot.t) / 700; const head = index === this.laser.length - 1 && age < 0.15;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age);
      ctx.fillStyle = '#ef4444'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = head ? 30 : 12;
      ctx.beginPath(); ctx.arc(dot.x, dot.y, head ? 18 : 10 * (1 - age) + 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });
  }
}

/** A small example drawing (a right triangle with a square mark, an arrow and a circle) that fits any board shape. */
export function sampleStrokes(width: number, height: number): Stroke[] {
  const unit = Math.min(width, height) / 100, cx = width / 2, cy = height / 2;
  const at = (x: number, y: number): [number, number] => [cx + x * unit, cy + y * unit];
  const line = (from: [number, number], to: [number, number], steps = 18): [number, number][] => Array.from({ length: steps + 1 }, (_, n) => [from[0] + ((to[0] - from[0]) * n) / steps, from[1] + ((to[1] - from[1]) * n) / steps] as [number, number]);
  const wobble = (points: [number, number][]) => points.map(([x, y], n) => [x + Math.sin(n * 1.7) * 0.8, y + Math.cos(n * 1.3) * 0.8] as [number, number]);
  const a = at(-30, 22), b = at(30, 22), c = at(-30, -26);
  const circle: [number, number][] = Array.from({ length: 41 }, (_, n) => [at(0, 0)[0] + Math.cos((n / 40) * Math.PI * 2) * unit * 9, at(0, -4)[1] + Math.sin((n / 40) * Math.PI * 2) * unit * 9] as [number, number]);
  return [
    { tool: 'main', width: PEN_WIDTH.medium, points: wobble([...line(a, b), ...line(b, c), ...line(c, a)]) },
    { tool: 'red', width: PEN_WIDTH.medium, points: [...line(at(-30, 14), at(-22, 14), 6), ...line(at(-22, 14), at(-22, 22), 6)] },
    { tool: 'blue', width: PEN_WIDTH.medium, points: wobble(line(at(-36, -26), at(-36, 22), 20)) },
    { tool: 'green', width: PEN_WIDTH.medium, points: wobble([...line(at(34, -30), at(34, -8), 10), ...line(at(34, -8), at(30, -14), 4), ...line(at(34, -8), at(38, -14), 4)]) },
    { tool: 'orange', width: PEN_WIDTH.medium, points: wobble(circle) },
  ];
}
