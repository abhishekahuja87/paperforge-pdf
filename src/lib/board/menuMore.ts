import { foodMark, inkOn, isDrawing, isFood, MARK, panel, pill, place, type Act, type Box, type Ctx } from './brush';
import type { Look } from './looks';
import type { BoardItem, MenuBlock } from './paint';
import { clip, fit, fitBox, isRtl, say, widthOf, type Style } from './text';

/** Two more ways to draw a menu: every section on one screen as coloured blocks, and one to four items drawn very large. */

// ---- All sections on one screen ----
const LINE = 1.42, HEAD = 1.5, HEAD_ROOM = 1.95, PAD = 0.62;
export const tallOf = (block: MenuBlock): number => (block.title ? HEAD_ROOM : 0.1) + block.items.length * LINE + PAD;
/** Puts the blocks into columns in their own order, each one into the shortest column so far. */
export function stack(blocks: MenuBlock[], columns: number, high: (block: MenuBlock) => number = tallOf): number[][] {
  const down: number[][] = Array.from({ length: columns }, () => []), tall = Array<number>(columns).fill(0);
  blocks.forEach((block, i) => { let to = 0; for (let n = 1; n < columns; n += 1) if (tall[n]! < tall[to]! - 0.01) to = n; down[to]!.push(i); tall[to]! += high(block); });
  return down.filter((column) => column.length);
}

/** Blocks in columns that are read one after the other (breakfast, lunch, dinner), cut where the tallest column is lowest. */
export function inOrder(blocks: MenuBlock[], columns: number, high: (block: MenuBlock) => number): number[][] {
  const tall = blocks.map(high); let best: number[][] = [blocks.map((_, i) => i)], low = Infinity;
  const cut = (from: number, left: number, done: number[][], most: number): void => {
    if (most >= low) return;
    if (left === 1) { const rest = tall.slice(from).reduce((a, b) => a + b, 0), top = Math.max(most, rest); if (top < low) { low = top; best = [...done, blocks.slice(from).map((_, i) => from + i)]; } return; }
    let sum = 0; for (let to = from + 1; to <= blocks.length - left + 1; to += 1) { sum += tall[to - 1]!; cut(to, left - 1, [...done, Array.from({ length: to - from }, (_, i) => from + i)], Math.max(most, sum)); }
  };
  cut(0, Math.min(columns, blocks.length), [], 0); return best;
}

function strike(c: Ctx, x: number, y: number, w: number, size: number): void { c.lineWidth = Math.max(1, size * 0.07); c.beginPath(); c.moveTo(x - size * 0.05, y - size * 0.24); c.lineTo(x + w + size * 0.05, y - size * 0.34); c.stroke(); }

export function blockRow(c: Ctx, look: Look, item: BoardItem, box: Box, size: number, ink: string, loud: boolean, caps: boolean, dots = false): void {
  const word = caps ? item.name.toLocaleUpperCase() : item.name, rtl = isRtl(word), base = box.y + box.h / 2 + size * 0.34, strong: Style = { size, face: look.body, bold: true }, left = box.x, right = box.x + box.w, price = item.sold ? 'SOLD OUT' : item.price;
  c.save(); if (item.sold) c.globalAlpha *= 0.55; c.fillStyle = loud ? ink : look.accent; c.strokeStyle = ink;
  let used = 0;
  if (price) { const p = fit(c, price, box.w * 0.4, item.sold ? { ...strong, size: size * 0.66 } : strong); used = widthOf(c, price, p); say(c, price, rtl ? left : right, base, p, rtl ? 'left' : 'right'); used += size * 0.45; }
  if (item.was && !item.sold) { const old: Style = { size: size * 0.66, face: look.body }, w = widthOf(c, item.was, old), x = rtl ? left + used : right - used - w; c.fillStyle = ink; c.save(); c.globalAlpha *= 0.8; say(c, item.was, x, base, old); strike(c, x, base, w, old.size); c.restore(); used += w + size * 0.4; }
  let from = rtl ? right : left; const way = rtl ? -1 : 1, mark = item.mark;
  if (isFood(mark)) { const s = size * 0.62; foodMark(c, rtl ? from - s : from, base - size * 0.34 - s / 2, s, mark); from += way * s * 1.5; used += s * 1.5; }
  const tag = mark && !isFood(mark) ? MARK[mark].label : '', tagSize = size * 0.5, tagRoom = tag ? widthOf(c, tag, { size: tagSize, face: 'rounded', bold: true }) + tagSize * 1.6 : 0;
  const room = box.w - used - tagRoom, name = fit(c, word, room, strong, 0.66), text = clip(c, word, room, name), wide = widthOf(c, text, name);
  c.fillStyle = ink; say(c, text, from, base, name, rtl ? 'right' : 'left'); from += way * (wide + size * 0.4);
  if (tag && mark && !isFood(mark)) { const w = tagRoom - tagSize * 0.5; pill(c, tag, rtl ? from - w : from, base - size * 0.32, tagSize, MARK[mark].colour); from += way * tagRoom; }
  if (item.note) { const spare = room - wide - size * 0.5, small: Style = { size: size * 0.62, face: look.body }; if (widthOf(c, item.note, { ...small, size: small.size * 0.8 }) <= spare) { c.save(); c.globalAlpha *= 0.86; say(c, item.note, from, base, fit(c, item.note, spare, small, 0.8), rtl ? 'right' : 'left'); c.restore(); from += way * (Math.min(spare, widthOf(c, item.note, small)) + size * 0.4); } }
  const end = rtl ? left + used : right - used; if (dots && price && (end - from) * way > size * 0.5) { c.save(); c.globalAlpha *= 0.55; c.strokeStyle = ink; c.lineWidth = size * 0.07; c.lineCap = 'round'; c.setLineDash([0.01, size * 0.24]); c.beginPath(); c.moveTo(from, base - size * 0.02); c.lineTo(end - way * size * 0.05, base - size * 0.02); c.stroke(); c.restore(); }
  c.restore();
}

/** The width one row needs, as a multiple of its lettering. */
export const rowWidth = (c: Ctx, look: Look, item: BoardItem, caps: boolean): number => { const at = (text: string, size: number) => widthOf(c, text, { size: 100, face: look.body, bold: true }) / 100 * size; return at(caps ? item.name.toLocaleUpperCase() : item.name, 1) + at(item.sold ? 'SOLD OUT' : item.price, item.sold ? 0.66 : 1) + 0.9 + (item.was ? at(item.was, 0.66) + 0.4 : 0) + (isFood(item.mark) ? 0.93 : item.mark ? at(MARK[item.mark].label, 0.5) + 0.8 : 0); };

/** Every section of the menu at once. The lettering is as large as the fullest column allows, and the columns end on one line. */
export function blocks(c: Ctx, look: Look, all: MenuBlock[], body: Box, u: number, scale: number, act: Act): void {
  const gap = u * 0.022, most = Math.min(all.length, body.w > body.h * 1.15 ? 4 : body.w > body.h * 0.5 ? 2 : 1);
  // A very long name may be drawn smaller, so the lettering follows the second widest row when there are many.
  const palette = look.blocks, caps = !!palette && look.titleStyle === 'plain', wide = all.flatMap((block) => block.items.map((item) => rowWidth(c, look, item, caps))).sort((a, b) => b - a), widest = Math.max(wide[wide.length > 8 ? 1 : 0] ?? 6, (wide[0] ?? 6) * 0.72, 6);
  let best = { size: 0, columns: [[]] as number[][] };
  for (let n = 1; n <= most; n += 1) {
    const columns = stack(all, n), w = (body.w - gap * (columns.length - 1)) / columns.length, high = Math.min(...columns.map((column) => (body.h - gap * (column.length - 1)) / column.reduce((sum, i) => sum + tallOf(all[i]!), 0)));
    const size = Math.min(high, w / (widest + 1.5), w * 0.1, u * 0.06 * scale); if (size > best.size * 1.02) best = { size, columns };
  }
  const { size, columns } = best, w = (body.w - gap * (columns.length - 1)) / columns.length, pad = size * 0.75, side = size * 1.9, arts = all.map((block) => block.items.find((item) => isDrawing(item.picture))?.picture), titles = all.map((block) => (caps ? block.title.toLocaleUpperCase() : block.title));
  // All headings get one size, the one that fits the longest of them.
  const head = Math.max(size * 0.95, Math.min(size * HEAD, ...titles.map((title, i) => fit(c, title, w - pad * 2 - (arts[i] ? side * 2 : 0), { size: size * HEAD, face: look.title, bold: true }, 0.3).size))); let order = 0;
  columns.forEach((column, at) => {
    const need = column.reduce((sum, i) => sum + tallOf(all[i]!), 0) * size + gap * (column.length - 1), lines = column.reduce((sum, i) => sum + all[i]!.items.length, 0), free = Math.max(0, body.h - need), spread = Math.min(free / Math.max(1, lines), size * 0.8), rest = (free - spread * lines) / column.length; let y = body.y;
    for (const i of column) {
      const block = all[i]!, h = tallOf(block) * size + spread * block.items.length + rest, box = { x: body.x + at * (w + gap), y, w, h }, fill = palette ? palette[i % palette.length]! : look.box, ink = palette ? inkOn(fill) : look.boxInk;
      act(1 + (order += 1), () => {
        panel(c, box, fill, u * 0.02, palette ? undefined : look.line, u * 0.002);
        let top = box.y + Math.min(rest / 2, size) + size * 0.14;
        if (block.title) {
          const art = arts[i], title = titles[i]!, room = w - pad * 2 - (art ? side * 2 : 0), style = fit(c, title, room, { size: head, face: look.title, bold: true }, 0.6), line = clip(c, title, room, style), middle = box.x + w / 2, base = top + size * HEAD * 0.98;
          if (!palette) { c.fillStyle = look.accent; c.beginPath(); c.roundRect(box.x, box.y, w, top - box.y + size * 1.78, [u * 0.02, u * 0.02, 0, 0]); c.fill(); c.fillStyle = inkOn(look.accent); say(c, line, middle, base - size * 0.1, style, 'center'); } else if (caps) {
            c.lineJoin = 'round'; c.strokeStyle = '#1c1917'; c.fillStyle = '#1c1917'; c.lineWidth = style.size * 0.2; say(c, line, middle + style.size * 0.05, base + style.size * 0.06, style, 'center', true); say(c, line, middle, base, style, 'center', true); c.fillStyle = '#ffffff'; say(c, line, middle, base, style, 'center');
          } else { c.fillStyle = ink; say(c, line, middle, base, style, 'center'); c.globalAlpha *= 0.45; panel(c, { x: box.x + pad, y: base + size * 0.34, w: w - pad * 2, h: Math.max(2, size * 0.05) }, ink, 0); c.globalAlpha /= 0.45; }
          if (art) place(c, art, { x: box.x + w - pad * 0.7 - side * 0.95, y: top + size * (palette ? 0.05 : -0.08), w: side * 0.9, h: side * 0.9 }, false);
          top += size * HEAD_ROOM;
        }
        const line = size * LINE + spread; block.items.forEach((item, n) => blockRow(c, look, item, { x: box.x + pad, y: top + n * line, w: w - pad * 2, h: line }, size, ink, !!palette, caps));
      });
      y += h + gap;
    }
  });
}

// ---- Compact: a long price list in narrow columns, for people who stand close to the screen ----
type Line = { block: number; item?: BoardItem };
const HEADING = 1.75, ROW = 1.38;
const unitsOf = (line: Line): number => (line.item ? ROW : HEADING);
/** Fills one column after the other, like a newspaper. A heading never stands alone at the foot of a column, and it stands again when its section goes on in the next one. */
function flow(lines: Line[], room: number, titled: boolean[]): Line[][] {
  const columns: Line[][] = [[]]; let used = 0;
  lines.forEach((line, i) => { const next = lines[i + 1], need = unitsOf(line) + (!line.item && next ? unitsOf(next) : 0); if (used && used + need > room + 0.001) { columns.push([]); used = 0; if (line.item && titled[line.block]) { columns.at(-1)!.push({ block: line.block }); used = HEADING; } } columns.at(-1)!.push(line); used += unitsOf(line); });
  return columns;
}
export function compact(c: Ctx, look: Look, all: MenuBlock[], body: Box, u: number, scale: number, act: Act): void {
  const lines: Line[] = all.flatMap((block, i) => [...(block.title ? [{ block: i }] : []), ...block.items.map((item) => ({ block: i, item }))]); if (!lines.length) return;
  const gap = u * 0.035, total = lines.reduce((sum, line) => sum + unitsOf(line), 0), most = body.w > body.h * 1.15 ? 5 : 3, titled = all.map((block) => !!block.title);
  const wide = lines.flatMap((line) => (line.item ? [rowWidth(c, look, line.item, false)] : [])).sort((x, y) => y - x), widest = Math.max(wide[Math.floor(wide.length * 0.06)] ?? 6, (wide[0] ?? 6) * 0.72, 6);
  let best = { size: 0, n: 1, columns: [lines] };
  for (let n = 1; n <= most; n += 1) {
    let room = Math.max(total / n, HEADING + ROW * 2); while (flow(lines, room, titled).length > n) room += 0.2; // the shortest columns that still hold everything
    const w = (body.w - gap * (n - 1)) / n, size = Math.min(body.h / room, w / (widest + 0.6), u * 0.05 * scale); if (size > best.size * 1.02) best = { size, n, columns: flow(lines, room, titled) };
  }
  const { size, columns } = best, w = (body.w - gap * (best.n - 1)) / best.n, tallest = Math.max(...columns.map((column) => column.reduce((sum, line) => sum + unitsOf(line), 0))), stretch = Math.min(1.35, body.h / (tallest * size)), card = look.rows === 'card';
  if (look.back === 'clean') { c.fillStyle = look.bg; c.fillRect(body.x, body.y, body.w, body.h); } // its dots would stand behind the prices
  columns.forEach((column, at) => act(1 + at * 2, () => {
    const x = body.x + at * (w + gap); let y = body.y;
    if (card) panel(c, { x: x - gap * 0.3, y: y - gap * 0.2, w: w + gap * 0.6, h: column.reduce((sum, line) => sum + unitsOf(line), 0) * size * stretch + gap * 0.4 }, look.box, u * 0.012);
    else if (at) { c.fillStyle = look.line; c.fillRect(x - gap / 2, body.y, Math.max(1, u * 0.0015), body.h); }
    for (const line of column) {
      const h = unitsOf(line) * size * stretch;
      if (line.item) blockRow(c, look, line.item, { x: x + size * 0.15, y, w: w - size * 0.3, h }, size, card ? look.boxInk : look.ink, false, false);
      else {
        const title = all[line.block]!.title, fill = look.blocks ? look.blocks[line.block % look.blocks.length]! : look.accent, bar = { x, y: y + h * 0.07, w, h: h * 0.8 }, style = fit(c, title, w - size, { size: size * 1.05, face: look.title === 'hand' ? 'rounded' : look.title, bold: true }, 0.6);
        panel(c, bar, fill, size * 0.25); c.fillStyle = inkOn(fill); say(c, clip(c, title, w - size, style), x + size * 0.5, bar.y + bar.h / 2 + style.size * 0.35, style);
      }
      y += h;
    }
  }));
}

// ---- One to four items, very large ----
export const amount = (text: string | undefined): number => Number((text ?? '').replace(/[^\d.]/g, '')) || 0;
/** "25% OFF" from the old and the new price, rounded down, so the board never promises more than it gives. */
export const percentOff = (item: BoardItem): number => { const now = amount(item.price), was = amount(item.was); return now > 0 && was > now ? Math.floor((1 - now / was) * 100) : 0; };

function words(c: Ctx, look: Look, item: BoardItem, box: Box, big: number, ink: string, face: Look['title'], center: boolean): void {
  const tag = item.sold ? 'SOLD OUT' : item.mark && !isFood(item.mark) ? MARK[item.mark].label : '', tagColour = item.sold ? '#57534e' : item.mark ? MARK[item.mark].colour : '', off = item.sold ? 0 : percentOff(item), price = item.sold ? '' : item.price, was = item.sold ? '' : item.was ?? '';
  let size = big, name = fitBox(c, item.name, box.w, box.h, { size, face, bold: true }, 1.1), note = name, total = 0;
  const priceSize = () => size * 1.35;
  for (let turn = 0; turn < 24; turn += 1) {
    name = fitBox(c, item.name, box.w, box.h * 0.5, { size, face, bold: true }, 1.1); note = fitBox(c, item.note ?? '', box.w, box.h * 0.3, { size: size * 0.5, face: look.body }, 1.25);
    total = (tag ? size * 0.95 : 0) + name.height + (item.note ? size * 0.16 + note.height : 0) + (price ? priceSize() * 1.15 : 0) + (off ? size * 0.95 : 0); if (total <= box.h) break; size *= 0.93;
  }
  let y = box.y + (box.h - total) / 2; const x = center ? box.x + box.w / 2 : box.x, align = center ? 'center' as const : 'left' as const;
  if (tag) { const s = size * 0.36, w = widthOf(c, tag, { size: s, face: 'rounded', bold: true }) + s * 1.1; pill(c, tag, center ? x - w / 2 : x, y + size * 0.34, s, tagColour); y += size * 0.95; }
  c.fillStyle = ink; name.lines.forEach((line, i) => say(c, line, x, y + name.style.size * (0.84 + i * 1.1), name.style, align)); y += name.height;
  if (item.note) { y += size * 0.16; c.save(); c.globalAlpha *= 0.82; note.lines.forEach((line, i) => say(c, line, x, y + note.style.size * (0.88 + i * 1.25), note.style, align)); c.restore(); y += note.height; }
  if (price) {
    const p = fit(c, price, box.w * (was ? 0.64 : 1), { size: priceSize(), face: look.body, bold: true }), o = fit(c, was, box.w * 0.3, { size: size * 0.62, face: look.body }), pw = widthOf(c, price, p), ow = was ? widthOf(c, was, o) + size * 0.3 : 0, start = center ? x - (pw + ow) / 2 : x, base = y + priceSize() * 0.95;
    c.fillStyle = look.accent; say(c, price, start, base, p); if (was) { c.fillStyle = look.soft; c.strokeStyle = look.soft; const at = start + pw + size * 0.3; say(c, was, at, base, o); strike(c, at, base, ow - size * 0.3, o.size); } y += priceSize() * 1.15;
  }
  if (off) { const s = size * 0.5, text = `${off}% OFF`, w = widthOf(c, text, { size: s, face: 'rounded', bold: true }) + s * 1.1; pill(c, text, center ? x - w / 2 : x, y + size * 0.42, s, '#dc2626'); }
}

function plate(c: Ctx, look: Look, value: string, box: Box, u: number, ring: boolean): void {
  if (!isDrawing(value)) { place(c, value, box, true, u * 0.022); return; }
  const r = Math.min(box.w, box.h) / 2, x = box.x + box.w / 2, y = box.y + box.h / 2;
  if (ring) { c.fillStyle = look.box; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = look.line; c.lineWidth = u * 0.004; c.stroke(); }
  const side = r * (ring ? 1.36 : 1.9); place(c, value, { x: x - side / 2, y: y - side / 2, w: side, h: side }, false);
}

export function highlight(c: Ctx, look: Look, items: BoardItem[], body: Box, u: number, scale: number, act: Act): void {
  const upright = body.h > body.w * 1.05, gap = u * 0.035, size = Math.min(1.15, scale);
  if (items.length === 1) {
    const item = items[0]!, part = upright ? 0.46 : 0.42; if (!item.picture) { act(2, () => words(c, look, item, body, u * 0.15 * size, look.ink, look.title, true)); return; }
    const pic = upright ? { x: body.x, y: body.y, w: body.w, h: body.h * part } : { x: body.x, y: body.y, w: body.w * part, h: body.h }, text = upright ? { x: body.x, y: body.y + pic.h + gap, w: body.w, h: body.h - pic.h - gap } : { x: body.x + pic.w + gap * 1.6, y: body.y, w: body.w - pic.w - gap * 1.6, h: body.h };
    act(2, () => { c.save(); if (item.sold) c.globalAlpha *= 0.5; plate(c, look, item.picture!, pic, u, true); c.restore(); }); act(4, () => words(c, look, item, text, u * 0.125 * size, look.ink, look.title, upright)); return;
  }
  const n = items.length, w = upright ? body.w : (body.w - gap * (n - 1)) / n, h = upright ? (body.h - gap * (n - 1)) / n : body.h;
  items.forEach((item, i) => act(2 + i * 2, () => {
    const box = { x: body.x + (upright ? 0 : i * (w + gap)), y: body.y + (upright ? i * (h + gap) : 0), w, h }, pad = Math.min(w, h) * 0.06; panel(c, box, look.box, u * 0.025, look.line, u * 0.0025);
    let text: Box = { x: box.x + pad, y: box.y + pad, w: w - pad * 2, h: h - pad * 2 }; const side = upright && w > h * 1.1;
    if (item.picture) {
      const pic = side ? { x: text.x, y: text.y, w: Math.min(h - pad * 2, w * 0.4), h: h - pad * 2 } : { x: text.x, y: text.y, w: text.w, h: text.h * 0.46 };
      c.save(); if (item.sold) c.globalAlpha *= 0.5; plate(c, look, item.picture, pic, u, false); c.restore(); text = side ? { ...text, x: text.x + pic.w + pad, w: text.w - pic.w - pad } : { ...text, y: text.y + pic.h + pad * 0.5, h: text.h - pic.h - pad * 0.5 };
    }
    words(c, look, item, text, Math.min(u * (n === 2 ? 0.105 : 0.085), w * 0.13) * size, look.boxInk, look.body, !(side && item.picture)); if (isFood(item.mark)) foodMark(c, box.x + w - pad * 0.6 - u * 0.04, box.y + pad * 0.6, u * 0.04, item.mark);
  }));
}
