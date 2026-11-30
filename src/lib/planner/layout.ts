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

/** Size of the heading the person types (a name or project), printed bold in the accent colour beside the date title. */
const TITLE_PT = 15;

function heading(c: Ctx, value: string, withTitle = true): number {
  text(c, c.x, c.y + 8, 22, value, true);
  if (withTitle && c.s.title.trim()) text(c, c.x + c.w, c.y + 8, TITLE_PT, c.s.title.trim(), true, 'end', theme(c).accent);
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

/** A section title: bold text, or a coloured band in the modern designs. `y` is the text baseline. */
function section(c: Ctx, x: number, y: number, w: number, label: string): void {
  if (designOf(c.s) === 'modern') {
    rect(c, x, y - 4.6, w, 6.4, theme(c).accent);
    text(c, x + 1.5, y, 9, label, true, 'start', '#ffffff');
  } else text(c, x, y, 9, label, true);
}

/** A "Notes" title with lines under it, from y down to the bottom of the box. */
function notesBlock(c: Ctx, x: number, w: number, y: number, bottom: number, step = 7): void {
  section(c, x, y + 4, w, 'Notes');
  ruled(c, x, x + w, y + 5, bottom, step);
}

interface Box { x: number; y: number; w: number; h: number }
type Look = 'classic' | 'modern' | 'minimal';

/** The heading of a monthly page for a design. Returns the height it uses, from the top of the page. */
/** withTitle false: the design prints the typed title itself (mini months puts it under the month name). */
function monthHeading(c: Ctx, look: Look, year: number, month: number, withTitle = true): number {
  const { s } = c;
  const name = monthName(year, month, s.locale);
  if (look === 'modern') {
    text(c, c.x, c.y + 12, 30, name, true, 'start', theme(c).accent);
    text(c, c.x + c.w, c.y + 12, 30, String(year), false, 'end', GREY);
    if (s.title.trim()) text(c, c.x + c.w, c.y + 19.5, 12, s.title.trim(), true, 'end', theme(c).accent);
    return 20;
  }
  if (look === 'minimal') {
    text(c, c.x, c.y + 13, 32, name, false, 'start', '#222222');
    text(c, c.x + name.length * 6.1 + 4, c.y + 13, 14, String(year), false, 'start', GREY);
    if (s.title.trim()) text(c, c.x + c.w, c.y + 13, TITLE_PT, s.title.trim(), true, 'end', theme(c).accent);
    return 22;
  }
  return heading(c, `${name} ${year}`, withTitle);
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
  let top = c.y + monthHeading(c, look, year, month, design !== 'mini');
  let box: Box = { x: c.x, y: top, w: c.w, h: bottom - top };
  if (design === 'mini') {
    const miniW = Math.min(40, (c.w - 75) / 2);
    top = c.y + 36;
    if (s.title.trim()) text(c, c.x, c.y + 17, 13, s.title.trim(), true, 'start', theme(c).accent);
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
  if (design === 'tracker') monthTracker(c, year, month, top, bottom);
  else if (design === 'list') monthList(c, year, month, top, bottom);
  else monthGrid(c, year, month, design === 'sidebar' ? monthSidebar(c, top, bottom) : box, look);
  if (s.notes) notesBlock(c, c.x, c.w, bottom + 4, c.y + c.h);
}

/** A side column of goals, to-dos and important dates beside the month grid. Returns the box left for the grid. */
function monthSidebar(c: Ctx, top: number, bottom: number): Box {
  const sideW = Math.max(48, c.w * 0.27);
  const gap = 6;
  const x = c.x;
  section(c, x, top + 5, sideW, 'Goals');
  let y = top + 7;
  for (let i = 0; i < 3; i += 1) { y += 9; ring(c, x + 2, y - 2.5, 1.7); line(c, x + 6, y, x + sideW, y); }
  y += 9;
  section(c, x, y, sideW, 'To do');
  const todoEnd = y + (bottom - y) * 0.55;
  for (let ty = y + 9; ty <= todoEnd; ty += 8) { ring(c, x + 2, ty - 2.3, 1.6); line(c, x + 6, ty, x + sideW, ty, c.weight * 0.8); }
  section(c, x, todoEnd + 8, sideW, 'Important dates');
  ruled(c, x, x + sideW, todoEnd + 9, bottom, 8);
  return { x: x + sideW + gap, y: top, w: c.w - sideW - gap, h: bottom - top };
}

/** Habits down the side and every day of the month across, with a box to tick for each day. */
function monthTracker(c: Ctx, year: number, month: number, top: number, bottom: number): void {
  const { s } = c;
  const th = theme(c);
  const days = daysInMonth(year, month);
  const first = firstWeekday(year, month);
  const nameW = Math.max(38, c.w * 0.2);
  const cellW = (c.w - nameW) / days;
  const headH = 11;
  const rowH = 8;
  const rows = Math.max(4, Math.min(24, Math.floor((bottom - top - headH) / rowH)));
  const gridTop = top + headH;
  const gridBottom = gridTop + rows * rowH;
  for (let d = 0; d < days; d += 1) {
    const weekday = (first + d) % 7;
    const x = c.x + nameW + d * cellW;
    if (weekday === 0 || weekday === 6) rect(c, x, top, cellW, gridBottom - top, th.tint);
    text(c, x + cellW / 2, top + 4.2, 5.5, weekdayName(weekday, s.locale, 'narrow'), false, 'middle', GREY);
    text(c, x + cellW / 2, top + 9, cellW >= 7 ? 7.5 : 6, String(d + 1), true, 'middle');
  }
  text(c, c.x + 1, top + 9, 9, 'Habit', true, 'start', th.fill ? th.accent : TEXT);
  for (let r = 0; r <= rows; r += 1) line(c, c.x, gridTop + r * rowH, c.x + c.w, gridTop + r * rowH, r === 0 || r === rows ? c.weight * 1.4 : c.weight * 0.7);
  line(c, c.x, top, c.x + c.w, top, c.weight * 1.4);
  for (let d = 0; d <= days; d += 1) line(c, c.x + nameW + d * cellW, top, c.x + nameW + d * cellW, gridBottom, d === 0 || d === days ? c.weight * 1.4 : c.weight * 0.5);
  line(c, c.x, top, c.x, gridBottom, c.weight * 1.4);
}

/** Every date of the month on its own ruled line, in two columns, for a diary, a log or a gratitude list. */
function monthList(c: Ctx, year: number, month: number, top: number, bottom: number): void {
  const { s } = c;
  const th = theme(c);
  const days = daysInMonth(year, month);
  const first = firstWeekday(year, month);
  const gap = 8;
  const colW = (c.w - gap) / 2;
  const perCol = Math.ceil(days / 2);
  const rowH = (bottom - top) / perCol;
  for (let d = 0; d < days; d += 1) {
    const col = d < perCol ? 0 : 1;
    const row = col === 0 ? d : d - perCol;
    const x = c.x + col * (colW + gap);
    const y = top + row * rowH;
    const weekday = (first + d) % 7;
    if (weekday === 0 || weekday === 6) rect(c, x, y, colW, rowH, th.tint);
    text(c, x + 1.5, y + Math.min(rowH - 1.5, 5.5), 9, String(d + 1), true, 'start', th.fill ? th.accent : TEXT);
    text(c, x + 8, y + Math.min(rowH - 1.5, 5.5), 7, weekdayName(weekday, s.locale, 'short'), false, 'start', GREY);
    line(c, x, y + rowH, x + colW, y + rowH, c.weight * 0.8);
    if (rowH >= 14) ruled(c, x + 18, x + colW, y + 1, y + rowH - 1, 7);
  }
  line(c, c.x, top, c.x + colW, top, c.weight * 1.4);
  line(c, c.x + colW + gap, top, c.x + c.w, top, c.weight * 1.4);
}

type DayLabel = (i: number) => { name: string; number: string; weekend: boolean };

/** Coloured day labels and a shaded weekend. Seven columns across in landscape, seven rows down in portrait. */
function weekModern(c: Ctx, top: number, bottom: number, label: DayLabel): void {
  const th = theme(c);
  const areaH = bottom - top;
  if (c.s.landscape) {
    const colW = c.w / 7;
    const headH = 15;
    for (let i = 0; i < 7; i += 1) if (label(i).weekend) rect(c, c.x + i * colW, top + headH, colW, areaH - headH, th.tint);
    rect(c, c.x, top, c.w, headH, th.accent);
    for (let i = 0; i < 7; i += 1) {
      const x = c.x + i * colW;
      text(c, x + colW / 2, top + 5.5, 8.5, label(i).name, true, 'middle', '#ffffff');
      text(c, x + colW / 2, top + 12, 11, label(i).number, true, 'middle', '#ffffff');
      if (i > 0) line(c, x, top + headH, x, bottom, c.weight * 0.6);
      ruled(c, x + 1, x + colW - 1, top + headH, bottom, 8);
    }
    line(c, c.x, bottom, c.x + c.w, bottom, c.weight * 1.4);
    return;
  }
  const rowH = areaH / 7;
  const labelW = 28;
  for (let i = 0; i < 7; i += 1) {
    const y = top + i * rowH;
    if (label(i).weekend) rect(c, c.x + labelW, y, c.w - labelW, rowH, th.tint);
    rect(c, c.x, y, labelW, rowH - 0.8, th.accent);
    text(c, c.x + 2, y + 6, 9.5, label(i).name, true, 'start', '#ffffff');
    text(c, c.x + 2, y + 14, 14, label(i).number, true, 'start', '#ffffff');
    ruled(c, c.x + labelW + 2, c.x + c.w, y, y + rowH, 8);
    line(c, c.x + labelW, y + rowH, c.x + c.w, y + rowH, c.weight * 0.8);
  }
}

/** Eight boxes in two columns: the seven days and a notes (or to-do) box. */
function weekBoxes(c: Ctx, top: number, label: DayLabel, days: 'lines' | 'todo' = 'lines'): void {
  const th = theme(c);
  const gap = 5;
  const cellW = (c.w - gap) / 2;
  const cellH = (c.y + c.h - top - gap * 3) / 4;
  const box = (col: number, row: number, name: string, number: string, tinted: boolean, extra: 'lines' | 'todo') => {
    const x = c.x + col * (cellW + gap);
    const y = top + row * (cellH + gap);
    if (tinted) rect(c, x, y, cellW, 7, th.tint);
    line(c, x, y, x + cellW, y, c.weight * 1.4); line(c, x, y + cellH, x + cellW, y + cellH, c.weight * 1.4);
    line(c, x, y, x, y + cellH, c.weight * 1.4); line(c, x + cellW, y, x + cellW, y + cellH, c.weight * 1.4);
    text(c, x + 2, y + 5, 9, name, true, 'start', th.fill ? th.accent : TEXT);
    if (number) text(c, x + cellW - 2, y + 5, 9, number, true, 'end');
    line(c, x, y + 7, x + cellW, y + 7, c.weight);
    if (extra === 'lines') ruled(c, x + 1, x + cellW - 1, y + 7, y + cellH, 7.5);
    else for (let r = 0; (r + 1) * 8 + 7 <= cellH; r += 1) { ring(c, x + 3, y + 7 + (r + 1) * 8 - 2.3, 1.6); line(c, x + 7, y + 7 + (r + 1) * 8, x + cellW - 1, y + 7 + (r + 1) * 8, c.weight * 0.8); }
  };
  for (let i = 0; i < 7; i += 1) box(i < 4 ? 0 : 1, i < 4 ? i : i - 4, label(i).name, label(i).number, label(i).weekend, days);
  if (c.s.notes || days === 'todo') box(1, 3, 'Notes', '', false, 'lines');
  else box(1, 3, 'To do', '', false, 'todo');
}

/** Seven day rows on the left; priorities, a small habit grid (habits by day) and notes on the right. */
function weekHabits(c: Ctx, top: number, label: DayLabel): void {
  const th = theme(c);
  const bottom = c.y + c.h;
  const rightW = c.w * 0.36;
  const gap = 6;
  const leftW = c.w - rightW - gap;
  const rowH = (bottom - top) / 7;
  for (let i = 0; i < 7; i += 1) {
    const y = top + i * rowH;
    if (label(i).weekend) rect(c, c.x, y, leftW, rowH, th.tint);
    line(c, c.x, y, c.x + leftW, y, i === 0 ? c.weight * 1.6 : c.weight);
    text(c, c.x + 1.5, y + 6, 10, label(i).name, true, 'start', th.fill ? th.accent : TEXT);
    text(c, c.x + 1.5, y + 12, 9, label(i).number);
    ruled(c, c.x + 28, c.x + leftW, y + 1, y + rowH, 8);
  }
  line(c, c.x, bottom, c.x + leftW, bottom, c.weight * 1.6);
  const rx = c.x + leftW + gap;
  section(c, rx, top + 5, rightW, 'Priorities');
  let y = top + 7;
  for (let i = 0; i < 3; i += 1) { y += 9; ring(c, rx + 2, y - 2.5, 1.7); line(c, rx + 6, y, rx + rightW, y); }
  y += 10;
  section(c, rx, y, rightW, 'Habits');
  const nameW = rightW * 0.4;
  const dayW = (rightW - nameW) / 7;
  for (let i = 0; i < 7; i += 1) text(c, rx + nameW + i * dayW + dayW / 2, y + 6, 6.5, label(i).name.slice(0, 1), true, 'middle', GREY);
  const gridTop = y + 8;
  const habitRows = 6;
  for (let r = 0; r <= habitRows; r += 1) line(c, rx, gridTop + r * 7, rx + rightW, gridTop + r * 7, r === 0 || r === habitRows ? c.weight * 1.2 : c.weight * 0.6);
  for (let i = 0; i <= 7; i += 1) line(c, rx + nameW + i * dayW, gridTop, rx + nameW + i * dayW, gridTop + habitRows * 7, c.weight * 0.6);
  const afterHabits = gridTop + habitRows * 7 + 6;
  if (c.s.notes && bottom - afterHabits > 20) notesBlock(c, rx, rightW, afterHabits, bottom);
}

/** Weekly goals, to-dos and notes in a column beside seven day rows. */
function weekFocus(c: Ctx, top: number, label: DayLabel): void {
  const th = theme(c);
  const leftW = c.w * 0.3;
  const gap = 6;
  const rx = c.x + leftW + gap;
  const rw = c.w - leftW - gap;
  const bottom = c.y + c.h;
  const heightAvail = bottom - top;
  section(c, c.x, top + 5, leftW, 'Goals this week');
  for (let i = 0; i < 3; i += 1) { const y = top + 7 + (i + 1) * 9; ring(c, c.x + 2, y - 2.5, 1.7); line(c, c.x + 6, y, c.x + leftW, y); }
  const todoY = top + 7 + 3 * 9 + 7;
  section(c, c.x, todoY, leftW, 'To do');
  const todoEnd = c.s.notes ? todoY + (bottom - todoY) * 0.6 : bottom;
  for (let y = todoY + 9; y <= todoEnd; y += 8) { ring(c, c.x + 2, y - 2.3, 1.6); line(c, c.x + 6, y, c.x + leftW, y, c.weight * 0.8); }
  if (c.s.notes) notesBlock(c, c.x, leftW, todoEnd + 2, bottom);
  const rowH = heightAvail / 7;
  for (let i = 0; i < 7; i += 1) {
    const y = top + i * rowH;
    if (label(i).weekend) rect(c, rx, y, rw, rowH, th.tint);
    line(c, rx, y, rx + rw, y, i === 0 ? c.weight * 1.6 : c.weight);
    text(c, rx + 1.5, y + 6, 10, label(i).name, true);
    text(c, rx + 1.5, y + 12, 9, label(i).number);
    ruled(c, rx + 28, rx + rw, y + 1, y + rowH, 8);
  }
  line(c, rx, bottom, rx + rw, bottom, c.weight * 1.6);
}

function weekPage(c: Ctx, first: Date): void {
  const { s } = c;
  const last = addDays(first, 6);
  const top = c.y + heading(c, `${shortDate(first, s.locale)} – ${shortDate(last, s.locale)} ${last.getUTCFullYear()}`);
  const design = designOf(s);
  const ownNotes = design === 'boxes' || design === 'focus' || design === 'habits' || design === 'todo';
  const bottom = c.y + c.h - (s.notes && !ownNotes ? NOTES_H + 4 : 0);
  const areaH = bottom - top;
  if (s.notes && !ownNotes) notesBlock(c, c.x, c.w, bottom + 4, c.y + c.h);
  const labelFor: DayLabel = (i) => {
    const day = addDays(first, i);
    return { name: weekdayName(day.getUTCDay(), s.locale, 'long'), number: String(day.getUTCDate()), weekend: day.getUTCDay() === 0 || day.getUTCDay() === 6 };
  };
  if (design === 'boxes') return weekBoxes(c, top, labelFor);
  if (design === 'todo') return weekBoxes(c, top, labelFor, 'todo');
  if (design === 'habits') return weekHabits(c, top, labelFor);
  if (design === 'focus') return weekFocus(c, top, labelFor);
  if (design === 'modern') return weekModern(c, top, bottom, labelFor);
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

/** The date at the top of a daily page. Returns the y where the content can start. */
function dayHeading(c: Ctx, date: Date): number {
  text(c, c.x, c.y + 8, 17, longDate(date, c.s.locale), true);
  if (c.s.title.trim()) text(c, c.x + c.w, c.y + 8, TITLE_PT, c.s.title.trim(), true, 'end', theme(c).accent);
  return c.y + 14;
}

/** Three rows with a circle to tick, for the day's top priorities. Returns the y below them. */
function priorities(c: Ctx, x: number, w: number, y: number): number {
  section(c, x, y + 5, w, 'Top priorities');
  for (let i = 0; i < 3; i += 1) { const ly = y + 7 + (i + 1) * 9; ring(c, x + 2, ly - 2.5, 1.7); line(c, x + 6, ly, x + w, ly); }
  return y + 7 + 3 * 9;
}

/** Morning, afternoon and evening blocks to write in, under the priorities. */
function dayAgenda(c: Ctx, date: Date): void {
  const top = dayHeading(c, date);
  const bottom = c.y + c.h;
  let y = priorities(c, c.x, c.w, top) + 5;
  const notesH = c.s.notes ? NOTES_H : 0;
  const blockH = (bottom - notesH - y - (c.s.notes ? 4 : 0)) / 3;
  ['Morning', 'Afternoon', 'Evening'].forEach((name) => {
    section(c, c.x, y + 4.6, c.w, name);
    ruled(c, c.x, c.x + c.w, y + 5, y + blockH - 2, 8);
    y += blockH;
  });
  if (c.s.notes) notesBlock(c, c.x, c.w, y + 4, bottom);
}

/** A big to-do list on the left; priorities, gratitude, water and notes on the right. */
function dayChecklist(c: Ctx, date: Date): void {
  const top = dayHeading(c, date);
  const bottom = c.y + c.h;
  const leftW = c.w * 0.58;
  const rightX = c.x + leftW + 6;
  const rightW = c.w - leftW - 6;
  section(c, c.x, top + 5, leftW, 'To do');
  for (let y = top + 7 + 9; y <= bottom; y += 9) { ring(c, c.x + 2.5, y - 2.6, 2); line(c, c.x + 7, y, c.x + leftW, y, c.weight * 0.8); }
  let y = priorities(c, rightX, rightW, top) + 6;
  section(c, rightX, y + 4.6, rightW, 'Grateful for');
  for (let i = 0; i < 3; i += 1) line(c, rightX, y + 5 + (i + 1) * 8, rightX + rightW, y + 5 + (i + 1) * 8, c.weight * 0.8);
  y += 5 + 3 * 8 + 6;
  section(c, rightX, y + 4.6, rightW, 'Water');
  const gap = Math.min(7, rightW / 8);
  for (let i = 0; i < 8; i += 1) ring(c, rightX + 2.5 + i * gap, y + 10, 2.2);
  y += 16;
  if (c.s.notes) notesBlock(c, rightX, rightW, y, bottom);
  else { section(c, rightX, y + 4.6, rightW, 'Tomorrow'); ruled(c, rightX, rightX + rightW, y + 5, bottom, 8); }
}

function dayPage(c: Ctx, date: Date): void {
  const { s } = c;
  const design = designOf(s);
  if (design === 'agenda') return dayAgenda(c, date);
  if (design === 'checklist') return dayChecklist(c, date);
  text(c, c.x, c.y + 8, 17, longDate(date, s.locale), true);
  if (s.title.trim()) text(c, c.x + c.w, c.y + 8, TITLE_PT, s.title.trim(), true, 'end', theme(c).accent);
  const top = c.y + 14;
  const bottom = c.y + c.h;
  const leftW = c.w * 0.58;
  const gap = 6;
  const rightX = c.x + leftW + gap;
  const rightW = c.w - leftW - gap;
  const { from, to, step } = s.hours;
  const slots = Math.max(1, Math.round(((to - from) * 60) / step));
  const slotH = (bottom - top - 7) / slots;
  section(c, c.x, top + 5, leftW, 'Schedule');
  const gridTop = top + 7;
  line(c, c.x, gridTop, c.x + leftW, gridTop, c.weight * 1.6);
  for (let i = 0; i < slots; i += 1) {
    const minutes = from * 60 + i * step;
    const label = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    text(c, c.x + 1, gridTop + i * slotH + Math.min(4.2, slotH - 1), 7.5, label);
    line(c, c.x, gridTop + (i + 1) * slotH, c.x + leftW, gridTop + (i + 1) * slotH, i === slots - 1 ? c.weight * 1.6 : c.weight * 0.8);
  }
  line(c, c.x + 13, gridTop, c.x + 13, gridTop + slots * slotH);
  section(c, rightX, top + 5, rightW, 'Top priorities');
  const priorityTop = top + 7;
  for (let i = 0; i < 3; i += 1) {
    const y = priorityTop + (i + 1) * 9;
    ring(c, rightX + 2, y - 2.5, 1.7);
    line(c, rightX + 6, y, rightX + rightW, y);
  }
  const todoTitle = priorityTop + 3 * 9 + 7;
  section(c, rightX, todoTitle, rightW, 'To do');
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
  const design = designOf(s);
  if (design === 'grid' && s.landscape) return yearGrid(c);
  const modern = design === 'modern';
  const th = theme(c);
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
    const dayW = cellW / 7;
    const offset = (firstWeekday(s.year, m + 1) - s.weekStart + 7) % 7;
    const rowH = Math.min(5.2, (cellH - 14) / 6);
    if (modern) {
      for (let d = 0; d < 7; d += 1) { const wd = (s.weekStart + d) % 7; if (wd === 0 || wd === 6) rect(c, x + d * dayW, y + 12.5, dayW, cellH - 12.5, th.tint); }
      rect(c, x, y, cellW, 6.5, th.accent);
      text(c, x + 1.5, y + 4.7, 9.5, monthName(s.year, m + 1, s.locale), true, 'start', '#ffffff');
    } else {
      text(c, x, y + 4.5, 9.5, monthName(s.year, m + 1, s.locale), true);
      line(c, x, y + 6.5, x + cellW, y + 6.5, c.weight * 1.4);
    }
    for (let d = 0; d < 7; d += 1) text(c, x + d * dayW + dayW / 2, y + 11, 6, weekdayName((s.weekStart + d) % 7, s.locale, 'narrow'), true, 'middle');
    for (let day = 1; day <= daysInMonth(s.year, m + 1); day += 1) {
      const index = offset + day - 1;
      text(c, x + (index % 7) * dayW + dayW / 2, y + 16 + Math.floor(index / 7) * rowH, 6.5, String(day), false, 'middle');
    }
  }
}

/** Months across and dates down, with the weekday beside each date. Landscape only. */
function yearGrid(c: Ctx): void {
  const { s } = c;
  const th = theme(c);
  const top = c.y + heading(c, String(s.year));
  const headH = 7;
  const colW = c.w / 12;
  const rowH = (c.y + c.h - top - headH) / 31;
  const size = Math.min(6.5, rowH * 1.35);
  for (let m = 0; m < 12; m += 1) {
    const x = c.x + m * colW;
    const days = daysInMonth(s.year, m + 1);
    const first = firstWeekday(s.year, m + 1);
    for (let day = 1; day <= 31; day += 1) {
      const y = top + headH + (day - 1) * rowH;
      const wd = (first + day - 1) % 7;
      if (day > days) rect(c, x, y, colW - 0.6, rowH, '#f0f0f0');
      else if (wd === 0 || wd === 6) rect(c, x, y, colW - 0.6, rowH, th.tint);
    }
    rect(c, x, top, colW - 0.6, headH, th.accent);
    text(c, x + (colW - 0.6) / 2, top + 4.9, 7.5, monthName(s.year, m + 1, s.locale), true, 'middle', '#ffffff');
    for (let day = 1; day <= days; day += 1) {
      const y = top + headH + (day - 1) * rowH;
      text(c, x + 1.2, y + rowH - 1.3, size, String(day), true);
      text(c, x + colW - 1.8, y + rowH - 1.3, size * 0.85, weekdayName((first + day - 1) % 7, s.locale, 'narrow'), false, 'end', GREY);
    }
  }
  for (let day = 0; day <= 31; day += 1) line(c, c.x, top + headH + day * rowH, c.x + c.w, top + headH + day * rowH, c.weight * 0.4, '#bdbdbd');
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
