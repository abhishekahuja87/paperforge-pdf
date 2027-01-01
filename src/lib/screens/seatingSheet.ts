import type { Sheet } from '../paper/geometry';
import { makeCanvas } from '../images/canvas';
import { clip, fit, isRtl, loadFaces, say, type Style } from '../board/text';
import { aisleBefore, seatView } from './seating';

/** The seating plan on one A4 page on its side. Drawn on a canvas first, so names in any language print correctly. */
const DOTS = 200 / 25.4, W = 297, H = 210;
export async function seatingSheet(plan: { title: string; grid: string[][]; aisle: number; flip: boolean }): Promise<Sheet> {
  await loadFaces(['rounded']);
  const canvas = makeCanvas(Math.round(W * DOTS), Math.round(H * DOTS)), c = canvas.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.scale(DOTS, DOTS);
  const grid = seatView(plan.grid, plan.flip), across = Math.max(1, ...grid.map((row) => row.length)), m = 12, top = 42, bottom = H - 14;
  const line = (text: string, y: number, style: Style, colour: string) => { const s = fit(c, text, W - m * 2, style, 0.5); c.fillStyle = colour; say(c, clip(c, text, W - m * 2, s), W / 2, y, s, 'center'); };
  line(plan.title, 20, { size: 9, face: 'rounded', bold: true }, '#111827');
  const front = { size: 4.4, face: 'rounded' as const, bold: true };
  line('FRONT OF THE CLASS', plan.flip ? bottom + 6 : 32, front, '#4b5563');
  const gaps = Array.from({ length: across }, (_, i) => i).filter((i) => aisleBefore(i, across, plan.aisle, plan.flip)).length, lane = 9, gap = 2.5;
  const from = plan.flip ? 32 : top, w = (W - m * 2 - gaps * lane - (across - 1) * gap) / across, h = Math.min(24, (bottom - 4 - from - (grid.length - 1) * gap) / Math.max(1, grid.length));
  grid.forEach((row, r) => {
    let x = m;
    row.forEach((name, i) => {
      if (i > 0) x += gap;
      if (aisleBefore(i, across, plan.aisle, plan.flip)) x += lane;
      const y = from + r * (h + gap);
      c.lineWidth = 0.35; c.strokeStyle = name ? '#57534e' : '#d6d3d1'; c.strokeRect(x, y, w, h);
      if (name) { const s = fit(c, name, w - 2.5, { size: Math.min(6, h * 0.45), face: 'rounded', bold: true }, 0.45); c.fillStyle = '#111827'; c.direction = isRtl(name) ? 'rtl' : 'ltr'; say(c, clip(c, name, w - 2.5, s), x + w / 2, y + h / 2 + s.size * 0.35, s, 'center'); }
      x += w;
    });
  });
  return { width: W, height: H, area: { x: 0, y: 0, w: W, h: H } as Sheet['area'], pageNumber: null, fixed: [{ t: 'image', x: 0, y: 0, w: W, h: H, src: canvas.toDataURL('image/png') }] } as Sheet;
}
