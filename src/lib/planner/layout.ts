import type { Item, Sheet } from '../paper/geometry';
import { PAGE_SIZES, WEIGHTS } from '../paper/types';
import { inkOf, resolveTheme, restyle } from '../paper/style';
import { addDays, daysInMonth, firstWeekday, longDate, monthName, parseIso, shortDate, startOfWeek, weekdayName } from './dates';
import { MAX_COUNT, designOf, type PlannerSettings } from './types';

const TEXT = '#444444';
const r3 = (value: number) => Math.round(value * 1000) / 1000;

interface Ctx { s: PlannerSettings; x: number; y: number; w: number; h: number; color: string; weight: number; items: Item[] }

const line = (c: Ctx, x1: number, y1: number, x2: number, y2: number, w = c.weight, color = c.color, dash?: [number, number]) =>
  c.items.push({ t: 'line', x1: r3(x1), y1: r3(y1), x2: r3(x2), y2: r3(y2), w, c: color, dash });
const text = (c: Ctx, x: number, y: number, size: number, value: string, bold = false, anchor: 'start' | 'middle' | 'end' = 'start', color = TEXT) =>
  c.items.push({ t: 'text', x: r3(x), y: r3(y), size, text: value, c: color, bold, anchor });
const ring = (c: Ctx, x: number, y: number, r: number) => c.items.push({ t: 'ring', x: r3(x), y: r3(y), r: r3(r), w: c.weight, c: c.color });

function heading(c: Ctx, value: string): number {
  text(c, c.x, c.y + 8, 22, value, true);
  if (c.s.title.trim()) text(c, c.x + c.w, c.y + 8, 10, c.s.title.trim(), false, 'end');
  return 14;
}

/** Lines to write on, from a start y to an end y. */
function ruled(c: Ctx, x1: number, x2: number, y1: number, y2: number, step: number) {
  for (let y = y1 + step; y <= y2 + 1e-6; y += step) line(c, x1, y, x2, y, c.weight * 0.8);
}

const theme = (c: Ctx) => resolveTheme(c.s).theme;
const rect = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => c.items.push({ t: 'rect', x: r3(x), y: r3(y), w: r3(w), h: r3(h), c: color });
const GREY = '#8a8a8a';
const NOTES_H = 30;

/** A "Notes" title with lines under it, from y down to the bottom of the box. */
function notesBlock(c: Ctx, x: number, w: number, y: number, bottom: number, step = 7): void {
  text(c, x, y + 4, 9, 'Notes', true);
  ruled(c, x, x + w, y + 5, bottom, step);
}

interface Box { x: number; y: number; w: number; h: number }
type Look = 'classic' | 'modern' | 'minimal';

/** The heading of a monthly page for a design. Returns the height it uses, from the top of the page. */
function monthHeading(c: Ctx, look: Look, year: number, month: number): number {
  const { s } = c;
  const name = monthName(year, month, s.locale);
  if (look === 'modern') {
    text(c, c.x, c.y + 12, 30, name, true, 'start', theme(c).accent);
    text(c, c.x + c.w, c.y + 12, 30, String(year), false, 'end', GREY);
    if (s.title.trim()) text(c, c.x + c.w, c.y + 19, 9, s.title.trim(), false, 'end');
    return 20;
  }
  if (look === 'minimal') {
    text(c, c.x, c.y + 13, 32, name, false, 'start', '#222222');
    text(c, c.x + name.length * 6.1 + 4, c.y + 13, 14, String(year), false, 'start', GREY);
    if (s.title.trim()) text(c, c.x + c.w, c.y + 13, 9, s.title.trim(), false, 'end');
    return 22;
  }
  return heading(c, `${name} ${year}`);
}

/** The weekday names and the day boxes of one month inside a box. */
function monthGrid(c: Ctx, year: number, month: number, b: Box, look: Look): void {
  const { s } = c;
  const th = theme(c);
  const offset = (firstWeekday(year, month) - s.weekStart + 7) % 7;
  const days = daysInMonth(year, month);
  const rows = Math.ceil((offset + days) / 7);
  const headH = look === 'minimal' ? 6 : 7;
  const cellW = b.w / 7;
  const cellH = (b.h - headH) / rows;
  const gridTop = b.y + headH;
  const weekend = (d: number) => { const day = (s.weekStart + d) % 7; return day === 0 || day === 6; };
  const dayName = (d: number) => weekdayName((s.weekStart + d) % 7, s.locale, cellW >= 26 ? 'long' : 'short');
  const gridBottom = gridTop + rows * cellH;

  if (look === 'modern') {
    for (let d = 0; d < 7; d += 1) if (weekend(d)) rect(c, b.x + d * cellW, gridTop, cellW, rows * cellH, th.tint);
    rect(c, b.x, b.y, b.w, headH, th.accent);
    for (let d = 0; d < 7; d += 1) text(c, b.x + d * cellW + cellW / 2, b.y + 5, 8.5, dayName(d), true, 'middle', '#ffffff');
    for (let r = 1; r <= rows; r += 1) line(c, b.x, gridTop + r * cellH, b.x + b.w, gridTop + r * cellH, c.weight * 0.6);
    for (let d = 1; d < 7; d += 1) line(c, b.x + d * cellW, gridTop, b.x + d * cellW, gridBottom, c.weight * 0.6);
    for (let day = 1; day <= days; day += 1) {
      const index = offset + day - 1;
      text(c, b.x + (index % 7 + 1) * cellW - 1.8, gridTop + Math.floor(index / 7) * cellH + 5.5, 11, String(day), true, 'end', weekend(index % 7) ? th.accent : TEXT);
    }
    return;
  }
  if (look === 'minimal') {
    for (let d = 0; d < 7; d += 1) text(c, b.x + d * cellW + 1.8, b.y + 4.5, 7.5, dayName(d).toUpperCase(), false, 'start', GREY);
    line(c, b.x, gridTop, b.x + b.w, gridTop, c.weight * 1.2);
    for (let r = 1; r <= rows; r += 1) line(c, b.x, gridTop + r * cellH, b.x + b.w, gridTop + r * cellH, r === rows ? c.weight * 1.2 : c.weight * 0.5);
    for (let day = 1; day <= days; day += 1) {
      const index = offset + day - 1;
      text(c, b.x + (index % 7) * cellW + 1.8, gridTop + Math.floor(index / 7) * cellH + 5, 9, String(day), false, 'start', weekend(index % 7) ? GREY : TEXT);
    }
    return;
  }
  const band = th.fill ? th.accent : '';
  if (band) rect(c, b.x, b.y, b.w, headH, band);
  for (let d = 0; d < 7; d += 1) text(c, b.x + d * cellW + cellW / 2, b.y + 5, 8.5, dayName(d), true, 'middle', band ? '#ffffff' : TEXT);
  line(c, b.x, b.y, b.x + b.w, b.y, c.weight * 1.6);
  for (let r = 0; r <= rows; r += 1) line(c, b.x, gridTop + r * cellH, b.x + b.w, gridTop + r * cellH, r === 0 || r === rows ? c.weight * 1.6 : c.weight);
  for (let d = 0; d <= 7; d += 1) line(c, b.x + d * cellW, b.y, b.x + d * cellW, gridBottom, d === 0 || d === 7 ? c.weight * 1.6 : c.weight);
  for (let day = 1; day <= days; day += 1) {
    const index = offset + day - 1;
    text(c, b.x + (index % 7) * cellW + 1.8, gridTop + Math.floor(index / 7) * cellH + 5, 10, String(day), true);
  }
}

/** A small month for the top of a page: its name, the weekday initials and the dates. */
function miniMonth(c: Ctx, x: number, y: number, w: number, year: number, month: number): void {
  const { s } = c;
  const offset = (firstWeekday(year, month) - s.weekStart + 7) % 7;
  const dayW = w / 7;
  text(c, x, y + 3.5, 7.5, monthName(year, month, s.locale), true);
  for (let d = 0; d < 7; d += 1) text(c, x + d * dayW + dayW / 2, y + 8, 5.5, weekdayName((s.weekStart + d) % 7, s.locale, 'narrow'), true, 'middle', GREY);
  for (let day = 1; day <= daysInMonth(year, month); day += 1) {
    const index = offset + day - 1;
    text(c, x + (index % 7) * dayW + dayW / 2, y + 12 + Math.floor(index / 7) * 3.7, 5.8, String(day), false, 'middle');
  }
}

const shiftMonth = (year: number, month: number, by: number): [number, number] => { const index = year * 12 + (month - 1) + by; return [Math.floor(index / 12), (index % 12) + 1]; };

function monthPage(c: Ctx, year: number, month: number): void {
  const { s } = c;
  const design = designOf(s);
  const look: Look = design === 'modern' ? 'modern' : design === 'minimal' ? 'minimal' : 'classic';
  const bottom = c.y + c.h - (s.notes ? NOTES_H + 4 : 0);
  let top = c.y + monthHeading(c, look, year, month);
  let box: Box = { x: c.x, y: top, w: c.w, h: bottom - top };
  if (design === 'mini') {
    const miniW = Math.min(40, (c.w - 75) / 2);
    top = c.y + 36;
    if (s.title.trim()) text(c, c.x, c.y + 16, 10, s.title.trim());
    if (miniW >= 26) {
      const [py, pm] = shiftMonth(year, month, -1);
      const [ny, nm] = shiftMonth(year, month, 1);
      miniMonth(c, c.x + c.w - miniW * 2 - 8, c.y + 2, miniW, py, pm);
      miniMonth(c, c.x + c.w - miniW, c.y + 2, miniW, ny, nm);
    }
    box = { x: c.x, y: top, w: c.w, h: bottom - top };
  }
  if (design === 'photo') {
    const frame = (f: Box) => {
      const dash: [number, number] = [2, 1.6];
      line(c, f.x, f.y, f.x + f.w, f.y, c.weight, '#b5b5b5', dash); line(c, f.x, f.y + f.h, f.x + f.w, f.y + f.h, c.weight, '#b5b5b5', dash);
      line(c, f.x, f.y, f.x, f.y + f.h, c.weight, '#b5b5b5', dash); line(c, f.x + f.w, f.y, f.x + f.w, f.y + f.h, c.weight, '#b5b5b5', dash);
    };
    const avail = bottom - top;
    if (s.landscape) {
      const photoW = c.w * 0.4;
      frame({ x: c.x, y: top, w: photoW, h: avail });
      box = { x: c.x + photoW + 6, y: top, w: c.w - photoW - 6, h: avail };
    } else {
      const photoH = avail * 0.4;
      frame({ x: c.x, y: top, w: c.w, h: photoH });
      box = { x: c.x, y: top + photoH + 6, w: c.w, h: avail - photoH - 6 };
    }
  }
  monthGrid(c, year, month, box, look);
  if (s.notes) notesBlock(c, c.x, c.w, bottom + 4, c.y + c.h);
}

function weekPage(c: Ctx, first: Date): void {
  const { s } = c;
  const last = addDays(first, 6);
  const top = c.y + heading(c, `${shortDate(first, s.locale)} – ${shortDate(last, s.locale)} ${last.getUTCFullYear()}`);
  const bottom = c.y + c.h - (s.notes ? NOTES_H + 4 : 0);
  const areaH = bottom - top;
  if (s.notes) notesBlock(c, c.x, c.w, bottom + 4, c.y + c.h);
  const labelFor = (i: number) => {
    const day = addDays(first, i);
    return { name: weekdayName(day.getUTCDay(), s.locale, 'long'), number: String(day.getUTCDate()) };
  };
  if (s.landscape && designOf(s) === 'hours') {
    const { from, to, step } = s.hours;
    const slots = Math.max(1, Math.round(((to - from) * 60) / step));
    const labelW = 12;
    const colW = (c.w - labelW) / 7;
    const headH = 12;
    const gridTop = top + headH;
    const slotH = (bottom - gridTop) / slots;
    const band = theme(c).fill ? theme(c).accent : '';
    if (band) rect(c, c.x + labelW, top, c.w - labelW, headH, band);
    for (let i = 0; i < 7; i += 1) {
      const label = labelFor(i);
      text(c, c.x + labelW + i * colW + colW / 2, top + 5, 8.5, label.name, true, 'middle', band ? '#ffffff' : TEXT);
      text(c, c.x + labelW + i * colW + colW / 2, top + 10.5, 9, label.number, false, 'middle', band ? '#ffffff' : TEXT);
    }
    line(c, c.x, top, c.x + c.w, top, c.weight * 1.6);
    for (let i = 0; i < slots; i += 1) {
      const minutes = from * 60 + i * step;
      if (minutes % 60 === 0 || slotH >= 4.2) text(c, c.x + labelW - 1.2, gridTop + i * slotH + Math.min(3.2, slotH - 0.6), 6.5, `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`, false, 'end', GREY);
      line(c, c.x, gridTop + i * slotH, c.x + c.w, gridTop + i * slotH, i === 0 ? c.weight * 1.2 : minutes % 60 === 0 ? c.weight * 0.8 : c.weight * 0.5);
    }
    line(c, c.x, bottom, c.x + c.w, bottom, c.weight * 1.6);
    for (let i = 0; i <= 7; i += 1) line(c, c.x + labelW + i * colW, top, c.x + labelW + i * colW, bottom, i === 0 || i === 7 ? c.weight * 1.4 : c.weight);
    return;
  }
  if (s.landscape) {
    const colW = c.w / 7;
    for (let i = 0; i < 7; i += 1) {
      const x = c.x + i * colW;
      const label = labelFor(i);
      text(c, x + colW / 2, top + 5, 8.5, label.name, true, 'middle');
      text(c, x + colW / 2, top + 11, 9, label.number, false, 'middle');
      line(c, x, top, x, top + areaH);
      ruled(c, x + 1, x + colW - 1, top + 12, top + areaH, 8);
    }
    line(c, c.x + c.w, top, c.x + c.w, top + areaH);
    line(c, c.x, top, c.x + c.w, top, c.weight * 1.6);
    line(c, c.x, top + areaH, c.x + c.w, top + areaH, c.weight * 1.6);
    return;
  }
  const rowH = areaH / 7;
  for (let i = 0; i < 7; i += 1) {
    const y = top + i * rowH;
    const label = labelFor(i);
    line(c, c.x, y, c.x + c.w, y, i === 0 ? c.weight * 1.6 : c.weight);
    text(c, c.x + 1.5, y + 6, 10, label.name, true);
    text(c, c.x + 1.5, y + 12, 9, label.number);
    ruled(c, c.x + 30, c.x + c.w, y + 1, y + rowH, 8);
  }
  line(c, c.x, top + areaH, c.x + c.w, top + areaH, c.weight * 1.6);
}

function dayPage(c: Ctx, date: Date): void {
  const { s } = c;
  text(c, c.x, c.y + 8, 17, longDate(date, s.locale), true);
  if (s.title.trim()) text(c, c.x + c.w, c.y + 8, 10, s.title.trim(), false, 'end');
  const top = c.y + 14;
  const bottom = c.y + c.h;
  const leftW = c.w * 0.58;
  const gap = 6;
  const rightX = c.x + leftW + gap;
  const rightW = c.w - leftW - gap;
  const { from, to, step } = s.hours;
  const slots = Math.max(1, Math.round(((to - from) * 60) / step));
  const slotH = (bottom - top - 7) / slots;
  text(c, c.x, top + 5, 9, 'Schedule', true);
  const gridTop = top + 7;
  line(c, c.x, gridTop, c.x + leftW, gridTop, c.weight * 1.6);
  for (let i = 0; i < slots; i += 1) {
    const minutes = from * 60 + i * step;
    const label = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    text(c, c.x + 1, gridTop + i * slotH + Math.min(4.2, slotH - 1), 7.5, label);
    line(c, c.x, gridTop + (i + 1) * slotH, c.x + leftW, gridTop + (i + 1) * slotH, i === slots - 1 ? c.weight * 1.6 : c.weight * 0.8);
  }
  line(c, c.x + 13, gridTop, c.x + 13, gridTop + slots * slotH);
  text(c, rightX, top + 5, 9, 'Top priorities', true);
  const priorityTop = top + 7;
  for (let i = 0; i < 3; i += 1) {
    const y = priorityTop + (i + 1) * 9;
    ring(c, rightX + 2, y - 2.5, 1.7);
    line(c, rightX + 6, y, rightX + rightW, y);
  }
  const todoTitle = priorityTop + 3 * 9 + 7;
  text(c, rightX, todoTitle, 9, 'To do', true);
  const notesH = s.notes ? Math.max(30, (bottom - todoTitle) * 0.32) : 0;
  const notesTop = bottom - notesH;
  const todoRows = Math.max(1, Math.floor((notesTop - todoTitle - (s.notes ? 6 : 2)) / 8));
  for (let i = 0; i < todoRows; i += 1) {
    const y = todoTitle + 4 + (i + 1) * 8;
    ring(c, rightX + 2, y - 2.3, 1.6);
    line(c, rightX + 6, y, rightX + rightW, y, c.weight * 0.8);
  }
  if (s.notes) notesBlock(c, rightX, rightW, notesTop, bottom);
}

function yearPage(c: Ctx): void {
  const { s } = c;
  const top = c.y + heading(c, String(s.year));
  const cols = s.landscape ? 4 : 3;
  const rows = 12 / cols;
  const gap = 5;
  const cellW = (c.w - gap * (cols - 1)) / cols;
  const bottom = c.y + c.h - (s.notes ? NOTES_H + 4 : 0);
  const cellH = (bottom - top - gap * (rows - 1)) / rows;
  if (s.notes) notesBlock(c, c.x, c.w, bottom + 4, c.y + c.h);
  for (let m = 0; m < 12; m += 1) {
    const x = c.x + (m % cols) * (cellW + gap);
    const y = top + Math.floor(m / cols) * (cellH + gap);
    text(c, x, y + 4.5, 9.5, monthName(s.year, m + 1, s.locale), true);
    line(c, x, y + 6.5, x + cellW, y + 6.5, c.weight * 1.4);
    const dayW = cellW / 7;
    for (let d = 0; d < 7; d += 1) text(c, x + d * dayW + dayW / 2, y + 11, 6, weekdayName((s.weekStart + d) % 7, s.locale, 'narrow'), true, 'middle');
    const offset = (firstWeekday(s.year, m + 1) - s.weekStart + 7) % 7;
    const rowH = Math.min(5.2, (cellH - 14) / 6);
    for (let day = 1; day <= daysInMonth(s.year, m + 1); day += 1) {
      const index = offset + day - 1;
      text(c, x + (index % 7) * dayW + dayW / 2, y + 16 + Math.floor(index / 7) * rowH, 6.5, String(day), false, 'middle');
    }
  }
}

/** Builds every page of the planner. */
export function buildPlannerPages(s: PlannerSettings): Sheet[] {
  const size = PAGE_SIZES[s.page];
  const width = s.landscape ? size.height : size.width;
  const height = s.landscape ? size.width : size.height;
  const margin = Math.min(30, Math.max(4, s.margin));
  const color = inkOf(s);
  const weight = WEIGHTS[s.weight].mm;
  const count = Math.min(MAX_COUNT[s.kind], Math.max(1, Math.round(s.count)));
  const pages: Sheet[] = [];
  const start = parseIso(s.startDate) ?? new Date(Date.UTC(s.year, s.month - 1, 1));
  for (let i = 0; i < count; i += 1) {
    const ctx: Ctx = { s, x: margin, y: margin, w: width - 2 * margin, h: height - 2 * margin, color, weight, items: [] };
    if (s.kind === 'month') {
      const index = s.month - 1 + i;
      monthPage(ctx, s.year + Math.floor(index / 12), (index % 12) + 1);
    } else if (s.kind === 'week') weekPage(ctx, addDays(startOfWeek(start, s.weekStart), i * 7));
    else if (s.kind === 'day') dayPage(ctx, addDays(start, i));
    else yearPage(ctx);
    pages.push({ width, height, area: { x: margin, y: margin, w: ctx.w, h: ctx.h }, fixed: ctx.items, pageNumber: null });
  }
  return restyle(pages, s);
}
