/**
 * Turns a photo into line art for colouring or tracing, on the device. Two looks: an outline (clean dark lines on white, to colour in)
 * and a pencil sketch (soft shading, to draw over or trace). The same few steps run for both: grey, blur, compare, clean up, thicken.
 * Sizes are worked out from the picture's own size, so a phone photo and a small picture give the same result.
 */
export interface Raster { data: Uint8ClampedArray | Uint8Array; width: number; height: number }

export type Detail = 1 | 2 | 3 | 4 | 5;
export type Thickness = 1 | 2 | 3;
export type LineStyle = 'outline' | 'sketch';

export interface LineOptions {
  style: LineStyle;
  /** 1 is very simple (few big shapes) and 5 keeps small details. */
  detail: Detail;
  thickness: Thickness;
  /** Remove tiny scribbles so every shape left is big enough to colour. */
  clean: boolean;
  /** Fade the lines toward the edges so a busy background does not distract. */
  fade: boolean;
  /** Light grey lines, for tracing over with a darker pen. */
  light: boolean;
}

export const DEFAULT_LINE_OPTIONS: LineOptions = { style: 'outline', detail: 2, thickness: 2, clean: true, fade: false, light: false };

export interface LineResult {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  /** Share of the page covered by line, 0 to 1. */
  ink: number;
  /** How many separate shapes a child would colour (outline look only). */
  regions: number;
  /** True when there are too many small shapes for a young child. */
  tooDetailed: boolean;
  /** True when almost nothing was found, so the picture will look empty. */
  tooPlain: boolean;
}

const BLUR: Record<Detail, number> = { 1: 0.0042, 2: 0.0034, 3: 0.0027, 4: 0.002, 5: 0.0014 };
const THRESHOLD: Record<Detail, number> = { 1: 8.5, 2: 6.5, 3: 5, 4: 3.8, 5: 2.8 };
const SPECK: Record<Detail, number> = { 1: 0.0011, 2: 0.0007, 3: 0.00038, 4: 0.0002, 5: 0.0001 };
const SKETCH_BLUR: Record<Detail, number> = { 1: 0.024, 2: 0.016, 3: 0.01, 4: 0.0065, 5: 0.004 };
const LINE_RADIUS: Record<Thickness, number> = { 1: 0.0009, 2: 0.0019, 3: 0.003 };

/** Brightness of every pixel, 0 to 255. */
export function toGrey(source: Raster): Float32Array {
  const { data, width, height } = source;
  const out = new Float32Array(width * height);
  for (let i = 0, j = 0; i < out.length; i += 1, j += 4) {
    const alpha = (data[j + 3] ?? 255) / 255;
    // A see-through pixel counts as white paper.
    out[i] = (0.299 * data[j]! + 0.587 * data[j + 1]! + 0.114 * data[j + 2]!) * alpha + 255 * (1 - alpha);
  }
  return out;
}

/** A blur made of three box blurs, which is close to a Gaussian and quick on large pictures. */
export function blur(source: Float32Array, width: number, height: number, radius: number): Float32Array {
  const r = Math.max(1, Math.round(radius));
  let a = source;
  for (let pass = 0; pass < 3; pass += 1) {
    const b = new Float32Array(a.length);
    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      let sum = 0;
      for (let x = -r; x <= r; x += 1) sum += a[row + Math.min(width - 1, Math.max(0, x))]!;
      for (let x = 0; x < width; x += 1) {
        b[row + x] = sum / (2 * r + 1);
        sum += a[row + Math.min(width - 1, x + r + 1)]! - a[row + Math.max(0, x - r)]!;
      }
    }
    const c = new Float32Array(a.length);
    for (let x = 0; x < width; x += 1) {
      let sum = 0;
      for (let y = -r; y <= r; y += 1) sum += b[Math.min(height - 1, Math.max(0, y)) * width + x]!;
      for (let y = 0; y < height; y += 1) {
        c[y * width + x] = sum / (2 * r + 1);
        sum += b[Math.min(height - 1, y + r + 1) * width + x]! - b[Math.max(0, y - r) * width + x]!;
      }
    }
    a = c;
  }
  return a;
}

/** Labels the connected groups of pixels where `on(index)` is true, and returns the size of each group. */
function groups(width: number, height: number, on: (index: number) => boolean, eight: boolean): { label: Int32Array; sizes: number[] } {
  const label = new Int32Array(width * height).fill(-1);
  const sizes: number[] = [];
  const stack = new Int32Array(width * height);
  for (let start = 0; start < label.length; start += 1) {
    if (label[start] !== -1 || !on(start)) continue;
    const id = sizes.length;
    let top = 0; let size = 0;
    stack[top++] = start; label[start] = id;
    while (top > 0) {
      const at = stack[--top]!;
      size += 1;
      const x = at % width; const y = (at - x) / width;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if ((dx === 0 && dy === 0) || (!eight && dx !== 0 && dy !== 0)) continue;
          const nx = x + dx; const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const next = ny * width + nx;
          if (label[next] !== -1 || !on(next)) continue;
          label[next] = id; stack[top++] = next;
        }
      }
    }
    sizes.push(size);
  }
  return { label, sizes };
}

/** Grows every line by `radius` pixels (a square brush). */
function thicken(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius < 1) return mask;
  const wide = new Uint8Array(mask.length);
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    let last = -1e9;
    const hit = new Int32Array(width).fill(-1e9);
    for (let x = 0; x < width; x += 1) { if (mask[row + x]) last = x; hit[x] = last; }
    let next = 1e9;
    for (let x = width - 1; x >= 0; x -= 1) {
      if (mask[row + x]) next = x;
      if (x - hit[x]! <= radius || next - x <= radius) wide[row + x] = 1;
    }
  }
  const out = new Uint8Array(mask.length);
  for (let x = 0; x < width; x += 1) {
    let last = -1e9;
    const hit = new Int32Array(height).fill(-1e9);
    for (let y = 0; y < height; y += 1) { if (wide[y * width + x]) last = y; hit[y] = last; }
    let next = 1e9;
    for (let y = height - 1; y >= 0; y -= 1) {
      if (wide[y * width + x]) next = y;
      if (y - hit[y]! <= radius || next - y <= radius) out[y * width + x] = 1;
    }
  }
  return out;
}

/** 1 in the middle of the picture, easing to 0 toward the edges. */
const vignette = (x: number, y: number, width: number, height: number): number => {
  const dx = (x / width - 0.5) / 0.5; const dy = (y / height - 0.5) / 0.5;
  const d = Math.sqrt(dx * dx + dy * dy);
  return Math.max(0, Math.min(1, (1.15 - d) / 0.35));
};

/** Makes the line art. `source` should already be scaled to a sensible size (a long side of about 1700 pixels is plenty for A4). */
export function makeLineArt(source: Raster, options: LineOptions): LineResult {
  const { width, height } = source;
  const total = width * height;
  const short = Math.min(width, height);
  const grey = toGrey(source);
  const out = new Uint8ClampedArray(total * 4);
  const inkColour = options.light ? 150 : 0;
  const strength = options.light ? 0.55 : 1;
  const paint = (i: number, amount: number) => {
    const v = 255 - (255 - inkColour) * Math.max(0, Math.min(1, amount)) * strength;
    out[i * 4] = v; out[i * 4 + 1] = v; out[i * 4 + 2] = v; out[i * 4 + 3] = 255;
  };

  if (options.style === 'sketch') {
    const soft = blur(grey.map((v) => 255 - v), width, height, short * SKETCH_BLUR[options.detail]);
    let covered = 0;
    for (let i = 0; i < total; i += 1) {
      const g = grey[i]!;
      let v = Math.min(255, (g * 256) / (255 - soft[i]! + 1));
      v = Math.max(0, Math.min(255, ((v - 115) * 255) / 140));
      const x = i % width; const y = (i - x) / width;
      const fade = options.fade ? vignette(x, y, width, height) : 1;
      const dark = ((255 - v) / 255) * fade;
      if (dark > 0.25) covered += 1;
      paint(i, dark);
    }
    return { pixels: out, width, height, ink: covered / total, regions: 0, tooDetailed: false, tooPlain: covered / total < 0.01 };
  }

  const fine = blur(grey, width, height, Math.max(1, short * BLUR[options.detail]));
  const coarse = blur(grey, width, height, Math.max(2, short * BLUR[options.detail] * 3.2));
  let mask: Uint8Array = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) mask[i] = fine[i]! - coarse[i]! < -THRESHOLD[options.detail] ? 1 : 0;

  if (options.fade) {
    for (let i = 0; i < total; i += 1) { if (mask[i]) { const x = i % width; const y = (i - x) / width; if (vignette(x, y, width, height) < 0.4) mask[i] = 0; } }
  }
  if (options.clean) {
    const { label, sizes } = groups(width, height, (i) => mask[i] === 1, true);
    const least = total * SPECK[options.detail];
    for (let i = 0; i < total; i += 1) if (mask[i] && sizes[label[i]!]! < least) mask[i] = 0;
  }
  mask = thicken(mask, width, height, Math.round(short * LINE_RADIUS[options.thickness]));

  let covered = 0;
  for (let i = 0; i < total; i += 1) {
    if (mask[i]) {
      covered += 1;
      const x = i % width; const y = (i - x) / width;
      paint(i, options.fade ? Math.max(0.35, vignette(x, y, width, height)) : 1);
    } else paint(i, 0);
  }

  // Count the shapes a child would colour: white areas big enough to put a crayon in.
  const white = groups(width, height, (i) => mask[i] === 0, false);
  const minShape = total * 0.00018;
  const regions = white.sizes.filter((size) => size >= minShape).length;
  const limit = { 1: 70, 2: 130, 3: 230, 4: 360, 5: 520 }[options.detail];
  return { pixels: out, width, height, ink: covered / total, regions, tooDetailed: regions > limit || covered / total > 0.16, tooPlain: covered / total < 0.004 };
}

/** The size to work at: the long side limited to `longSide` pixels. */
export const workingSize = (width: number, height: number, longSide = 1700): { width: number; height: number } => {
  const scale = Math.min(1, longSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
};
