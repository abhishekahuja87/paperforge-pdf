import type { Item, Sheet } from '../paper/geometry';
import { PAGE_SIZES, WEIGHTS } from '../paper/types';
import { inkOf, resolveTheme, restyle } from '../paper/style';
import { addDays, daysInMonth, firstWeekday, isoWeek, longDate, monthName, moonEvent, parseIso, shortDate, startOfWeek, weekdayName } from './dates';
import { buildMarkMap, type MarkDay } from './marks';
import { BINDING_MM, MAX_COUNT, NUM_SCALE, PLANNER_PAGES, designOf, isOff, type Mark, type NumPos, type PlannerSettings } from './types';

const TEXT = '#444444';
const r3 = (value: number) => Math.round(value * 1000) / 1000;

interface Ctx { s: PlannerSettings; x: number; y: number; w: number; h: number; color: string; weight: number; items: Item[]; /** The whole page, which is wider than the area when there is a binding margin. */ pageW?: number; pageH?: number; /** The person's photo as a PNG data address, shown in the picture area of the designs that have one. */ photo?: string; /** Marked dates by YYYY-MM-DD. */ marks?: Map<string, MarkDay[]> }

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
/** The person's photo filling a box (cropped to fit). */
const picture = (c: Ctx, x: number, y: number, w: number, h: number) => { if (c.photo) c.items.push({ t: 'image', x: r3(x), y: r3(y), w: r3(w), h: r3(h), src: c.photo, cover: true }); };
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


/** The colour bar and short labels of the marked dates in one day box. */
function drawMarks(c: Ctx, year: number, month: number, day: number, x: number, y: number, w: number, h: number): void {
  const list = c.marks?.get(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  if (!list || list.length === 0) return;
  // One bar for each mark, stacked from the bottom, so two marks on one day both show their colour.
  const bars = list.filter((item) => item.lane < 4);
  const lanes = bars.reduce((most, item) => Math.max(most, item.lane + 1), 0);
  const barH = lanes > 2 ? 0.8 : 1.2;
  bars.forEach((item) => rect(c, x + 0.5, y + h - 1.7 - item.lane * (barH + 0.3), w - 1, barH, item.color));
  if (h < 13) return;
  const chars = Math.max(4, Math.floor((w - 3) / 1.02));
  const labelled = list.filter((item) => item.label);
  const lift = lanes * (barH + 0.3);
  labelled.slice(0, 2).forEach((item, i) => {
    const label = item.label.length > chars ? `${item.label.slice(0, chars - 1)}…` : item.label;
    text(c, x + 1.6, y + h - 1.7 - lift - (Math.min(labelled.length, 2) - 1 - i) * 3.6 + 0.6, 5.6, label, true, 'start', item.color);
  });
  if (labelled.length > 2) text(c, x + w - 1.4, y + h - 1.7 - lift + 0.6, 4.6, `+${labelled.length - 2}`, true, 'end', GREY);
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
  const weekend = (d: number) => isOff(s, (s.weekStart + d) % 7);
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
      { const cx = b.x + (index % 7) * cellW; const cy = gridTop + Math.floor(index / 7) * cellH; dayNumber(c, cx, cy, cellW, cellH, day, { size: 11, bold: true, color: weekend(index % 7) ? th.accent : TEXT, pos: 'right' }); drawMarks(c, year, month, day, cx, cy, cellW, cellH); }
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
      { const cx = b.x + (index % 7) * cellW; const cy = gridTop + Math.floor(index / 7) * cellH; dayNumber(c, cx, cy, cellW, cellH, day, { size: 9, bold: false, color: weekend(index % 7) ? GREY : TEXT, pos: 'left' }); drawMarks(c, year, month, day, cx, cy, cellW, cellH); }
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
    { const cx = b.x + (index % 7) * cellW; const cy = gridTop + Math.floor(index / 7) * cellH; dayNumber(c, cx, cy, cellW, cellH, day, { size: 10, bold: true, color: TEXT, pos: 'left' }); drawMarks(c, year, month, day, cx, cy, cellW, cellH); }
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
      if (c.photo) { picture(c, f.x, f.y, f.w, f.h); return; }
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
  const dayLabel = (day: Date) => ({ name: weekdayName(day.getUTCDay(), s.locale, s.landscape ? 'short' : 'long'), number: String(day.getUTCDate()), weekend: isOff(s, day.getUTCDay()) });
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
    const weekend = isOff(s, day.getUTCDay());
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
    if (isOff(s, weekday)) rect(c, x, top, cellW, gridBottom - top, th.tint);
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
    if (isOff(s, weekday)) rect(c, x, y, colW, rowH, th.tint);
    const dayMarks = c.marks?.get(`${year}-${String(month).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`);
    const nudge = dayMarks ? Math.max(0, Math.min(4, dayMarks.reduce((most, item) => Math.max(most, item.lane + 1), 0)) - 1) : 0;
    text(c, x + 1.5 + nudge, y + Math.min(rowH - 1.5, 5.5), 9, String(d + 1), true, 'start', th.fill ? th.accent : TEXT);
    text(c, x + 8 + nudge, y + Math.min(rowH - 1.5, 5.5), 7, weekdayName(weekday, s.locale, 'short'), false, 'start', GREY);
    line(c, x, y + rowH, x + colW, y + rowH, c.weight * 0.8);
    if (rowH >= 14) ruled(c, x + 18, x + colW, y + 1, y + rowH - 1, 7);
    const marked = c.marks?.get(`${year}-${String(month).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`);
    if (marked && marked.length > 0) {
      marked.filter((item) => item.lane < 4).forEach((item) => rect(c, x + item.lane * 1.0, y + 0.4, 0.8, rowH - 0.8, item.color));
      let cursor = x + 19;
      for (const item of marked.filter((m) => m.label)) {
        if (cursor > x + colW - 8) break;
        const room = Math.max(3, Math.floor((x + colW - cursor) / 1.4));
        const label = item.label.length > room ? `${item.label.slice(0, room - 1)}…` : item.label;
        text(c, cursor, y + Math.min(rowH - 1.5, 5.5), 7, label, true, 'start', item.color);
        cursor += (label.length + 2) * 1.4;
      }
    }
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
    return { name: weekdayName(day.getUTCDay(), s.locale, 'long'), number: String(day.getUTCDate()), weekend: isOff(s, day.getUTCDay()) };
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
  if (design === 'grid') return yearGrid(c);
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
      for (let d = 0; d < 7; d += 1) { const wd = (s.weekStart + d) % 7; if (isOff(s, wd)) rect(c, x + d * dayW, y + 12.5, dayW, cellH - 12.5, th.tint); }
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

/** Months across and dates down, with the weekday beside each date. On an upright page the columns are narrower, so the month names are shortened. */
function yearGrid(c: Ctx): void {
  const { s } = c;
  const th = theme(c);
  const top = c.y + heading(c, yearTitle(s));
  const headH = 7;
  const colW = c.w / 12;
  const rowH = (c.y + c.h - top - headH) / 31;
  const size = Math.min(6.5, rowH * 1.35, colW * 0.42);
  const narrow = colW < 20;
  for (let m = 0; m < 12; m += 1) {
    const [my, mm] = shiftMonth(s.year, yearFirst(s), m);
    const x = c.x + m * colW;
    const days = daysInMonth(my, mm);
    const first = firstWeekday(my, mm);
    for (let day = 1; day <= 31; day += 1) {
      const y = top + headH + (day - 1) * rowH;
      const wd = (first + day - 1) % 7;
      if (day > days) rect(c, x, y, colW - 0.6, rowH, '#f0f0f0');
      else if (isOff(s, wd)) rect(c, x, y, colW - 0.6, rowH, th.tint);
    }
    rect(c, x, top, colW - 0.6, headH, th.accent);
    text(c, x + (colW - 0.6) / 2, top + 4.9, narrow ? 6.5 : 7.5, narrow ? monthName(my, mm, s.locale).slice(0, 3) : monthName(my, mm, s.locale), true, 'middle', '#ffffff');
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

const FANCY = new Set(['ocean', 'space', 'sunset', 'garden', 'candy', 'mono', 'cafe', 'sport', 'lavender']);

const textF = (c: Ctx, x: number, y: number, size: number, value: string, color: string, o: { bold?: boolean; anchor?: 'start' | 'middle' | 'end'; font?: 'serif' | 'elegant' | 'rounded' | 'mono' | 'hand' } = {}) =>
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
  number: NumDefault; weekendNumber?: string; tint?: string; cell?: string; band?: string; bandText?: string; weekdayColor?: string; lines?: string; headH?: number; weekendBand?: string; weekdayBold?: boolean; bandColors?: string[];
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
  const weekend = (d: number) => isOff(s, (s.weekStart + d) % 7);
  if (look.cell) rect(c, b.x, top, b.w, rows * cellH, look.cell);
  if (look.tint) for (let d = 0; d < 7; d += 1) if (weekend(d)) rect(c, b.x + d * cellW, top, cellW, rows * cellH, look.tint);
  if (look.band) rect(c, b.x, b.y, b.w, headH, look.band);
  if (look.bandColors) for (let d = 0; d < 7; d += 1) rect(c, b.x + d * cellW, b.y, cellW, headH, look.bandColors[d] ?? look.band ?? '#999999');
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
    { const cx = b.x + col * cellW; const cy = top + Math.floor(index / 7) * cellH; dayNumber(c, cx, cy, cellW, cellH, day, { ...look.number, color: weekend(col) && look.weekendNumber ? look.weekendNumber : look.number.color }); drawMarks(c, year, month, day, cx, cy, cellW, cellH); }
  }
  monthExtras(c, year, month, { x: b.x, top, w: cellW, h: cellH, offset, rows, wkX: area.x });
}

function fancyPage(c: Ctx, year: number, month: number, id: string): void {
  const { s } = c;
  const W = c.pageW ?? c.w + 2 * c.x;
  const H = c.pageH ?? c.h + 2 * c.y;
  const x0 = c.x; const y0 = c.y; const y1 = c.y + c.h;
  const name = monthName(year, month, s.locale);
  const typed = s.title.trim();
  const mm = String(month).padStart(2, '0');
  const notes = s.notes;
  // Wide pages: the artwork, title and notes sit in a panel on the left and the month fills the right. Tall pages stack them.
  const land = s.landscape;
  const lw = land ? c.w * 0.38 : c.w;
  const X1 = x0 + lw;
  const HW = land ? x0 + lw + 4 : W;
  const gridBox = (top: number, bottom: number): Box => (land ? { x: X1 + 8, y: y0, w: c.w - lw - 8, h: c.h } : { x: x0, y: top, w: c.w, h: bottom - top });
  const rnd = seeded(11 * month + id.length);
  /** A pointing-up triangle from rows of thin rectangles. */
  const tri = (cx: number, top: number, base: number, half: number, color: string) => { for (let y = top; y < base; y += 0.6) rect(c, cx - (half * (y - top)) / (base - top), y, (2 * half * (y - top)) / (base - top), 0.7, color); };
  const title = (color: string, yearColor: string, size: number, y: number, font: 'rounded' | 'elegant' | 'serif' | 'hand' | undefined, upper = false) => {
    textF(c, x0, y, size, upper ? name.toUpperCase() : name, color, { bold: font !== 'hand' && font !== 'elegant', font });
    textF(c, X1, y, size * 0.62, String(year), yearColor, { bold: true, anchor: 'end', font });
  };

  if (id === 'ocean') {
    const navy = '#0b3a5b'; const teal = '#1d8fa6';
    rect(c, 0, 0, W, H, '#f2fafc');
    const ph = y0 + 62;
    rect(c, 0, 0, HW, ph, navy); rect(c, 0, ph - 14, HW, 14, teal);
    for (let x = -2; x < HW + 6; x += 9) dot(c, x + 4.5, ph - 14, 4.6, teal);
    for (let x = 2; x < HW + 6; x += 9) dot(c, x + 4.5, ph, 4.6, '#f2fafc');
    dot(c, X1 - 16, y0 + 18, 8, '#ffd166');
    rect(c, x0 + lw * 0.55, ph - 20, 26, 5, '#c8553d'); tri(x0 + lw * 0.55 + 12, ph - 44, ph - 21, 11, '#ffffff'); line(c, x0 + lw * 0.55 + 12, ph - 44, x0 + lw * 0.55 + 12, ph - 20, c.weight * 1.3, '#ffffff');
    [[0.12, 0.2], [0.2, 0.14], [0.3, 0.24]].forEach(([fx, fy]) => { line(c, x0 + fx * lw, y0 + fy * 50, x0 + fx * lw + 3, y0 + fy * 50 - 1.6, c.weight, '#d6eef3'); line(c, x0 + fx * lw + 3, y0 + fy * 50 - 1.6, x0 + fx * lw + 6, y0 + fy * 50, c.weight, '#d6eef3'); });
    textF(c, x0, y0 + 22, 30, name, '#ffffff', { bold: true, font: 'rounded' });
    textF(c, x0, y0 + 30, 9, `${year}${typed ? `  ·  ${typed}` : ''}`, '#a8dce6', { bold: true });
    const footH = notes ? 40 : 0;
    fancyGrid(c, year, month, gridBox(ph + 6, (ph + 6) + (y1 - footH - ph - 6)), { number: { size: 11, bold: true, color: navy, pos: 'left' }, weekendNumber: teal, tint: '#e3f4f8', cell: '#ffffff', band: teal, bandText: '#ffffff', lines: '#cfe6ec', headH: 6.5 });
    if (notes) { const hw = (lw - 8) / 2; textF(c, x0, y1 - footH + 7, 6.5, 'PLACES TO GO', teal, { bold: true }); textF(c, x0 + hw + 8, y1 - footH + 7, 6.5, 'THINGS TO PACK', teal, { bold: true }); rules(c, x0, x0 + hw, y1 - footH + 7, y1, 7, '#bcdde5'); rules(c, x0 + hw + 8, X1, y1 - footH + 7, y1, 7, '#bcdde5'); }
    return;
  }

  if (id === 'space') {
    const night = '#0b1030'; const card = '#151b45';
    rect(c, 0, 0, W, H, night);
    if (c.photo) picture(c, x0, y0 + 2, lw, 70);
    else {
      for (let i = 0; i < 90; i += 1) dot(c, rnd() * HW, rnd() * H * 0.45, 0.25 + rnd() * 0.5, i % 5 === 0 ? '#ffd166' : '#dfe6ff');
      dot(c, X1 - 22, y0 + 24, 12, '#f4ecd0'); dot(c, X1 - 26, y0 + 20, 2.6, '#e2d8b4'); dot(c, X1 - 18, y0 + 29, 1.8, '#e2d8b4');
      dot(c, x0 + 28, y0 + 44, 8, '#e0735a'); c.items.push({ t: 'ring', x: x0 + 28, y: y0 + 44, r: 13, w: 1.4, c: '#ffd166' });
      const rx = x0 + lw * 0.62; const ry = y0 + 40;
      rect(c, rx - 3.5, ry - 8, 7, 18, '#f1f3ff'); rect(c, rx - 3.5, ry - 8, 7, 3, '#e0435a'); rect(c, rx - 7, ry + 5, 3.5, 6, '#e0435a'); rect(c, rx + 3.5, ry + 5, 3.5, 6, '#e0435a'); tri(rx, ry - 17, ry - 8, 3.5, '#e0435a'); dot(c, rx, ry - 1, 1.8, '#4cc9f0'); dot(c, rx, ry + 14, 2.4, '#ffb703'); dot(c, rx, ry + 17.5, 1.5, '#ff7b00');
    }
    textF(c, x0, y0 + 75 + 6, 30, name, '#ffffff', { bold: true, font: 'rounded' });
    textF(c, X1, y0 + 75 + 6, 16, String(year), '#ffd166', { bold: true, anchor: 'end' });
    textF(c, x0, y0 + 75 + 13, 7.5, (typed || 'Mission log').toUpperCase(), '#8f9bff', { bold: true });
    const gt = y0 + 75 + 18; const footH = notes ? 38 : 0;
    { const g = gridBox(gt, y1 - footH); rect(c, g.x - 3, land ? 0 : g.y, g.w + 6, land ? H : g.h, card); }
    fancyGrid(c, year, month, gridBox(gt + 2, (gt + 2) + (y1 - footH - gt - 4)), { number: { size: 11, bold: true, color: '#e8ecff', pos: 'center' }, weekendNumber: '#ffd166', weekdayColor: '#8f9bff', lines: '#2a3270', headH: 7 });
    if (notes) { textF(c, x0, y1 - footH + 8, 6.5, 'MISSION LOG', '#ffd166', { bold: true }); rules(c, x0, X1, y1 - footH + 8, y1, 7.5, '#2f3880'); }
    return;
  }

  if (id === 'sunset') {
    const plum = '#5b2a5a';
    rect(c, 0, 0, W, H, '#fff4e6');
    const ph = 100; const cx = HW / 2; const base = y0 + ph;
    rect(c, 0, 0, HW, base, '#fbe3b4');
    if (!c.photo) [[HW * 0.46, plum], [HW * 0.38, '#c2415d'], [HW * 0.3, '#f2784b'], [HW * 0.22, '#f7b267'], [HW * 0.14, '#fbe3b4']].forEach(([r, col]) => arch(c, cx, base, r as number, 0, String(col)));
    rect(c, 0, base, HW, 5, plum);
    if (c.photo) picture(c, x0, y0 + 2, lw, 96);
    else {
      arch(c, x0 + 16, y0 + 30, 9, 0, '#f2784b'); arch(c, X1 - 20, y0 + 22, 6, 0, '#c2415d');
    }
    title(plum, '#c2415d', 30, base + 20, 'elegant');
    textF(c, x0, base + 27, 7.5, (typed || 'Golden hour').toUpperCase(), '#c2415d', { bold: true });
    const footH = notes ? 34 : 0;
    fancyGrid(c, year, month, gridBox(base + 31, (base + 31) + (y1 - footH - base - 31)), { number: { size: 12, bold: false, color: plum, pos: 'center' }, weekendNumber: '#c2415d', weekdayColor: '#f2784b', headH: 7 });
    if (notes) { textF(c, x0, y1 - footH + 7, 6.5, 'INTENTIONS', '#c2415d', { bold: true }); for (let i = 0; i < 3; i += 1) { const ly = y1 - footH + 15 + i * 8; dot(c, x0 + 2, ly - 1.5, 1.6, '#f2784b'); line(c, x0 + 6, ly, X1, ly, c.weight * 0.7, '#e8c7a8'); } }
    return;
  }

  if (id === 'garden') {
    const green = '#2e6b3a';
    rect(c, 0, 0, W, H, '#eef6e4');
    const ph = 70;
    rect(c, 0, 0, HW, y0 + ph, '#dcefc8');
    if (c.photo) picture(c, x0, y0 + 2, lw, ph - 4);
    else {
      const colors = ['#f48fb1', '#ffb74d', '#ba68c8', '#fff176', '#ef5350'];
      for (let i = 0; i < 9; i += 1) {
        const fx = x0 + 8 + i * ((lw - 16) / 8); const top = y0 + 14 + ((i * 7) % 5) * 5; const col = colors[i % 5] ?? '#f48fb1';
        line(c, fx, top, fx, y0 + ph, c.weight * 1.4, '#3f8a4a');
        dot(c, fx + 4, y0 + ph - 12, 3, '#6fae55'); dot(c, fx - 4, y0 + ph - 20, 3, '#6fae55');
        for (let a = 0; a < 5; a += 1) dot(c, fx + Math.cos(a * 1.2566) * 4.2, top + Math.sin(a * 1.2566) * 4.2, 3, col);
        dot(c, fx, top, 2.2, '#f9a825');
      }
    }
    title(green, '#4f8a3b', 28, y0 + ph + 17, 'rounded');
    textF(c, x0, y0 + ph + 24, 7.5, (typed || 'In the garden').toUpperCase(), '#6fae55', { bold: true });
    const footH = notes ? 46 : 0;
    fancyGrid(c, year, month, gridBox(y0 + ph + 28, (y0 + ph + 28) + (y1 - footH - y0 - ph - 28)), { number: { size: 11, bold: true, color: green, pos: 'left' }, weekendNumber: '#b4533a', tint: '#f4fae9', cell: '#ffffff', band: green, bandText: '#ffffff', lines: '#cfe3bd', headH: 6.5 });
    if (notes) { const tw = (lw - 12) / 3; ['PLANT', 'HARVEST', 'WATER'].forEach((label, i) => { const x = x0 + i * (tw + 6); textF(c, x, y1 - footH + 8, 6.5, label, green, { bold: true }); for (let r = 0; r < 4; r += 1) { const ly = y1 - footH + 15 + r * 7.5; c.items.push({ t: 'ring', x: r3(x + 1.8), y: r3(ly - 1.6), r: 1.5, w: c.weight * 0.8, c: '#6fae55' }); line(c, x + 5, ly, x + tw, ly, c.weight * 0.7, '#cfe3bd'); } }); }
    return;
  }

  if (id === 'candy') {
    rect(c, 0, 0, W, H, '#fff7fb');
    dot(c, -6, -2, 36, '#ffc2dd'); dot(c, HW + 4, 24, 30, '#fff0a6'); dot(c, HW - 20, 70, 14, '#b8f0e0'); dot(c, 6, H - 10, 26, '#b8f0e0'); dot(c, HW - 8, H - 4, 32, '#ffc2dd');
    for (let i = 0; i < 26; i += 1) dot(c, x0 + rnd() * lw, y0 + 2 + rnd() * 34, 0.9, ['#ff4f9a', '#ffc400', '#19c3a3'][i % 3] ?? '#ff4f9a');
    textF(c, x0, y0 + 40, 40, name, '#e6177a', { bold: true, font: 'rounded' });
    textF(c, X1, y0 + 40, 18, String(year), '#19a58a', { bold: true, anchor: 'end', font: 'rounded' });
    textF(c, x0, y0 + 49, 8, (typed || 'Make it a sweet one').toUpperCase(), '#ff8a3d', { bold: true });
    const footH = notes ? 40 : 0; const gt = y0 + 56;
    fancyGrid(c, year, month, gridBox(gt, (gt) + (y1 - footH - gt)), { number: { size: 12, bold: true, color: '#3a2a4a', pos: 'center' }, weekendNumber: '#e6177a', cell: '#ffffff', lines: '#ffd3e6', band: '#ff4f9a', bandText: '#ffffff', bandColors: ['#ff4f9a', '#ff8a3d', '#ffc400', '#19c3a3', '#3aa0ff', '#9b5de5', '#e6177a'], headH: 7 });
    if (notes) { textF(c, x0, y1 - footH + 8, 6.5, "TODAY I'M HAPPY ABOUT", '#e6177a', { bold: true }); rules(c, x0, X1, y1 - footH + 8, y1, 7.5, '#ffc2dd'); [0, 1, 2].forEach((i) => dot(c, X1 - 4 - i * 6, y1 - footH + 5, 1.8, ['#ff4f9a', '#ffc400', '#19c3a3'][i] ?? '#ff4f9a')); }
    return;
  }

  if (id === 'mono') {
    rect(c, 0, 0, W, H, '#fafafa');
    textF(c, x0 - 2, y0 + 60, 120, mm, '#ececec', { bold: true });
    rect(c, X1 - 14, y0, 14, 14, '#ffd400');
    textF(c, X1, y0 + 30, 22, name.toUpperCase(), '#111111', { bold: true, anchor: 'end' });
    textF(c, X1, y0 + 40, 11, `${year}${typed ? `  /  ${typed}` : ''}`, '#7a7a7a', { anchor: 'end' });
    const gt = y0 + 68; const footH = notes ? 40 : 0;
    line(c, x0, gt, X1, gt, c.weight * 3, '#111111');
    fancyGrid(c, year, month, gridBox(gt + 1, (gt + 1) + (y1 - footH - gt - 1)), { number: { size: 14, bold: true, color: '#111111', pos: 'left' }, weekendNumber: '#9a9a9a', weekdayColor: '#7a7a7a', lines: '#d8d8d8', headH: 7 });
    line(c, x0, y1 - footH, X1, y1 - footH, c.weight * 3, '#111111');
    if (notes) { textF(c, x0, y1 - footH + 8, 6.5, 'TOP 3 THIS MONTH', '#111111', { bold: true }); [1, 2, 3].forEach((n, i) => { const ly = y1 - footH + 16 + i * 8; rect(c, x0, ly - 5, 6, 6, '#ffd400'); textF(c, x0 + 3, ly - 0.6, 6, String(n), '#111111', { bold: true, anchor: 'middle' }); line(c, x0 + 9, ly, X1, ly, c.weight * 0.7, '#cfcfcf'); }); }
    return;
  }

  if (id === 'cafe') {
    const brown = '#5a3825';
    rect(c, 0, 0, W, H, '#f3e8d9');
    if (c.photo) picture(c, x0, y0 + 2, lw, 68);
    else {
      const cx = x0 + lw * 0.76; const cy = y0 + 40;
      rect(c, cx - 20, cy + 22, 52, 3, '#c9a57a'); rect(c, cx - 14, cy - 4, 30, 26, brown); rect(c, cx - 14, cy - 4, 30, 4, '#8a5a3b');
      c.items.push({ t: 'ring', x: r3(cx + 20), y: r3(cy + 8), r: 6, w: 2.2, c: brown });
      [-8, 0, 8].forEach((dx, i) => { line(c, cx + dx, cy - 8, cx + dx + 2, cy - 14, c.weight * 1.2, '#c9a57a'); line(c, cx + dx + 2, cy - 14, cx + dx, cy - 20 - i, c.weight * 1.2, '#c9a57a'); });
      for (let i = 0; i < 12; i += 1) dot(c, x0 + 4 + rnd() * lw * 0.4, y0 + 6 + rnd() * 50, 2, i % 2 ? '#6b4226' : '#8a5a3b');
    }
    title(brown, '#a0522d', 30, y0 + 76, 'elegant');
    textF(c, x0, y0 + 83, 7.5, (typed || 'Coffee and plans').toUpperCase(), '#a0522d', { bold: true });
    const footH = notes ? 44 : 0; const gt = y0 + 88;
    fancyGrid(c, year, month, gridBox(gt, (gt) + (y1 - footH - gt)), { number: { size: 11, bold: true, color: brown, pos: 'left' }, weekendNumber: '#a0522d', tint: '#f6ead7', cell: '#fff8ec', band: brown, bandText: '#f3e8d9', lines: '#e2d2b8', headH: 6.5 });
    if (notes) { const hw = (lw - 8) / 2; textF(c, x0, y1 - footH + 8, 6.5, 'BUDGET', '#a0522d', { bold: true }); textF(c, x0 + hw + 8, y1 - footH + 8, 6.5, 'TO BUY', '#a0522d', { bold: true }); rules(c, x0, x0 + hw, y1 - footH + 8, y1, 7, '#d8c4a4'); rules(c, x0 + hw + 8, X1, y1 - footH + 8, y1, 7, '#d8c4a4'); line(c, x0 + hw * 0.7, y1 - footH + 10, x0 + hw * 0.7, y1, c.weight * 0.7, '#d8c4a4'); }
    return;
  }

  if (id === 'sport') {
    const char = '#1f2933'; const orange = '#ff6b1a';
    rect(c, 0, 0, W, H, '#ffffff');
    const ph = y0 + 56;
    rect(c, 0, 0, HW, ph, char); rect(c, 0, ph, HW, 3, orange); rect(c, x0, 0, 22, 8, orange); rect(c, x0 + 26, 0, 10, 8, '#ffb347');
    const narrow = lw < 110; const bx = narrow ? x0 : X1 - 52; const by = narrow ? y0 + 50 : y0 + 26;
    rect(c, bx, by - 1, 44, 2.4, '#cfd6dd'); [[0, 5], [4, 8], [36, 5], [32, 8]].forEach(([dx, h], i) => rect(c, bx + (dx as number), by - (h as number) / 2 - 0.1, i % 2 ? 3 : 4, h as number, orange));
    textF(c, x0, y0 + 32, 34, name.toUpperCase(), '#ffffff', { bold: true });
    textF(c, x0, y0 + 41, 9, `${year}${typed ? `  ·  ${typed.toUpperCase()}` : ''}`, '#ffb347', { bold: true });
    const footH = notes ? 46 : 0;
    fancyGrid(c, year, month, gridBox(ph + 8, (ph + 8) + (y1 - footH - ph - 8)), { number: { size: 12, bold: true, color: char, pos: 'left' }, weekendNumber: orange, tint: '#fff0e6', cell: '#ffffff', band: orange, bandText: '#ffffff', lines: '#e5e9ed', headH: 6.5 });
    if (notes) { textF(c, x0, y1 - footH + 7, 6.5, 'WORKOUT STREAK', orange, { bold: true }); const per = Math.ceil(daysInMonth(year, month) / 2); const step = lw / per; for (let d = 0; d < daysInMonth(year, month); d += 1) { const row = Math.floor(d / per); const px = x0 + step * (d % per) + step / 2; const py = y1 - footH + 15 + row * 10; c.items.push({ t: 'ring', x: r3(px), y: r3(py), r: Math.min(3.4, step * 0.38), w: c.weight, c: char }); textF(c, px, py + 5.6, 4.6, String(d + 1), GREY, { anchor: 'middle' }); } textF(c, x0, y1 - 1, 5.8, 'GOAL', orange, { bold: true }); line(c, x0 + 9, y1 - 1.4, X1, y1 - 1.4, c.weight * 0.7, '#cfd6dd'); }
    return;
  }

  // lavender
  const purple = '#4b2a7a';
  rect(c, 0, 0, W, H, '#f4effa');
  const ph = 66;
  rect(c, x0, y0 + 2, lw, ph, '#ffffff');
  if (c.photo) picture(c, x0, y0 + 2, lw, ph);
  else {
    for (let i = 0; i < 17; i += 1) {
      const fx = x0 + 6 + i * ((lw - 12) / 16); const base = y0 + 2 + ph; const top = base - 26 - ((i * 5) % 4) * 4;
      line(c, fx, base, fx + ((i % 3) - 1) * 1.5, top, c.weight * 1.1, '#7c9a6b');
      for (let j = 0; j < 7; j += 1) { dot(c, fx + ((i % 3) - 1) * 1.5 * ((7 - j) / 7) + (j % 2 ? 1.1 : -1.1), top + j * 2.4 - 2, 1.5 - j * 0.07, j % 2 ? '#9b6fd1' : '#b794e8'); }
    }
  }
  title(purple, '#8e5fc9', 28, y0 + ph + 20, 'elegant');
  textF(c, x0, y0 + ph + 27, 7.5, (typed || 'Breathe in, breathe out').toUpperCase(), '#8e5fc9', { bold: true });
  const footH = notes ? 46 : 0; const gt = y0 + ph + 31;
  { const g = gridBox(gt, y1 - footH); rect(c, g.x, g.y, g.w, g.h, '#ffffff'); }
  fancyGrid(c, year, month, gridBox(gt + 1, (gt + 1) + (y1 - footH - gt - 3)), { number: { size: 11, bold: false, color: purple, pos: 'center' }, weekendNumber: '#8e5fc9', weekdayColor: '#8e5fc9', lines: '#e6dcf4', headH: 7 });
  if (notes) { const hw = (lw - 8) / 2; textF(c, x0, y1 - footH + 8, 6.5, 'SELF-CARE', '#8e5fc9', { bold: true }); textF(c, x0 + hw + 8, y1 - footH + 8, 6.5, 'GRATITUDE', '#8e5fc9', { bold: true }); for (let i = 0; i < 4; i += 1) { const ly = y1 - footH + 16 + i * 7.5; box(c, x0, ly - 3.3, 3.2, 3.2, '#8e5fc9', c.weight * 0.8); line(c, x0 + 5.5, ly, x0 + hw, ly, c.weight * 0.7, '#d9ccee'); } rules(c, x0 + hw + 8, X1, y1 - footH + 8, y1, 7.5, '#d9ccee'); }
}

/** Builds every page of the planner. */

/** The cover page of a year pack: the year large, the person's title, the months it covers and, when there is one, their photo. */
function coverPage(c: Ctx, year: number, month: number, months: number): void {
  const { s } = c;
  const th = theme(c);
  const W = c.pageW ?? c.w + 2 * c.x;
  const H = c.pageH ?? c.h + 2 * c.y;
  const land = s.landscape;
  const art = land ? { x: 0, y: 0, w: W * 0.55, h: H } : { x: 0, y: 0, w: W, h: H * 0.58 };
  rect(c, art.x, art.y, art.w, art.h, th.accent);
  if (c.photo) picture(c, art.x, art.y, art.w, art.h);
  else {
    // Without a photo the block shows the months as small tiles, the first one highlighted.
    const tile = Math.min(art.w, art.h) * 0.17;
    for (let i = 0; i < 12; i += 1) {
      const m = shiftMonth(year, month, i);
      const cx = art.x + art.w * 0.5 + ((i % 4) - 1.5) * tile * 1.3; const cy = art.y + art.h * 0.5 + (Math.floor(i / 4) - 1) * tile * 1.3;
      rect(c, cx - tile / 2, cy - tile / 2, tile, tile, i === 0 ? '#ffffff' : th.tint);
      textF(c, cx, cy + 1.6, 9, monthName(m[0], m[1], s.locale).slice(0, 3), th.accent, { bold: true, anchor: 'middle' });
    }
  }
  const tx = land ? art.w + 14 : c.x + 4;
  const ty = land ? H * 0.38 : art.h + 30;
  const last = shiftMonth(year, month, months - 1);
  const range = months > 1 ? `${monthName(year, month, s.locale)} ${year} – ${monthName(last[0], last[1], s.locale)} ${last[0]}` : `${monthName(year, month, s.locale)} ${year}`;
  textF(c, tx, ty, land ? 54 : 72, months === 12 && month === 1 ? String(year) : String(year), th.accent, { bold: true });
  textF(c, tx, ty + 12, 11, range.toUpperCase(), GREY, { bold: true });
  if (s.title.trim()) textF(c, tx, ty + 28, 20, s.title.trim(), TEXT, { bold: true });
  rect(c, tx, ty + 18, 24, 1.6, th.accent);
}

/** Light guide marks for the holes of a binding: two punch holes 80 mm apart on the left, or a row of wire holes along the top. */
function bindingMarks(c: Ctx, width: number, height: number, side: 'left' | 'top', margin: number): void {
  const mark = '#bdbdbd';
  if (side === 'left') { [-40, 40].forEach((dy) => c.items.push({ t: 'ring', x: 7.5, y: r3(height / 2 + dy), r: 2.1, w: 0.25, c: mark })); return; }
  for (let x = margin + 4; x <= width - margin - 4; x += 8.5) c.items.push({ t: 'ring', x: r3(x), y: 6, r: 1.3, w: 0.25, c: mark });
}

/** Two upright pages side by side on one sheet, with a light cut line between them. */
function twoUpSheets(pages: Sheet[]): Sheet[] {
  const out: Sheet[] = [];
  for (let i = 0; i < pages.length; i += 2) {
    const left = pages[i]!; const right = pages[i + 1];
    const shift = (item: Item, dx: number): Item => (item.t === 'line' ? { ...item, x1: r3(item.x1 + dx), x2: r3(item.x2 + dx) } : { ...item, x: r3(item.x + dx) });
    const fixed: Item[] = [...left.fixed, ...(right ? right.fixed.map((item) => shift(item, left.width)) : [])];
    fixed.push({ t: 'line', x1: left.width, y1: 0, x2: left.width, y2: left.height, w: 0.2, c: '#d0d0d0', dash: [2, 2] });
    out.push({ width: left.width * 2, height: left.height, area: left.area, fixed, pageNumber: null });
  }
  return out;
}

/** Extras that are not settings: the person's photo, kept in memory only. */
export interface PlannerExtras { photo?: string; /** A photo for each month, keyed by `YYYY-MM`. A month without one uses `photo`. */ photos?: Record<string, string>; marks?: Mark[] }

/** The key of a month in `PlannerExtras.photos`. */
export const monthKey = (year: number, month: number): string => `${year}-${String(month).padStart(2, '0')}`;

export function buildPlannerPages(settings: PlannerSettings, extras: PlannerExtras = {}): Sheet[] {
  // A phone screen is always upright.
  const s: PlannerSettings = settings.page === 'phone' && settings.landscape ? { ...settings, landscape: false } : settings;
  const size = PLANNER_PAGES[s.page] ?? PAGE_SIZES.a4;
  const width = s.landscape ? size.height : size.width;
  const height = s.landscape ? size.width : size.height;
  const margin = Math.min(30, Math.max(4, s.margin));
  const bindLeft = s.binding === 'left' ? BINDING_MM : 0;
  const bindTop = s.binding === 'top' ? BINDING_MM : 0;
  const color = inkOf(s);
  const weight = WEIGHTS[s.weight].mm;
  const count = Math.min(MAX_COUNT[s.kind], Math.max(1, Math.round(s.count)));
  const marks = buildMarkMap(extras.marks);
  const pages: Sheet[] = [];
  const start = parseIso(s.startDate) ?? new Date(Date.UTC(s.year, s.month - 1, 1));
  const design = designOf(s);
  // The three-month page, the two-week page and the two-page week change how many pages the count makes.
  const total = s.kind === 'month' && design === 'quarter' ? Math.ceil(count / 3) : s.kind === 'week' && design === 'twoweek' ? Math.ceil(count / 2) : s.kind === 'week' && design === 'spread' ? count * 2 : count;
  const wantsCover = s.kind === 'month' && Boolean(s.cover);
  const wantsOverview = s.kind === 'month' && Boolean(s.overview);
  const first = wantsCover ? 1 : 0;
  for (let i = 0; i < total + first + (wantsOverview ? 1 : 0); i += 1) {
    const ctx: Ctx = { s, x: margin + bindLeft, y: margin + bindTop, w: width - 2 * margin - bindLeft, h: height - 2 * margin - bindTop, pageW: width, pageH: height, color, weight, items: [], photo: extras.photo, marks };
    if (wantsCover && i === 0) coverPage(ctx, s.year + Math.floor((s.month - 1) / 12), ((s.month - 1) % 12) + 1, count);
    else if (wantsOverview && i === total + first) yearPage(ctx);
    else if (s.kind === 'month') {
      const step = i - first;
      const index = s.month - 1 + (design === 'quarter' ? step * 3 : step);
      ctx.photo = extras.photos?.[monthKey(s.year + Math.floor(index / 12), (index % 12) + 1)] ?? extras.photo;
      if (FANCY.has(design)) fancyPage(ctx, s.year + Math.floor(index / 12), (index % 12) + 1, design);
      else if (design === 'quarter') quarterPage(ctx, s.year + Math.floor(index / 12), (index % 12) + 1);
      else monthPage(ctx, s.year + Math.floor(index / 12), (index % 12) + 1);
    } else if (s.kind === 'week' && design === 'twoweek') weekTwoPage(ctx, addDays(startOfWeek(start, s.weekStart), i * 14));
    else if (s.kind === 'week' && design === 'spread') weekSpreadPage(ctx, addDays(startOfWeek(start, s.weekStart), Math.floor(i / 2) * 7), (i % 2) as 0 | 1);
    else if (s.kind === 'week') weekPage(ctx, addDays(startOfWeek(start, s.weekStart), i * 7));
    else if (s.kind === 'day') dayPage(ctx, addDays(start, i));
    else yearPage(ctx);
    if (s.binding) bindingMarks(ctx, width, height, s.binding, margin);
    pages.push({ width, height, area: { x: ctx.x, y: ctx.y, w: ctx.w, h: ctx.h }, fixed: ctx.items, pageNumber: null });
  }
  const styled = restyle(pages, s);
  return s.twoUp && s.page === 'a5' && !s.landscape ? twoUpSheets(styled) : styled;
}
