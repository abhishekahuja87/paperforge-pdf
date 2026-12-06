/** Looking through a lecture video and keeping the pictures worth keeping. Runs on the device; nothing is uploaded. */
import { seekVideo, type OpenedVideo } from '../videoedit/source';
import { createPicker, GRAY_W, type NotesMode, type Sensitivity } from './pick';

/** The part of the picture to keep, as shares of the width and height. */
export interface Crop { left: number; top: number; right: number; bottom: number }
export const FULL_CROP: Crop = { left: 0, top: 0, right: 0, bottom: 0 };
export const MAX_FRAMES = 400;
const KEEP_WIDTH = 1280;

export interface Frame { id: number; seconds: number; blob: Blob; width: number; height: number; url: string }

/** The area to copy from a video of this size. */
export function cropArea(width: number, height: number, crop: Crop) {
  const left = Math.min(Math.max(crop.left, 0), 0.8), right = Math.min(Math.max(crop.right, 0), 0.8 - left);
  const top = Math.min(Math.max(crop.top, 0), 0.8), bottom = Math.min(Math.max(crop.bottom, 0), 0.8 - top);
  return { x: Math.round(width * left), y: Math.round(height * top), w: Math.max(8, Math.round(width * (1 - left - right))), h: Math.max(8, Math.round(height * (1 - top - bottom))) };
}

const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved.'))), 'image/jpeg', 0.88));

/** Draws the chosen part of the video's current picture, at most 1280 wide, into a canvas. */
function drawKeep(opened: OpenedVideo, crop: Crop, canvas: HTMLCanvasElement) {
  const area = cropArea(opened.width, opened.height, crop);
  const scale = Math.min(1, KEEP_WIDTH / area.w);
  canvas.width = Math.max(2, Math.round(area.w * scale)); canvas.height = Math.max(2, Math.round(area.h * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(opened.video, area.x, area.y, area.w, area.h, 0, 0, canvas.width, canvas.height);
}

let counter = 0;
async function makeFrame(canvas: HTMLCanvasElement, seconds: number): Promise<Frame> {
  const blob = await toBlob(canvas);
  return { id: ++counter, seconds, blob, width: canvas.width, height: canvas.height, url: URL.createObjectURL(blob) };
}

/** The picture at one moment, as a frame (used for "grab this picture"). */
export async function grabFrame(opened: OpenedVideo, seconds: number, crop: Crop): Promise<Frame> {
  await seekVideo(opened.video, seconds);
  const canvas = document.createElement('canvas');
  drawKeep(opened, crop, canvas);
  return makeFrame(canvas, seconds);
}

export interface ScanOptions { mode: NotesMode; sensitivity: Sensitivity; every: number; crop: Crop; signal: AbortSignal; onProgress: (share: number, found: number) => void }

/** Looks through the whole video. Returns the frames found, in time order; stops early (with what it has) when cancelled. */
export async function scanVideo(opened: OpenedVideo, options: ScanOptions): Promise<{ frames: Frame[]; capped: boolean; cancelled: boolean }> {
  const { video, duration } = opened;
  const area = cropArea(opened.width, opened.height, options.crop);
  const gw = GRAY_W, gh = Math.max(8, Math.round(GRAY_W * area.h / area.w));
  const small = document.createElement('canvas'); small.width = gw; small.height = gh;
  const sctx = small.getContext('2d', { willReadFrequently: true })!;
  const held = document.createElement('canvas');
  const picker = createPicker(options.mode, options.sensitivity);
  const frames: Frame[] = [];
  let heldAt = 0, heldHas = false, capped = false;
  const every = Math.max(options.every, duration / 3000);
  const total = Math.max(1, Math.floor(duration / every));

  for (let i = 0; i <= total; i++) {
    if (options.signal.aborted) break;
    const seconds = Math.min(duration - 0.05, i * every);
    await seekVideo(video, Math.max(0, seconds));
    sctx.drawImage(video, area.x, area.y, area.w, area.h, 0, 0, gw, gh);
    const data = sctx.getImageData(0, 0, gw, gh).data;
    const gray = new Uint8Array(gw * gh);
    for (let p = 0; p < gray.length; p++) gray[p] = (data[p * 4]! * 77 + data[p * 4 + 1]! * 150 + data[p * 4 + 2]! * 29) >> 8;
    const result = picker.step(gray, seconds);
    if (result.commit && heldHas) { frames.push(await makeFrame(held, heldAt)); heldHas = false; if (frames.length >= MAX_FRAMES) { capped = true; break; } }
    if (result.take) { drawKeep(opened, options.crop, held); heldAt = seconds; heldHas = true; }
    if (i % 4 === 0) options.onProgress(i / total, frames.length + (heldHas ? 1 : 0));
  }
  const cancelled = options.signal.aborted;
  if (!capped && heldHas && picker.finish()) frames.push(await makeFrame(held, heldAt));
  options.onProgress(1, frames.length);
  return { frames, capped, cancelled };
}

export function releaseFrames(frames: Frame[]) { frames.forEach((frame) => URL.revokeObjectURL(frame.url)); }
