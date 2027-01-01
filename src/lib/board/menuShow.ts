import { ease, foodMark, inkOn, isFood, MARK, mix, panel, pill, place, type Box, type Ctx } from './brush';
import { amount, percentOff } from './menuMore';
import { corner, hero, inside, poly, shadow, sweep, upper, words, type Kit } from './menuStyles';
import type { BoardItem, MenuBlock } from './paint';
import { clip, fit, isRtl, say, widthOf, type Style } from './text';

/** Styles that show a few things very large: two offers, a sale poster, the numbers of a company, its clients and what they say. */

/** A star with many points, for the saving in percent. */
function burst(k: Kit, text: string, small: string, x: number, y: number, r: number, colour: string): void {
  const { c, u } = k, points = 16; shadow(c, u, () => { c.fillStyle = colour; c.beginPath(); for (let i = 0; i < points * 2; i += 1) { const a = (i / points) * Math.PI, q = i % 2 ? r * 0.86 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); });
  c.save(); c.translate(x, y); c.rotate(-0.12); const ink = inkOn(colour); words(c, text, { x: -r * 0.72, y: -r * 0.52, w: r * 1.44, h: r * 0.66 }, { size: r * 0.62, face: 'rounded', bold: true }, ink); words(c, small, { x: -r * 0.6, y: r * 0.12, w: r * 1.2, h: r * 0.36 }, { size: r * 0.34, face: 'rounded', bold: true }, ink); c.restore();
}
/** The price, with the old one crossed out before it. */
function priceRow(c: Ctx, item: BoardItem, box: Box, size: number, ink: string, soft: string, align: 'left' | 'center'): void {
  const price = item.sold ? 'SOLD OUT' : item.price; if (!price) return;
  const was = item.sold ? '' : item.was ?? '', p = fit(c, price, box.w * (was ? 0.62 : 1), { size, face: 'rounded', bold: true }, 0.25), o: Style = fit(c, was, box.w * 0.32, { size: p.size * 0.52, face: 'rounded' }, 0.3), pw = widthOf(c, price, p), ow = was ? widthOf(c, was, o) : 0, gap = was ? p.size * 0.28 : 0, x = align === 'center' ? box.x + (box.w - pw - ow - gap) / 2 : box.x, y = box.y + box.h / 2 + p.size * 0.35;
  if (was) { c.fillStyle = soft; say(c, was, x, y, o); c.strokeStyle = soft; c.lineWidth = o.size * 0.08; c.beginPath(); c.moveTo(x - o.size * 0.08, y - o.size * 0.2); c.lineTo(x + ow + o.size * 0.08, y - o.size * 0.48); c.stroke(); }
  c.fillStyle = ink; say(c, price, x + ow + gap, y, p);
}
const tagOf = (k: Kit, item: BoardItem, x: number, y: number, size: number): void => { if (isFood(item.mark)) foodMark(k.c, x, y, size * 1.3, item.mark); else if (item.mark) pill(k.c, MARK[item.mark].label, x, y + size * 0.65, size * 0.72, MARK[item.mark].colour); };

// ---- Two offers on a screen cut in two ----
export function duo(k: Kit): void {
  const { c, s, room, u, wide, tag, dark, look, act, scale } = k, one = s.items.length === 1, a = dark, b = dark.toLowerCase() === tag.toLowerCase() ? mix(tag, '#000000', 0.35) : tag, lean = u * 0.07;
  act(0, () => {
    c.fillStyle = sweep(c, room, mix(a, '#ffffff', 0.06), mix(a, '#000000', 0.06)); c.fillRect(room.x, room.y, room.w, room.h); const mid = wide ? room.x + room.w / 2 : room.y + room.h / 2, far = { x: room.x + room.w, y: room.y + room.h };
    const shape: Array<[number, number]> = wide ? [[mid + lean, room.y], [far.x, room.y], [far.x, far.y], [mid - lean, far.y]] : [[room.x, mid + lean], [far.x, mid - lean], [far.x, far.y], [room.x, far.y]];
    poly(c, shape, sweep(c, room, mix(b, '#ffffff', 0.08), mix(b, '#000000', 0.08))); c.strokeStyle = '#ffffff'; c.lineWidth = u * 0.012; c.beginPath(); if (wide) { c.moveTo(mid + lean, room.y); c.lineTo(mid - lean, far.y); } else { c.moveTo(room.x, mid + lean); c.lineTo(far.x, mid - lean); } c.stroke();
  });
  const top = u * (s.title || s.shop ? 0.17 : 0.05), at = (i: number): Box => (wide ? { x: room.x + i * (room.w / 2) + u * (i ? 0.1 : 0.06), y: room.y + top, w: room.w / 2 - u * 0.16, h: room.h - top - u * 0.05 } : { x: room.x + u * 0.06, y: room.y + (i ? room.h / 2 + lean * 0.9 : top), w: room.w - u * 0.12, h: room.h / 2 - (i ? lean * 0.9 + u * 0.04 : top + lean * 0.7) });
  const text = (item: BoardItem, box: Box, under: string, align: 'left' | 'center') => {
    const ink = inkOn(under), noteH = item.note ? box.h * 0.2 : 0, priceH = item.price || item.sold ? box.h * 0.4 : 0, nameH = box.h - noteH - priceH;
    words(c, item.name, { ...box, h: nameH }, { size: u * 0.1 * scale, face: look.title === 'hand' ? 'rounded' : look.title, bold: true }, ink, align, 1.08); if (item.note) words(c, item.note, { ...box, y: box.y + nameH, h: noteH * 0.92 }, { size: u * 0.042 * scale, face: look.body }, mix(ink, under, 0.14), align, 1.2); if (priceH) priceRow(c, item, { ...box, y: box.y + nameH + noteH, h: priceH }, u * 0.135 * scale, ink, mix(ink, under, 0.25), align);
  };
  const saving = (item: BoardItem, pic: Box) => { const off = item.sold ? 0 : percentOff(item), r = Math.min(pic.w, pic.h) * 0.27; if (off) burst(k, `${off}%`, 'OFF', wide || one ? pic.x + pic.w - r * 0.25 : pic.x + r * 0.7, pic.y + r * 0.85, r, '#facc15'); };
  s.items.slice(0, 2).forEach((item, i) => act(1 + i * 2, () => {
    const box = at(i), under = i ? b : a; c.save(); if (item.sold) c.globalAlpha *= 0.55;
    if (one) { const d = Math.min(box.w, box.h) * 0.9, pic = { x: box.x + (box.w - d) / 2, y: box.y + (box.h - d) / 2, w: d, h: d }; if (item.picture) { hero(k, item.picture, pic); saving(item, pic); text(item, at(1), b, 'center'); } else { text(item, at(0), a, 'center'); } }
    else if (!item.picture) { text(item, inside(box, 0, box.h * 0.12), under, 'center'); const off = percentOff(item), r = u * 0.085; if (off && !item.sold) burst(k, `${off}%`, 'OFF', box.x + box.w - r, box.y + r, r, '#facc15'); }
    else if (wide) { const d = Math.min(box.w * 0.72, box.h * 0.46), pic = { x: box.x + (box.w - d) / 2, y: box.y, w: d, h: d }; hero(k, item.picture, pic); saving(item, pic); text(item, { x: box.x, y: box.y + d + u * 0.025, w: box.w, h: box.h - d - u * 0.025 }, under, 'center'); }
    else { const d = Math.min(box.w * 0.42, box.h * 0.9), pic = { x: box.x, y: box.y + (box.h - d) / 2, w: d, h: d }; hero(k, item.picture, pic); saving(item, pic); text(item, { x: box.x + d + u * 0.06, y: box.y + box.h * 0.06, w: box.w - d - u * 0.06, h: box.h * 0.88 }, under, 'left'); }
    tagOf(k, item, box.x, box.y, u * 0.042); c.restore();
  }));
  act(5, () => {
    if (s.word && [...s.word].length <= 4 && !one) { const r = u * 0.062, x = room.x + room.w / 2, y = room.y + room.h / 2 + (wide ? u * 0.05 : 0); shadow(c, u, () => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); words(c, upper(s.word), { x: x - r * 0.7, y: y - r * 0.5, w: r * 1.4, h: r }, { size: r * 0.95, face: 'rounded', bold: true }, '#1c1917'); }
  });
  act(0, () => {
    const title = s.title || s.shop, t = fit(c, title, room.w * (wide ? 0.44 : 0.8), { size: u * 0.07, face: look.title === 'hand' ? 'rounded' : look.title, bold: true }, 0.4), w = widthOf(c, title, t) + u * 0.12, h = u * 0.11, x = room.x + room.w / 2, y = room.y + u * 0.03, q = u * 0.022;
    if (title) { shadow(c, u, () => poly(c, [[x - w / 2, y], [x + w / 2 + q, y], [x + w / 2, y + h], [x - w / 2 - q, y + h]], '#ffffff')); c.fillStyle = '#1c1917'; say(c, title, x, y + h / 2 + t.size * 0.34, t, 'center'); }
  });
  if (wide) corner(k, inkOn(a));
}

// ---- A sale poster: the saving as large as a wall, the items beside it ----
export function sale(k: Kit): void {
  const { c, s, room, u, wide, tag, look, act, scale } = k, n = s.items.length, offs = s.items.map((item) => (item.sold ? 0 : percentOff(item))), best = Math.max(0, ...offs), part: Box = wide ? { ...room, w: room.w * 0.45 } : { ...room, h: room.h * 0.37 }, on = inkOn(tag), lean = u * 0.1;
  act(0, () => {
    const far = wide ? part.x + part.w : part.y + part.h, shape: Array<[number, number]> = wide ? [[room.x, room.y], [far + lean, room.y], [far, room.y + room.h], [room.x, room.y + room.h]] : [[room.x, room.y], [room.x + room.w, room.y], [room.x + room.w, far - lean * 0.4], [room.x, far + lean * 0.4]];
    shadow(c, u, () => poly(c, shape, sweep(c, part, mix(tag, '#ffffff', 0.1), mix(tag, '#000000', 0.12)))); c.save(); poly(c, shape, 'rgba(0,0,0,0)'); c.clip(); c.globalAlpha *= 0.07; c.fillStyle = on; for (let i = -3; i < 16; i += 1) { const x = part.x + i * u * 0.16; poly(c, [[x, part.y], [x + u * 0.07, part.y], [x + u * 0.07 - part.h * 0.5, part.y + part.h], [x - part.h * 0.5, part.y + part.h]], on); } c.restore();
  });
  const box: Box = { x: part.x + u * 0.06, y: part.y + u * 0.05, w: part.w - u * (wide ? 0.1 : 0.12), h: part.h - u * 0.1 }, word = upper(s.word || 'Sale'), shopH = s.logo || s.shop ? box.h * 0.13 : 0, tagH = s.tagline ? box.h * 0.13 : 0, offH = best ? box.h * 0.27 : 0, wordH = box.h - shopH - tagH - offH;
  act(1, () => { if (s.logo) place(c, s.logo, { x: box.x + box.w * 0.25, y: box.y, w: box.w * 0.5, h: shopH }, false); else if (s.shop) words(c, s.shop, { ...box, h: shopH }, { size: u * 0.055, face: 'rounded', bold: true }, on); });
  act(2, () => { c.save(); c.translate(box.x + box.w / 2, box.y + shopH + wordH / 2); c.rotate(-0.05); const t = { x: -box.w / 2, y: -wordH * 0.46, w: box.w, h: wordH * 0.92 }, style: Style = { size: wordH * 0.92, face: 'rounded', bold: true }; words(c, word, { ...t, x: t.x + u * 0.01, y: t.y + u * 0.012 }, style, mix(tag, '#000000', 0.45), 'center', 1); words(c, word, t, style, on, 'center', 1); c.restore(); });
  if (best) act(3, () => { const first = new Set(offs.filter(Boolean)).size > 1 || (offs.some((x) => !x) && n > 1) ? 'UP TO ' : '', line = `${first}${best}% OFF`, y = box.y + shopH + wordH + offH * 0.1, h = offH * 0.72, t = fit(c, line, box.w * 0.84, { size: h * 0.74, face: 'rounded', bold: true }, 0.3), w = widthOf(c, line, t) + h * 0.7, x = box.x + box.w / 2; c.save(); c.translate(x, y + h / 2); c.rotate(-0.05); shadow(c, u, () => poly(c, [[-w / 2, -h / 2], [w / 2 + h * 0.12, -h / 2], [w / 2, h / 2], [-w / 2 - h * 0.12, h / 2]], '#facc15')); c.fillStyle = '#1c1917'; say(c, line, 0, t.size * 0.35, t, 'center'); c.restore(); });
  if (s.tagline) act(4, () => words(c, s.tagline!, { ...box, y: box.y + box.h - tagH, h: tagH }, { size: u * 0.036, face: 'rounded' }, on, 'center', 1.2));
  const body: Box = wide ? { x: part.x + part.w + lean + u * 0.03, y: room.y + u * 0.05, w: room.w - part.w - lean - u * 0.08, h: room.h - u * 0.1 } : { x: room.x + u * 0.06, y: part.y + part.h + lean * 0.4 + u * 0.03, w: room.w - u * 0.12, h: room.h - part.h - lean * 0.4 - u * 0.08 }, titleH = s.title && s.title !== s.shop ? u * 0.1 : 0;
  if (titleH) act(2, () => words(c, s.title, { ...body, h: titleH * 0.9 }, { size: u * 0.065, face: look.title, bold: true }, look.ink, 'center'));
  const gap = u * 0.028, high = (body.h - titleH - gap * (n - 1)) / n;
  s.items.forEach((item, i) => act(3 + i * 2, () => {
    const at: Box = { x: body.x, y: body.y + titleH + i * (high + gap), w: body.w, h: high }, off = offs[i]!; c.save(); if (item.sold) c.globalAlpha *= 0.55;
    if (n === 1) { const d = Math.min(at.w * 0.7, at.h * 0.5), has = !!item.picture, top = has ? d + u * 0.03 : 0; if (has) hero(k, item.picture!, { x: at.x + (at.w - d) / 2, y: at.y, w: d, h: d }, tag); words(c, item.name, { ...at, y: at.y + top, h: (at.h - top) * 0.42 }, { size: u * 0.085 * scale, face: look.title, bold: true }, look.ink, 'center', 1.08); if (item.note) words(c, item.note, { ...at, y: at.y + top + (at.h - top) * 0.43, h: (at.h - top) * 0.15 }, { size: u * 0.036 * scale, face: look.body }, look.soft); priceRow(c, item, { ...at, y: at.y + top + (at.h - top) * 0.6, h: (at.h - top) * 0.4 }, u * 0.15 * scale, look.accent, look.soft, 'center'); }
    else {
      panel(c, at, look.box, u * 0.02, look.line, u * 0.0025); const pad = Math.min(at.h * 0.1, u * 0.03), d = item.picture ? Math.min(at.h - pad * 2, at.w * 0.34) : 0, t: Box = { x: at.x + pad + (d ? d + u * 0.03 : 0), y: at.y + pad, w: at.w - pad * 2 - (d ? d + u * 0.03 : 0), h: at.h - pad * 2 }; if (d) hero(k, item.picture!, { x: at.x + pad, y: at.y + (at.h - d) / 2, w: d, h: d }, tag);
      const noteH = item.note ? t.h * 0.17 : 0, nameH = (t.h - noteH) * 0.5; words(c, item.name, { ...t, h: nameH }, { size: Math.min(u * 0.066, t.h * 0.26) * scale, face: look.body, bold: true }, look.boxInk, 'left', 1.08); if (item.note) words(c, item.note, { ...t, y: t.y + nameH, h: noteH }, { size: u * 0.036 * scale, face: look.body }, look.soft, 'left', 1.15);
      const offW = off ? Math.min(u * 0.2, t.w * 0.34) : 0; priceRow(c, item, { ...t, y: t.y + nameH + noteH, w: t.w - offW - (off ? u * 0.02 : 0), h: t.h - nameH - noteH }, Math.min(u * 0.095, t.h * 0.36) * scale, look.accent, look.soft, 'left'); if (off) { const h = Math.min(offW * 0.42, t.h * 0.3), b0 = { x: t.x + t.w - offW, y: t.y + t.h - h, w: offW, h }; panel(c, b0, '#facc15', h * 0.18); words(c, `${off}% OFF`, inside(b0, h * 0.18, h * 0.12), { size: h * 0.56, face: 'rounded', bold: true }, '#1c1917'); }
    }
    if (item.mark) tagOf(k, item, at.x + u * 0.012, at.y + u * 0.012, u * 0.032); c.restore();
  }));
}

/** Title on top and a few words in a band below. Returns the place between them. */
function halls(k: Kit): Box {
  const { c, s, room, u, look, tag, act } = k, off = corner(k, look.ink), high = s.title ? u * 0.17 + off : u * 0.06 + off, low = s.tagline ? u * 0.11 : u * 0.05;
  if (s.title) act(0, () => { const w = room.w * (k.wide ? 0.46 : 0.88), box = { x: room.x + (room.w - w) / 2, y: room.y + off + u * 0.035, w, h: u * 0.1 }; words(c, s.title, box, { size: u * 0.085, face: look.title, bold: true }, look.ink); c.fillStyle = tag; c.fillRect(room.x + room.w / 2 - u * 0.06, box.y + box.h + u * 0.006, u * 0.12, u * 0.008); });
  if (s.tagline) act(6, () => { const band = { x: room.x + u * 0.05, y: room.y + room.h - u * 0.1, w: room.w - u * 0.1, h: u * 0.07 }; panel(c, band, tag, band.h / 2); words(c, s.tagline!, inside(band, u * 0.05, band.h * 0.14), { size: u * 0.038, face: look.body, bold: true }, inkOn(tag)); });
  return { x: room.x + u * 0.06, y: room.y + high + u * 0.02, w: room.w - u * 0.12, h: room.h - high - low - u * 0.03 };
}
/** Rows and columns for n things, the last row in the middle. */
function spread(n: number, across: number, box: Box, gap: number): Box[] {
  const down = Math.ceil(n / across), w = (box.w - gap * (across - 1)) / across, h = (box.h - gap * (down - 1)) / down;
  return Array.from({ length: n }, (_, i) => { const row = Math.floor(i / across), count = Math.min(across, n - row * across); return { x: box.x + (box.w - count * w - (count - 1) * gap) / 2 + (i % across) * (w + gap), y: box.y + row * (h + gap), w, h }; });
}
/** A number on its way up from zero: "12,500+" keeps its plus and its commas. A year, a time and 24/7 stand still. */
export function counting(text: string, t: number): string {
  const part = ease(t / 1.5); if (part >= 1) return text; const found = /^(\D{0,6})(\d[\d,]*(?:\.\d+)?)(.*)$/s.exec(text); if (!found) return text; const [, before = '', digits = '', after = ''] = found; if (/^\s*[/:]/.test(after) || /\d/.test(after) || (/^(19|20)\d\d$/.test(digits) && !after.trim())) return text;
  const places = digits.split('.')[1]?.length ?? 0, now = Number(digits.replace(/,/g, '')) * part, grouped = digits.includes(','); return `${before}${now.toLocaleString(/^\d{1,2}(,\d\d)+,\d{3}/.test(digits) ? 'en-IN' : 'en-US', { useGrouping: grouped, minimumFractionDigits: places, maximumFractionDigits: places })}${after}`;
}

// ---- The numbers of a company ----
export function numbers(k: Kit): void {
  const { c, s, u, wide, look, tag, act, scale, t = Infinity } = k, n = s.items.length, body = halls(k), face = look.title === 'hand' || look.title === 'marker' ? 'rounded' : look.title;
  const figure = (item: BoardItem, box: Box, size: number, colour: string, align: 'left' | 'center') => { const text = item.price || '—', st = fit(c, text, box.w, { size, face, bold: true }, 0.2); c.fillStyle = colour; say(c, counting(text, t), align === 'center' ? box.x + box.w / 2 : box.x, box.y + box.h / 2 + st.size * 0.35, st, align); };
  const goal = (item: BoardItem) => { const now = amount(item.price), all = amount(item.was); return now > 0 && all > 0 ? Math.min(1, now / all) : 0; };
  const bar = (item: BoardItem, box: Box, ink: string) => { const part = goal(item) * ease(t / 1.5), h = box.h * 0.32; panel(c, { ...box, h }, mix(look.bg, look.ink, 0.16), h / 2); if (part > 0) panel(c, { ...box, h, w: Math.max(h, box.w * part) }, tag, h / 2); words(c, `${Math.round(goal(item) * 100)}% of ${item.was}`, { ...box, y: box.y + h * 1.15, h: box.h - h * 1.15 }, { size: box.h * 0.56, face: look.body, bold: true }, ink); };
  if (n === 1) {
    const item = s.items[0]!, cx = body.x + body.w / 2, pic = item.picture ? body.h * (wide ? 0.3 : 0.26) : 0, aim = goal(item) ? body.h * 0.12 : 0, noteH = item.note ? body.h * 0.1 : 0, nameH = body.h * 0.17, numH = body.h - pic - aim - noteH - nameH;
    act(0, () => { c.save(); c.globalAlpha *= 0.1; c.strokeStyle = tag; c.lineWidth = u * 0.03; for (const r of [0.34, 0.46, 0.58]) { c.beginPath(); c.arc(cx, body.y + pic + numH / 2, u * r, 0, 7); c.stroke(); } c.restore(); });
    if (pic) act(1, () => hero(k, item.picture!, { x: cx - pic / 2, y: body.y, w: pic, h: pic * 0.96 }, tag)); act(2, () => figure(item, { ...body, y: body.y + pic, h: numH }, Math.min(numH * 1.02, u * 0.42), look.accent, 'center'));
    act(4, () => { words(c, item.name, { ...body, y: body.y + pic + numH, h: nameH }, { size: u * 0.1 * scale, face, bold: true }, look.ink); if (item.note) words(c, item.note, { ...body, y: body.y + pic + numH + nameH, h: noteH }, { size: u * 0.045 * scale, face: look.body }, look.soft); if (aim) bar(item, { x: cx - body.w * 0.3, y: body.y + body.h - aim * 0.8, w: body.w * 0.6, h: aim * 0.8 }, look.ink); }); return;
  }
  const across = wide ? (n === 2 || n === 4 ? 2 : n === 3 || n <= 6 ? 3 : 4) : n <= 4 ? 1 : 2;
  spread(n, across, body, u * 0.035).forEach((box, i) => act(1 + i, () => {
    const item = s.items[i]!, colour = look.blocks?.[i % look.blocks.length], under = colour ?? look.box, ink = colour ? inkOn(colour) : look.boxInk, soft = colour ? mix(ink, colour, 0.18) : look.soft, side = box.w > box.h * 1.55; shadow(c, u, () => panel(c, box, under, u * 0.022), colour ? 0.2 : 0.1); if (!colour) panel(c, box, under, u * 0.022, look.line, u * 0.002); c.save(); c.beginPath(); c.roundRect(box.x, box.y, box.w, box.h, u * 0.022); c.clip(); c.fillStyle = colour ? mix(colour, '#000000', 0.25) : tag; c.fillRect(box.x, box.y, side ? u * 0.014 : box.w, side ? box.h : u * 0.014); c.restore();
    const inner = inside(box, Math.min(box.w * 0.07, u * 0.05), box.h * 0.09), d = item.picture ? (side ? Math.min(inner.h * 0.8, inner.w * 0.27) : Math.min(inner.h * 0.3, inner.w * 0.5)) : 0;
    if (d) { const pic = side ? { x: inner.x, y: inner.y + (inner.h - d) / 2, w: d, h: d } : { x: inner.x + (inner.w - d) / 2, y: inner.y, w: d, h: d }; c.fillStyle = mix('#ffffff', tag, 0.12); c.beginPath(); c.arc(pic.x + d / 2, pic.y + d / 2, d / 2, 0, 7); c.fill(); if (item.picture!.startsWith('art:')) place(c, item.picture!, inside(pic, d * 0.17), false); else place(c, item.picture!, inside(pic, d * 0.03), true, d * 0.47); }
    const text: Box = side ? { x: inner.x + (d ? d + u * 0.035 : 0), y: inner.y, w: inner.w - (d ? d + u * 0.035 : 0), h: inner.h } : { ...inner, y: inner.y + (d ? d + u * 0.01 : 0), h: inner.h - (d ? d + u * 0.01 : 0) }, align = side ? 'left' : 'center', aim = goal(item) ? text.h * 0.28 : 0, noteH = item.note ? text.h * 0.17 : 0, nameH = (text.h - aim - noteH) * 0.36, numH = text.h - aim - noteH - nameH;
    figure(item, { ...text, h: numH }, Math.min(numH * 0.98, u * 0.2) * Math.min(1.08, scale), colour ? ink : look.accent, align); words(c, item.name, { ...text, y: text.y + numH, h: nameH }, { size: Math.min(nameH * 0.9, u * 0.052) * Math.min(1.15, scale), face: look.body, bold: true }, ink, align, 1.08); if (item.note) words(c, item.note, { ...text, y: text.y + numH + nameH, h: noteH }, { size: Math.min(noteH * 0.85, u * 0.036), face: look.body }, soft, align, 1.1); if (aim) bar(item, { ...text, y: text.y + text.h - aim * 0.88, h: aim * 0.88 }, ink);
  }));
}

// ---- The clients, as a wall of logos or names ----
export function clients(k: Kit): void {
  const { c, s, u, wide, look, tag, act } = k, n = s.items.length, body = halls(k); let best = { across: 1, size: 0 }; for (let across = 1; across <= Math.min(n, wide ? 7 : 4); across += 1) { const down = Math.ceil(n / across), w = body.w / across, h = body.h / down, size = Math.min(w, h * 1.45) * (n % across ? 0.97 : 1); if (size > best.size * 1.01) best = { across, size }; }
  spread(n, best.across, body, u * 0.026).forEach((cell, i) => act(1 + Math.min(i, 12), () => {
    const item = s.items[i]!, w = Math.min(cell.w, cell.h * 2.1), box = { ...cell, x: cell.x + (cell.w - w) / 2, w }, pad = Math.min(box.w, box.h) * 0.09, t = inside(box, pad), since = [item.price, item.note].filter(Boolean).join(', '); shadow(c, u, () => panel(c, box, '#ffffff', u * 0.018), 0.16); c.fillStyle = tag; c.beginPath(); c.roundRect(box.x + box.w * 0.36, box.y + box.h - u * 0.007, box.w * 0.28, u * 0.007, u * 0.003); c.fill();
    const low = since ? t.h * 0.16 : 0; if (item.picture) { const picH = (t.h - low) * 0.66; place(c, item.picture, { ...t, h: picH }, false); words(c, item.name, { ...t, y: t.y + picH + t.h * 0.02, h: t.h - low - picH - t.h * 0.02 }, { size: t.h * 0.19, face: 'rounded', bold: true }, '#1c1917', 'center', 1.05); } else words(c, item.name, { ...t, h: t.h - low }, { size: t.h * 0.32, face: look.title === 'hand' ? 'rounded' : look.title, bold: true }, '#1c1917', 'center', 1.1); if (since) words(c, since, { ...t, y: t.y + t.h - low, h: low }, { size: low * 0.82, face: 'rounded' }, '#57534e');
  }));
}

// ---- What people say ----
export function quotes(k: Kit): void {
  const { c, s, u, wide, look, tag, act, scale } = k, n = s.items.length, body = halls(k);
  spread(n, wide ? (n === 4 ? 2 : Math.min(3, n)) : 1, body, u * 0.04).forEach((box, i) => act(1 + i * 2, () => {
    const item = s.items[i]!, inner = inside(box, u * 0.045, u * 0.04), rtl = isRtl(item.note ?? ''), stars = Math.round(Math.min(5, amount(item.price))), foot = Math.min(inner.h * 0.26, u * 0.14), mark = Math.min(u * 0.15, inner.h * 0.24); shadow(c, u, () => panel(c, box, '#ffffff', u * 0.025), 0.16); c.fillStyle = mix(tag, '#ffffff', 0.15); say(c, '“', rtl ? inner.x + inner.w : inner.x, inner.y + mark * 1.02, { size: mark * 1.7, face: 'elegant', bold: true }, rtl ? 'right' : 'left');
    if (stars) { const r = mark * 0.19; c.fillStyle = '#f59e0b'; for (let j = 0; j < stars; j += 1) { const x = rtl ? inner.x + r + j * r * 2.4 : inner.x + inner.w - r - (stars - 1 - j) * r * 2.4, y = inner.y + mark * 0.42; c.beginPath(); for (let p = 0; p < 10; p += 1) { const a = -Math.PI / 2 + (p * Math.PI) / 5, q = p % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); } }
    words(c, item.note || item.name, { x: inner.x, y: inner.y + mark * 0.9, w: inner.w, h: inner.h - mark * 0.9 - foot - u * 0.02 }, { size: u * (n === 1 ? 0.085 : 0.058) * scale, face: look.body }, '#292524', n === 1 ? 'center' : 'left', 1.28);
    const d = item.picture ? foot : 0, y = inner.y + inner.h - foot; c.fillStyle = mix(tag, '#ffffff', 0.7); c.fillRect(inner.x, y - u * 0.012, inner.w, u * 0.003); if (d) { const pic = { x: inner.x, y: y + d * 0.06, w: d * 0.94, h: d * 0.94 }; c.fillStyle = mix('#ffffff', tag, 0.14); c.beginPath(); c.arc(pic.x + pic.w / 2, pic.y + pic.h / 2, pic.w / 2, 0, 7); c.fill(); if (item.picture!.startsWith('art:')) place(c, item.picture!, inside(pic, d * 0.15), false); else place(c, item.picture!, pic, true, pic.w / 2); }
    if (item.note) words(c, item.name, { x: inner.x + (d ? d + u * 0.02 : 0), y, w: inner.w - (d ? d + u * 0.02 : 0), h: foot }, { size: Math.min(foot * 0.42, u * 0.048), face: 'rounded', bold: true }, '#1c1917', 'left', 1.12);
  }));
}

// ---- A dashboard: every section becomes the chart or list that suits what was typed ----
type Chart = 'tiles' | 'goals' | 'columns' | 'bars' | 'logos' | 'words' | 'rows';
/** A number with the same ending on every row ("42", "38" or "85%", "90%") can be drawn to scale; "20 lakh" beside "5 crore" cannot. */
const ending = (price: string): string | null => { const found = /^\D{0,4}[\d,]*\.?\d+(\s*[^\d:/]{0,8})$/.exec(price.trim()); return found && !/[ap]m/i.test(found[1]!) ? found[1]!.trim().toLowerCase() : null; };
export function chartOf(block: MenuBlock, first: boolean): Chart {
  const { items } = block, ends = items.map((item) => ending(item.price)), same = ends.every((end) => end !== null && end === ends[0]) && items.every((item) => amount(item.price) > 0);
  if (items.some((item) => item.was && amount(item.was) > 0)) return 'goals'; if (first && items.length <= 6 && items.every((item) => item.price)) return 'tiles';
  if (same && items.length >= 3 && items.every((item) => item.name.length <= 5)) return 'columns'; if (same && items.length >= 2) return 'bars';
  if (items.every((item) => !item.price && item.note && item.note.length > 24)) return 'words'; if (items.every((item) => item.picture && !item.price && !item.note)) return 'logos'; return 'rows';
}
export function dashboard(k: Kit): void {
  const { c, s, room, u, wide, look, tag, act, scale, t = Infinity } = k, part = ease(t / 1.4), face = look.title === 'hand' || look.title === 'marker' ? 'rounded' : look.title, gap = u * 0.028, pad = u * (look.back === 'kraft' ? 0.08 : 0.05), plain = mix(look.bg, look.ink, 0.16);
  const headH = u * 0.12, lowH = s.tagline ? u * 0.085 : 0, full: Box = { x: room.x + pad, y: room.y + pad * 0.7 + headH, w: room.w - pad * 2, h: room.h - pad * 1.5 - headH - lowH };
  act(0, () => { const y = room.y + pad * 0.7, logo = s.logo ? u * 0.17 : 0; if (s.logo) place(c, s.logo, { x: room.x + pad, y, w: logo * 0.9, h: headH * 0.76 }, false); const side = s.word ? room.w * 0.3 : 0; words(c, s.title, { x: room.x + pad + logo, y, w: room.w - pad * 2 - logo - side, h: headH * 0.78 }, { size: u * 0.075, face: look.title, bold: true }, look.ink, 'left'); if (s.word) { const st = fit(c, s.word, side * 0.94, { size: u * 0.042, face: look.body, bold: true }, 0.4), w = widthOf(c, s.word, st) + u * 0.05, h = u * 0.07; panel(c, { x: room.x + room.w - pad - w, y: y + (headH * 0.78 - h) / 2, w, h }, tag, h / 2); c.fillStyle = inkOn(tag); say(c, s.word, room.x + room.w - pad - w / 2, y + headH * 0.39 + st.size * 0.34, st, 'center'); } });
  if (s.tagline) act(7, () => { const band = { x: room.x + pad, y: room.y + room.h - pad * 0.6 - u * 0.062, w: room.w - pad * 2, h: u * 0.062 }; panel(c, band, tag, band.h / 2); words(c, s.tagline!, inside(band, u * 0.05, band.h * 0.14), { size: u * 0.034, face: look.body, bold: true }, inkOn(tag)); });
  const blocks = k.blocks, top = blocks[0] && chartOf(blocks[0], true) === 'tiles' ? blocks[0] : undefined, rest = top ? blocks.slice(1) : blocks; let body = full;
  if (top) {
    const n = top.items.length, across = wide ? n : Math.min(n, n % 3 === 0 ? 3 : 2), down = Math.ceil(n / across), h = rest.length ? full.h * (wide ? 0.27 : Math.min(0.34, 0.15 * down + 0.02)) : full.h; body = { ...full, y: full.y + h + gap, h: full.h - h - gap };
    spread(n, across, { ...full, h }, gap).forEach((box, i) => act(1 + i * 0.6, () => {
      const item = top.items[i]!, colour = look.blocks?.[i % look.blocks.length] ?? (i % 2 ? mix(tag, '#000000', 0.18) : tag), ink = inkOn(colour), t0 = inside(box, Math.min(u * 0.03, box.w * 0.07), box.h * 0.1), d = item.picture && box.w > box.h * 1.25 ? Math.min(t0.h * 0.7, t0.w * 0.26) : 0, text = { ...t0, w: t0.w - (d ? d + u * 0.015 : 0) }; shadow(c, u, () => panel(c, box, colour, u * 0.018), 0.16);
      if (d) { const pic = { x: t0.x + t0.w - d, y: t0.y + (t0.h - d) / 2, w: d, h: d }; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(pic.x + d / 2, pic.y + d / 2, d / 2, 0, 7); c.fill(); place(c, item.picture!, inside(pic, d * (item.picture!.startsWith('art:') ? 0.17 : 0.03)), !item.picture!.startsWith('art:'), d * 0.47); }
      const st = fit(c, item.price, text.w, { size: Math.min(t0.h * 0.58, u * (rest.length ? 0.13 : 0.3)) * Math.min(1.1, scale), face, bold: true }, 0.2); c.fillStyle = ink; say(c, counting(item.price, t), text.x, text.y + t0.h * 0.3 + st.size * 0.35, st); words(c, item.name, { ...text, y: text.y + t0.h * 0.6, h: t0.h * 0.4 }, { size: Math.min(t0.h * 0.27, u * (rest.length ? 0.042 : 0.08)) * Math.min(1.1, scale), face: look.body, bold: true }, ink, 'left', 1.06);
    }));
  }
  if (!rest.length) return;
  const across = wide ? (rest.length === 4 ? 2 : Math.min(3, rest.length)) : 1, down = Math.ceil(rest.length / across), cells: Box[] = [];
  if (wide) cells.push(...spread(rest.length, across, body, gap)); else { const weight = rest.map((b) => 2 + (['logos', 'columns', 'words'].includes(chartOf(b, false)) ? 3.5 : b.items.length)), sum = weight.reduce((x, y) => x + y, 0), free = body.h - gap * (down - 1); let y = body.y; for (const w of weight) { const h = (free * w) / sum; cells.push({ ...body, y, h }); y += h + gap; } }
  rest.forEach((block, i) => act(3 + i, () => {
    const box = cells[i]!, chart = chartOf(block, false), items = block.items.every((item) => item.picture) ? block.items : block.items.map((item) => (item.picture?.startsWith('art:') ? { ...item, picture: undefined } : item)), n = items.length, titleH = block.title ? Math.min(u * 0.062, box.h * 0.2) : 0; shadow(c, u, () => panel(c, box, look.box, u * 0.018), 0.08); panel(c, box, look.box, u * 0.018, look.line, u * 0.002);
    const inner = inside(box, u * 0.028, u * 0.022); if (block.title) { words(c, block.title, { ...inner, h: titleH * 0.86 }, { size: titleH * 0.72, face, bold: true }, look.boxInk, 'left'); }
    const area = { ...inner, y: inner.y + titleH * 1.12, h: inner.h - titleH * 1.12 }, line = area.h / n, size = Math.min(line * 0.5, u * 0.045 * scale), strong = { size, face: look.body, bold: true }, colours = look.blocks ?? [tag];
    if (chart === 'goals' || chart === 'bars') {
      const most = Math.max(...items.map((item) => amount(item.price)), items[0]!.price.includes('%') ? 100 : 0);
      items.forEach((item, j) => { const y = area.y + line * j, now = amount(item.price), all = amount(item.was), share = Math.min(1, chart === 'goals' ? (all > 0 ? now / all : 0) : now / most), value = chart === 'goals' && all > 0 && item.was !== '100%' ? `${item.price} of ${item.was}` : item.price, v = fit(c, value, area.w * 0.5, strong, 0.4), vw = widthOf(c, value, v), nm = fit(c, item.name, area.w - vw - size * 0.6, strong, 0.55), h = Math.min(line * 0.22, u * 0.026), base = y + (line - size * 1.25 - h) / 2 + size * 0.9; c.fillStyle = look.boxInk; say(c, clip(c, item.name, area.w - vw - size * 0.6, nm), area.x, base, nm); c.fillStyle = look.accent; say(c, value, area.x + area.w, base, v, 'right'); const bar = { x: area.x, y: base + size * 0.36, w: area.w, h }; panel(c, bar, plain, h / 2); if (share > 0) panel(c, { ...bar, w: Math.max(h, area.w * share * part) }, colours[j % colours.length]!, h / 2); });
    } else if (chart === 'columns') {
      const most = Math.max(...items.map((item) => amount(item.price))), w = area.w / n, label = Math.min(u * 0.036 * scale, w * 0.34, area.h * 0.13), high = area.h - label * 3; items.forEach((item, j) => { const x = area.x + w * j, h = Math.max(u * 0.006, (high * amount(item.price) * part) / most), y = area.y + label * 1.5 + high - h, v = fit(c, item.price, w * 0.94, { size: label, face: look.body, bold: true }, 0.5); panel(c, { x: x + w * 0.16, y, w: w * 0.68, h }, colours[j % colours.length]!, Math.min(w * 0.1, h / 2)); c.fillStyle = look.boxInk; say(c, item.price, x + w / 2, y - label * 0.4, v, 'center'); say(c, item.name, x + w / 2, area.y + area.h - label * 0.25, fit(c, item.name, w * 0.94, { size: label, face: look.body }, 0.5), 'center'); });
    } else if (chart === 'logos') {
      let best = { across: 1, size: 0 }; for (let a = 1; a <= n; a += 1) { const q = Math.min(area.w / a, (area.h / Math.ceil(n / a)) * 1.5); if (q > best.size * 1.01) best = { across: a, size: q }; } spread(n, best.across, area, u * 0.014).forEach((cell, j) => { const item = items[j]!; panel(c, cell, '#ffffff', u * 0.01, look.line, u * 0.0015); const q = inside(cell, cell.w * 0.07, cell.h * 0.08); place(c, item.picture!, { ...q, h: q.h * 0.64 }, false); words(c, item.name, { ...q, y: q.y + q.h * 0.68, h: q.h * 0.32 }, { size: q.h * 0.2, face: 'rounded', bold: true }, '#1c1917', 'center', 1.04); });
    } else if (chart === 'words') {
      const h = area.h / n; items.forEach((item, j) => { const y = area.y + h * j; words(c, `“${item.note}”`, { ...area, y, h: h * 0.7 }, { size: u * 0.05 * scale, face: look.body }, look.boxInk, 'left', 1.22); words(c, item.name, { ...area, y: y + h * 0.74, h: h * 0.2 }, { size: u * 0.036 * scale, face: look.body, bold: true }, look.accent, isRtl(item.note!) ? 'center' : 'left'); });
    } else items.forEach((item, j) => {
      const y = area.y + line * j, value = item.sold ? 'Closed' : item.price, d = item.picture ? Math.min(line * 0.78, u * 0.07) : 0, v = fit(c, value, area.w * 0.45, strong, 0.4), vw = value ? widthOf(c, value, v) + size * 0.5 : 0, x = area.x + (d ? d + u * 0.014 : 0), w = area.w - vw - (d ? d + u * 0.014 : 0), note = item.note ? size * 0.72 : 0, mid = y + line / 2; if (j) { c.fillStyle = look.line; c.fillRect(area.x, y, area.w, u * 0.0015); } if (d) place(c, item.picture!, { x: area.x, y: mid - d / 2, w: d, h: d }, !item.picture!.startsWith('art:'), d * 0.12);
      const nm = fit(c, item.name, w, strong, 0.55); c.fillStyle = look.boxInk; say(c, clip(c, item.name, w, nm), x, mid + size * 0.34 - note * 0.6, nm); if (item.note) { const st = fit(c, item.note, w, { size: note, face: look.body }, 0.6); c.fillStyle = look.soft; say(c, clip(c, item.note, w, st), x, mid + size * 0.34 + note * 0.75, st); } if (value) { c.fillStyle = look.accent; say(c, value, area.x + area.w, mid + size * 0.34, v, 'right'); }
    });
  }));
}
