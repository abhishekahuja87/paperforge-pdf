/** Loading the photos from a chat zip and saving the pages as a PDF. Only the PDF code (pdf-lib) is downloaded, and only when a PDF is made. */
import { baseName, type ZipArchive } from './zip';
import { paintPage, type Built, type Photo } from './layout';
import { pdfBlob } from '../pdf/toBlob';
import type { DrawnText } from './textLayer';
import type { ChatMessage } from './parse';

export const MAX_PHOTOS = 200;
const IMAGE = /\.(jpe?g|png|webp|gif)$/i;

/** The photos the chosen messages mention, shrunk to a size that keeps memory low. */
export async function loadPhotos(zip: ZipArchive, messages: ChatMessage[], already: Map<string, Photo>): Promise<Map<string, Photo>> {
  // Photos of messages that are no longer chosen give up their place, so the limit counts only what is on the pages.
  const wanted = new Set(messages.map((message) => message.file));
  const found = new Map([...already].filter(([file]) => wanted.has(file)));
  const byBase = new Map(zip.names.map((name) => [baseName(name), name]));
  for (const message of messages) {
    if (found.size >= MAX_PHOTOS) break;
    const file = message.file;
    if (!file || found.has(file) || !IMAGE.test(file)) continue;
    const path = byBase.get(file); if (!path) continue;
    const blob = await zip.read(path); if (!blob) continue;
    try {
      const bitmap = await createImageBitmap(blob);
      const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      found.set(file, { source: canvas, width: canvas.width, height: canvas.height });
    } catch { /* a photo the browser cannot read is shown as a note instead */ }
  }
  return found;
}

/** How many pixels wide each page is drawn. */
export const SHARPNESS = { standard: 1240, small: 830 } as const;
export type SharpnessId = keyof typeof SHARPNESS;

/** A long chat is saved as several files with at most this many pages each. */
export const PART_PAGES = 500;

/** Draws one page to a canvas at the chosen width. Every line drawn is added to `drawn`, for the hidden text layer. */
export function renderPage(built: Built, index: number, pixels: number, drawn?: DrawnText[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const scale = pixels / built.width;
  canvas.width = pixels; canvas.height = Math.round(built.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (drawn) {
    const paint = ctx.fillText.bind(ctx);
    ctx.fillText = (text: string, x: number, y: number) => {
      const width = ctx.measureText(text).width, size = Number(/([\d.]+)px/.exec(ctx.font)?.[1] ?? 16);
      drawn.push({ text, x: ctx.textAlign === 'right' ? x - width : ctx.textAlign === 'center' ? x - width / 2 : x, y, width, size });
      paint(text, x, y);
    };
  }
  paintPage(ctx, built, index);
  return canvas;
}

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

interface FlatPicture { data: Uint8Array; bits: 4 | 8; palette: Uint8Array | null }
const CUBE = 6, GREYS = 16;

/** 16 greys, then a 6 x 6 x 6 block of colours for emoji. */
function paletteBytes(): Uint8Array {
  const out: number[] = [];
  for (let n = 0; n < GREYS; n += 1) out.push(n * 17, n * 17, n * 17);
  for (let r = 0; r < CUBE; r += 1) for (let g = 0; g < CUBE; g += 1) for (let b = 0; b < CUBE; b += 1) out.push(r * 51, g * 51, b * 51);
  return new Uint8Array(out);
}

/**
 * A plain page (no photos) with few colours, squeezed without loss: sharper and much smaller than a photo format.
 * Pages without any emoji need only greys, which halves the work. Null when the browser cannot squeeze data itself.
 */
async function flatPicture(canvas: HTMLCanvasElement): Promise<FlatPicture | null> {
  if (typeof CompressionStream === 'undefined') return null;
  const { width, height } = canvas, { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
  // Most of a page is white paper, so those dots are filled in first and skipped below.
  const dots = new Uint32Array(data.buffer), codes = new Uint8Array(width * height).fill(GREYS - 1); let colour = false;
  for (let n = 0, at = 0; n < codes.length; n += 1, at += 4) {
    if (dots[n] === 0xffffffff) continue;
    const r = data[at]!, g = data[at + 1]!, b = data[at + 2]!;
    if (Math.max(r, g, b) - Math.min(r, g, b) > 40) { codes[n] = GREYS + Math.round(r / 51) * CUBE * CUBE + Math.round(g / 51) * CUBE + Math.round(b / 51); colour = true; }
    else codes[n] = Math.round((r * 0.3 + g * 0.59 + b * 0.11) / 17);
  }
  let raw = codes;
  if (!colour) {
    const row = Math.ceil(width / 2); raw = new Uint8Array(row * height);
    for (let y = 0; y < height; y += 1) for (let x = 0, at = y * width; x < width; x += 2) raw[y * row + (x >> 1)] = (codes[at + x]! << 4) | (x + 1 < width ? codes[at + x + 1]! : 0);
  }
  const squeezed = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  return { data: squeezed, bits: colour ? 8 : 4, palette: colour ? paletteBytes() : null };
}

/** Pages `first` to `last` (counted from 0, `last` not included) as one picture each with searchable text, put into a PDF. Reports how many pages are done. */
export async function makePdf(built: Built, first: number, last: number, sharpness: SharpnessId, title: string, onProgress: (done: number) => void, isCancelled: () => boolean): Promise<Blob | null> {
  const [{ PDFDocument, PDFHexString, PDFName, PDFRawStream }, layer] = await Promise.all([import('pdf-lib'), import('./textLayer')]);
  const doc = await PDFDocument.create();
  doc.setTitle(title); doc.setCreator('MyDailyUtils');
  const size: [number, number] = built.look.paper === 'a4' ? [595.28, 841.89] : [612, 792];
  const hidden = layer.addHiddenFont(doc);
  for (let n = first; n < last; n += 1) {
    if (isCancelled()) return null;
    const drawn: DrawnText[] = [];
    const canvas = renderPage(built, n, SHARPNESS[sharpness], drawn);
    const page = doc.addPage(size);
    const plain = built.look.style === 'plain' && !built.pages[n]!.ops.some((op) => op.t === 'photo');
    const flat = plain ? await flatPicture(canvas) : null;
    if (flat) {
      const space = flat.palette ? ['Indexed', 'DeviceRGB', flat.palette.length / 3 - 1, PDFHexString.of(Array.from(flat.palette, (byte) => byte.toString(16).padStart(2, '0')).join(''))] : 'DeviceGray';
      const image = doc.context.register(PDFRawStream.of(doc.context.obj({ Type: 'XObject', Subtype: 'Image', Width: canvas.width, Height: canvas.height, ColorSpace: space, BitsPerComponent: flat.bits, Filter: 'FlateDecode', Length: flat.data.length }), flat.data));
      page.node.setXObject(PDFName.of('Page'), image);
      page.node.addContentStream(doc.context.register(doc.context.stream(`q ${size[0]} 0 0 ${size[1]} 0 0 cm /Page Do Q`)));
    } else {
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
      if (!jpeg) throw new Error('A page could not be drawn.');
      const image = await doc.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
      page.drawImage(image, { x: 0, y: 0, width: size[0], height: size[1] });
    }
    layer.addHiddenText(doc, page, hidden, drawn, size[0] / built.width);
    canvas.width = 1; canvas.height = 1;
    onProgress(n - first + 1);
    await pause();
  }
  hidden.finish();
  return pdfBlob(await doc.save());
}
