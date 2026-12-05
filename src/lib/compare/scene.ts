/**
 * Draws the product comparison video. `makeCompareRenderer` returns a function that paints any moment, so the preview and the saved video use the
 * same drawing. Layout: the title and product names across the top, a card with the photo for each product, a strip under each photo for the value,
 * the name of the thing being compared in a pill between them, and an optional note at the bottom. At the end: a table of everything, then the score.
 */
import { rowUsed, scoreOf, timelineOf, winnersOf, type CompareModel, type CompareRow, type ThemeId } from './model';
import type { Pic } from '../beforeafter/scene';

export interface CompareWords { summary: string; score: string; rowsWon: string; winner: string; tie: string }
export interface CompareRenderer { duration: number; paint: (ctx: CanvasRenderingContext2D, seconds: number) => void }
export type { Pic };

interface Look { bg: string; card: string; strip: string; text: string; muted: string; pill: string; pillText: string; win: string; winText: string }
export const LOOKS: Record<ThemeId, Look> = {
  light: { bg: '#f1f5f9', card: '#ffffff', strip: '#e2e8f0', text: '#0f172a', muted: '#475569', pill: '#0f172a', pillText: '#ffffff', win: '#15803d', winText: '#ffffff' },
  dark: { bg: '#0b1220', card: '#1e293b', strip: '#0f172a', text: '#f1f5f9', muted: '#cbd5e1', pill: '#f97316', pillText: '#111827', win: '#16a34a', winText: '#ffffff' },
  orange: { bg: '#fff1e0', card: '#ffffff', strip: '#fed7aa', text: '#431407', muted: '#7c2d12', pill: '#ea580c', pillText: '#ffffff', win: '#15803d', winText: '#ffffff' },
  ocean: { bg: '#075985', card: '#f0f9ff', strip: '#bae6fd', text: '#0c4a6e', muted: '#155e75', pill: '#0c4a6e', pillText: '#ffffff', win: '#15803d', winText: '#ffffff' },
};
/** One colour for each product, so a name and its column are easy to match. */
export const PRODUCT_COLOURS = ['#2563eb', '#ea580c', '#16a34a', '#9333ea'];

export const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2);
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const FONT = (size: number) => `700 ${Math.round(size)}px Poppins, system-ui, sans-serif`;

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

/** Splits a text into lines no wider than maxWidth. A single long word is cut where it has to be. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []; let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const tryLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(tryLine).width <= maxWidth) { line = tryLine; continue; }
    if (line) lines.push(line);
    line = word;
    while (ctx.measureText(line).width > maxWidth && line.length > 1) {
      let cut = line.length - 1; while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut -= 1;
      lines.push(line.slice(0, cut)); line = line.slice(cut);
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The biggest text size (between min and max) at which the text fits in the box, on at most maxLines lines. */
export function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number, maxSize: number, minSize: number): { lines: string[]; size: number } {
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = FONT(size);
    const lines = wrap(ctx, text, maxWidth);
    const wordsFit = text.split(/\s+/).every((word) => ctx.measureText(word).width <= maxWidth);
    if (lines.length <= maxLines && wordsFit) return { lines, size };
  }
  ctx.font = FONT(minSize);
  const lines = wrap(ctx, text, maxWidth).slice(0, maxLines);
  const last = lines.length - 1;
  if (last >= 0) { while (lines[last]!.length > 1 && ctx.measureText(`${lines[last]}…`).width > maxWidth) lines[last] = lines[last]!.slice(0, -1); lines[last] += '…'; }
  return { lines, size: minSize };
}

export function drawLines(ctx: CanvasRenderingContext2D, lines: string[], size: number, cx: number, cy: number, colour: string, align: CanvasTextAlign = 'center'): void {
  ctx.font = FONT(size); ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'middle';
  const lineH = size * 1.18; const top = cy - (lines.length * lineH) / 2 + lineH / 2;
  lines.forEach((line, i) => ctx.fillText(line, cx, top + i * lineH));
}

function tick(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, colour: string): void {
  ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = Math.max(3, size * 0.16); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(cx - size * 0.5, cy); ctx.lineTo(cx - size * 0.12, cy + size * 0.38); ctx.lineTo(cx + size * 0.55, cy - size * 0.4); ctx.stroke(); ctx.restore();
}

function drawContain(ctx: CanvasRenderingContext2D, pic: Pic, x: number, y: number, w: number, h: number): void {
  const scale = Math.min(w / pic.width, h / pic.height);
  const dw = pic.width * scale, dh = pic.height * scale;
  ctx.drawImage(pic.source, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

export function makeCompareRenderer(model: CompareModel, pics: (Pic | null)[], width: number, height: number, words: CompareWords): CompareRenderer {
  const n = model.names.length;
  const look = LOOKS[model.options.theme];
  const used = model.rows.filter((row) => rowUsed(row, n));
  const winners = used.map((row) => winnersOf(row, n));
  const score = scoreOf(used, n);
  const hasWinners = winners.some((list) => list.length > 0);
  const timeline = timelineOf(used, model.options, hasWinners);
  const showTable = model.options.summary && used.length >= 2;
  const showScore = model.options.score && hasWinners;
  const hasAfter = showTable || showScore;

  const unit = Math.min(width, height), pad = unit * 0.045, gap = unit * 0.022;
  const title = model.options.title.trim();
  const titleH = title ? unit * 0.085 : 0, namesH = unit * 0.075, stripH = unit * 0.15;
  const hasNotes = used.some((row) => row.note.trim() !== '');
  const noteH = hasNotes ? unit * 0.16 : 0;
  const cw = (width - pad * 2 - gap * (n - 1)) / n;
  const room = height - pad * 2 - (titleH ? titleH + gap : 0) - namesH - gap - (noteH ? noteH + gap : 0);
  const inner = cw * 0.06;
  const wanted = Math.max(0, ...pics.slice(0, n).map((pic) => (pic ? (cw - inner * 2) * (pic.height / pic.width) : 0))) + inner * 2;
  const photoH = Math.max(cw * 0.55, Math.min(room - stripH, wanted || cw * 1.1));
  const cardH = photoH + stripH;
  const blockH = (titleH ? titleH + gap : 0) + namesH + gap + cardH + (noteH ? gap + noteH : 0);
  const y0 = pad + Math.max(0, (height - pad * 2 - blockH) / 2) * 0.7;
  const titleY = y0, namesY = y0 + (titleH ? titleH + gap : 0), cardY = namesY + namesH + gap, stripY = cardY + photoH, noteY = cardY + cardH + gap;
  const colX = (i: number) => pad + i * (cw + gap);

  const paintCards = (ctx: CanvasRenderingContext2D, t: number) => {
    const intro = (i: number) => ease(clamp((t - 0.1 - i * 0.12) / 0.45));
    if (title) {
      const a = ease(clamp(t / 0.5)); ctx.save(); ctx.globalAlpha = a;
      const fitted = fit(ctx, title, width - pad * 2 - unit * 0.1, 1, unit * 0.05, unit * 0.03);
      ctx.font = FONT(fitted.size); const w = Math.min(width - pad * 2, ctx.measureText(fitted.lines[0] ?? '').width + unit * 0.1);
      roundRect(ctx, width / 2 - w / 2, titleY, w, titleH, titleH / 2); ctx.fillStyle = look.pill; ctx.fill();
      drawLines(ctx, fitted.lines, fitted.size, width / 2, titleY + titleH / 2 + fitted.size * 0.04, look.pillText); ctx.restore();
    }
    for (let i = 0; i < n; i += 1) {
      const a = intro(i), x = colX(i), lift = (1 - a) * unit * 0.04;
      ctx.save(); ctx.globalAlpha = a;
      // The name.
      roundRect(ctx, x, namesY - lift, cw, namesH, namesH * 0.3); ctx.fillStyle = (model.colours?.[i] || PRODUCT_COLOURS[i]!); ctx.fill();
      const name = fit(ctx, model.names[i]?.trim() || `Product ${i + 1}`, cw - unit * 0.03, 2, unit * 0.04, unit * 0.022);
      drawLines(ctx, name.lines, name.size, x + cw / 2, namesY - lift + namesH / 2, '#ffffff');
      // The card, with the photo above and the strip for the value under it.
      ctx.save(); ctx.translate(0, -lift);
      roundRect(ctx, x, cardY, cw, cardH, unit * 0.02); ctx.fillStyle = look.card; ctx.fill();
      ctx.save(); roundRect(ctx, x, cardY, cw, cardH, unit * 0.02); ctx.clip(); ctx.fillStyle = look.strip; ctx.fillRect(x, stripY, cw, stripH); ctx.restore();
      const pic = pics[i];
      if (pic) drawContain(ctx, pic, x + inner, cardY + inner, cw - inner * 2, photoH - inner * 2);
      else { ctx.fillStyle = look.muted; ctx.globalAlpha = a * 0.25; drawLines(ctx, [(model.names[i]?.trim()[0] ?? '?').toUpperCase()], Math.min(cw, photoH) * 0.4, x + cw / 2, cardY + photoH / 2, look.muted); ctx.globalAlpha = a; }
      ctx.restore(); ctx.restore();
    }
  };

  const paintRow = (ctx: CanvasRenderingContext2D, part: { index: number; start: number; end: number }, t: number, fadeOut: boolean) => {
    const row: CompareRow = used[part.index]!; const p = t - part.start;
    const a = ease(clamp(p / 0.35)) * (fadeOut ? 1 - ease(clamp((t - (part.end - 0.25)) / 0.25)) : 1);
    if (a <= 0.01) return;
    const win = model.options.highlight ? winners[part.index]! : [];
    const hl = win.length ? ease(clamp((p - 0.75) / 0.3)) : 0;
    for (let i = 0; i < n; i += 1) {
      const x = colX(i), isWin = win.includes(i);
      const va = a * ease(clamp((p - 0.06 * i) / 0.3));
      const rise = (1 - va) * unit * 0.02;
      ctx.save(); ctx.globalAlpha = va;
      if (isWin && hl > 0) {
        ctx.save(); ctx.globalAlpha = va * hl; ctx.save(); roundRect(ctx, x, cardY, cw, cardH, unit * 0.02); ctx.clip(); ctx.fillStyle = look.win; ctx.fillRect(x, stripY, cw, stripH); ctx.restore();
        roundRect(ctx, x, cardY, cw, cardH, unit * 0.02); ctx.strokeStyle = look.win; ctx.lineWidth = unit * 0.008; ctx.stroke(); ctx.restore();
      }
      const value = row.values[i]?.trim() || '–';
      const room = cw - unit * 0.04 - (isWin && hl > 0 ? unit * 0.04 : 0);
      const fitted = fit(ctx, value, room, 2, unit * 0.052, unit * 0.026);
      const dim = win.length && !isWin ? 1 - 0.4 * hl : 1;
      ctx.globalAlpha = va * dim;
      drawLines(ctx, fitted.lines, fitted.size, x + cw / 2 + (isWin && hl > 0 ? unit * 0.02 : 0), stripY + stripH / 2 + rise + unit * 0.012, isWin && hl > 0.5 ? look.winText : look.text);
      if (isWin && hl > 0) { ctx.globalAlpha = va * hl; tick(ctx, x + unit * 0.045, stripY + stripH / 2 + unit * 0.012, unit * 0.03, look.winText); }
      ctx.restore();
    }
    // The name of the thing being compared, between the products.
    const labelSize = unit * 0.038;
    const label = fit(ctx, row.label.trim() || ' ', width - pad * 2 - unit * 0.12, 1, labelSize, unit * 0.026);
    ctx.font = FONT(label.size); const lw = Math.min(width - pad * 2, ctx.measureText(label.lines[0] ?? '').width + unit * 0.09), lh = unit * 0.07;
    const s = 0.85 + 0.15 * ease(clamp(p / 0.3));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(width / 2, stripY); ctx.scale(s, s);
    roundRect(ctx, -lw / 2, -lh / 2, lw, lh, lh / 2); ctx.fillStyle = look.pill; ctx.fill();
    ctx.lineWidth = unit * 0.006; ctx.strokeStyle = look.card; ctx.stroke();
    drawLines(ctx, label.lines, label.size, 0, unit * 0.003, look.pillText); ctx.restore();
    // The note.
    const note = row.note.trim();
    if (note && noteH) {
      const na = a * ease(clamp((p - 0.9) / 0.35)); ctx.save(); ctx.globalAlpha = na;
      roundRect(ctx, pad, noteY, width - pad * 2, noteH, unit * 0.02); ctx.fillStyle = look.card; ctx.fill();
      roundRect(ctx, pad, noteY + noteH * 0.18, unit * 0.012, noteH * 0.64, unit * 0.006); ctx.fillStyle = look.pill; ctx.fill();
      const fitted = fit(ctx, note, width - pad * 2 - unit * 0.07, 3, unit * 0.036, unit * 0.022);
      drawLines(ctx, fitted.lines, fitted.size, pad + unit * 0.04, noteY + noteH / 2, look.text, 'left'); ctx.restore();
    }
  };

  const paintRecap = (ctx: CanvasRenderingContext2D, t: number) => {
    const a = ease(clamp((t - timeline.recapStart) / 0.4)); if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = look.bg; ctx.fillRect(0, 0, width, height); ctx.restore();
    const heading = title || words.summary;
    const headY = pad + unit * 0.045; const headFit = fit(ctx, heading, width - pad * 2, 1, unit * 0.05, unit * 0.03);
    ctx.save(); ctx.globalAlpha = a; drawLines(ctx, headFit.lines, headFit.size, width / 2, headY, look.text); ctx.restore();
    const scoreH = showScore ? unit * 0.27 : 0;
    const top = headY + unit * 0.06, headerH = unit * 0.075;
    const lw = (width - pad * 2) * (n >= 3 ? 0.24 : 0.3), vw = (width - pad * 2 - lw) / n;
    ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < n; i += 1) {
      const x = pad + lw + i * vw; roundRect(ctx, x + 4, top, vw - 8, headerH, headerH * 0.3); ctx.fillStyle = (model.colours?.[i] || PRODUCT_COLOURS[i]!); ctx.fill();
      const name = fit(ctx, model.names[i]?.trim() || `Product ${i + 1}`, vw - unit * 0.03, 2, unit * 0.034, unit * 0.02);
      drawLines(ctx, name.lines, name.size, x + vw / 2, top + headerH / 2, '#ffffff');
    }
    ctx.restore();
    if (showTable) {
      const area = height - pad - top - headerH - gap - scoreH - (showScore ? gap : 0);
      const rh = Math.min(unit * 0.12, area / used.length);
      used.forEach((row, k) => {
        const ra = a * ease(clamp((t - (timeline.recapStart + 0.4 + 0.35 * k)) / 0.3)); if (ra <= 0.01) return;
        const y = top + headerH + gap + k * rh; ctx.save(); ctx.globalAlpha = ra;
        if (k % 2 === 0) { roundRect(ctx, pad, y, width - pad * 2, rh - 3, rh * 0.2); ctx.fillStyle = look.strip; ctx.globalAlpha = ra * 0.55; ctx.fill(); ctx.globalAlpha = ra; }
        const lab = fit(ctx, row.label.trim(), lw - unit * 0.03, 2, Math.min(unit * 0.034, rh * 0.42), unit * 0.02);
        drawLines(ctx, lab.lines, lab.size, pad + unit * 0.015, y + rh / 2, look.muted, 'left');
        for (let i = 0; i < n; i += 1) {
          const x = pad + lw + i * vw, isWin = winners[k]!.includes(i) && model.options.highlight;
          if (isWin) { roundRect(ctx, x + 6, y + 3, vw - 12, rh - 9, rh * 0.22); ctx.fillStyle = look.win; ctx.fill(); }
          const val = fit(ctx, row.values[i]?.trim() || '–', vw - unit * 0.035, 2, Math.min(unit * 0.036, rh * 0.42), unit * 0.02);
          drawLines(ctx, val.lines, val.size, x + vw / 2, y + rh / 2 - 1, isWin ? look.winText : look.text);
        }
        ctx.restore();
      });
    }
    if (showScore) {
      const sa = a * ease(clamp((t - timeline.scoreStart) / 0.4));
      if (sa > 0.01) {
        const top2 = showTable ? height - pad - scoreH : (height - scoreH) / 2;
        const best = Math.max(...score); const leaders = score.map((s, i) => (s === best ? i : -1)).filter((i) => i >= 0);
        ctx.save(); ctx.globalAlpha = sa;
        drawLines(ctx, [words.score], unit * 0.034, width / 2, top2 + unit * 0.02, look.muted);
        for (let i = 0; i < n; i += 1) {
          const cx = pad + lw + i * vw + vw / 2, r = Math.min(vw * 0.32, unit * 0.075), cy = top2 + unit * 0.12;
          const isLead = leaders.length === 1 && leaders[0] === i;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = isLead ? look.win : (model.colours?.[i] || PRODUCT_COLOURS[i]!); ctx.fill();
          drawLines(ctx, [String(score[i])], r * 1.1, cx, cy + r * 0.04, '#ffffff');
        }
        drawLines(ctx, [words.rowsWon], unit * 0.026, pad + lw / 2, top2 + unit * 0.12, look.muted);
        const verdict = leaders.length === 1 ? `${words.winner}: ${model.names[leaders[0]!]?.trim() || `Product ${leaders[0]! + 1}`}` : words.tie;
        const v = fit(ctx, verdict, width - pad * 2, 1, unit * 0.044, unit * 0.026);
        drawLines(ctx, v.lines, v.size, width / 2, top2 + unit * 0.235, leaders.length === 1 ? look.win : look.text);
        ctx.restore();
      }
    }
  };

  return {
    duration: timeline.duration,
    paint: (ctx, t) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
      ctx.fillStyle = look.bg; ctx.fillRect(0, 0, width, height);
      paintCards(ctx, t);
      const lastRow = timeline.rows[timeline.rows.length - 1];
      timeline.rows.forEach((part) => { if (t >= part.start && t < part.end + (part === lastRow && !hasAfter ? 99 : 0)) paintRow(ctx, part, t, !(part === lastRow && !hasAfter)); });
      if (hasAfter && t >= timeline.recapStart) paintRecap(ctx, t);
    },
  };
}

/** Two small drawn phones, so the tool can be tried without photos. */
export function samplePhones(): Pic[] {
  const make = (body: string, screen: string, camera: number): Pic => {
    const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 1000;
    const ctx = canvas.getContext('2d')!; ctx.clearRect(0, 0, 600, 1000);
    ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(110, 40, 380, 920, 54); ctx.fill();
    ctx.fillStyle = screen; ctx.beginPath(); ctx.roundRect(130, 70, 340, 860, 38); ctx.fill();
    ctx.fillStyle = body; for (let i = 0; i < camera; i += 1) { ctx.beginPath(); ctx.arc(300 + (i - (camera - 1) / 2) * 44, 100, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.roundRect(160, 200, 280, 120, 18); ctx.fill(); ctx.beginPath(); ctx.roundRect(160, 350, 280, 80, 18); ctx.fill(); ctx.beginPath(); ctx.roundRect(160, 460, 130, 80, 18); ctx.fill(); ctx.beginPath(); ctx.roundRect(310, 460, 130, 80, 18); ctx.fill();
    return { source: canvas, width: 600, height: 1000 };
  };
  return [make('#1f2937', '#2563eb', 1), make('#9a3412', '#f97316', 3)];
}
