/** The three stand layouts (colour strips, icon and code rows, one big code) and the QR tile they share. */
import type { encodeQr } from '../qr/encoder';
import type { Theme } from './draw';
import { FONT, STRIP, drawIcon, isDark, roundRect, wrap, type IconImage } from './canvasKit';

export interface Cell { qr: ReturnType<typeof encodeQr>; caption: string; platform: string; icon: IconImage }
export interface Env { ctx: CanvasRenderingContext2D; W: number; u: number; t: Theme; frame: boolean; up: (s: string) => string }

/** A white tile with the QR code in it and, if asked, a thin ring in the theme colour around it. */
export function drawQrTile(ctx: CanvasRenderingContext2D, u: number, t: Theme, qr: Cell['qr'], left: number, top: number, size: number, frame: boolean) {
  if (frame) { ctx.strokeStyle = t.ring; ctx.lineWidth = Math.max(1, 0.8 * u); roundRect(ctx, left - 1.5 * u, top - 1.5 * u, size + 3 * u, size + 3 * u, 2.8 * u); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; roundRect(ctx, left, top, size, size, 2.2 * u); ctx.fill();
  const pad = size * 0.07, mod = Math.max(1, Math.floor((size - pad * 2) / qr.size)), side = mod * qr.size, qx = Math.round(left + (size - side) / 2), qy = Math.round(top + (size - side) / 2);
  ctx.fillStyle = '#000000'; for (let r = 0; r < qr.size; r += 1) for (let c = 0; c < qr.size; c += 1) if (qr.modules[r]![c]) ctx.fillRect(qx + c * mod, qy + r * mod, mod, mod);
}

const lines = (ctx: CanvasRenderingContext2D, text: string, width: number, max: number) => wrap(ctx, text, width).slice(0, max);

/** Two to four coloured strips, each with a label on top, a framed code and a large icon below. */
export function drawColumns(env: Env, cells: Cell[], top: number, bottom: number) {
  const { ctx, W, u, t, up } = env, n = cells.length, cols = n === 4 ? 2 : n, rows = n === 4 ? 2 : 1, m = (cols >= 3 ? 5 : 7) * u, areaW = W - 2 * m, cellW = areaW / cols, gap = 0;
  const maxH = (bottom - top - (rows - 1) * gap) / rows, labelSize = (cols >= 3 ? 3 : 3.5) * u;
  ctx.font = `700 ${labelSize}px ${FONT}`;
  const labels = cells.map((c) => lines(ctx, up(c.caption), cellW - 5 * u, 2)), labelH = Math.max(...labels.map((l) => l.length)) * labelSize * 1.25;
  const glyph = (tile: number) => Math.max(9 * u, Math.min(20 * u, tile * 0.7));
  const content = (tile: number, withIcon: boolean) => 4 * u + labelH + 3 * u + tile + (withIcon ? 3.5 * u + glyph(tile) : 0) + 4 * u;
  let tile = Math.min(cellW - 8 * u, 50 * u), withIcon = true;
  while (tile > 16 * u && content(tile, true) > maxH) tile -= 1 * u;
  if (content(tile, true) > maxH) { withIcon = false; while (tile > 14 * u && content(tile, false) > maxH) tile -= 1 * u; }
  const cellH = Math.min(maxH, content(tile, withIcon) + 8 * u), total = rows * cellH + (rows - 1) * gap, y0 = top + (bottom - top - total) / 2;
  ctx.save(); roundRect(ctx, m, y0, areaW, total, 4 * u); ctx.clip();
  cells.forEach((cell, i) => {
    const x = m + (i % cols) * cellW, y = y0 + Math.floor(i / cols) * (cellH + gap), colours = STRIP[cell.platform] ?? STRIP.other!;
    if (colours.length === 1) ctx.fillStyle = colours[0]!;
    else { const g = ctx.createLinearGradient(x, y, x + cellW * 0.4, y + cellH); colours.forEach((c, k) => g.addColorStop(k / (colours.length - 1), c)); ctx.fillStyle = g; }
    ctx.fillRect(x - 0.5, y - 0.5, cellW + 1, cellH + 1);
  });
  ctx.restore();
  ctx.strokeStyle = t.ring; ctx.lineWidth = Math.max(1, 0.9 * u); roundRect(ctx, m, y0, areaW, total, 4 * u); ctx.stroke();
  cells.forEach((cell, i) => {
    const x = m + (i % cols) * cellW, y = y0 + Math.floor(i / cols) * (cellH + gap), colours = STRIP[cell.platform] ?? STRIP.other!, light = colours.length === 1 && !isDark(colours[0]!);
    const ink = light ? '#111827' : '#ffffff', cx = x + cellW / 2, used = content(tile, withIcon), start = y + (cellH - used) / 2 + 4 * u;
    ctx.fillStyle = ink; ctx.font = `700 ${labelSize}px ${FONT}`; ctx.textAlign = 'center';
    labels[i]!.forEach((l, k) => ctx.fillText(l, cx, start + labelSize * 0.95 + k * labelSize * 1.25));
    const tileTop = start + labelH + 3 * u; drawQrTile(ctx, u, t, cell.qr, cx - tile / 2, tileTop, tile, env.frame);
    if (withIcon) drawIcon(ctx, cell.platform, cell.icon, cx, tileTop + tile + 3.5 * u + glyph(tile) / 2, glyph(tile), light ? t.ring : '#ffffff');
  });
}

/** One row per code: a large icon and its label on the left, the framed code on the right, thin lines between rows. */
export function drawRows(env: Env, cells: Cell[], top: number, bottom: number) {
  const { ctx, W, u, t, up } = env, n = cells.length, m = 9 * u, gap = 4 * u;
  const rowH = Math.min((bottom - top - (n - 1) * gap) / n, 50 * u), total = n * rowH + (n - 1) * gap, y0 = top + (bottom - top - total) / 2;
  const tile = Math.min(rowH - 4 * u, 40 * u, W * 0.42), tileLeft = W - m - tile, leftW = tileLeft - m - 3 * u;
  cells.forEach((cell, i) => {
    const ry = y0 + i * (rowH + gap), cy = ry + rowH / 2, s = Math.min(rowH * 0.62, leftW * 0.5, 24 * u), labelSize = n >= 4 ? 3.2 * u : 3.8 * u;
    ctx.font = `700 ${labelSize}px ${FONT}`; ctx.textAlign = 'left';
    const side = leftW - s - 3 * u, beside = side >= 15 * u, text = lines(ctx, up(cell.caption), beside ? side : leftW, 3), th = text.length * labelSize * 1.25;
    ctx.fillStyle = t.text;
    if (beside) { drawIcon(ctx, cell.platform, cell.icon, m + s / 2, cy, s, t.ring); text.forEach((l, k) => ctx.fillText(l, m + s + 3 * u, cy - th / 2 + labelSize * 0.95 + k * labelSize * 1.25)); }
    else { const block = s + 2 * u + th; drawIcon(ctx, cell.platform, cell.icon, m + leftW / 2, cy - block / 2 + s / 2, s, t.ring); ctx.textAlign = 'center'; text.forEach((l, k) => ctx.fillText(l, m + leftW / 2, cy - block / 2 + s + 2 * u + labelSize * 0.95 + k * labelSize * 1.25)); }
    drawQrTile(ctx, u, t, cell.qr, tileLeft, cy - tile / 2, tile, env.frame);
    if (i < n - 1) { ctx.strokeStyle = t.ring; ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(1, 0.35 * u); ctx.beginPath(); ctx.moveTo(m, ry + rowH + gap / 2); ctx.lineTo(W - m, ry + rowH + gap / 2); ctx.stroke(); ctx.globalAlpha = 1; }
  });
  ctx.textAlign = 'center';
}

/** One large code with a big icon beside it. Any further codes sit below it as small tiles. */
export function drawFeature(env: Env, cells: Cell[], top: number, bottom: number) {
  const { ctx, W, u, t, up } = env, hero = cells[0]!, others = cells.slice(1), m = 9 * u;
  const small = others.length ? Math.min(24 * u, (W - 2 * m - (others.length - 1) * 4 * u) / others.length) : 0, smallBlock = others.length ? small + 9 * u : 0;
  const heroArea = bottom - top - (others.length ? smallBlock + 5 * u : 0);
  const tile = Math.max(18 * u, Math.min(heroArea - 4 * u, 44 * u, (W - 2 * m) * 0.52)), iconCol = Math.min(tile * 0.95, W - 2 * m - tile - 4 * u), iconS = iconCol * 0.82;
  ctx.font = `700 ${4.2 * u}px ${FONT}`; const text = lines(ctx, up(hero.caption), iconCol + 2 * u, 3), th = text.length * 4.2 * u * 1.22;
  const blockW = iconCol + 5 * u + tile, x0 = (W - blockW) / 2, rowTop = top + Math.max(0, (heroArea - tile) / 2);
  const stack = iconS + 3 * u + th, iconTop = rowTop + (tile - stack) / 2;
  drawIcon(ctx, hero.platform, hero.icon, x0 + iconCol / 2, iconTop + iconS / 2, iconS, t.ring);
  ctx.fillStyle = t.text; ctx.textAlign = 'center'; text.forEach((l, k) => ctx.fillText(l, x0 + iconCol / 2, iconTop + iconS + 3 * u + 4.2 * u * 0.95 + k * 4.2 * u * 1.22));
  drawQrTile(ctx, u, t, hero.qr, x0 + iconCol + 5 * u, rowTop, tile, env.frame);
  if (others.length) {
    const rowW = others.length * small + (others.length - 1) * 4 * u, sy = bottom - smallBlock + 2 * u;
    others.forEach((cell, i) => {
      const left = (W - rowW) / 2 + i * (small + 4 * u); drawQrTile(ctx, u, t, cell.qr, left, sy, small, env.frame);
      ctx.fillStyle = t.text; ctx.font = `600 ${2.4 * u}px ${FONT}`; ctx.textAlign = 'center'; lines(ctx, up(cell.caption), small + 3 * u, 2).forEach((l, k) => ctx.fillText(l, left + small / 2, sy + small + 3.6 * u + k * 2.9 * u));
    });
  }
}
