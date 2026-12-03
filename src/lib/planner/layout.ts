import type { Item, Sheet } from '../paper/geometry';
import { PAGE_SIZES, WEIGHTS } from '../paper/types';
import { inkOf, resolveTheme, restyle } from '../paper/style';
import { addDays, daysInMonth, firstWeekday, isoWeek, longDate, monthName, moonEvent, parseIso, shortDate, startOfWeek, weekdayName } from './dates';
import { MAX_COUNT, NUM_SCALE, designOf, type NumPos, type PlannerSettings } from './types';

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


interface NumDefault { size: number; bold: boolean; color: string; pos: NumPos }

/** One date number in a day cell. The person's size, colour, weight, position and shape win over the design's own look. */
function dayNumber(c: Ctx, x: number, y: number, w: number, h: number, day: number, def: NumDefault): void {
  const { s } = c;
  const size = Math.round(Math.min(def.size * NUM_SCALE[s.numSize ?? 'medium'], h * 1.8, w * 1.5) * 10) / 10;
  const bold = s.numBold ?? def.bold;
  const color = s.numColor || def.color;
  const pos = s.numPos ?? def.pos;
  const label = String(day);
  const tw = label.length * size * 0.2;
  const baseline = pos === 'center' ? y + h / 2 + size * 0.127 : y + 2.3 + size * 0.254;
  const px = pos === 'left' ? x + 1.8 : pos === 'right' ? x + w - 1.8 : x + w / 2;
  text(c, px, baseline, size, label, bold, pos === 'left' ? 'start' : pos === 'right' ? 'end' : 'middle', color);
  if (!s.numShape || s.numShape === 'none') return;
  const cx = pos === 'left' ? px + tw / 2 : pos === 'right' ? px - tw / 2 : px;
  const cy = baseline - size * 0.127;
  const r = size * 0.33 + (label.length > 1 ? tw * 0.15 : 0);
  if (s.numShape === 'circle') c.items.push({ t: 'ring', x: r3(cx), y: r3(cy), r: r3(r), w: c.weight, c: color });
  else {
    const hw = Math.max(r, tw / 2 + 0.9);
    const hh = r;
    line(c, cx - hw, cy - hh, cx + hw, cy - hh, c.weight, color); line(c, cx - hw, cy + hh, cx + hw, cy + hh, c.weight, color);
    line(c, cx - hw, cy - hh, cx - hw, cy + hh, c.weight, color); line(c, cx + hw, cy - hh, cx + hw, cy + hh, c.weight, color);
  }
}

/** A small moon icon: open for the new moon, solid for the full moon, a filled half for the quarters. */
function moonIcon(c: Ctx, x: number, y: number, phase: number): void {
  const r = 1.5;
  const color = '#6b6b6b';
  if (phase === 2) { c.items.push({ t: 'dot', x: r3(x), y: r3(y), r, c: color }); return; }
  c.items.push({ t: 'ring', x: r3(x), y: r3(y), r, w: c.weight * 0.8, c: color });
  if (phase === 0) return;
  const dir = phase === 1 ? 1 : -1;
  for (let dy = -r + 0.2; dy <= r; dy += 0.4) {
    const half = Math.sqrt(Math.max(0, r * r - dy * dy));
    line(c, x, y + dy, x + dir * half, y + dy, 0.4, color);
  }
}

/** Week numbers and moon icons for a month grid whose cells are known. */
function monthExtras(c: Ctx, year: number, month: number, cell: { x: number; top: number; w: number; h: number; offset: number; rows: number; wkX: number }): void {
  const { s } = c;
  if (s.weekNumbers) {
    const thursday = (4 - s.weekStart + 7) % 7;
    for (let r = 0; r < cell.rows; r += 1) {
      const date = new Date(Date.UTC(year, month - 1, 1 + r * 7 + thursday - cell.offset));
      text(c, cell.wkX + 3, cell.top + r * cell.h + 4.6, 6.5, String(isoWeek(date)), false, 'middle', GREY);
    }
  }
  if (s.moon && cell.h >= 10) {
    for (let day = 1; day <= daysInMonth(year, month); day += 1) {
      const phase = moonEvent(year, month, day);
      if (phase < 0) continue;
      const index = cell.offset + day - 1;
      moonIcon(c, cell.x + (index % 7 + 1) * cell.w - 3.2, cell.top + Math.floor(index / 7) * cell.h + cell.h - 3.2, phase);
    }
  }
}

/** The weekday names and the day boxes of one month inside a box. */
function monthGrid(c: Ctx, year: number, month: number, box: Box, look: Look): void {
  const { s } = c;
  const th = theme(c);
  const wkW = s.weekNumbers ? 6.5 : 0;
  const b: Box = { x: box.x + wkW, y: box.y, w: box.w - wkW, h: box.h };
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
  const extras = () => monthExtras(c, year, month, { x: b.x, top: gridTop, w: cellW, h: cellH, offset, rows, wkX: box.x });
  if (s.weekNumbers) text(c, box.x + 3, b.y + 4.6, 6, 'Wk', false, 'middle', GREY);

  if (look === 'modern') {
    for (let d = 0; d < 7; d += 1) if (weekend(d)) rect(c, b.x + d * cellW, gridTop, cellW, rows * cellH, th.tint);
    rect(c, b.x, b.y, b.w, headH, th.accent);
    for (let d = 0; d < 7; d += 1) text(c, b.x + d * cellW + cellW / 2, b.y + 5, 8.5, dayName(d), true, 'middle', '#ffffff');
    for (let r = 1; r <= rows; r += 1) line(c, b.x, gridTop + r * cellH, b.x + b.w, gridTop + r * cellH, c.weight * 0.6);
    for (let d = 1; d < 7; d += 1) line(c, b.x + d * cellW, gridTop, b.x + d * cellW, gridBottom, c.weight * 0.6);
    for (let day = 1; day <= days; day += 1) {
      const index = offset + day - 1;
      dayNumber(c, b.x + (index % 7) * cellW, gridTop + Math.floor(index / 7) * cellH, cellW, cellH, day, { size: 11, bold: true, color: weekend(index % 7) ? th.accent : TEXT, pos: 'right' });
    }
    extras();
    return;
  }
  if (look === 'minimal') {
    for (let d = 0; d < 7; d += 1) text(c, b.x + d * cellW + 1.8, b.y + 4.5, 7.5, dayName(d).toUpperCase(), false, 'start', GREY);
    line(c, b.x, gridTop, b.x + b.w, gridTop, c.weight * 1.2);
    for (let r = 1; r <= rows; r += 1) line(c, b.x, gridTop + r * cellH, b.x + b.w, gridTop + r * cellH, r === rows ? c.weight * 1.2 : c.weight * 0.5);
    for (let day = 1; day <= days; day += 1) {
      const index = offset + day - 1;
      dayNumber(c, b.x + (index % 7) * cellW, gridTop + Math.floor(index / 7) * cellH, cellW, cellH, day, { size: 9, bold: false, color: weekend(index % 7) ? GREY : TEXT, pos: 'left' });
    }
    extras();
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
    dayNumber(c, b.x + (index % 7) * cellW, gridTop + Math.floor(index / 7) * cellH, cellW, cellH, day, { size: 10, bold: true, color: TEXT, pos: 'left' });
  }
  extras();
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


/** Three months on one page, one under the other on a tall page and side by side on a wide one. */
function quarterPage(c: Ctx, year: number, month: number): void {
  const { s } = c;
  const [ly, lm] = shiftMonth(year, month, 2);
  const range = ly === year ? `${monthName(year, month, s.locale)} – ${monthName(ly, lm, s.locale)} ${ly}` : `${monthName(year, month, s.locale)} ${year} – ${monthName(ly, lm, s.locale)} ${ly}`;
  const top = c.y + heading(c, range);
  const bottom = c.y + c.h - (s.notes ? NOTES_H - 8 : 0);
  const gap = 6;
  const wide = s.landscape;
  const cw = wide ? (c.w - gap * 2) / 3 : c.w;
  const ch = wide ? bottom - top : (bottom - top - gap * 2) / 3;
  for (let i = 0; i < 3; i += 1) {
    const [y, m] = shiftMonth(year, month, i);
    const x = wide ? c.x + i * (cw + gap) : c.x;
    const yy = wide ? top : top + i * (ch + gap);
    text(c, x, yy + 5, 11, monthName(y, m, s.locale), true, 'start', theme(c).accent);
    monthGrid(c, y, m, { x, y: yy + 7, w: cw, h: ch - 7 }, 'classic');
  }
  if (s.notes) notesBlock(c, c.x, c.w, bottom + 2, c.y + c.h);
}

/** Two weeks on one page: two rows of seven days on a wide page, two columns of seven days on a tall one. */
function weekTwoPage(c: Ctx, first: Date): void {
  const { s } = c;
  const last = addDays(first, 13);
  const top = c.y + heading(c, `${shortDate(first, s.locale)} – ${shortDate(last, s.locale)} ${last.getUTCFullYear()}`);
  const bottom = c.y + c.h - (s.notes ? NOTES_H + 4 : 0);
  if (s.notes) notesBlock(c, c.x, c.w, bottom + 4, c.y + c.h);
  const th = theme(c);
  const dayLabel = (day: Date) => ({ name: weekdayName(day.getUTCDay(), s.locale, s.landscape ? 'short' : 'long'), number: String(day.getUTCDate()), weekend: day.getUTCDay() === 0 || day.getUTCDay() === 6 });
  const gap = 5;
  for (let week = 0; week < 2; week += 1) {
    if (s.landscape) {
      const h = (bottom - top - gap) / 2;
      const y = top + week * (h + gap);
      const colW = c.w / 7;
      for (let i = 0; i < 7; i += 1) {
        const label = dayLabel(addDays(first, week * 7 + i));
        const x = c.x + i * colW;
        if (label.weekend) rect(c, x, y, colW, h, th.tint);
        rect(c, x, y, colW, 6.5, th.accent);
        text(c, x + 1.5, y + 4.7, 8, `${label.name} ${label.number}`, true, 'start', '#ffffff');
        line(c, x, y, x, y + h, c.weight * 0.8);
        ruled(c, x + 1, x + colW - 1, y + 7, y + h, 7);
      }
      line(c, c.x + c.w, y, c.x + c.w, y + h, c.weight * 0.8);
      line(c, c.x, y + h, c.x + c.w, y + h, c.weight * 1.2);
    } else {
      const colW = (c.w - gap) / 2;
      const x = c.x + week * (colW + gap);
      const rowH = (bottom - top) / 7;
      for (let i = 0; i < 7; i += 1) {
        const label = dayLabel(addDays(first, week * 7 + i));
        const y = top + i * rowH;
        if (label.weekend) rect(c, x, y, colW, rowH, th.tint);
        rect(c, x, y, 22, 6, th.accent);
        text(c, x + 1.5, y + 4.4, 7.5, `${label.name} ${label.number}`, true, 'start', '#ffffff');
        line(c, x, y, x + colW, y, c.weight);
        ruled(c, x + 1, x + colW, y + 6.5, y + rowH, 7);
      }
      line(c, x, bottom, x + colW, bottom, c.weight * 1.2);
    }
  }
}

/** A week over two pages: Monday to Thursday on the first, the rest and a notes block on the second. */
function weekSpreadPage(c: Ctx, first: Date, part: 0 | 1): void {
  const { s } = c;
  const last = addDays(first, 6);
  const top = c.y + heading(c, `${shortDate(first, s.locale)} – ${shortDate(last, s.locale)} ${last.getUTCFullYear()}`);
  const th = theme(c);
  const rows = 4;
  const rowH = (c.y + c.h - top) / rows;
  for (let r = 0; r < rows; r += 1) {
    const y = top + r * rowH;
    const dayIndex = part === 0 ? r : 4 + r;
    line(c, c.x, y, c.x + c.w, y, r === 0 ? c.weight * 1.6 : c.weight);
    if (dayIndex > 6) {
      section(c, c.x, y + 6, c.w, 'Notes and goals');
      ruled(c, c.x, c.x + c.w, y + 7, y + rowH, 8);
      continue;
    }
    const day = addDays(first, dayIndex);
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    if (weekend) rect(c, c.x, y + 0.4, 28, rowH - 0.4, th.tint);
    text(c, c.x + 2, y + 8, 12, weekdayName(day.getUTCDay(), s.locale, 'long'), true, 'start', weekend ? th.accent : TEXT);
    text(c, c.x + 2, y + 16, 14, String(day.getUTCDate()), false, 'start', GREY);
    ruled(c, c.x + 32, c.x + c.w, y + 1, y + rowH, 8);
  }
  line(c, c.x, c.y + c.h, c.x + c.w, c.y + c.h, c.weight * 1.6);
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

const yearFirst = (s: PlannerSettings): number => Math.min(12, Math.max(1, Math.round(s.yearStart ?? 1)));
/** "2026", or "2026–27" when the year does not start in January. */
const yearTitle = (s: PlannerSettings): string => (yearFirst(s) === 1 ? String(s.year) : `${s.year}–${String(s.year + 1).slice(2)}`);

function yearPage(c: Ctx): void {
  const { s } = c;
  const design = designOf(s);
  if (design === 'grid' && s.landscape) return yearGrid(c);
  const modern = design === 'modern';
  const th = theme(c);
  const top = c.y + heading(c, yearTitle(s));
  const cols = s.landscape ? 4 : 3;
  const rows = 12 / cols;
  const gap = 5;
  const cellW = (c.w - gap * (cols - 1)) / cols;
  const bottom = c.y + c.h - (s.notes ? NOTES_H + 4 : 0);
  const cellH = (bottom - top - gap * (rows - 1)) / rows;
  if (s.notes) notesBlock(c, c.x, c.w, bottom + 4, c.y + c.h);
  for (let m = 0; m < 12; m += 1) {
    const [my, mm] = shiftMonth(s.year, yearFirst(s), m);
    const x = c.x + (m % cols) * (cellW + gap);
    const y = top + Math.floor(m / cols) * (cellH + gap);
    const dayW = cellW / 7;
    const offset = (firstWeekday(my, mm) - s.weekStart + 7) % 7;
    const rowH = Math.min(5.2, (cellH - 14) / 6);
    if (modern) {
      for (let d = 0; d < 7; d += 1) { const wd = (s.weekStart + d) % 7; if (wd === 0 || wd === 6) rect(c, x + d * dayW, y + 12.5, dayW, cellH - 12.5, th.tint); }
      rect(c, x, y, cellW, 6.5, th.accent);
      text(c, x + 1.5, y + 4.7, 9.5, monthName(my, mm, s.locale), true, 'start', '#ffffff');
    } else {
      text(c, x, y + 4.5, 9.5, monthName(my, mm, s.locale), true);
      line(c, x, y + 6.5, x + cellW, y + 6.5, c.weight * 1.4);
    }
    for (let d = 0; d < 7; d += 1) text(c, x + d * dayW + dayW / 2, y + 11, 6, weekdayName((s.weekStart + d) % 7, s.locale, 'narrow'), true, 'middle');
    for (let day = 1; day <= daysInMonth(my, mm); day += 1) {
      const index = offset + day - 1;
      text(c, x + (index % 7) * dayW + dayW / 2, y + 16 + Math.floor(index / 7) * rowH, 6.5, String(day), false, 'middle');
    }
  }
}

/** Months across and dates down, with the weekday beside each date. Landscape only. */
function yearGrid(c: Ctx): void {
  const { s } = c;
  const th = theme(c);
  const top = c.y + heading(c, yearTitle(s));
  const headH = 7;
  const colW = c.w / 12;
  const rowH = (c.y + c.h - top - headH) / 31;
  const size = Math.min(6.5, rowH * 1.35);
  for (let m = 0; m < 12; m += 1) {
    const [my, mm] = shiftMonth(s.year, yearFirst(s), m);
    const x = c.x + m * colW;
    const days = daysInMonth(my, mm);
    const first = firstWeekday(my, mm);
    for (let day = 1; day <= 31; day += 1) {
      const y = top + headH + (day - 1) * rowH;
      const wd = (first + day - 1) % 7;
      if (day > days) rect(c, x, y, colW - 0.6, rowH, '#f0f0f0');
      else if (wd === 0 || wd === 6) rect(c, x, y, colW - 0.6, rowH, th.tint);
    }
    rect(c, x, top, colW - 0.6, headH, th.accent);
    text(c, x + (colW - 0.6) / 2, top + 4.9, 7.5, monthName(my, mm, s.locale), true, 'middle', '#ffffff');
    for (let day = 1; day <= days; day += 1) {
      const y = top + headH + (day - 1) * rowH;
      text(c, x + 1.2, y + rowH - 1.3, size, String(day), true);
      text(c, x + colW - 1.8, y + rowH - 1.3, size * 0.85, weekdayName((first + day - 1) % 7, s.locale, 'narrow'), false, 'end', GREY);
    }
  }
  for (let day = 0; day <= 31; day += 1) line(c, c.x, top + headH + day * rowH, c.x + c.w, top + headH + day * rowH, c.weight * 0.4, '#bdbdbd');
}


// ---------- Colourful templates ----------
// Each one draws its own background and artwork from plain shapes, then the month grid with the person's number choices.

const FANCY = new Set(['books', 'arcade', 'boho', 'forest', 'sunny', 'editorial', 'kitchen', 'bold', 'blossom']);

const textF = (c: Ctx, x: number, y: number, size: number, value: string, color: string, o: { bold?: boolean; anchor?: 'start' | 'middle' | 'end'; font?: 'serif' | 'elegant' | 'rounded' | 'mono' } = {}) =>
  c.items.push({ t: 'text', x: r3(x), y: r3(y), size, text: value, c: color, bold: o.bold ?? false, anchor: o.anchor ?? 'start', ...(o.font ? { font: o.font } : {}) });
const box = (c: Ctx, x: number, y: number, w: number, h: number, color: string, weight = c.weight) => {
  line(c, x, y, x + w, y, weight, color); line(c, x, y + h, x + w, y + h, weight, color); line(c, x, y, x, y + h, weight, color); line(c, x + w, y, x + w, y + h, weight, color);
};
const dot = (c: Ctx, x: number, y: number, r: number, color: string) => c.items.push({ t: 'dot', x: r3(x), y: r3(y), r: r3(r), c: color });
/** Ruled lines in a colour, from y1 down to y2. */
const rules = (c: Ctx, x1: number, x2: number, y1: number, y2: number, step: number, color: string) => { for (let y = y1 + step; y <= y2 + 1e-6; y += step) line(c, x1, y, x2, y, c.weight * 0.7, color); };
/** A half disc or a band of one (rOut to rIn), sitting on baseY, built from thin rows. */
function arch(c: Ctx, cx: number, baseY: number, rOut: number, rIn: number, color: string): void {
  for (let y = 0; y < rOut; y += 0.6) {
    const dxOut = Math.sqrt(rOut * rOut - y * y);
    const dxIn = y < rIn ? Math.sqrt(rIn * rIn - y * y) : 0;
    if (dxIn === 0) rect(c, cx - dxOut, baseY - y - 0.8, dxOut * 2, 0.85, color);
    else { rect(c, cx - dxOut, baseY - y - 0.8, dxOut - dxIn, 0.85, color); rect(c, cx + dxIn, baseY - y - 0.8, dxOut - dxIn, 0.85, color); }
  }
}
/** A small repeatable pseudo-random number, so decorations sit in the same places every time. */
const seeded = (seed: number) => { let v = seed; return () => { v = (v * 9301 + 49297) % 233280; return v / 233280; }; };

interface GridLook {
  number: NumDefault; weekendNumber?: string; tint?: string; cell?: string; band?: string; bandText?: string; weekdayColor?: string; lines?: string; headH?: number; weekendBand?: string; weekdayBold?: boolean;
}

/** The month grid for the colourful templates. Date numbers follow the person's size, colour, weight, position and shape. */
function fancyGrid(c: Ctx, year: number, month: number, area: Box, look: GridLook): void {
  const { s } = c;
  const wkW = s.weekNumbers ? 6.5 : 0;
  const b: Box = { x: area.x + wkW, y: area.y, w: area.w - wkW, h: area.h };
  const offset = (firstWeekday(year, month) - s.weekStart + 7) % 7;
  const days = daysInMonth(year, month);
  const rows = Math.ceil((offset + days) / 7);
  const headH = look.headH ?? 7;
  const cellW = b.w / 7;
  const cellH = (b.h - headH) / rows;
  const top = b.y + headH;
  const weekend = (d: number) => { const day = (s.weekStart + d) % 7; return day === 0 || day === 6; };
  if (look.cell) rect(c, b.x, top, b.w, rows * cellH, look.cell);
  if (look.tint) for (let d = 0; d < 7; d += 1) if (weekend(d)) rect(c, b.x + d * cellW, top, cellW, rows * cellH, look.tint);
  if (look.band) rect(c, b.x, b.y, b.w, headH, look.band);
  for (let d = 0; d < 7; d += 1) {
    if (look.weekendBand && weekend(d)) rect(c, b.x + d * cellW, b.y, cellW, headH, look.weekendBand);
    textF(c, b.x + d * cellW + cellW / 2, b.y + headH * 0.68, 7.5, weekdayName((s.weekStart + d) % 7, s.locale, cellW >= 24 ? 'long' : 'short'), look.bandText ?? look.weekdayColor ?? TEXT, { bold: look.weekdayBold ?? true, anchor: 'middle' });
  }
  if (look.lines) {
    for (let r = 0; r <= rows; r += 1) line(c, b.x, top + r * cellH, b.x + b.w, top + r * cellH, c.weight * 0.6, look.lines);
    for (let d = 0; d <= 7; d += 1) line(c, b.x + d * cellW, top, b.x + d * cellW, top + rows * cellH, c.weight * 0.6, look.lines);
  }
  if (s.weekNumbers) textF(c, area.x + 3, b.y + headH * 0.68, 6, 'Wk', GREY, { anchor: 'middle' });
  for (let day = 1; day <= days; day += 1) {
    const index = offset + day - 1;
    const col = index % 7;
    dayNumber(c, b.x + col * cellW, top + Math.floor(index / 7) * cellH, cellW, cellH, day, { ...look.number, color: weekend(col) && look.weekendNumber ? look.weekendNumber : look.number.color });
  }
  monthExtras(c, year, month, { x: b.x, top, w: cellW, h: cellH, offset, rows, wkX: area.x });
}

function fancyPage(c: Ctx, year: number, month: number, id: string): void {
  // The editorial page is made for week numbers; they stay unless the person has chosen otherwise.
  if (id === 'editorial' && c.s.weekNumbers === undefined) c.s = { ...c.s, weekNumbers: true };
  const { s } = c;
  const W = c.w + 2 * c.x;
  const H = c.h + 2 * c.y;
  const x0 = c.x; const x1 = c.x + c.w; const y0 = c.y; const y1 = c.y + c.h;
  const name = monthName(year, month, s.locale);
  const k = s.landscape ? 0.5 : 1;
  const typed = s.title.trim();
  const mm = String(month).padStart(2, '0');
  const notes = s.notes;

  if (id === 'books') {
    const green = '#1f3d36'; const gold = '#d9a21b'; const brown = '#8a5a35';
    rect(c, 0, 0, W, H, '#f6efe0'); rect(c, 0, 0, W, 5, green);
    textF(c, x0, y0 + 3, 6.5, `${year}  ·  ${(typed || 'A year of books').toUpperCase()}`, '#9a7b2f', { bold: true });
    textF(c, x0, y0 + 19, 38, name, green, { bold: true, font: 'elegant' });
    textF(c, x1, y0 + 19, 38, mm, gold, { bold: true, anchor: 'end', font: 'elegant' });
    const shelfY = y0 + 24 + 38 * k;
    const heights = [14, 15, 21, 24, 9, 21, 18, 25, 17, 22, 10];
    let bx = x0;
    const bw = (c.w * 0.64) / heights.length;
    heights.forEach((h, i) => { const hh = h * 1.3 * k + 2; box(c, bx + i * bw, shelfY - hh, bw - 0.5, hh, green, c.weight); });
    rect(c, x0 - 2, shelfY, c.w * 0.64 + 2, 1.6, brown);
    textF(c, x1, shelfY - 16 * k, 5.8, 'Colour a spine for every book', GREY, { anchor: 'end' });
    textF(c, x1, shelfY - 16 * k + 3.6, 5.8, 'you finish this month.', GREY, { anchor: 'end' });
    bx = 0;
    const gridTop = shelfY + 8;
    const footH = notes ? 50 * Math.max(k, 0.6) : 0;
    fancyGrid(c, year, month, { x: x0, y: gridTop, w: c.w, h: y1 - footH - gridTop - (notes ? 6 : 0) }, { number: { size: 11, bold: true, color: green, pos: 'left' }, weekendNumber: '#9a7b2f', tint: '#f9eed3', cell: '#fffaf0', band: green, bandText: '#ffffff', weekendBand: gold, lines: '#efe5cc' });
    if (notes) {
      const fy = y1 - footH + 2;
      line(c, x0, fy, x1, fy, c.weight * 1.4, green);
      textF(c, x0, fy + 6, 6.5, 'BOOKS THIS MONTH', '#9a7b2f', { bold: true });
      textF(c, x0 + c.w * 0.58, fy + 6, 6.5, 'LINES TO KEEP', '#9a7b2f', { bold: true });
      const tw = c.w * 0.54;
      rect(c, x0, fy + 9, tw, 6, green);
      [['TITLE', 0.02], ['AUTHOR', 0.4], ['PAGES', 0.72], ['DONE', 0.87]].forEach(([label, f]) => textF(c, x0 + tw * (f as number), fy + 13.2, 6, String(label), '#ffffff', { bold: true }));
      rules(c, x0, x0 + tw, fy + 15, y1, 6.5, '#e3d8bb');
      rules(c, x0 + c.w * 0.58, x1, fy + 9, y1, 6.5, '#cbbd96');
    }
    return;
  }

  if (id === 'arcade') {
    const ink = '#070714';
    rect(c, 0, 0, W, H, '#f0e9ff'); rect(c, 0, 0, W, 5 + (y0 + 70 * k + 40), ink);
    textF(c, x0, y0 + 2, 6, `1UP  ${String(year).padStart(6, '0')}`, '#22d3ee', { bold: true, font: 'mono' });
    textF(c, x1, y0 + 2, 6, 'CREDIT 01', '#22d3ee', { bold: true, anchor: 'end', font: 'mono' });
    const sy = y0 + 6; const sh = 62 * k + 8; const sx = x0; const sw = c.w;
    rect(c, sx - 1.5, sy - 1.5, sw + 3, sh + 3, '#6d28d9'); rect(c, sx, sy, sw, sh, '#1a0b4d');
    const bands = [['#1a0b4d', 0.0], ['#6d28d9', 0.18], ['#a84fd8', 0.36], ['#f472b6', 0.52]];
    bands.forEach(([col, f]) => rect(c, sx, sy + (f as number) * sh, sw, sh * 0.2, String(col)));
    const hz = sy + sh * 0.62; // horizon
    for (let i = 0; i < 6; i += 1) rect(c, sx, hz + (i * (sy + sh - hz)) / 6, sw, (sy + sh - hz) / 6, i % 2 ? '#15803d' : '#166534');
    rect(c, sx + sw * 0.4, hz - sh * 0.22, sw * 0.2, sh * 0.22, '#f5ee1f'); rect(c, sx + sw * 0.43, hz - sh * 0.3, sw * 0.14, sh * 0.1, '#f5ee1f');
    rect(c, sx + sw * 0.07, hz - sh * 0.2, sw * 0.1, sh * 0.2, '#2a1566'); rect(c, sx + sw * 0.8, hz - sh * 0.22, sw * 0.14, sh * 0.22, '#2a1566');
    const road = (t: number) => { const y = hz + t * (sy + sh - hz); const half = sw * (0.04 + 0.26 * t); return { y, half }; };
    for (let i = 0; i < 12; i += 1) { const a = road(i / 12); const b2 = road((i + 1) / 12); rect(c, sx + sw / 2 - b2.half, a.y, b2.half * 2, b2.y - a.y + 0.2, '#3b3552'); rect(c, sx + sw / 2 - b2.half - 1.2, a.y, 1.3, b2.y - a.y + 0.2, i % 2 ? '#ffffff' : '#d93a3a'); rect(c, sx + sw / 2 + b2.half - 0.1, a.y, 1.3, b2.y - a.y + 0.2, i % 2 ? '#ffffff' : '#d93a3a'); }
    rect(c, sx + sw / 2 - 1, hz + (sy + sh - hz) * 0.3, 2, 5, '#f5ee1f'); rect(c, sx + sw / 2 - 1, hz + (sy + sh - hz) * 0.6, 2, 7, '#f5ee1f');
    const cy = sy + sh - 15;
    rect(c, sx + sw / 2 - 7, cy, 14, 6, '#f43f9a'); rect(c, sx + sw / 2 - 4, cy - 3, 8, 3.2, '#f43f9a'); rect(c, sx + sw / 2 - 3, cy - 1.5, 6, 1.8, '#0ea5b7');
    rect(c, sx + sw / 2 - 8, cy + 4.5, 3.5, 4.5, '#1b1330'); rect(c, sx + sw / 2 + 4.5, cy + 4.5, 3.5, 4.5, '#1b1330');
    const ty = sy + sh + 16;
    textF(c, x0, ty, 24, name.toUpperCase(), '#f5ee1f', { bold: true, font: 'mono' });
    textF(c, x1, ty, 24, String(year), '#22d3ee', { bold: true, anchor: 'end', font: 'mono' });
    textF(c, x0, ty + 8, 7, `WORLD ${month}-1  ·  ${(typed || 'Turbo track').toUpperCase()}`, '#22d3ee', { bold: true, font: 'mono' });
    rect(c, x1 - c.w * 0.3, ty + 5, c.w * 0.3, 2.6, '#2a1566'); rect(c, x1 - c.w * 0.3, ty + 5, (c.w * 0.3 * month) / 12, 2.6, '#f5ee1f');
    const gridTop = sy + sh + 31;
    rect(c, 0, gridTop - 3, W, 1.6, '#6d28d9');
    const footH = notes ? 14 : 0;
    fancyGrid(c, year, month, { x: x0, y: gridTop + 1, w: c.w, h: y1 - footH - gridTop - 1 }, { number: { size: 11, bold: true, color: '#1b1330', pos: 'center' }, weekendNumber: '#6d28d9', tint: '#d3f9fd', cell: '#ffffff', band: ink, bandText: '#f5ee1f', weekendBand: ink, lines: '#7c3aed', headH: 6 });
    if (notes) ['BIG QUEST', 'SIDE QUEST', 'BOSS DAY'].forEach((label, i) => { const w3 = (c.w - 12) / 3; const x = x0 + i * (w3 + 6); textF(c, x, y1 - 8, 5.5, label, i === 2 ? '#d1237a' : '#0e7490', { bold: true, font: 'mono' }); line(c, x, y1 - 1.5, x + w3, y1 - 1.5, c.weight, '#8b5cf6'); });
    return;
  }

  if (id === 'boho') {
    const terra = '#c4623c'; const sand = '#f5ece1';
    rect(c, 0, 0, W, H, sand);
    const ph = 92 * k + 10;
    rect(c, x0, y0 + 6, c.w, ph, '#c9886a');
    const cx = x0 + c.w / 2; const base = y0 + 6 + ph - 6;
    const R = ph * 0.62;
    arch(c, cx, base, R, 0, '#f7e3c0');
    arch(c, cx, base, R * 0.72, R * 0.62, '#e9b873'); arch(c, cx, base, R * 0.62, R * 0.52, '#b4c4a6'); arch(c, cx, base, R * 0.52, R * 0.42, '#c9a8b5');
    rect(c, x0, base, c.w, 6, '#c9886a');
    [[cx - R * 1.3, 1], [cx + R * 1.2, 0]].forEach(([px, left]) => { rect(c, px as number - 4, base - 9, 8, 9, left ? '#b5562f' : '#e2b68f'); dot(c, px as number - 3, base - 15, 2.6, '#2f5d3a'); dot(c, px as number + 2.6, base - 17, 2.4, '#3b6e44'); dot(c, px as number, base - 12, 2.2, '#2f5d3a'); });
    dot(c, cx - R * 1.35, base - 20, 2.4, '#e6a52e');
    [[cx - R * 1.1, base - R * 0.95, 5], [cx - R * 0.95, base - R * 0.95 + 1.5, 4.2], [cx - R * 1.28, base - R * 0.95 + 1.5, 3.6]].forEach(([x, y, r]) => dot(c, x as number, y as number, r as number, '#ffffff'));
    const ty = y0 + 6 + ph + 16;
    textF(c, x0 + 1, ty, 28, name, terra, { bold: true, font: 'elegant' });
    textF(c, x1, ty, 18, String(year), '#8d8478', { anchor: 'end', font: 'elegant' });
    line(c, x0, ty + 4, x1, ty + 4, c.weight, '#dccdb8');
    const footH = notes ? 30 : 0;
    fancyGrid(c, year, month, { x: x0, y: ty + 7, w: c.w, h: y1 - footH - ty - 7 }, { number: { size: 12, bold: false, color: '#3a3128', pos: 'center' }, weekendNumber: terra, weekdayColor: terra, headH: 7 });
    if (notes) { textF(c, x0, y1 - footH + 6, 6.5, 'NOTES', terra, { bold: true }); rules(c, x0, x1, y1 - footH + 6, y1, 7, '#dccdb8'); }
    return;
  }

  if (id === 'forest') {
    const green = '#2f5d3a'; const cream = '#f4ecd6'; const deep = '#1f4a2e';
    rect(c, 0, 0, W, H, green);
    const rnd = seeded(7 + month);
    const topArea = H * 0.5;
    const cardTop = y0 + topArea + 2 * (1 - k);
    for (let i = 0; i < 44; i += 1) { const x = rnd() * W; const y = 4 + rnd() * (cardTop - 14); const kind = i % 4; if (kind === 0) { dot(c, x, y, 3 + rnd() * 3, '#86a94b'); dot(c, x + 1, y - 1, 1.5, '#6f9a3d'); } else if (kind === 1) { rect(c, x - 1, y, 2.2, 5, '#f3e6c8'); dot(c, x, y, 4, '#f08a3c'); dot(c, x - 1.5, y - 0.8, 0.9, '#fff3dd'); dot(c, x + 1.3, y - 1.4, 0.8, '#fff3dd'); } else if (kind === 2) { dot(c, x, y, 2.6, '#8a5a35'); dot(c, x, y - 2, 2.2, '#6b4226'); } else dot(c, x, y, 1.1, '#f3e6c8'); }
    // an owl
    const ox = x1 - 40; const oy = y0 + topArea * 0.32;
    dot(c, ox, oy, 12, '#9a6b3f'); dot(c, ox, oy + 4, 8, '#e8d4a8'); dot(c, ox - 5, oy - 4, 4.6, '#fff4d6'); dot(c, ox + 5, oy - 4, 4.6, '#fff4d6'); dot(c, ox - 5, oy - 4, 2, '#3a2412'); dot(c, ox + 5, oy - 4, 2, '#3a2412'); dot(c, ox, oy, 1.4, '#e08a2a');
    const cardH = y1 - cardTop;
    rect(c, x0, cardTop, c.w, cardH, cream);
    dot(c, x0 + 1, cardTop, 5, '#e8982e'); textF(c, x0 + 1, cardTop + 1.4, 5, mm, deep, { bold: true, anchor: 'middle' });
    textF(c, x0 + 6, cardTop + 17, 24, name, deep, { bold: true, font: 'rounded' });
    textF(c, x1 - 4, cardTop + 25, 9, String(year), '#4f8a3b', { bold: true, anchor: 'end' });
    for (let i = 0; i < 12; i += 1) { const px = x1 - 4 - (11 - i) * 5.6; if (i < month - 1) dot(c, px, cardTop + 9, 1.9, deep); else if (i === month - 1) dot(c, px, cardTop + 9, 1.9, '#e8982e'); else c.items.push({ t: 'ring', x: r3(px), y: r3(cardTop + 9), r: 1.9, w: c.weight * 0.6, c: '#b9b09a' }); }
    line(c, x0 + 6, cardTop + 29, x1 - 4, cardTop + 29, c.weight * 0.6, '#cfc7b0');
    const footH = notes ? 52 * Math.max(k, 0.55) : 0;
    fancyGrid(c, year, month, { x: x0 + 5, y: cardTop + 31, w: c.w - 10, h: y1 - footH - cardTop - 33 }, { number: { size: 11, bold: true, color: '#243a2a', pos: 'center' }, weekendNumber: '#b9462a', weekdayColor: deep, headH: 6 });
    if (notes) {
      const fy = y1 - footH + 3; const hw = (c.w - 14) / 2;
      textF(c, x0 + 5, fy + 3, 6, 'GOALS', deep, { bold: true }); textF(c, x0 + 9 + hw, fy + 3, 6, 'TO-DO', deep, { bold: true });
      for (let i = 0; i < 3; i += 1) { const ly = fy + 12 + i * 8; c.items.push({ t: 'ring', x: x0 + 7.5, y: r3(ly - 1.6), r: 1.8, w: c.weight, c: deep }); line(c, x0 + 11, ly, x0 + 5 + hw, ly, c.weight * 0.6, '#cfc7b0'); }
      for (let i = 0; i < 5; i += 1) { const ly = fy + 12 + i * 7.4; box(c, x0 + 9 + hw, ly - 3.2, 3.2, 3.2, deep, c.weight * 0.8); line(c, x0 + 14.5 + hw, ly, x1 - 5, ly, c.weight * 0.6, '#cfc7b0'); }
      textF(c, x0 + 5, fy + 40, 6, 'MY REWARD', deep, { bold: true }); line(c, x0 + 5, fy + 46, x0 + 5 + hw, fy + 46, c.weight * 0.6, '#cfc7b0');
    }
    return;
  }

  if (id === 'sunny') {
    const navy = '#0b3d91'; const sky = '#8fd0ff'; const yel = '#ffd54a';
    rect(c, 0, 0, W, H, '#ffffff');
    const ph = 105 * k + 8;
    rect(c, 0, 0, W, y0 + ph, sky); rect(c, 0, y0 + ph, W, 2.2, yel);
    dot(c, x1 - 30, y0 + 28 * k + 14, 14 * Math.max(k, 0.6), '#ffe27a');
    const cloud = (x: number, y: number, r: number) => { [[0, 0, r], [-r * 0.9, r * 0.3, r * 0.7], [r * 0.9, r * 0.3, r * 0.75], [r * 1.8, r * 0.45, r * 0.55]].forEach(([dx, dy, rr]) => dot(c, x + (dx as number), y + (dy as number), rr as number, '#ffffff')); rect(c, x - r * 1.6, y + r * 0.3, r * 3.8, r * 0.7, '#ffffff'); };
    cloud(x0 + 18, y0 + 20, 8); cloud(x1 - 38, y0 + 14, 6); cloud(x0 + c.w * 0.45, y0 + ph - 18, 7);
    // umbrella
    const ux = x0 + c.w * 0.4; const uy = y0 + ph * 0.62;
    arch(c, ux, uy, 34 * Math.max(k, 0.6), 0, '#ffd54a'); line(c, ux, uy, ux, uy + 30 * Math.max(k, 0.6), c.weight * 3, navy);
    for (let i = -2; i <= 2; i += 1) line(c, ux, uy - 34 * Math.max(k, 0.6), ux + i * 13 * Math.max(k, 0.6), uy, c.weight, navy);
    for (let i = 0; i < 14; i += 1) { const rx = ux - 38 + ((i * 37) % 76); const ry = uy + 6 + ((i * 53) % 30); dot(c, rx, ry, 1.1, '#e8f6ff'); }
    rect(c, ux - 42, y0 + ph - 8, 84, 2.4, '#bfe4ff');
    const ty = y0 + ph + 17;
    textF(c, x0, ty, 28, name, navy, { bold: true, font: 'rounded' });
    textF(c, x1, ty, 28, String(year), '#1565c0', { bold: true, anchor: 'end', font: 'rounded' });
    const footH = notes ? 34 : 0;
    fancyGrid(c, year, month, { x: x0, y: ty + 5, w: c.w, h: y1 - footH - ty - 5 }, { number: { size: 11, bold: true, color: navy, pos: 'center' }, weekendNumber: '#1565c0', cell: '#e8f4ff', band: yel, bandText: navy, headH: 6.5 });
    if (notes) { textF(c, x0, y1 - footH + 6, 6.5, 'NOTES', '#1565c0', { bold: true }); rules(c, x0, x1, y1 - footH + 6, y1, 7.5, '#8fb8e8'); dot(c, x1 - 4, y1 - footH + 5, 2, '#5aa9e6'); [[-4.5, -2.6], [-1.5, -4.4], [1.5, -4.4], [4.5, -2.6]].forEach(([dx, dy]) => dot(c, x1 - 4 + (dx as number), y1 - footH + 5 + (dy as number), 0.9, '#5aa9e6')); }
    return;
  }

  if (id === 'editorial') {
    const red = '#c62828';
    rect(c, 0, 0, W, H, '#ffffff');
    const ty = y0 + 34 * k + 20;
    rect(c, x0, ty - 25, 3.4, 25, red);
    textF(c, x0 + 7, ty - 1, 40, name, '#111111', { bold: true, font: 'elegant' });
    textF(c, x1, ty - 1, 18, String(year), '#8d8d8d', { anchor: 'end', font: 'elegant' });
    if (typed) textF(c, x1, ty - 12, 8, typed, red, { bold: true, anchor: 'end' });
    line(c, x0, ty + 1, x1, ty + 1, c.weight * 2.4, '#111111');
    const footH = notes ? 58 * Math.max(k, 0.6) : 0;
    fancyGrid(c, year, month, { x: x0, y: ty + 3, w: c.w, h: y1 - footH - ty - 5 }, { number: { size: 16, bold: true, color: '#111111', pos: 'center' }, weekendNumber: '#7a7a7a', weekdayColor: '#7a7a7a', lines: '#d9d9d9', headH: 7, weekdayBold: true });
    if (notes) {
      const fy = y1 - footH + 4;
      line(c, x0, fy, x1, fy, c.weight * 1.6, '#111111');
      const hw = (c.w - 12) / 2;
      textF(c, x0, fy + 8, 6.5, 'EXAMS & DEADLINES', red, { bold: true }); textF(c, x0 + hw + 12, fy + 8, 6.5, 'THIS MONTH I WILL', red, { bold: true });
      rules(c, x0, x0 + hw, fy + 8, y1, 7.2, '#cfcfcf');
      for (let i = 0; i < 6; i += 1) { const ly = fy + 15.2 + i * 7.2; if (ly > y1) break; box(c, x0 + hw + 12, ly - 3.4, 3, 3, '#555555', c.weight * 0.8); line(c, x0 + hw + 17, ly, x1, ly, c.weight * 0.7, '#cfcfcf'); }
    }
    return;
  }

  if (id === 'kitchen') {
    const green = '#2f6b3f'; const rust = '#b5482a';
    rect(c, 0, 0, W, H, '#f5f0e1');
    const ph = 92 * k + 8;
    rect(c, x0, y0 + 4, c.w, ph, '#fffbe9');
    const rnd = seeded(31 + month);
    const slices: Array<[number, number, number]> = [[0.1, 0.25, 8], [0.28, 0.2, 7], [0.14, 0.62, 7], [0.42, 0.72, 7], [0.88, 0.2, 6.5], [0.62, 0.12, 5]];
    slices.forEach(([fx, fy2, r]) => { const px = x0 + fx * c.w; const py = y0 + 4 + fy2 * ph; dot(c, px, py, r, '#f28a1d'); dot(c, px, py, r * 0.78, '#ffc069'); for (let a = 0; a < 6; a += 1) line(c, px, py, px + Math.cos(a * 1.047) * r * 0.78, py + Math.sin(a * 1.047) * r * 0.78, 0.35, '#f28a1d'); });
    [[0.48, 0.3, 8, '#3f8a4a'], [0.34, 0.5, 7, '#2f6b3f'], [0.22, 0.46, 6, '#4a9a52']].forEach(([fx, fy2, r, col]) => { for (let i = 0; i < 5; i += 1) dot(c, x0 + (fx as number) * c.w + (rnd() - 0.5) * (r as number) * 1.6, y0 + 4 + (fy2 as number) * ph + (rnd() - 0.5) * (r as number) * 1.6, (r as number) * 0.5, String(col)); });
    dot(c, x0 + c.w * 0.74, y0 + 4 + ph * 0.28, 7, '#8e1f4a'); dot(c, x0 + c.w * 0.74 + 1.6, y0 + 4 + ph * 0.28 - 1.2, 1.2, '#e9a7bd'); dot(c, x0 + c.w * 0.66, y0 + 4 + ph * 0.48, 5.5, '#6a1737');
    const bowlY = y0 + 4 + ph * 0.84;
    rect(c, x0 + c.w * 0.6, bowlY - 12, c.w * 0.32, 12, '#3f8a4a'); rect(c, x0 + c.w * 0.6 + 1.5, bowlY - 14.5, c.w * 0.32 - 3, 3, '#e9d57a'); rect(c, x0 + c.w * 0.6 + 4, bowlY - 14.5, 2, 1.2, '#e08a2a'); rect(c, x0 + c.w * 0.6 + 14, bowlY - 13.8, 2, 1.2, '#e08a2a');
    const ty = y0 + 4 + ph + 15;
    textF(c, x0, ty, 28, name, green, { bold: true, font: 'rounded' });
    textF(c, x1, ty, 28, String(year), '#3f8a4a', { bold: true, anchor: 'end', font: 'rounded' });
    const footH = notes ? 46 : 0;
    fancyGrid(c, year, month, { x: x0, y: ty + 4, w: c.w, h: y1 - footH - ty - 4 }, { number: { size: 11, bold: true, color: green, pos: 'center' }, weekendNumber: rust, weekdayColor: green, headH: 6 });
    if (notes) {
      const fy = y1 - footH + 4;
      rect(c, x0, fy, c.w, footH - 4, '#ebe2c6');
      dot(c, x0 + 14, fy + (footH - 4) / 2, 9, '#4a9a52'); line(c, x0 + 14, fy + (footH - 4) / 2 + 4, x0 + 14, fy + (footH - 4) / 2 - 3, c.weight * 1.3, '#ffffff'); dot(c, x0 + 11.5, fy + (footH - 4) / 2 - 2, 2.3, '#ffffff'); dot(c, x0 + 16.8, fy + (footH - 4) / 2 - 3.2, 2.3, '#ffffff');
      textF(c, x0 + 28, fy + 7, 6, 'RECIPE OF THE MONTH', rust, { bold: true });
      rules(c, x0 + 28, x1 - 6, fy + 7, y1 - 4, 7, '#cdbf99');
    }
    return;
  }

  if (id === 'bold') {
    const blue = '#1170b5'; const navy = '#0d2a52';
    rect(c, 0, 0, W, H, '#ffffff');
    const hh = 75 * k + y0 + 28;
    rect(c, 0, 0, W, hh, blue);
    textF(c, x0, y0 + 20, 32, name, '#ffffff', { bold: true, font: 'rounded' });
    textF(c, x0, y0 + 30, 9, String(year).split('').join(' '), '#d6ecff', { bold: true });
    rect(c, x0, y0 + 36, 14, 1.4, '#8fcbff');
    const words = (typed || 'Small steps still move you forward.').split(/\s+/);
    const linesOut: string[] = []; let cur = '';
    words.forEach((w) => { if ((cur + ' ' + w).trim().length > 16 && cur) { linesOut.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) linesOut.push(cur);
    linesOut.slice(0, 4).forEach((l, i) => textF(c, x0, y0 + 50 + i * 11, 22, l, '#ffffff', { bold: true, font: 'rounded' }));
    const gt = hh + 4;
    const footH = notes ? 26 : 0;
    const gh = y1 - footH - gt;
    rect(c, x0 - 2, gt, c.w + 4, gh, '#e6f3fd');
    fancyGrid(c, year, month, { x: x0 + 2, y: gt + 2, w: c.w - 4, h: gh - 4 }, { number: { size: 12, bold: true, color: navy, pos: 'center' }, weekendNumber: blue, weekdayColor: navy, headH: 7 });
    if (notes) { textF(c, x0, y1 - footH + 7, 6.5, 'MY FOCUS THIS MONTH', blue, { bold: true }); rules(c, x0, x1, y1 - footH + 7, y1, 8, '#b9d9f0'); }
    return;
  }

  // blossom
  const rose = '#9b3a4f';
  rect(c, 0, 0, W, H, '#ece8ea');
  const ph = 66 * k + 12;
  rect(c, x0, y0 + 4, c.w, ph, '#ffffff');
  const rnd = seeded(91 + month);
  for (let i = 0; i < 9; i += 1) { const px = x0 + 14 + (i * (c.w - 28)) / 8; const py = y0 + 4 + ph / 2 + Math.sin(i * 1.7) * ph * 0.16; const r = 7 + rnd() * 5; dot(c, px - r * 1.1, py + r * 0.6, r * 0.45, '#9fb1a0'); dot(c, px + r * 1.0, py - r * 0.7, r * 0.4, '#b4c3b5'); dot(c, px, py, r, '#f4b9b0'); dot(c, px, py, r * 0.72, '#f9cfc7'); dot(c, px, py, r * 0.45, '#f2a39a'); dot(c, px, py, r * 0.16, '#d9857b'); }
  const ty = y0 + 4 + ph + 15;
  textF(c, x0, ty, 28, name, '#3d3438', { font: 'elegant' });
  textF(c, x1, ty, 28, String(year), rose, { anchor: 'end', font: 'elegant' });
  line(c, x0, ty + 4, x1, ty + 4, c.weight, '#c9bdc2');
  const footH = notes ? 40 : 0;
  rect(c, x0, ty + 6, c.w, y1 - footH - ty - 6, '#fdfcfc');
  fancyGrid(c, year, month, { x: x0 + 2, y: ty + 7, w: c.w - 4, h: y1 - footH - ty - 9 }, { number: { size: 11, bold: false, color: '#3d3438', pos: 'center' }, weekendNumber: rose, weekdayColor: '#3d3438', headH: 7 });
  if (notes) { textF(c, x0, y1 - footH + 7, 6.5, 'NOTES', rose, { bold: true }); rules(c, x0, x1, y1 - footH + 7, y1, 8, '#c9bdc2'); }
}

/** Builds every page of the planner. */
export function buildPlannerPages(settings: PlannerSettings): Sheet[] {
  // The colourful templates are made for an upright page, so they print portrait whatever the orientation says.
  const s: PlannerSettings = settings.kind === 'month' && FANCY.has(designOf(settings)) ? { ...settings, landscape: false } : settings;
  const size = PAGE_SIZES[s.page];
  const width = s.landscape ? size.height : size.width;
  const height = s.landscape ? size.width : size.height;
  const margin = Math.min(30, Math.max(4, s.margin));
  const color = inkOf(s);
  const weight = WEIGHTS[s.weight].mm;
  const count = Math.min(MAX_COUNT[s.kind], Math.max(1, Math.round(s.count)));
  const pages: Sheet[] = [];
  const start = parseIso(s.startDate) ?? new Date(Date.UTC(s.year, s.month - 1, 1));
  const design = designOf(s);
  // The three-month page, the two-week page and the two-page week change how many pages the count makes.
  const total = s.kind === 'month' && design === 'quarter' ? Math.ceil(count / 3) : s.kind === 'week' && design === 'twoweek' ? Math.ceil(count / 2) : s.kind === 'week' && design === 'spread' ? count * 2 : count;
  for (let i = 0; i < total; i += 1) {
    const ctx: Ctx = { s, x: margin, y: margin, w: width - 2 * margin, h: height - 2 * margin, color, weight, items: [] };
    if (s.kind === 'month') {
      const index = s.month - 1 + (design === 'quarter' ? i * 3 : i);
      if (FANCY.has(design)) fancyPage(ctx, s.year + Math.floor(index / 12), (index % 12) + 1, design);
      else if (design === 'quarter') quarterPage(ctx, s.year + Math.floor(index / 12), (index % 12) + 1);
      else monthPage(ctx, s.year + Math.floor(index / 12), (index % 12) + 1);
    } else if (s.kind === 'week' && design === 'twoweek') weekTwoPage(ctx, addDays(startOfWeek(start, s.weekStart), i * 14));
    else if (s.kind === 'week' && design === 'spread') weekSpreadPage(ctx, addDays(startOfWeek(start, s.weekStart), Math.floor(i / 2) * 7), (i % 2) as 0 | 1);
    else if (s.kind === 'week') weekPage(ctx, addDays(startOfWeek(start, s.weekStart), i * 7));
    else if (s.kind === 'day') dayPage(ctx, addDays(start, i));
    else yearPage(ctx);
    pages.push({ width, height, area: { x: margin, y: margin, w: ctx.w, h: ctx.h }, fixed: ctx.items, pageNumber: null });
  }
  return restyle(pages, s);
}
