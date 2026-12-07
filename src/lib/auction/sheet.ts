import type { Item, Sheet } from '../paper/geometry';
import { eventDates } from './dates';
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
    items.push({ t: 'text', x: MARGIN, y: 26, size: 10, text: [`Final teams`, state.organisers && clip(state.organisers, 40), eventDates(state).line, today].filter(Boolean).join(' · '), c: SOFT, anchor: 'start' });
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
      items.push({ t: 'text', x: x + 5 + (colW - 8) * 0.75, y: top + 20, size: 6.5, text: left < 0 ? 'Over the limit' : 'Points left', c: SOFT, anchor: 'middle' });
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

/** What the fixture pages need: matches (or knockout rounds), the scores and winners entered, and the table. */
export interface FixtureData {
  robin: Array<Array<[string, string]>>;
  scores: Record<string, [string, string]>;
  bracket: Array<{ name: string; ties: Array<{ a: string; b: string; winner: string }> }>;
  table: Array<{ team: string; played: number; won: number; drawn: number; lost: number; for: number; against: number; points: number }>;
  showResults: boolean;
}

type Entry = { h: number; draw: (items: Item[], x: number, y: number, w: number) => void };

/** Fixtures pages (A4 landscape, three columns): every match with score boxes, then the points table; results are written in when asked for. */
export function fixtureSheets(state: AuctionState, today: string, data: FixtureData): Sheet[] {
  const LINE = 6.6;
  const entries: Entry[] = [];
  const tableEntries: Entry[] = [];
  const head = (text: string): Entry => ({ h: LINE + 1.5, draw: (items, x, y, w) => { items.push({ t: 'text', x, y: y + 4.5, size: 9.5, text, c: ORANGE, bold: true, anchor: 'start' }, { t: 'line', x1: x, y1: y + 6, x2: x + w, y2: y + 6, w: 0.25, c: '#fdba74' }); } });
  const match = (home: string, away: string, pair: [string, string] | undefined): Entry => ({
    h: LINE,
    draw: (items, x, y, w) => {
      const mid = x + w / 2;
      items.push({ t: 'text', x: mid - 8, y: y + 4.3, size: 8.5, text: clip(home, 17), c: INK, bold: true, anchor: 'end' }, { t: 'text', x: mid + 8, y: y + 4.3, size: 8.5, text: clip(away, 17), c: INK, bold: true, anchor: 'start' });
      box(items, mid - 6.5, y + 0.4, 5.5, 5.4, '#475569'); box(items, mid + 1, y + 0.4, 5.5, 5.4, '#475569');
      items.push({ t: 'text', x: mid, y: y + 4.2, size: 8, text: '-', c: SOFT, anchor: 'middle' });
      if (pair && pair[0] !== '' && pair[1] !== '') items.push({ t: 'text', x: mid - 3.75, y: y + 4.3, size: 8.5, text: pair[0], c: GREEN, bold: true, anchor: 'middle' }, { t: 'text', x: mid + 3.75, y: y + 4.3, size: 8.5, text: pair[1], c: GREEN, bold: true, anchor: 'middle' });
    },
  });
  if (data.bracket.length) {
    data.bracket.forEach((round) => {
      entries.push(head(round.name));
      round.ties.forEach((tie) => entries.push({
        h: LINE + 1.5,
        draw: (items, x, y, w) => {
          items.push({ t: 'text', x, y: y + 4.3, size: 8.5, text: `${clip(tie.a || 'Bye', 15)}  vs  ${clip(tie.b || 'Bye', 15)}`, c: INK, bold: true, anchor: 'start' });
          const won = data.showResults && tie.winner;
          items.push({ t: 'text', x: x + w, y: y + 4.3, size: 8.5, text: won ? `Winner: ${clip(tie.winner, 14)}` : 'Winner: ________', c: won ? GREEN : SOFT, bold: !!won, anchor: 'end' });
        },
      }));
    });
  } else {
    data.robin.forEach((round, r) => {
      entries.push(head(`Round ${r + 1}`));
      round.forEach(([home, away], i) => entries.push(match(home, away, data.showResults ? data.scores[`${r}-${i}`] : undefined)));
    });
    tableEntries.push(head('Points table'));
    tableEntries.push({ h: LINE, draw: (items, x, y) => { ['P', 'W', 'D', 'L', 'Pts'].forEach((label, i) => items.push({ t: 'text', x: x + 62 + i * 15 + 6, y: y + 4.3, size: 7.5, text: label, c: SOFT, bold: true, anchor: 'middle' })); } });
    data.table.forEach((row) => tableEntries.push({
      h: LINE + 0.8,
      draw: (items, x, y) => {
        items.push({ t: 'text', x, y: y + 4.6, size: 9, text: clip(row.team, 24), c: INK, bold: true, anchor: 'start' });
        [row.played, row.won, row.drawn, row.lost, row.points].forEach((value, i) => {
          const left = x + 62 + i * 15;
          if (data.showResults && row.played > 0) items.push({ t: 'text', x: left + 6, y: y + 4.6, size: 9, text: String(value), c: INK, bold: i === 4, anchor: 'middle' });
          else box(items, left, y + 0.3, 12, 6, '#94a3b8', 0.2);
        });
        items.push({ t: 'line', x1: x, y1: y + LINE + 0.4, x2: x + 137, y2: y + LINE + 0.4, w: 0.15, c: '#cbd5e1' });
      },
    }));
  }
  const colW = (W - MARGIN * 2 - GAP * (PER_PAGE - 1)) / PER_PAGE;
  const start = 34;
  const hardLimit = H - 12;
  const total = entries.reduce((sum, entry) => sum + entry.h, 0);
  const pagesNeeded = Math.max(1, Math.ceil(total / (PER_PAGE * (hardLimit - start))));
  const limit = Math.min(hardLimit, start + total / (pagesNeeded * PER_PAGE) + LINE * 2);
  const pages: Item[][] = [[]];
  let column = 0;
  let y = start;
  let lowest = start;
  for (const entry of entries) {
    if (y + entry.h > limit) { column += 1; y = start; if (column >= PER_PAGE) { column = 0; pages.push([]); lowest = start; } }
    entry.draw(pages[pages.length - 1]!, MARGIN + column * (colW + GAP), y, colW);
    y += entry.h;
    lowest = Math.max(lowest, y);
  }
  // The points table goes below all the rounds, across the page, or on a new page when there is no room left.
  if (tableEntries.length) {
    const height = tableEntries.reduce((sum, entry) => sum + entry.h, 0);
    let top = lowest + 8;
    if (top + height > hardLimit) { pages.push([]); top = start; }
    for (const entry of tableEntries) { entry.draw(pages[pages.length - 1]!, MARGIN, top, 137); top += entry.h; }
  }
  return pages.map((items, page) => {
    const top: Item[] = [
      { t: 'text', x: MARGIN, y: 18, size: 20, text: clip(state.title || 'Auction', 60), c: INK, bold: true, anchor: 'start' },
      { t: 'text', x: MARGIN, y: 26, size: 10, text: ['Fixtures', eventDates(state).play ? `Matches ${eventDates(state).play}` : '', state.organisers && clip(state.organisers, 40), today].filter(Boolean).join(' · '), c: SOFT, anchor: 'start' },
      { t: 'line', x1: MARGIN, y1: 29, x2: W - MARGIN, y2: 29, w: 0.4, c: '#cbd5e1' },
    ];
    if (pages.length > 1) top.push({ t: 'text', x: W - MARGIN, y: 26, size: 9, text: `Page ${page + 1} of ${pages.length}`, c: SOFT, anchor: 'end' });
    return { width: W, height: H, area: { x: MARGIN, y: MARGIN, w: W - MARGIN * 2, h: H - MARGIN * 2 }, fixed: [...top, ...items], pageNumber: null } as Sheet;
  });
}
