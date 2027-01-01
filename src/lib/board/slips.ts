import type { Sheet } from '../paper/geometry';
import { makeCanvas } from '../images/canvas';
import { clip, fit, isRtl, loadFaces, say, wrap, type Style } from './text';

/** Printed token slips: a sheet of numbers to cut. Drawn on a canvas first, so names in any language print correctly. */
export interface SlipJob { heading: string; counter: string; note: string; tokens: string[]; perPage: 12 | 24 | 40 }
const GRID: Record<SlipJob['perPage'], [number, number]> = { 12: [3, 4], 24: [4, 6], 40: [5, 8] };
const DOTS = 200 / 25.4, W = 210, H = 297;
export async function slipSheets(job: SlipJob): Promise<Sheet[]> {
  await loadFaces(['rounded']);
  const [across, down] = GRID[job.perPage], sheets: Sheet[] = [], m = 8, w = (W - m * 2) / across, h = (H - m * 2 - 4) / down;
  for (let from = 0; from < job.tokens.length; from += job.perPage) {
    const canvas = makeCanvas(Math.round(W * DOTS), Math.round(H * DOTS)), c = canvas.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.scale(DOTS, DOTS);
    c.strokeStyle = '#9ca3af'; c.lineWidth = 0.2; c.setLineDash([1.4, 1.2]); c.beginPath(); for (let i = 0; i <= across; i += 1) { c.moveTo(m + i * w, m); c.lineTo(m + i * w, m + down * h); } for (let i = 0; i <= down; i += 1) { c.moveTo(m, m + i * h); c.lineTo(W - m, m + i * h); } c.stroke(); c.setLineDash([]);
    job.tokens.slice(from, from + job.perPage).forEach((token, i) => {
      const x = m + (i % across) * w + w / 2, y = m + Math.floor(i / across) * h, room = w - 5, line = (text: string, at: number, style: Style, colour: string) => { const s = fit(c, text, room, style, 0.55); c.fillStyle = colour; c.direction = isRtl(text) ? 'rtl' : 'ltr'; say(c, clip(c, text, room, s), x, y + at, s, 'center'); };
      line(job.heading, h * 0.17, { size: h * 0.1, face: 'rounded', bold: true }, '#111827'); line(token, h * 0.58, { size: h * 0.4, face: 'rounded', bold: true }, '#111827'); if (job.counter) line(job.counter, h * 0.74, { size: h * 0.09, face: 'rounded' }, '#374151');
      if (job.note) { const small: Style = { size: h * 0.062, face: 'rounded' }; c.fillStyle = '#4b5563'; wrap(c, job.note, room, small).slice(0, 2).forEach((text, k) => say(c, clip(c, text, room, small), x, y + h * 0.85 + k * small.size * 1.25, small, 'center')); }
    });
    sheets.push({ width: W, height: H, area: { x: 0, y: 0, w: W, h: H } as Sheet['area'], pageNumber: null, fixed: [{ t: 'image', x: 0, y: 0, w: W, h: H, src: canvas.toDataURL('image/png') }] });
  }
  return sheets;
}
