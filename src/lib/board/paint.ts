import { pictureUrl } from './art';
import { paintBackdrop } from './backdrops';
import { actor, ease, foodMark, inkOn, isDrawing, isFood, listSpots, MARK, panel, picture, pictures, pill, place, show, type Act, type Box, type Ctx, type Mark, type Spot } from './brush';
import { lookOf, type Look, type Paint } from './looks';
import { blocks, compact, highlight } from './menuMore';
import { isSheet, sheet } from './menuStyles';
import { drawShape, type NoticeShape } from './noticeShow';
import { clip, fit, fitBox, isRtl, loadFaces, say, widthOf, type Face, type Style } from './text';

/**
 * Draws a TV board. One painter for the preview, the live screen, the video and the pictures, so what people see is exactly what they get.
 * Everything is measured from the short side of the picture (u), so it fits a wide TV, an upright TV, a laptop or a phone.
 */
export { onPictures, SETTLED } from './brush';
export type { Mark } from './brush';
export type SizeStep = 's' | 'm' | 'l';
const STEP: Record<SizeStep, number> = { s: 0.82, m: 1, l: 1.2 };
export type MenuLayout = 'list' | 'columns' | 'cards' | 'blocks' | 'highlight' | 'compact' | 'side' | 'splash' | 'plates' | 'counter' | 'frames' | 'halves' | 'poster' | 'circles' | 'tickets' | 'flaps' | 'duo' | 'sale' | 'numbers' | 'clients' | 'quotes' | 'dashboard';
/** One section of a menu that shows all its sections at once. */
export interface MenuBlock { title: string; items: BoardItem[]; picture?: string; /** Names of the price columns, such as Small, Medium, Large. */ sizes?: string[]; /** Stands in the white box of the style "counter". */ boxed?: boolean }
/** How one screen gives way to the next. */
export type Change = 'soft' | 'slide' | 'cut';
export interface BoardItem { id?: string; name: string; price: string; /** The same prices one by one, for a table of sizes. */ prices?: string[]; was?: string; note?: string; picture?: string; mark?: Mark; sold?: boolean }
interface Base { change?: Change; look: string; /** Colours and lettering of the person's own. */ paint?: Paint; seconds: number; logo?: string; /** A faded picture behind everything. */ backdrop?: string; text: SizeStep }
export interface MenuScene extends Base { kind: 'menu'; shop: string; title: string; page: string; layout: MenuLayout; items: BoardItem[]; /** Filled for the layouts with all sections on one screen. */ blocks?: MenuBlock[]; /** The word under the name, such as Menu. */ word?: string; tagline?: string; /** The large pictures of a style; an empty text leaves the place free. */ photos?: string[]; numbers?: boolean }
export interface NoticeScene extends Base { kind: 'notice'; tag: string; title: string; body: string; picture: string; /** A playing video, drawn in place of the picture. */ video?: HTMLVideoElement; whole: boolean; shape?: NoticeShape; /** For a countdown: the day, the days left (left out in a file, which cannot count) and the words under the number. */ day?: string; days?: number; unit?: string }
export interface TokenCounter { name: string; token: string; hot: boolean }
export interface TokenScene extends Base { kind: 'token'; heading: string; counters: TokenCounter[]; facts: string[]; /** A call has just been made: only the called counter moves. */ calling?: boolean }
export type Scene = MenuScene | NoticeScene | TokenScene;
export interface Extras { ticker?: string; /** How far the moving line has gone, 0 to 1 for one full pass. */ tickerAt?: number; clock?: Date }

const picturesOf = (scene: Scene): string[] => [scene.logo, scene.backdrop, ...(scene.kind === 'menu' ? [...(scene.photos ?? []), ...(scene.blocks ?? []).map((block) => block.picture), ...scene.items.map((item) => item.picture)] : scene.kind === 'notice' ? [scene.picture] : [])].filter((value): value is string => !!value);
/** The lettering a screen needs. */
export const facesOf = (scene: Scene): Face[] => { const look = lookOf(scene); return [look.title, look.body, 'rounded', ...(scene.kind === 'menu' && isSheet(scene.layout) ? ['hand', 'elegant'] as const : [])]; };
/** Waits until the lettering and every picture of these scenes is ready, before a file is made. */
export async function ready(scenes: Scene[]): Promise<void> {
  await loadFaces(scenes.flatMap(facesOf));
  await Promise.all(scenes.flatMap(picturesOf).map((value) => { picture(value); const image = pictures.get(pictureUrl(value)); return image ? image.decode().catch(() => undefined) : undefined; }));
}

function titleBlock(c: Ctx, look: Look, text: string, box: Box, size: number, align: 'left' | 'center'): number {
  const u = size, x = align === 'center' ? box.x + box.w / 2 : box.x, face = look.title, wide = look.titleStyle === 'band' ? box.w - u * 0.9 : box.w;
  const style = fit(c, text, wide, { size, face, bold: true }, 0.35), line = clip(c, text, wide, style), base = box.y + style.size * 0.84, width = widthOf(c, line, style);
  c.fillStyle = look.titleStyle === 'flourish' || look.titleStyle === 'chalk' ? look.accent : look.ink;
  if (look.titleStyle === 'band') { const pad = u * 0.42; panel(c, { x: (align === 'center' ? x - width / 2 : x) - pad * (align === 'center' ? 1 : 0), y: box.y - u * 0.06, w: width + pad * 2, h: style.size * 1.22 }, look.accent, u * 0.16); c.fillStyle = inkOn(look.accent); say(c, line, align === 'center' ? x : x + pad, base + u * 0.02, style, align); return style.size * 1.45; }
  if (look.titleStyle === 'neon') { c.save(); c.shadowColor = look.accent; c.shadowBlur = u * 0.5; c.fillStyle = '#ffd9ea'; say(c, line, x, base, style, align); say(c, line, x, base, style, align); c.restore(); return style.size * 1.25; }
  say(c, line, x, base, style, align);
  const under = base + style.size * 0.36, half = Math.min(width * 0.62, box.w * 0.48);
  if (look.titleStyle === 'line') { panel(c, { x: align === 'center' ? x - u * 0.55 : x, y: under - u * 0.05, w: u * 1.1, h: u * 0.09 }, look.accent, u * 0.05); return style.size * 1.5; }
  if (look.titleStyle === 'flourish') {
    c.strokeStyle = look.accent; c.fillStyle = look.accent; c.lineWidth = u * 0.03; for (const side of [-1, 1]) { c.beginPath(); c.moveTo(x + side * u * 0.28, under); c.lineTo(x + side * half, under); c.stroke(); c.beginPath(); c.arc(x + side * (half + u * 0.06), under, u * 0.045, 0, 7); c.fill(); }
    c.save(); c.translate(x, under); c.rotate(Math.PI / 4); c.fillRect(-u * 0.08, -u * 0.08, u * 0.16, u * 0.16); c.restore(); return style.size * 1.55;
  }
  if (look.titleStyle === 'chalk') { const from = align === 'center' ? x - half : x; c.strokeStyle = look.accent; c.lineWidth = u * 0.045; c.lineCap = 'round'; c.beginPath(); c.moveTo(from, under); c.bezierCurveTo(from + half * 0.6, under - u * 0.1, from + half * 1.2, under + u * 0.1, from + half * 2, under - u * 0.03); c.stroke(); return style.size * 1.5; }
  return style.size * 1.28;
}

function clockBlock(c: Ctx, look: Look, now: Date, right: number, y: number, u: number): number {
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), day = now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  const big: Style = { size: u * 0.05, face: 'rounded', bold: true }, small: Style = { size: u * 0.026, face: 'rounded' };
  c.fillStyle = look.ink; say(c, time, right, y + u * 0.042, big, 'right'); c.fillStyle = look.soft; say(c, day, right, y + u * 0.078, small, 'right');
  return Math.max(widthOf(c, time, big), widthOf(c, day, small)) + u * 0.03;
}

/** The free room inside the frame of a design, with the logo and the clock drawn in the top corners. */
function stage(c: Ctx, W: number, H: number, scene: Scene, look: Look, extras: Extras): { main: Box; side?: Box; u: number; left: number; right: number } {
  const u = Math.min(W, H), [top, sides, bottom] = look.edge;
  let main: Box = { x: u * sides, y: u * top, w: W - u * sides * 2, h: H - u * (top + bottom) }, side: Box | undefined;
  if (look.split) {
    if (W >= H) { side = { x: u * 0.05, y: u * 0.08, w: W * 0.31 - u * 0.1, h: H - u * 0.16 }; main = { x: W * 0.31 + u * 0.06, y: u * top, w: W * 0.69 - u * 0.12, h: H - u * (top + bottom) }; } else { side = { x: u * 0.07, y: u * 0.05, w: W - u * 0.14, h: H * 0.2 - u * 0.1 }; main = { x: u * sides, y: H * 0.2 + u * 0.05, w: W - u * sides * 2, h: H * 0.8 - u * (0.05 + bottom) }; }
  }
  let left = 0, right = 0;
  if (extras.clock) right = clockBlock(c, look, extras.clock, main.x + main.w, main.y - u * 0.012, u);
  const image = picture(scene.logo);
  if (image && scene.logo) {
    const h = u * 0.1, w = Math.min(u * 0.24, h * (image.naturalWidth / image.naturalHeight));
    if (side) place(c, scene.logo, { x: side.x, y: side.y, w, h }, false); else { place(c, scene.logo, { x: main.x, y: main.y - u * 0.01, w, h }, false); left = w + u * 0.03; }
  }
  return { main, side, u, left, right };
}

// ---- Menu ----
function row(c: Ctx, look: Look, item: BoardItem, box: Box, size: number, art: boolean): void {
  const rtl = isRtl(item.name), middle = box.y + box.h / 2, gap = size * 0.4, card = look.rows === 'card';
  if (card) panel(c, { x: box.x, y: box.y + box.h * 0.05, w: box.w, h: box.h * 0.9 }, look.box, size * 0.32);
  const pad = card ? size * 0.45 : 0; let from = box.x + pad, to = box.x + box.w - pad; const ink = card ? look.boxInk : look.ink;
  c.save(); if (item.sold) c.globalAlpha *= 0.55;
  if (art) { const s = Math.min(box.h * 0.84, size * 2.2); if (item.picture) show(c, item.picture, { x: rtl ? to - s : from, y: middle - s / 2, w: s, h: s }, look); if (rtl) to -= s + gap; else from += s + gap; }
  // The second line holds the tag, the note and the old price, so the name and the price keep the whole first line.
  const tag = item.mark && !isFood(item.mark) ? MARK[item.mark] : undefined, was = item.sold ? '' : item.was ?? '', second = !!(item.note || tag || was);
  const line = middle + size * (second ? -0.02 : 0.34), below = middle + size * 0.72, price: Style = { size: size * 1.04, face: look.body, bold: true };
  let used = 0;
  if (item.sold) { c.restore(); c.save(); const label: Style = { size: size * 0.5, face: 'rounded', bold: true }, w = widthOf(c, 'SOLD OUT', label) + size * 0.55; pill(c, 'SOLD OUT', rtl ? from : to - w, middle, size * 0.5, '#57534e'); used = w; c.globalAlpha *= 0.55; }
  else if (item.price) { c.fillStyle = look.accent; const p = fit(c, item.price, box.w * 0.42, price); used = widthOf(c, item.price, p); say(c, item.price, rtl ? from : to, line + size * 0.02, p, rtl ? 'left' : 'right'); }
  const food = isFood(item.mark) ? size * 0.6 : 0, room = to - from - used - gap - (food ? food + gap * 0.6 : 0);
  const name = fit(c, item.name, room, { size, face: look.body, bold: true }, 0.58), text = clip(c, item.name, room, name), wide = widthOf(c, text, name), way = rtl ? -1 : 1;
  let x = rtl ? to : from;
  if (food && isFood(item.mark)) { foodMark(c, rtl ? x - food : x, line - size * 0.34 - food / 2, food, item.mark); x += way * (food + gap * 0.6); }
  c.fillStyle = ink; say(c, text, x, line, name, rtl ? 'right' : 'left');
  let at = rtl ? to : from, left = to - from;
  if (was) { const old: Style = { size: size * 0.6, face: look.body }, w = widthOf(c, was, old), start = rtl ? from : to - w; c.fillStyle = look.soft; say(c, was, start, below, old); c.strokeStyle = look.soft; c.lineWidth = size * 0.05; c.beginPath(); c.moveTo(start - size * 0.05, below - size * 0.17); c.lineTo(start + w + size * 0.05, below - size * 0.26); c.stroke(); left -= w + gap; }
  if (tag) { const s = size * 0.4, w = widthOf(c, tag.label, { size: s, face: 'rounded', bold: true }) + s * 1.1; pill(c, tag.label, rtl ? at - w : at, below - size * 0.17, s, tag.colour); at += way * (w + gap * 0.6); left -= w + gap * 0.6; }
  if (item.note) { const small = fit(c, item.note, left, { size: size * 0.52, face: look.body }, 0.75); c.fillStyle = look.soft; say(c, clip(c, item.note, left, small), at, below, small, rtl ? 'right' : 'left'); }
  const a = rtl ? from + used + gap * 0.6 : x + wide + gap * 0.6, b = rtl ? x - wide - gap * 0.6 : to - used - gap * 0.6;
  if (look.rows === 'dots' && used && b - a > size) { c.strokeStyle = look.line; c.lineWidth = size * 0.07; c.lineCap = 'round'; c.setLineDash([0.01, size * 0.24]); c.beginPath(); c.moveTo(a, line - size * 0.02); c.lineTo(b, line - size * 0.02); c.stroke(); c.setLineDash([]); }
  c.restore();
  if (look.rows === 'line') { c.strokeStyle = look.line; c.lineWidth = Math.max(1, size * 0.03); c.beginPath(); c.moveTo(box.x, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h); c.stroke(); }
}

function rows(c: Ctx, look: Look, items: BoardItem[], box: Box, u: number, columns: number, scale: number, act: Act): void {
  const down = Math.ceil(items.length / columns), gap = u * 0.06, w = (box.w - gap * (columns - 1)) / columns, h = Math.min(box.h / down, u * 0.185 * scale), art = items.some((item) => item.picture), notes = items.some((item) => item.note || item.was || (item.mark && !isFood(item.mark)));
  const size = Math.min(h * (notes ? 0.42 : 0.5), u * 0.07 * scale, w * (columns > 1 ? 0.082 : 0.12)), start = box.y + (box.h - h * down) * 0.4;
  items.forEach((item, i) => act(2 + i, () => row(c, look, item, { x: box.x + Math.floor(i / down) * (w + gap), y: start + (i % down) * h, w, h }, size, art)));
}

function cards(c: Ctx, look: Look, items: BoardItem[], box: Box, u: number, scale: number, act: Act): void {
  const gap = u * 0.028; let columns = 1, best = 0;
  for (let n = 1; n <= items.length; n += 1) { const w = (box.w - gap * (n - 1)) / n, lines = Math.ceil(items.length / n), h = (box.h - gap * (lines - 1)) / lines, score = Math.min(w * 0.82, h); if (score > best) { best = score; columns = n; } }
  const lines = Math.ceil(items.length / columns), w = (box.w - gap * (columns - 1)) / columns, h = Math.min((box.h - gap * (lines - 1)) / lines, w * 1.25), start = box.y + (box.h - h * lines - gap * (lines - 1)) * 0.4;
  items.forEach((item, i) => act(2 + i, () => {
    const inRow = Math.min(columns, items.length - Math.floor(i / columns) * columns), x = box.x + (box.w - inRow * w - (inRow - 1) * gap) / 2 + (i % columns) * (w + gap), y = start + Math.floor(i / columns) * (h + gap), pad = Math.min(w, h) * 0.06;
    panel(c, { x, y, w, h }, look.box, u * 0.022, look.line, u * 0.002);
    const picH = item.picture ? h * (item.note ? 0.52 : 0.58) : 0, size = Math.min(h * (item.note ? 0.118 : 0.135), w * 0.11, u * 0.055) * Math.min(scale, 1.1);
    c.save(); if (item.sold) c.globalAlpha *= 0.4; if (item.picture) show(c, item.picture, { x: x + pad, y: y + pad, w: w - pad * 2, h: picH - pad }, look); c.restore();
    const middle = x + w / 2, room = h - picH; let line = y + picH + room * 0.32; if (!item.picture) line = y + h * 0.42;
    const name = fit(c, item.name, w - pad * 2, { size, face: look.body, bold: true }, 0.6); c.fillStyle = look.boxInk; say(c, clip(c, item.name, w - pad * 2, name), middle, line, name, 'center');
    if (item.note) { line += size * 0.85; c.fillStyle = look.soft; const small = fit(c, item.note, w - pad * 2, { size: size * 0.6, face: look.body }, 0.7); say(c, clip(c, item.note, w - pad * 2, small), middle, line, small, 'center'); }
    line += size * 1.32;
    if (item.sold) { const s = size * 0.62, ww = widthOf(c, 'SOLD OUT', { size: s, face: 'rounded', bold: true }) + s * 1.1; pill(c, 'SOLD OUT', middle - ww / 2, line - size * 0.3, s, '#57534e'); }
    else if (item.price) { const p: Style = { size: size * 1.2, face: look.body, bold: true }, o: Style = { size: size * 0.78, face: look.body }, pw = widthOf(c, item.price, p), ow = item.was ? widthOf(c, item.was, o) + size * 0.35 : 0, at = middle - (pw + ow) / 2; if (item.was) { c.fillStyle = look.soft; say(c, item.was, at, line, o); c.strokeStyle = look.soft; c.lineWidth = size * 0.06; c.beginPath(); c.moveTo(at, line - size * 0.22); c.lineTo(at + ow - size * 0.35, line - size * 0.32); c.stroke(); } c.fillStyle = look.accent; say(c, item.price, at + ow, line, p); }
    if (isFood(item.mark)) foodMark(c, x + pad, y + pad, size * 0.7, item.mark); else if (item.mark) pill(c, MARK[item.mark].label, x + pad, y + pad + size * 0.4, size * 0.48, MARK[item.mark].colour);
  }));
}

/** The room of a style that fills the whole screen. A drawn frame (garland, lights, leaves) stays free; on a plain design the style goes to the edges. */
function openRoom(c: Ctx, W: number, H: number, look: Look, extras: Extras): { room: Box; u: number } {
  const u = Math.min(W, H), [top, sides, bottom] = look.edge, framed = !look.split && Math.max(top, sides, bottom) > 0.1, strip = extras.clock ? u * 0.06 : 0, room: Box = framed ? { x: u * sides, y: u * top, w: W - u * sides * 2, h: H - u * (top + bottom) } : { x: 0, y: 0, w: W, h: H };
  if (extras.clock) { const now = extras.clock, text = `${now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}   ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`; c.fillStyle = look.ink; say(c, text, room.x + room.w - u * 0.05, room.y + u * 0.046, { size: u * 0.034, face: 'rounded', bold: true }, 'right'); }
  const area = { ...room, y: room.y + strip, h: room.h - strip }; return { room: area, u: framed ? u * Math.min(1, Math.min(room.w, area.h) / (u * 0.92)) : u };
}
function menu(c: Ctx, W: number, H: number, s: MenuScene, look: Look, extras: Extras, act: Act, t = Infinity): void {
  if (isSheet(s.layout)) {
    const { room, u } = openRoom(c, W, H, look, extras), full = Math.min(W, H); sheet({ c, look, s, room, u, scale: STEP[s.text], act, t });
    if (s.page) act(1, () => { c.fillStyle = look.soft; say(c, s.page, room.x + room.w - full * 0.02, room.y + room.h - full * 0.012, { size: full * 0.022, face: 'rounded' }, 'right'); }); return;
  }
  const { main, side, u, left, right } = stage(c, W, H, s, look, extras), scale = STEP[s.text], align = look.titleStyle === 'line' ? 'left' : 'center', shop = s.shop && s.shop !== s.title ? s.shop : '';
  let body = main;
  if (side) {
    const white = '#ffffff', wide = W >= H; act(0, () => {
      const box = fitBox(c, s.title, side.w, side.h * (wide ? 0.5 : 0.62), { size: u * (wide ? 0.105 : 0.12), face: look.title, bold: true }, 1.08), top = wide ? side.y + (side.h - box.height) / 2 : side.y + side.h - box.height;
      c.fillStyle = white; box.lines.forEach((line, i) => say(c, line, side.x, top + box.style.size * (0.86 + i * 1.08), box.style));
      c.save(); c.globalAlpha *= 0.88; if (shop) say(c, clip(c, shop, side.w, { size: u * 0.034, face: 'rounded', bold: true }), side.x, top - u * 0.035, { size: u * 0.034, face: 'rounded', bold: true }); if (s.page && wide) say(c, s.page, side.x, side.y + side.h, { size: u * 0.028, face: 'rounded' }); c.restore();
    });
    if (extras.clock) body = { ...main, y: main.y + u * 0.09, h: main.h - u * 0.09 };
  } else {
    const room = align === 'left' ? { x: main.x + left, w: main.w - left - right } : { x: main.x + Math.max(left, right), w: main.w - Math.max(left, right) * 2 }; let y = main.y;
    act(0, () => { if (shop) { const small: Style = fit(c, shop, room.w, { size: u * 0.034, face: look.title === 'hand' ? 'rounded' : look.title, bold: true }); c.fillStyle = look.soft; say(c, shop, align === 'left' ? room.x : room.x + room.w / 2, y + u * 0.03, small, align); } });
    if (shop) y += u * 0.052; let used = 0; const big = u * (s.layout === 'blocks' ? 0.07 : s.layout === 'compact' ? 0.058 : 0.092);
    if (s.title) { c.save(); c.globalAlpha = 0; used = titleBlock(c, look, s.title, { ...room, y, h: 0 }, big, align); c.restore(); } else if (left || right) used = u * 0.09;
    act(1, () => { if (s.title) titleBlock(c, look, s.title, { ...room, y, h: 0 }, big, align); });
    y += used + u * 0.012; body = { x: main.x, w: main.w, y, h: main.y + main.h - y - (s.page ? u * 0.02 : 0) };
    if (s.page) act(1, () => { c.fillStyle = look.soft; say(c, s.page, main.x + main.w, main.y + main.h + u * 0.012, { size: u * 0.024, face: 'rounded' }, 'right'); });
  }
  const upright = body.h > body.w * 1.05;
  if (s.layout === 'blocks') blocks(c, look, s.blocks ?? [], body, u, scale, act);
  else if (s.layout === 'compact') compact(c, look, s.blocks ?? [], body, u, scale, act);
  else if (s.layout === 'highlight') highlight(c, look, s.items, body, u, scale, act);
  else if (s.layout === 'cards') cards(c, look, s.items, body, u, scale, act);
  else rows(c, look, s.items, body, u, s.layout === 'columns' && !upright ? 2 : 1, scale, act);
}

// ---- Notice ----
function drawVideo(c: Ctx, video: HTMLVideoElement, box: Box, round: number, cover: boolean): boolean {
  if (video.readyState < 2 || !video.videoWidth) return false;
  const k = (cover ? Math.max : Math.min)(box.w / video.videoWidth, box.h / video.videoHeight), w = video.videoWidth * k, h = video.videoHeight * k;
  c.save(); c.beginPath(); c.roundRect(box.x, box.y, box.w, box.h, round); c.clip(); c.drawImage(video, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h); c.restore(); return true;
}
const shaped = (s: NoticeScene): boolean => !!s.shape && s.shape !== 'plain' && !s.video;
function notice(c: Ctx, W: number, H: number, s: NoticeScene, look: Look, extras: Extras, act: Act): void {
  if (shaped(s)) { const photo = s.shape === 'photo', { room, u } = openRoom(c, W, H, look, photo ? {} : extras); drawShape({ c, s, look, room, all: { x: 0, y: 0, w: W, h: H }, u: photo ? Math.min(W, H) : u, scale: STEP[s.text], act }); return; }
  const u = Math.min(W, H), scale = STEP[s.text], media = !!s.picture || !!s.video;
  if (s.whole && media && !isDrawing(s.picture)) {
    const all = { x: 0, y: 0, w: W, h: H }; c.fillStyle = '#111'; c.fillRect(0, 0, W, H); if (!(s.video && drawVideo(c, s.video, all, 0, true)) && s.picture) place(c, s.picture, all, true);
    if (s.title || s.body) { const g = c.createLinearGradient(0, H * 0.42, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.86)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    stage(c, W, H, s, { ...look, split: false, edge: [0.06, 0.07, 0.06], ink: '#fff', soft: '#e7e5e4' }, extras);
    const w = W - u * 0.16, body = fitBox(c, s.body, w, H * 0.16, { size: u * 0.045 * scale, face: look.body }), head = fitBox(c, s.title, w, H * 0.26, { size: u * 0.1 * scale, face: look.title, bold: true }, 1.08); const y = H - u * 0.08 - body.height - head.height;
    act(1, () => { c.fillStyle = '#fff'; head.lines.forEach((line, i) => say(c, line, u * 0.08, y + head.style.size * (0.84 + i * 1.08), head.style)); }); act(3, () => { c.fillStyle = '#f0eeec'; body.lines.forEach((line, i) => say(c, line, u * 0.08, y + head.height + u * 0.02 + body.style.size * (0.84 + i * 1.18), body.style)); });
    return;
  }
  const { main, side, left, right } = stage(c, W, H, s, look, extras); let box = main;
  const head = side && W >= H; if (side) box = main;
  if (!side && (left || right)) box = { ...main, y: main.y + u * 0.11, h: main.h - u * 0.11 }; else if (side && right) box = { ...main, y: main.y + u * 0.1, h: main.h - u * 0.1 };
  const wide = box.w > box.h * 1.15, gap = u * 0.055;
  let words = box;
  if (media) {
    const area: Box = side ? { x: side.x, y: side.y + (s.logo && head ? u * 0.13 : 0), w: side.w, h: side.h - (s.logo && head ? u * 0.13 : 0) } : wide ? { x: box.x, y: box.y, w: box.w * (isDrawing(s.picture) && !s.video ? 0.32 : 0.44), h: box.h } : { x: box.x, y: box.y, w: box.w, h: box.h * 0.42 };
    act(0, () => {
      if (s.video && drawVideo(c, s.video, area, u * 0.025, false)) return;
      if (!s.picture) return;
      if (isDrawing(s.picture) || !pictureUrl(s.picture)) { const k = Math.min(area.w, area.h) * (side ? 0.8 : 0.92); if (side) { c.fillStyle = 'rgba(255,255,255,.94)'; c.beginPath(); c.arc(area.x + area.w / 2, area.y + area.h / 2, k * 0.56, 0, 7); c.fill(); } const q = side ? k * 0.72 : k; place(c, s.picture, { x: area.x + (area.w - q) / 2, y: area.y + (area.h - q) / 2, w: q, h: q }, false); }
      else { const image = picture(s.picture); if (image) { const k = Math.min(area.w / image.naturalWidth, area.h / image.naturalHeight), w = image.naturalWidth * k, h = image.naturalHeight * k, at = { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h }; c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = u * 0.03; panel(c, { x: at.x - u * 0.01, y: at.y - u * 0.01, w: w + u * 0.02, h: h + u * 0.02 }, '#fff', u * 0.028); c.restore(); place(c, s.picture, at, true, u * 0.02); } }
    });
    if (!side) words = wide ? { ...box, x: area.x + area.w + gap, w: box.w - area.w - gap } : { ...box, y: area.y + area.h + gap, h: box.h - area.h - gap };
  }
  const align: 'left' | 'center' | 'right' = side || (media && wide) || look.titleStyle === 'line' ? (isRtl(s.title) ? 'right' : 'left') : 'center', x = align === 'center' ? words.x + words.w / 2 : align === 'right' ? words.x + words.w : words.x;
  const tag = s.tag ? u * 0.075 : 0, title = fitBox(c, s.title, words.w, (words.h - tag) * (s.body ? 0.56 : 0.9), { size: u * 0.15 * scale, face: look.title, bold: true }, 1.1), body = fitBox(c, s.body, words.w, (words.h - tag) * (s.title ? 0.38 : 0.95), { size: u * 0.06 * scale, face: look.body }, 1.28), space = s.title && s.body ? u * 0.045 : 0;
  let y = words.y + (words.h - tag - title.height - body.height - space) / 2;
  if (s.tag) { act(0, () => { const size = u * 0.026, w = widthOf(c, s.tag, { size, face: 'rounded', bold: true }) + size * 1.1; pill(c, s.tag, align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, y + u * 0.03, size, look.accent); }); y += tag; }
  act(1, () => { if (look.titleStyle === 'neon') { c.shadowColor = look.accent; c.shadowBlur = u * 0.04; } c.fillStyle = look.titleStyle === 'neon' ? '#ffd9ea' : look.accent; title.lines.forEach((line, i) => say(c, line, x, y + title.style.size * (0.84 + i * 1.1), title.style, align)); });
  act(3, () => { c.fillStyle = look.ink; body.lines.forEach((line, i) => say(c, line, x, y + title.height + space + body.style.size * (0.84 + i * 1.28), body.style, align)); });
}

// ---- Token ----
function token(c: Ctx, W: number, H: number, s: TokenScene, look: Look, extras: Extras, act: Act, t: number): void {
  const { main, side, u, left, right } = stage(c, W, H, s, look, extras), scale = STEP[s.text];
  let box = main; const beat = s.calling && t < 2.1 ? Math.abs(Math.sin((t / 2.1) * Math.PI * 3)) : 0;
  if (s.calling) act = (_order, draw) => draw();
  if (side) act(0, () => { const wide = W >= H, title = fitBox(c, s.heading, side.w, side.h * (wide ? 0.4 : 0.7), { size: u * 0.09, face: look.title, bold: true }, 1.1); c.fillStyle = '#fff'; const top = wide ? side.y + u * 0.15 : side.y + (side.h - title.height) / 2; title.lines.forEach((line, i) => say(c, line, side.x, top + title.style.size * (0.84 + i * 1.1), title.style)); if (wide) { const size = u * 0.034; s.facts.forEach((fact, i) => { const lines = fitBox(c, fact, side.w, u * 0.1, { size, face: 'rounded' }, 1.25); lines.lines.forEach((line, k) => say(c, line, side.x, side.y + side.h - u * 0.085 * (s.facts.length - i - 1) - (lines.lines.length - 1 - k) * lines.style.size * 1.25, lines.style)); }); } });
  else {
    const align = look.titleStyle === 'line' ? 'left' : 'center', room = align === 'left' ? { x: main.x + left, w: main.w - left - right } : { x: main.x + Math.max(left, right), w: main.w - Math.max(left, right) * 2 };
    let used = u * 0.02; if (s.heading) { c.save(); c.globalAlpha = 0; used = titleBlock(c, look, s.heading, { ...room, y: main.y, h: 0 }, u * 0.075, align); c.restore(); act(0, () => titleBlock(c, look, s.heading, { ...room, y: main.y, h: 0 }, u * 0.075, align)); } else if (left || right) used = u * 0.11;
    box = { ...main, y: main.y + used + u * 0.015, h: main.h - used - u * 0.015 };
  }
  if (side && right) box = { ...box, y: box.y + u * 0.09, h: box.h - u * 0.09 };
  if (s.facts.length && !(side && W >= H)) { const h = u * 0.055; act(3, () => { const text = s.facts.join('     '), style = fit(c, text, box.w, { size: u * 0.044, face: 'rounded', bold: true }, 0.5); c.fillStyle = look.soft; say(c, clip(c, text, box.w, style), box.x + box.w / 2, box.y + box.h - u * 0.002, style, 'center'); }); box = { ...box, h: box.h - h - u * 0.012 }; }
  const card = (at: Box, counter: TokenCounter, order: number, big: boolean) => act(order, () => {
    if (counter.hot && beat) { const x = at.x + at.w / 2, y = at.y + at.h / 2; c.translate(x, y); c.scale(1 + beat * 0.05, 1 + beat * 0.05); c.translate(-x, -y); c.globalAlpha *= 1 - beat * 0.3; }
    const hot = counter.hot, back = hot ? look.accent : look.box, ink = hot ? inkOn(look.accent) : look.boxInk; panel(c, at, back, u * 0.03, hot ? undefined : look.line, u * 0.003);
    const label = counter.name ? fit(c, counter.name, at.w * 0.9, { size: Math.min(at.h * 0.13, u * (big ? 0.075 : 0.055)), face: look.body, bold: true }, 0.45) : undefined, top = label ? label.size * 1.75 : 0;
    if (label) { c.fillStyle = hot ? ink : look.soft; say(c, clip(c, counter.name, at.w * 0.9, label), at.x + at.w / 2, at.y + label.size * 1.35, label, 'center'); }
    const number = fit(c, counter.token === '–' ? '00' : counter.token, at.w * 0.88, { size: Math.min((at.h - top) * 0.92, u * 0.62) * Math.min(1, scale), face: 'rounded', bold: true }, 0.1); if (counter.token === '–') { c.fillStyle = look.line; c.beginPath(); c.roundRect(at.x + at.w / 2 - number.size * 0.14, at.y + top + (at.h - top) / 2 - number.size * 0.03, number.size * 0.28, number.size * 0.06, number.size * 0.03); c.fill(); return; }
    c.fillStyle = hot ? ink : look.accent; say(c, counter.token, at.x + at.w / 2, at.y + top + (at.h - top) / 2 + number.size * 0.355, number, 'center');
  });
  const n = s.counters.length, gap = u * 0.03, wide = box.w > box.h * 1.1;
  if (n <= 1) { if (s.counters[0]) card(box, s.counters[0], 1, true); return; }
  if (n <= 4 || !wide) { const across = wide ? (n === 4 ? 2 : n) : n > 4 ? 2 : 1, down = Math.ceil(n / across), w = (box.w - gap * (across - 1)) / across, h = (box.h - gap * (down - 1)) / down; s.counters.forEach((counter, i) => card({ x: box.x + (i % across) * (w + gap), y: box.y + Math.floor(i / across) * (h + gap), w, h }, counter, 1 + i, n <= 2)); return; }
  const down = 2, across = Math.ceil(n / down), w = (box.w - gap * (across - 1)) / across, h = (box.h - gap) / down; s.counters.forEach((counter, i) => { const inRow = Math.min(across, n - Math.floor(i / across) * across), from = box.x + (box.w - inRow * w - (inRow - 1) * gap) / 2; card({ x: from + (i % across) * (w + gap), y: box.y + Math.floor(i / across) * (h + gap), w, h }, counter, 1 + i, false); });
}

// ---- One whole picture ----
export const tickerHeight = (W: number, H: number): number => Math.min(W, H) * 0.078;
const TICKER: Omit<Style, 'size'> = { face: 'rounded', bold: true };
/** Width of one pass of the moving line, so a video can end exactly where it began. */
export const tickerPass = (c: Ctx, text: string, W: number, H: number): number => widthOf(c, text, { ...TICKER, size: tickerHeight(W, H) * 0.5 }) + tickerHeight(W, H) * 1.8;
function ticker(c: Ctx, W: number, H: number, look: Look, text: string, at: number): void {
  c.save(); c.beginPath(); c.rect(0, H - tickerHeight(W, H), W, tickerHeight(W, H)); c.clip();
  const h = tickerHeight(W, H), pass = tickerPass(c, text, W, H), colour = look.split ? look.bg2 : look.accent; c.fillStyle = colour; c.fillRect(0, H - h, W, h); c.fillStyle = inkOn(colour);
  const back = isRtl(text) ? -1 : 1; for (let x = -(at * pass * back) - pass; x < W + pass; x += pass) { if (x + pass < 0) continue; say(c, text, x, H - h * 0.33, { ...TICKER, size: h * 0.5 }); c.beginPath(); c.arc(x + pass - h * 0.9, H - h * 0.5, h * 0.09, 0, 7); c.fill(); }
  c.restore();
}

const backdrops = new Map<string, HTMLCanvasElement>(), smallBackdrops = new Map<string, HTMLCanvasElement>();
/** The drawn background, kept because it is the slow part and stays the same. */
function backdrop(look: Look, W: number, H: number, k: number): HTMLCanvasElement {
  const key = `${look.id}|${look.back}|${Math.round(W * k)}x${Math.round(H * k)}`; const small = W * k * H * k < 400_000, store = small ? smallBackdrops : backdrops; let canvas = store.get(key);
  if (!canvas) { canvas = document.createElement('canvas'); canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); const c = canvas.getContext('2d')!; c.scale(canvas.width / W, canvas.height / H); paintBackdrop(c, W, H, look); if (store.size >= (small ? 90 : 5)) store.delete(store.keys().next().value!); store.set(key, canvas); }
  return canvas;
}

/** Paints one scene. `t` is the seconds since it came up; leave it out for the finished picture. W and H are drawing units, k is pixels per unit. */
export function paintScene(c: Ctx, W: number, H: number, scene: Scene, extras: Extras = {}, t = Infinity, k = 1): void {
  // The coloured side panel of some designs holds the title; the full-screen styles have no such place, so there it becomes a border and every word stays readable.
  const own = lookOf(scene), look = own.split && (scene.kind === 'menu' ? isSheet(scene.layout) : scene.kind === 'notice' && shaped(scene)) ? { ...own, split: false, back: 'frame' } : own, inner = extras.ticker ? H - tickerHeight(W, H) : H;
  c.save(); c.drawImage(backdrop(look, W, inner, k), 0, 0, W, inner);
  if (scene.backdrop) { c.save(); c.globalAlpha *= 0.28; place(c, scene.backdrop, { x: 0, y: 0, w: W, h: inner }, true); c.restore(); }
  c.beginPath(); c.rect(0, 0, W, inner); c.clip();
  const act = actor(c, t, Math.min(W, inner));
  if (scene.kind === 'menu') menu(c, W, inner, scene, look, extras, act, t); else if (scene.kind === 'notice') notice(c, W, inner, scene, look, extras, act); else token(c, W, inner, scene, look, extras, act, t);
  c.restore();
  if (extras.ticker) ticker(c, W, H, look, extras.ticker, extras.tickerAt ?? 0);
}

/** The place of a picture on a screen, with its shape, for the photo editor. The last one counts: an item shows its picture where its name is. */
export function spotOf(scene: Scene, tall: boolean, value: string): Spot | undefined {
  const canvas = document.createElement('canvas'); canvas.width = tall ? 270 : 480; canvas.height = tall ? 480 : 270; const { W, H, k } = units(canvas.width, canvas.height), c = canvas.getContext('2d'); if (!c) return undefined; c.scale(k, k);
  return listSpots(() => paintScene(c, W, H, scene, {}, Infinity, k)).filter((spot) => spot.value === value).pop();
}
/** The same screen with another picture in place of this one. */
export function swapPicture(scene: Scene, old: string, next: string): Scene {
  const to = <T extends string | undefined>(value: T): T => (value === old ? next as T : value), base = { ...scene, logo: to(scene.logo), backdrop: to(scene.backdrop) };
  if (base.kind === 'notice') return { ...base, picture: to(base.picture) }; if (base.kind !== 'menu') return base;
  const items = (list: BoardItem[]) => list.map((item) => (item.picture === old ? { ...item, picture: next } : item)); return { ...base, photos: base.photos?.map(to), items: items(base.items), blocks: base.blocks?.map((block) => ({ ...block, picture: to(block.picture), items: items(block.items) })) };
}
export const showsPicture = (scene: Scene, value: string): boolean => picturesOf(scene).includes(value);

/** Drawing units for a canvas of this shape: the short side is always 1080. */
export const units = (width: number, height: number): { W: number; H: number; k: number } => { const k = Math.min(width, height) / 1080; return { W: width / k, H: height / k, k }; };
export type Turn = 'none' | 'left' | 'right';
/** Points the canvas the right way: turned when the TV itself stands on its side. Returns the drawing units. */
function aim(canvas: HTMLCanvasElement, c: Ctx, turn: Turn): { W: number; H: number; k: number } {
  const size = turn === 'none' ? units(canvas.width, canvas.height) : units(canvas.height, canvas.width);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  if (turn === 'right') { c.translate(canvas.width, 0); c.rotate(Math.PI / 2); } else if (turn === 'left') { c.translate(0, canvas.height); c.rotate(-Math.PI / 2); }
  c.scale(size.k, size.k); return size;
}
/** Paints a scene to fill a canvas. `before` stays under it for a moment, so a change of design is soft and never a flash. */
export function paintCanvas(canvas: HTMLCanvasElement, scene: Scene, extras: Extras = {}, t = Infinity, turn: Turn = 'none', before?: Scene): void {
  const c = canvas.getContext('2d'); if (!c) return;
  const { W, H, k } = aim(canvas, c, turn);
  if (before && scene.change === 'slide' && t < 0.7) {
    const off = W * (1 - ease(t / 0.7)); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    c.save(); c.translate(off - W, 0); paintScene(c, W, H, before, extras, Infinity, k); c.restore(); c.save(); c.translate(off, 0); paintScene(c, W, H, scene, extras, Infinity, k); c.restore(); c.restore();
    if (extras.ticker) ticker(c, W, H, lookOf(scene), extras.ticker, extras.tickerAt ?? 0); return;
  }
  if (before && scene.change && scene.change !== 'soft') t = Infinity;
  if (before && t < 0.45) { paintScene(c, W, H, before, extras, Infinity, k); c.globalAlpha = ease(t / 0.45); }
  paintScene(c, W, H, scene, extras, t, k); c.globalAlpha = 1;
}
/** Only the moving line, for the moments when nothing else on the screen changes. */
export function paintTicker(canvas: HTMLCanvasElement, scene: Scene, text: string, at: number, turn: Turn = 'none'): void {
  const c = canvas.getContext('2d'); if (!c) return; const { W, H } = aim(canvas, c, turn); ticker(c, W, H, lookOf(scene), text, at);
}
