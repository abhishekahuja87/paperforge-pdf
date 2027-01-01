import { inkOn, isDrawing, mix, panel, picture, place, type Act, type Box, type Ctx } from './brush';
import type { Look } from './looks';
import { inside, shadow, upper, words } from './menuStyles';
import type { NoticeScene } from './paint';
import { clip, fit, isRtl, say, widthOf, type Style } from './text';

/** The ways a notice can be built, apart from the plain one: a newspaper cutting, headlines, a countdown, a list, one picture and more. */
export type NoticeShape = 'plain' | 'big' | 'photo' | 'press' | 'news' | 'soon' | 'list' | 'person' | 'quote';
export interface NoticeKit { c: Ctx; s: NoticeScene; look: Look; room: Box; /** The whole screen, for one picture from edge to edge. */ all: Box; u: number; scale: number; act: Act }
type K = NoticeKit & { wide: boolean; tag: string };

const label = (k: K, text: string, x: number, y: number, size: number, colour = k.tag, align: 'left' | 'center' = 'left', most = Infinity): number => { const st = fit(k.c, upper(text), Math.min(most, k.room.w * 0.7), { size, face: 'rounded', bold: true }, 0.5), w = widthOf(k.c, upper(text), st) + size * 1.3, from = align === 'center' ? x - w / 2 : x; panel(k.c, { x: from, y, w, h: size * 1.75 }, colour, size * 0.3); k.c.fillStyle = inkOn(colour); say(k.c, upper(text), from + w / 2, y + size * 0.875 + st.size * 0.35, st, 'center'); return size * 1.75; };
const logo = (k: K): number => { if (!k.s.logo) return 0; place(k.c, k.s.logo, { x: k.room.x + k.u * 0.06, y: k.room.y + k.u * 0.045, w: k.u * 0.26, h: k.u * 0.1 }, false); return k.u * 0.11; };
/** Scripts of India have signs above and below the line and need more room between lines. */
const lead = (text: string, normal = 1.08): number => (/[\u0900-\u0DFF]/.test(text) ? 1.3 : normal);
/** The label of a notice: on the side where its words begin. */
const topLabel = (k: K, box: Box, size: number) => { if (!isRtl(k.s.title)) { label(k, k.s.tag, box.x, box.y, size, k.tag, 'left', box.w); return; } const st = fit(k.c, upper(k.s.tag), Math.min(box.w, k.room.w * 0.7), { size, face: 'rounded', bold: true }, 0.5); label(k, k.s.tag, box.x + box.w - widthOf(k.c, upper(k.s.tag), st) - size * 1.3, box.y, size, k.tag, 'left', box.w); };
/** A picture in a box: a drawing on a soft plate, a photo from edge to edge. */
const shown = (k: K, box: Box, round = k.u * 0.025) => { const value = k.s.picture; if (!value) return; if (isDrawing(value)) { panel(k.c, box, mix(k.look.bg, k.tag, 0.16), round); const q = Math.min(box.w, box.h) * 0.66; place(k.c, value, { x: box.x + (box.w - q) / 2, y: box.y + (box.h - q) / 2, w: q, h: q }, false); } else shadow(k.c, k.u, () => place(k.c, value, box, true, round)); };
/** Heading and message under each other in the middle of a box. */
const text = (k: K, box: Box, big: number, align: 'left' | 'center', ink = k.look.ink, soft = k.look.soft) => {
  const { s, u, scale, look, act } = k, pill = s.tag ? u * 0.11 : 0, both = s.title && s.body, head = { ...box, y: box.y + pill, h: (box.h - pill) * (both ? 0.62 : 1) }; let end = head.y;
  if (s.tag) act(0, () => (align === 'center' ? label(k, s.tag, box.x + box.w / 2, box.y, u * 0.042, k.tag, 'center', box.w) : topLabel(k, box, u * 0.042)));
  if (s.title) act(1, () => { end = words(k.c, s.title, head, { size: u * big * scale, face: look.title, bold: true }, ink, align, lead(s.title), true); });
  if (s.body) { const at = both ? head.y + head.h + u * 0.03 : head.y; act(3, () => words(k.c, s.body, { ...box, y: Math.min(at, end + u * 0.05), h: box.y + box.h - at }, { size: u * 0.06 * scale, face: look.body }, soft, align, 1.28, true)); }
};

// ---- One word or line, as large as the screen allows ----
function big(k: K): void {
  const { c, s, u, wide, look, scale, act, tag } = k, box = inside(k.room, u * 0.06), ink = inkOn(tag), inner = inside(box, u * 0.07), pic = s.picture ? (wide ? Math.min(inner.h * 0.72, inner.w * 0.27) : Math.min(inner.h * 0.3, inner.w * 0.6)) : 0;
  act(0, () => { shadow(c, u, () => panel(c, box, tag, u * 0.05)); panel(c, inside(box, u * 0.022), 'rgba(0,0,0,0)', u * 0.034, ink === '#ffffff' ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.35)', u * 0.006); if (pic) { const x = wide ? inner.x : inner.x + (inner.w - pic) / 2, y = wide ? inner.y + (inner.h - pic) / 2 : inner.y; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + pic / 2, y + pic / 2, pic / 2, 0, 7); c.fill(); const q = pic * (isDrawing(s.picture) ? 0.66 : 0.94); place(c, s.picture, { x: x + (pic - q) / 2, y: y + (pic - q) / 2, w: q, h: q }, !isDrawing(s.picture), q / 2); } });
  const area = pic ? (wide ? { ...inner, x: inner.x + pic + u * 0.06, w: inner.w - pic - u * 0.06 } : { ...inner, y: inner.y + pic + u * 0.05, h: inner.h - pic - u * 0.05 }) : inner, top = s.tag ? u * 0.1 : 0, low = s.body ? area.h * 0.24 : 0;
  if (s.tag) act(0, () => words(c, upper(s.tag), { ...area, h: top * 0.8 }, { size: u * 0.05, face: 'rounded', bold: true }, ink)); act(1, () => words(c, s.title, { ...area, y: area.y + top, h: area.h - top - low }, { size: u * 0.42 * scale, face: look.title, bold: true }, ink, 'center', lead(s.title, 1.04))); if (low) act(3, () => words(c, s.body, { ...area, y: area.y + area.h - low, h: low }, { size: u * 0.075 * scale, face: look.body }, ink, 'center', 1.2));
}

// ---- One picture on the whole screen, nothing cut off ----
const soft = new Map<string, HTMLCanvasElement>();
/** The picture itself, very soft, to fill the sides of a picture with another shape. */
function haze(value: string): HTMLCanvasElement | undefined {
  const ready = soft.get(value); if (ready) return ready; const image = picture(value); if (!image) return undefined;
  const canvas = document.createElement('canvas'), side = 24; canvas.width = side; canvas.height = side; canvas.getContext('2d')!.drawImage(image, 0, 0, side, side); if (soft.size > 20) soft.delete(soft.keys().next().value!); soft.set(value, canvas); return canvas;
}
function photo(k: K): void {
  const { c, s, all, u, look, act, tag } = k, line = [s.title, s.body].filter(Boolean).join('   '), low = line ? u * 0.125 : 0, drawing = isDrawing(s.picture), back = s.picture && !drawing ? haze(s.picture) : undefined;
  if (back) { c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(back, 0, 0, back.width, back.height, all.x - all.w * 0.05, all.y - all.h * 0.05, all.w * 1.1, all.h * 1.1); c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(all.x, all.y, all.w, all.h); c.restore(); }
  const free = { ...all, h: all.h - low }; act(0, () => { if (!s.picture) return; if (drawing) { const q = Math.min(free.w, free.h) * 0.56; place(c, s.picture, { x: free.x + (free.w - q) / 2, y: free.y + (free.h - q) / 2, w: q, h: q }, false); } else place(c, s.picture, free, false); });
  if (!line) return;
  act(1, () => { const box = { x: all.x, y: all.y + all.h - low, w: all.w, h: low }, ink = inkOn(tag), inner = inside(box, u * 0.05, low * 0.16), rtl = isRtl(line); c.fillStyle = tag; c.fillRect(box.x, box.y, box.w, box.h); const both = s.title && s.body && k.wide, one: Style = { size: u * 0.062, face: look.title, bold: true }; if (!both) { words(c, line, inner, one, ink, 'center', 1.08); return; } const head = fit(c, s.title, inner.w * 0.58, one, 0.45), y = inner.y + inner.h / 2; c.fillStyle = ink; say(c, clip(c, s.title, inner.w * 0.58, head), rtl ? inner.x + inner.w : inner.x, y + head.size * 0.34, head, rtl ? 'right' : 'left'); const small = fit(c, s.body, inner.w * 0.38, { size: u * 0.042, face: look.body }, 0.55); say(c, clip(c, s.body, inner.w * 0.38, small), rtl ? inner.x : inner.x + inner.w, y + small.size * 0.34, small, rtl ? 'left' : 'right'); });
}

// ---- A cutting from a newspaper, taped to the board ----
function press(k: K): void {
  const { c, s, u, wide, act } = k, top = logo(k), body = inside(k.room, u * 0.07), box = { ...body, y: body.y + top, h: body.h - top }, left = wide ? { ...box, w: box.w * 0.5 } : { ...box, h: box.h * 0.54 }, drawing = !s.picture || isDrawing(s.picture), image = drawing ? undefined : picture(s.picture);
  const shape = image ? Math.min(1.9, Math.max(0.55, image.naturalWidth / image.naturalHeight)) : 0.84, room = inside(left, u * 0.03), h = Math.min(room.h, room.w / shape), w = h * shape, at = { x: -w / 2, y: -h / 2, w, h }, edge = u * 0.016;
  act(0, () => {
    c.save(); c.translate(room.x + room.w / 2, room.y + room.h / 2); c.rotate(-0.035); shadow(c, u * 1.6, () => { c.fillStyle = '#f6f1e3'; c.fillRect(at.x - edge, at.y - edge, w + edge * 2, h + edge * 2); }, 0.4);
    if (!drawing) place(c, s.picture, at, false); else {
      const p = inside(at, w * 0.07, h * 0.05), bar = (x: number, y: number, ww: number, hh: number, colour: string) => { c.fillStyle = colour; c.fillRect(x, y, ww, hh); }; bar(p.x, p.y, p.w, h * 0.012, '#57534e'); bar(p.x, p.y + h * 0.035, p.w * 0.94, h * 0.05, '#44403c'); bar(p.x, p.y + h * 0.1, p.w * 0.66, h * 0.05, '#44403c');
      const pic = { x: p.x, y: p.y + h * 0.18, w: p.w * 0.6, h: h * 0.34 }; panel(c, pic, '#ddd6c6', 0); const q = Math.min(pic.w, pic.h) * 0.74; if (s.picture) place(c, s.picture, { x: pic.x + (pic.w - q) / 2, y: pic.y + (pic.h - q) / 2, w: q, h: q }, false);
      for (let i = 0; i < 24; i += 1) { const y = p.y + h * (0.185 + i * 0.03); if (y > p.y + p.h - h * 0.01) break; if (y > pic.y + pic.h + h * 0.01) { bar(p.x, y, p.w * 0.28, h * 0.01, '#bdb5a4'); bar(p.x + p.w * 0.32, y, p.w * 0.28, h * 0.01, '#bdb5a4'); } bar(p.x + p.w * 0.66, y, p.w * (i % 6 === 5 ? 0.2 : 0.34), h * 0.01, '#bdb5a4'); }
    }
    for (const side of [-1, 1]) { c.save(); c.translate((side * w) / 2, -h / 2); c.rotate(side * 0.7); c.fillStyle = 'rgba(250,226,150,.82)'; c.fillRect(-u * 0.07, -u * 0.02, u * 0.14, u * 0.04); c.restore(); } c.restore();
  });
  text(k, wide ? { ...box, x: left.x + left.w + u * 0.05, y: box.y + box.h * 0.16, w: box.w - left.w - u * 0.05, h: box.h * 0.74 } : { ...box, y: left.y + left.h + u * 0.04, h: box.h - left.h - u * 0.04 }, 0.115, wide ? 'left' : 'center');
}

const linesOf = (body: string): string[] => body.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
// ---- Headlines ----
function news(k: K): void {
  const { c, s, u, wide, look, scale, act, tag } = k, lines = linesOf(s.body), band = { x: k.room.x, y: k.room.y + u * 0.05, w: k.room.w, h: u * 0.13 }, ink = inkOn(tag);
  act(0, () => { const at = s.logo ? u * 0.3 : 0; c.fillStyle = tag; c.fillRect(band.x, band.y, band.w, band.h); if (s.logo) { panel(c, { x: band.x + u * 0.05, y: band.y + u * 0.015, w: u * 0.27, h: band.h - u * 0.03 }, '#ffffff', u * 0.01); place(c, s.logo, { x: band.x + u * 0.06, y: band.y + u * 0.02, w: u * 0.25, h: band.h - u * 0.04 }, false); } words(c, upper(s.tag), { x: band.x + u * 0.06 + at, y: band.y, w: band.w - u * 0.12 - at, h: band.h }, { size: u * 0.085, face: 'rounded', bold: true }, ink, 'left'); });
  const body = { x: k.room.x + u * 0.06, y: band.y + band.h + u * 0.05, w: k.room.w - u * 0.12, h: k.room.y + k.room.h - band.y - band.h - u * 0.1 }, n = lines.length, cols = wide && n > 4 ? 2 : 1, deep = Math.ceil(n / cols), listH = n ? Math.min(body.h * (n > 4 ? 0.58 : wide ? 0.46 : 0.42), deep * u * 0.12) : 0, rowW = (body.w - u * 0.05 * (cols - 1)) / cols, top = { ...body, h: body.h - listH - (n ? u * 0.03 : 0) }, pic = s.picture ? (wide ? { x: top.x + top.w * 0.64, y: top.y, w: top.w * 0.36, h: top.h } : { ...top, h: top.h * 0.5 }) : undefined; if (pic) act(1, () => shown(k, pic));
  const head = pic ? (wide ? { ...top, w: top.w * 0.6 } : { ...top, y: pic.y + pic.h + u * 0.03, h: top.h - pic.h - u * 0.03 }) : top; act(1, () => words(c, s.title, head, { size: u * 0.15 * scale, face: look.title, bold: true }, look.ink, 'left', lead(s.title)));
  lines.forEach((line, i) => act(3 + i, () => { const h = listH / deep, y = body.y + body.h - listH + h * (i % deep), x = body.x + Math.floor(i / deep) * (rowW + u * 0.05), size = Math.min(h * 0.46, u * 0.058 * scale), rtl = isRtl(line), st = fit(c, line, rowW - u * 0.06, { size, face: look.body, bold: true }, 0.55); c.fillStyle = look.line; c.fillRect(x, y, rowW, u * 0.002); c.fillStyle = look.accent; c.fillRect(rtl ? x + rowW - size * 0.4 : x, y + h / 2 - size * 0.3, size * 0.4, size * 0.6); c.fillStyle = look.ink; say(c, clip(c, line, rowW - u * 0.06, st), rtl ? x + rowW - u * 0.05 : x + u * 0.05, y + h / 2 + st.size * 0.35, st, rtl ? 'right' : 'left'); }));
}

// ---- Days to go ----
function soon(k: K): void {
  const { c, s, u, wide, look, scale, act, tag } = k, top = logo(k), full = inside(k.room, u * 0.07), box = { ...full, y: full.y + top, h: full.h - top }, card = wide ? { ...box, w: box.w * 0.38 } : { ...box, h: box.h * 0.44 }, ink = inkOn(tag), ours = !s.unit || /^days? to go$/i.test(s.unit), date = s.day ? new Date(`${s.day}T12:00:00`) : undefined;
  act(0, () => {
    shadow(c, u, () => panel(c, card, tag, u * 0.04)); const inner = inside(card, u * 0.04);
    if (s.days !== undefined && s.days >= 0 && !(ours && s.days < 1)) { words(c, String(s.days), { ...inner, h: inner.h * 0.68 }, { size: u * 0.48, face: 'rounded', bold: true }, ink); words(c, ours ? (s.days === 1 ? 'day to go' : 'days to go') : s.unit!, { ...inner, y: inner.y + inner.h * 0.7, h: inner.h * 0.28 }, { size: u * 0.085, face: 'rounded', bold: true }, ink); }
    else if (s.days === 0) words(c, 'Today', inner, { size: u * 0.26, face: 'rounded', bold: true }, ink);
    else if (date) { words(c, date.toLocaleDateString(undefined, { weekday: 'long' }), { ...inner, h: inner.h * 0.18 }, { size: u * 0.07, face: 'rounded', bold: true }, ink); words(c, String(date.getDate()), { ...inner, y: inner.y + inner.h * 0.18, h: inner.h * 0.58 }, { size: u * 0.42, face: 'rounded', bold: true }, ink); words(c, date.toLocaleDateString(undefined, { month: 'long' }), { ...inner, y: inner.y + inner.h * 0.78, h: inner.h * 0.22 }, { size: u * 0.09, face: 'rounded', bold: true }, ink); }
    else if (s.picture) { const q = Math.min(inner.w, inner.h) * 0.9, at = { x: inner.x + (inner.w - q) / 2, y: inner.y + (inner.h - q) / 2, w: q, h: q }; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(at.x + q / 2, at.y + q / 2, q / 2, 0, 7); c.fill(); place(c, s.picture, isDrawing(s.picture) ? inside(at, q * 0.18) : at, !isDrawing(s.picture), q / 2); }
  });
  let right = wide ? { ...box, x: card.x + card.w + u * 0.07, w: box.w - card.w - u * 0.07 } : { ...box, y: card.y + card.h + u * 0.05, h: box.h - card.h - u * 0.05 };
  if (date && s.picture) { const h = right.h * (isDrawing(s.picture) ? 0.28 : 0.44), w = isDrawing(s.picture) ? h : right.w, pic = { x: wide ? right.x : right.x + (right.w - w) / 2, y: right.y, w, h }; act(1, () => shown(k, pic)); right = { ...right, y: right.y + h + u * 0.035, h: right.h - h - u * 0.035 }; } else right = inside(right, 0, right.h * 0.1);
  void look; void scale; text(k, right, 0.14, wide ? 'left' : 'center');
}

/** "9:00 am - Prayer" and "Bus 4: Lake road" have a part that stands in front; other lines get a number. */
export const splitRow = (line: string): { lead: string; rest: string } => { const found = /^(.{1,18}?)(?:\s+[-–—]\s+|\s*\|\s*|:\s+)(.+)$/.exec(line); return found ? { lead: found[1]!.trim(), rest: found[2]!.trim() } : { lead: '', rest: line }; };
// ---- A list: the programme, a timetable, rules ----
function list(k: K): void {
  const { c, s, u, wide, look, scale, act, tag } = k, lines = linesOf(s.body).map(splitRow), n = Math.max(1, lines.length), box = inside(k.room, u * 0.07, u * 0.06), pic = s.picture ? (wide ? box.w * 0.24 : u * 0.2) : 0, drawing = isDrawing(s.picture), headH = u * (s.tag ? 0.27 : 0.18), logoW = s.logo ? u * 0.28 : 0;
  if (s.logo) act(0, () => place(c, s.logo!, { x: box.x + box.w - u * 0.26, y: box.y, w: u * 0.26, h: u * 0.11 }, false)); if (s.tag) act(0, () => topLabel(k, { ...box, w: box.w - (isRtl(s.title) ? logoW : 0) }, u * 0.036)); const side = pic && !wide ? pic + u * 0.03 : 0; act(0, () => words(c, s.title, { x: box.x + side, y: box.y + (s.tag ? u * 0.085 : 0), w: box.w - side - logoW, h: headH - (s.tag ? u * 0.11 : u * 0.03) }, { size: u * 0.12 * scale, face: look.title, bold: true }, look.ink, 'left', 1.02));
  const area = { x: box.x, y: box.y + headH, w: box.w - (wide && pic ? pic + u * 0.05 : 0), h: box.h - headH }; if (pic) act(1, () => shown(k, wide ? { x: box.x + box.w - pic, y: area.y + (drawing ? Math.max(0, (area.h - pic) / 2) : 0), w: pic, h: drawing ? Math.min(pic, area.h) : area.h } : { x: box.x, y: box.y + (s.tag ? u * 0.085 : 0), w: pic * 0.8, h: pic * 0.8 }, u * 0.02));
  const across = wide && n > 6 ? 2 : 1, down = Math.ceil(n / across), gap = u * 0.018, w = (area.w - u * 0.04 * (across - 1)) / across, h = Math.min((area.h - gap * (down - 1)) / down, u * (wide ? 0.17 : 0.25)), start = area.y + Math.min(u * 0.04, (area.h - h * down - gap * (down - 1)) / 2), size = Math.min(h * 0.42, u * (wide ? 0.06 : 0.068) * scale), strong: Style = { size, face: look.body, bold: true }, led = lines.some((line) => line.lead), front = led ? Math.min(w * 0.4, Math.max(...lines.map((line) => (line.lead ? widthOf(c, line.lead, strong) : 0))) + size) : size * 1.9;
  lines.forEach((line, i) => act(2 + i, () => {
    const x = area.x + Math.floor(i / down) * (w + u * 0.04), y = start + (i % down) * (h + gap), rtl = isRtl(line.rest), pad = size * 0.5, mid = y + h / 2; panel(c, { x, y, w, h }, look.box, u * 0.014, look.line, u * 0.002);
    const plate = { x: rtl ? x + w - front - pad : x, y, w: front + pad, h }; if (led && !line.lead) { words(c, line.rest, inside({ x, y, w, h }, pad * 1.5, h * 0.1), strong, look.boxInk, 'left', 1.12); return; }
    panel(c, plate, tag, u * 0.014); const first = line.lead || String(i + 1), st = fit(c, first, front, strong, 0.45); c.fillStyle = inkOn(tag); say(c, first, plate.x + plate.w / 2, mid + st.size * 0.35, st, 'center');
    words(c, line.rest, { x: rtl ? x + pad : x + front + pad * 2, y: y + h * 0.1, w: w - front - pad * 3, h: h * 0.8 }, strong, look.boxInk, 'left', 1.12);
  }));
}

// ---- A person in a round frame ----
function person(k: K): void {
  const { c, s, u, wide, act, tag } = k, top = logo(k), full = inside(k.room, u * 0.08), box = { ...full, y: full.y + top, h: full.h - top }; if (!s.picture) { text(k, inside(box, 0, box.h * 0.16), 0.17, 'center'); return; }
  const d = wide ? Math.min(box.h * 0.94, box.w * 0.4) : Math.min(box.w * 0.72, box.h * 0.46), x = wide ? box.x + d / 2 : box.x + box.w / 2, y = wide ? box.y + box.h / 2 : box.y + d / 2;
  act(0, () => { shadow(c, u, () => { c.fillStyle = tag; c.beginPath(); c.arc(x, y, d / 2, 0, 7); c.fill(); }); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, d * 0.475, 0, 7); c.fill(); if (s.picture) { const q = d * (isDrawing(s.picture) ? 0.58 : 0.92); place(c, s.picture, { x: x - q / 2, y: y - q / 2, w: q, h: q }, !isDrawing(s.picture), q / 2); } });
  text(k, wide ? { x: box.x + d + u * 0.08, y: box.y + box.h * 0.18, w: box.w - d - u * 0.08, h: box.h * 0.7 } : { ...box, y: box.y + d + u * 0.05, h: box.h - d - u * 0.05 }, 0.15, wide ? 'left' : 'center');
}

// ---- Words to remember ----
function quote(k: K): void {
  const { c, s, u, look, scale, act, tag, wide } = k, top = logo(k), full = inside(k.room, u * 0.09), box = { ...full, y: full.y + top, h: full.h - top }, pic = s.picture && !isDrawing(s.picture) && wide ? Math.min(box.h * 0.7, box.w * 0.28) : 0, side = pic ? pic + u * 0.07 : 0, mark = u * 0.17, rtl = isRtl(s.title), area = { x: box.x + side, y: box.y, w: box.w - side, h: box.h }, align = pic ? 'left' as const : 'center' as const;
  if (pic) act(0, () => place(c, s.picture, { x: box.x, y: box.y + (box.h - pic) / 2, w: pic, h: pic }, true, pic / 2)); act(0, () => { if (s.tag) label(k, s.tag, align === 'center' ? area.x + area.w / 2 : area.x, area.y, u * 0.036, tag, align); c.fillStyle = look.accent; say(c, '“', align === 'center' ? area.x + area.w / 2 : rtl ? area.x + area.w : area.x, area.y + (s.tag ? u * 0.1 : 0) + mark * 1.3, { size: mark * 1.9, face: 'elegant', bold: true }, align === 'center' ? 'center' : rtl ? 'right' : 'left'); });
  const from = area.y + (s.tag ? u * 0.1 : 0) + mark * 1.0, foot = s.body ? u * 0.14 : 0; act(1, () => words(c, s.title, { ...area, y: from, h: area.y + area.h - from - foot }, { size: u * 0.12 * scale, face: look.title, bold: true }, look.ink, align, 1.2)); if (foot) act(3, () => { const y = area.y + area.h - foot; c.fillStyle = look.accent; c.fillRect(align === 'center' ? area.x + area.w / 2 - u * 0.05 : area.x, y, u * 0.1, u * 0.008); words(c, s.body, { ...area, y: y + u * 0.02, h: foot - u * 0.02 }, { size: u * 0.055 * scale, face: look.body }, look.soft, align, 1.2); });
}

const DRAW: Record<Exclude<NoticeShape, 'plain'>, (k: K) => void> = { big, photo, press, news, soon, list, person, quote };
export const SHAPES: Array<{ id: NoticeShape; label: string; /** What to type in the message box. */ body: string }> = [
  { id: 'plain', label: 'Heading and message', body: 'Message (optional)' }, { id: 'big', label: 'One huge word', body: 'A few words under it (optional)' }, { id: 'photo', label: 'Only a picture', body: 'Second line (optional)' }, { id: 'press', label: 'Newspaper cutting', body: 'Name of the paper and the date' },
  { id: 'news', label: 'Headlines', body: 'More headlines, one on each line' }, { id: 'soon', label: 'Countdown to a day', body: 'Place and time (optional)' }, { id: 'list', label: 'List or timetable', body: 'One on each line, for example 9:00 am - Prayer' }, { id: 'person', label: 'A person', body: 'What they did, or a few kind words' }, { id: 'quote', label: 'Words to remember', body: 'Who said it' },
];
export function drawShape(k: NoticeKit): void { const shape = k.s.shape; if (shape && shape !== 'plain') DRAW[shape]({ ...k, wide: k.room.w > k.room.h, tag: k.look.tag ?? k.look.accent }); }
