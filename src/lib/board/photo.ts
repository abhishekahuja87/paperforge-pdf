/**
 * Photos on the boards. How a photo sits in its place (zoom, position, turn) is kept at the end of the picture itself, after a "#",
 * so a menu, a saved copy and every painter carry it along without extra fields. The photo is never cut; it can be adjusted again later.
 */
export interface Framing { /** 1 fills the place (or shows a cut-out whole). */ zoom: number; /** Shift as a share of the place. */ x: number; y: number; /** Quarter turns to the right. */ turn: number; flip: boolean; /** The background is taken away: drawn like a drawing, without a frame. */ cut: boolean }
export const PLAIN: Framing = { zoom: 1, x: 0, y: 0, turn: 0, flip: false, cut: false };
const MARK = '#f:', known = new Map<string, { src: string; frame: Framing }>();
export function splitPhoto(value: string): { src: string; frame: Framing } {
  let found = known.get(value); if (found) return found;
  const at = value.length > 40 ? value.indexOf(MARK, value.length - 60) : value.indexOf(MARK);
  if (at < 0) found = { src: value, frame: PLAIN };
  else { const [zoom = 1, x = 0, y = 0, turn = 0, flip = 0, cut = 0] = value.slice(at + MARK.length).split(',').map((n) => Number(n) || 0); found = { src: value.slice(0, at), frame: { zoom: Math.min(6, Math.max(0.2, zoom || 1)), x, y, turn: ((turn % 4) + 4) % 4, flip: !!flip, cut: !!cut } }; }
  if (known.size > 300) known.clear(); known.set(value, found); return found;
}
const short = (n: number) => String(Math.round(n * 1000) / 1000);
export const joinPhoto = (src: string, f: Framing): string => (f.zoom === 1 && !f.x && !f.y && !f.turn && !f.flip && !f.cut ? src : `${src}${MARK}${[short(f.zoom), short(f.x), short(f.y), f.turn, +f.flip, +f.cut].join(',')}`);
export const isPhoto = (value: string): boolean => /^(data:|blob:)/.test(value);

export interface Box { x: number; y: number; w: number; h: number }
/** The zoom at which the whole photo is seen, and the one at which it fills the place. */
export function zooms(image: { naturalWidth: number; naturalHeight: number }, box: Box, turn: number, cover: boolean): { whole: number; fill: number } {
  const w = turn % 2 ? image.naturalHeight : image.naturalWidth, h = turn % 2 ? image.naturalWidth : image.naturalHeight, a = box.w / w, b = box.h / h, base = cover ? Math.max(a, b) : Math.min(a, b);
  return { whole: Math.min(a, b) / base, fill: Math.max(a, b) / base };
}
/** Keeps a photo inside its place: no gap opens at one side while the other side is cut off. */
export function settle(image: { naturalWidth: number; naturalHeight: number }, box: Box, f: Framing, cover: boolean): Framing {
  if (!cover) return { ...f, x: Math.max(-0.6, Math.min(0.6, f.x)), y: Math.max(-0.6, Math.min(0.6, f.y)) };
  const w0 = f.turn % 2 ? image.naturalHeight : image.naturalWidth, h0 = f.turn % 2 ? image.naturalWidth : image.naturalHeight, k = Math.max(box.w / w0, box.h / h0) * f.zoom, mx = Math.abs(w0 * k / box.w - 1) / 2, my = Math.abs(h0 * k / box.h - 1) / 2;
  return { ...f, x: Math.max(-mx, Math.min(mx, f.x)), y: Math.max(-my, Math.min(my, f.y)) };
}
/** Draws the photo for its place, without cutting it. */
export function drawPhoto(c: CanvasRenderingContext2D, image: HTMLImageElement, box: Box, frame: Framing, cover: boolean): void {
  const f = settle(image, box, frame, cover), w0 = f.turn % 2 ? image.naturalHeight : image.naturalWidth, h0 = f.turn % 2 ? image.naturalWidth : image.naturalHeight, k = (cover ? Math.max : Math.min)(box.w / w0, box.h / h0) * f.zoom, w = image.naturalWidth * k, h = image.naturalHeight * k;
  c.save(); c.translate(box.x + box.w * (0.5 + f.x), box.y + box.h * (0.5 + f.y)); c.rotate(f.turn * Math.PI / 2); if (f.flip) c.scale(f.turn % 2 ? 1 : -1, f.turn % 2 ? -1 : 1); c.drawImage(image, -w / 2, -h / 2, w, h); c.restore();
}

const MOST = 1200;
const open = (url: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('This picture could not be read. Try a JPG or PNG file.')); image.src = url; });
function toCanvas(image: HTMLImageElement, most: number): { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const k = Math.min(1, most / Math.max(image.naturalWidth, image.naturalHeight)), canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.naturalWidth * k)); canvas.height = Math.max(1, Math.round(image.naturalHeight * k));
  const c = canvas.getContext('2d', { willReadFrequently: true }); if (!c) throw new Error('This browser cannot read pictures.'); c.drawImage(image, 0, 0, canvas.width, canvas.height); return { canvas, c };
}
/** Reads a photo from a file and makes it small enough to keep. A logo or cut-out with a clear background keeps it. */
export async function readPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose a picture file.');
  const url = URL.createObjectURL(file);
  try {
    const image = await open(url), { canvas, c } = toCanvas(image, MOST);
    if (!/jpe?g$/.test(file.type)) { const data = c.getImageData(0, 0, canvas.width, canvas.height).data; let clear = 0; for (let i = 3; i < data.length; i += 16) if (data[i]! < 200) clear += 1; if (clear > data.length / 16 * 0.01) return joinPhoto(canvas.toDataURL('image/webp', 0.85), { ...PLAIN, cut: true }); }
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
/** Takes away a plain background: everything of its colour that is joined to the edge of the photo. `strength` 1 to 100. The free edge is cut off too. */
export async function cutOut(src: string, strength: number): Promise<string> {
  const { canvas, c } = toCanvas(await open(src), MOST), W = canvas.width, H = canvas.height, image = c.getImageData(0, 0, W, H), d = image.data, limit = 12 + strength * 1.5, soft = limit * 1.45;
  const gone = new Uint8Array(W * H), stack: number[] = [];
  // Each side of the photo starts with the colour it has itself, so a soft shade across the background does no harm.
  const from = new Float32Array(W * H * 3), push = (i: number, r: number, g: number, b: number) => { if (gone[i]) return; const o = i * 4, far = Math.hypot(d[o]! - r, d[o + 1]! - g, d[o + 2]! - b); if (far > soft) return; if (far > limit) { gone[i] = 2; d[o + 3] = Math.round(d[o + 3]! * (far - limit) / (soft - limit)); return; } gone[i] = 1; from[i * 3] = r * 0.96 + d[o]! * 0.04; from[i * 3 + 1] = g * 0.96 + d[o + 1]! * 0.04; from[i * 3 + 2] = b * 0.96 + d[o + 2]! * 0.04; stack.push(i); };
  const seed = (x: number, y: number) => { const i = y * W + x, o = i * 4; push(i, d[o]!, d[o + 1]!, d[o + 2]!); };
  for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1], [W >> 1, 0], [0, H >> 1], [W - 1, H >> 1]] as const) seed(x, y);
  while (stack.length) { const i = stack.pop()!, x = i % W, y = (i - x) / W, r = from[i * 3]!, g = from[i * 3 + 1]!, b = from[i * 3 + 2]!; if (x) push(i - 1, r, g, b); if (x < W - 1) push(i + 1, r, g, b); if (y) push(i - W, r, g, b); if (y < H - 1) push(i + W, r, g, b); }
  let left = W, right = 0, top = H, low = 0; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const i = y * W + x; if (gone[i] === 1) d[i * 4 + 3] = 0; else if (d[i * 4 + 3]! > 60) { if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > low) low = y; } }
  if (right - left < W * 0.05 || low - top < H * 0.05) throw new Error('Nothing would be left of this photo. Move the slider to the left, or keep the background.');
  c.putImageData(image, 0, 0); const out = document.createElement('canvas'); out.width = right - left + 1; out.height = low - top + 1; out.getContext('2d')!.drawImage(canvas, -left, -top); return out.toDataURL('image/webp', 0.88);
}
