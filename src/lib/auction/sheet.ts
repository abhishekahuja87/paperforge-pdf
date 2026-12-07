import type { Item, Sheet } from '../paper/geometry';
import { boughtBy, purseLeft, retainedNames, spentBy, type AuctionState } from './engine';

/** The final teams as printable pages (A4 landscape, three teams across), used for the PDF and the picture. */
const W = 297;
const H = 210;
const MARGIN = 10;
const GAP = 5;
const PER_PAGE = 3;
const INK = '#1e293b';
const SOFT = '#64748b';
const GREEN = '#047857';
const ORANGE = '#c2410c';
const money = (value: number) => value.toLocaleString('en-IN');
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text);
const box = (items: Item[], x: number, y: number, w: number, h: number, c: string, width = 0.3) => {
  items.push({ t: 'line', x1: x, y1: y, x2: x + w, y2: y, w: width, c }, { t: 'line', x1: x + w, y1: y, x2: x + w, y2: y + h, w: width, c },
    { t: 'line', x1: x + w, y1: y + h, x2: x, y2: y + h, w: width, c }, { t: 'line', x1: x, y1: y + h, x2: x, y2: y, w: width, c });
};

export function finalSheets(state: AuctionState, today: string): Sheet[] {
  const pages: Sheet[] = [];
  const count = Math.max(1, Math.ceil(state.teams.length / PER_PAGE));
  const colW = (W - MARGIN * 2 - GAP * (PER_PAGE - 1)) / PER_PAGE;
  const longest = Math.max(1, ...state.teams.map((team) => retainedNames(team).length + boughtBy(state, team.id).length));
  const top = 34;
  const maxH = H - top - MARGIN - 4;
  const line = Math.min(7.5, (maxH - 34) / longest);
  const cardH = Math.min(maxH, 38 + Math.max(longest, 8) * line);
  const nameSize = Math.max(7, Math.min(11, line * 1.45));
  for (let page = 0; page < count; page += 1) {
    const items: Item[] = [];
    items.push({ t: 'text', x: MARGIN, y: 18, size: 20, text: clip(state.title || 'Auction', 60), c: INK, bold: true, anchor: 'start' });
    items.push({ t: 'text', x: MARGIN, y: 26, size: 10, text: `Final teams${state.organisers ? ` · ${clip(state.organisers, 50)}` : ''} · ${today}`, c: SOFT, anchor: 'start' });
    if (count > 1) items.push({ t: 'text', x: W - MARGIN, y: 26, size: 9, text: `Page ${page + 1} of ${count}`, c: SOFT, anchor: 'end' });
    items.push({ t: 'line', x1: MARGIN, y1: 29, x2: W - MARGIN, y2: 29, w: 0.4, c: '#cbd5e1' });
    state.teams.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE).forEach((team, index) => {
      const x = MARGIN + index * (colW + GAP);
      const bought = boughtBy(state, team.id);
      const kept = retainedNames(team);
      const left = purseLeft(state, team.id);
      box(items, x, top, colW, cardH, '#94a3b8');
      items.push({ t: 'text', x: x + 3, y: top + 8, size: 14, text: clip(team.name, 22), c: INK, bold: true, anchor: 'start' });
      items.push({ t: 'text', x: x + colW - 3, y: top + 8, size: 9, text: `${kept.length + bought.length} ${kept.length + bought.length === 1 ? 'player' : 'players'}`, c: SOFT, anchor: 'end' });
      if (team.manager) items.push({ t: 'text', x: x + 3, y: top + 13.5, size: 9, text: clip(team.manager, 30), c: SOFT, anchor: 'start' });
      items.push({ t: 'rect', x: x + 3, y: top + 16, w: (colW - 8) / 2, h: 11, c: '#f1f5f9' });
      items.push({ t: 'rect', x: x + 5 + (colW - 8) / 2, y: top + 16, w: (colW - 8) / 2, h: 11, c: left < 0 ? '#fee2e2' : '#ffedd5' });
      items.push({ t: 'text', x: x + 3 + (colW - 8) / 4, y: top + 20, size: 6.5, text: 'Spent', c: SOFT, anchor: 'middle' });
      items.push({ t: 'text', x: x + 3 + (colW - 8) / 4, y: top + 25.5, size: 11, text: money(spentBy(state, team.id)), c: INK, bold: true, anchor: 'middle' });
      items.push({ t: 'text', x: x + 5 + (colW - 8) * 0.75, y: top + 20, size: 6.5, text: left < 0 ? 'Over the purse' : 'Purse left', c: SOFT, anchor: 'middle' });
      items.push({ t: 'text', x: x + 5 + (colW - 8) * 0.75, y: top + 25.5, size: 11, text: money(left), c: left < 0 ? '#b91c1c' : ORANGE, bold: true, anchor: 'middle' });
      const rows = [...kept.map((name) => ({ name, set: '', price: null as number | null })), ...bought.map((player) => ({ name: player.name, set: player.set, price: player.price as number | null }))];
      rows.forEach((row, at) => {
        const y = top + 33 + at * line;
        if (y > top + cardH - 2) return;
        items.push({ t: 'line', x1: x + 3, y1: y + line * 0.35, x2: x + colW - 3, y2: y + line * 0.35, w: 0.15, c: '#e2e8f0' });
        items.push({ t: 'text', x: x + 3, y, size: nameSize, text: clip(row.name, 24), c: INK, bold: true, anchor: 'start' });
        items.push({ t: 'text', x: x + colW - 3, y, size: nameSize, text: row.price === null ? 'RET' : money(row.price), c: GREEN, bold: true, anchor: 'end' });
      });
    });
    pages.push({ width: W, height: H, area: { x: MARGIN, y: MARGIN, w: W - MARGIN * 2, h: H - MARGIN * 2 }, fixed: items, pageNumber: null });
  }
  return pages;
}

/** Draws the pages one under another on a canvas (for the picture download). Pictures and special typefaces are not needed here. */
export function sheetsToCanvas(sheets: Sheet[], pxPerMm = 6): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const gap = 4;
  canvas.width = Math.round(Math.max(...sheets.map((sheet) => sheet.width)) * pxPerMm);
  canvas.height = Math.round(sheets.reduce((sum, sheet) => sum + sheet.height + gap, -gap) * pxPerMm);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let offset = 0;
  for (const sheet of sheets) {
    const X = (value: number) => value * pxPerMm;
    const Y = (value: number) => (offset + value) * pxPerMm;
    for (const item of sheet.fixed) {
      if (item.t === 'rect') { ctx.fillStyle = item.c; ctx.fillRect(X(item.x), Y(item.y), item.w * pxPerMm, item.h * pxPerMm); }
      else if (item.t === 'line') { ctx.strokeStyle = item.c; ctx.lineWidth = item.w * pxPerMm; ctx.beginPath(); ctx.moveTo(X(item.x1), Y(item.y1)); ctx.lineTo(X(item.x2), Y(item.y2)); ctx.stroke(); }
      else if (item.t === 'dot') { ctx.fillStyle = item.c; ctx.beginPath(); ctx.arc(X(item.x), Y(item.y), item.r * pxPerMm, 0, Math.PI * 2); ctx.fill(); }
      else if (item.t === 'ring') { ctx.strokeStyle = item.c; ctx.lineWidth = item.w * pxPerMm; ctx.beginPath(); ctx.arc(X(item.x), Y(item.y), item.r * pxPerMm, 0, Math.PI * 2); ctx.stroke(); }
      else if (item.t === 'text') {
        ctx.fillStyle = item.c;
        ctx.font = `${item.bold ? 'bold ' : ''}${(item.size * 25.4) / 72 * pxPerMm}px Helvetica, Arial, sans-serif`;
        ctx.textAlign = item.anchor === 'end' ? 'right' : item.anchor === 'middle' ? 'center' : 'left';
        ctx.fillText(item.text, X(item.x), Y(item.y));
      }
    }
    offset += sheet.height + gap;
  }
  return canvas;
}
