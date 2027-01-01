import { pictureUrl } from './art';
import { bright, inkOn, mix } from './colour';
import { drawPhoto, splitPhoto, type Box } from './photo';
import type { Look } from './looks';
import { say, widthOf, type Style } from './text';

/** The small drawing parts that every kind of board shares: pictures, panels, marks and the soft arrival of each part. */
export type Ctx = CanvasRenderingContext2D;
export type Mark = '' | 'veg' | 'nonveg' | 'egg' | 'new' | 'best' | 'spicy';

// ---- Pictures, loaded once ----
export const pictures = new Map<string, HTMLImageElement>();
export const listeners = new Set<() => void>();
export const onPictures = (listener: () => void): (() => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function picture(value: string | undefined): HTMLImageElement | undefined {
  const url = value ? pictureUrl(value) : ''; if (!url) return undefined;
  let image = pictures.get(url);
  if (!image) { image = new Image(); image.onload = () => listeners.forEach((listener) => listener()); image.src = url; pictures.set(url, image); }
  return image.complete && image.naturalWidth > 0 ? image : undefined;
}
// ---- Small helpers ----
export type { Box };
export { bright, inkOn, mix };
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);
export const panel = (c: Ctx, box: Box, colour: string, round: number, edge?: string, width = 2) => { c.beginPath(); c.roundRect(box.x, box.y, box.w, box.h, round); c.fillStyle = colour; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); } };
/** Where a picture stands on the board: asked for by the photo editor, which shows exactly this shape. */
export interface Spot { value: string; box: Box; cover: boolean; trace: (c: Ctx, box: Box) => void }
let spots: Spot[] | null = null;
export function listSpots(paint: () => void): Spot[] { const list: Spot[] = []; spots = list; try { paint(); } finally { spots = null; } return list; }
/** Draws a picture inside a box. A photo fills the box (round corners, or the shape of `trace`), a drawing, a cut-out or a logo is shown whole. */
export function place(c: Ctx, value: string, box: Box, cover: boolean, round = 0, trace: (c: Ctx, box: Box) => void = (ctx, b) => { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, round); }): void {
  if (!value) return; spots?.push({ value, box, cover, trace });
  const image = picture(value);
  if (!image) { if (!pictureUrl(value)) { c.fillStyle = '#000'; say(c, value, box.x + box.w / 2, box.y + box.h * 0.5 + Math.min(box.w, box.h) * 0.28, { size: Math.min(box.w, box.h) * 0.8, face: 'sans' }, 'center'); } return; }
  c.save(); if (cover) { trace(c, box); c.clip(); } drawPhoto(c, image, box, splitPhoto(value).frame, cover); c.restore();
}
/** True for everything without a background of its own: our drawings and photos whose background was taken away. */
export const isDrawing = (value: string | undefined): boolean => !!value && (value.startsWith('art:') || splitPhoto(value).frame.cut);
/** A drawing on a soft plate, or a photo with round corners. */
export function show(c: Ctx, value: string, box: Box, look: Look): void {
  if (pictureUrl(value) && !isDrawing(value)) { place(c, value, box, true, Math.min(box.w, box.h) * 0.1); return; }
  place(c, value, box, false); void look;
}

export type Act = (order: number, draw: () => void) => void;
/** Parts of a screen arrive one after the other: each one fades in and slides up a little. */
export const actor = (c: Ctx, t: number, u: number): Act => (order, draw) => {
  const at = ease((t - order * 0.07) / 0.55); if (at <= 0) return;
  c.save(); c.globalAlpha *= at; c.translate(0, (1 - at) * u * 0.035); draw(); c.restore();
};
/** Seconds after which every part of a screen has arrived. */
export const SETTLED = 2.2;

export const MARK: Record<Exclude<Mark, ''>, { label: string; colour: string }> = { veg: { label: '', colour: '#15803d' }, nonveg: { label: '', colour: '#b91c1c' }, egg: { label: '', colour: '#d97706' }, new: { label: 'New', colour: '#2563eb' }, best: { label: 'Bestseller', colour: '#b45309' }, spicy: { label: 'Spicy', colour: '#dc2626' } };
export const isFood = (mark: Mark | undefined): mark is 'veg' | 'nonveg' | 'egg' => mark === 'veg' || mark === 'nonveg' || mark === 'egg';
/** The square with a dot that food in India carries (green for vegetarian, brown-red for non-vegetarian). */
export const foodMark = (c: Ctx, x: number, y: number, size: number, mark: 'veg' | 'nonveg' | 'egg') => { const colour = MARK[mark].colour; panel(c, { x, y, w: size, h: size }, '#ffffff', size * 0.12, colour, size * 0.12); c.fillStyle = colour; c.beginPath(); if (mark === 'nonveg') { c.moveTo(x + size * 0.5, y + size * 0.24); c.lineTo(x + size * 0.78, y + size * 0.74); c.lineTo(x + size * 0.22, y + size * 0.74); c.closePath(); } else c.arc(x + size / 2, y + size / 2, size * 0.24, 0, 7); c.fill(); };
export const pill = (c: Ctx, text: string, x: number, middle: number, size: number, colour: string): number => { const style: Style = { size, face: 'rounded', bold: true }, w = widthOf(c, text, style) + size * 1.1; panel(c, { x, y: middle - size * 0.8, w, h: size * 1.6 }, colour, size * 0.8); c.fillStyle = inkOn(colour); say(c, text, x + w / 2, middle + size * 0.34, style, 'center'); return w; };
