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

/** Removes separate bits of line smaller than `least` pixels (specks left where two shapes almost touch). */
function dropSpecks(mask: Uint8Array, width: number, height: number, least: number): void {
  const seen = new Uint8Array(mask.length);
  const stack = new Int32Array(mask.length);
  const members = new Int32Array(mask.length);
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || seen[start]) continue;
    let top = 0; let size = 0;
    stack[top++] = start; seen[start] = 1;
    while (top > 0) {
      const at = stack[--top]!; members[size++] = at;
      const x = at % width; const y = (at - x) / width;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        const nx = x + dx; const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const next = ny * width + nx;
        if (mask[next] && !seen[next]) { seen[next] = 1; stack[top++] = next; }
      }
    }
    if (size < least) for (let i = 0; i < size; i += 1) mask[members[i]!] = 0;
  }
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

/** The picture reduced to `long` pixels on its longer side, by averaging, as red, green and blue planes. */
function reduce(source: Raster, long: number): { r: Float32Array; g: Float32Array; b: Float32Array; width: number; height: number } {
  const scale = Math.min(1, long / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const r = new Float32Array(width * height); const g = new Float32Array(width * height); const b = new Float32Array(width * height);
  const count = new Float32Array(width * height);
  for (let y = 0; y < source.height; y += 1) {
    const ty = Math.min(height - 1, Math.floor(y * height / source.height));
    for (let x = 0; x < source.width; x += 1) {
      const t = ty * width + Math.min(width - 1, Math.floor(x * width / source.width));
      const j = (y * source.width + x) * 4;
      const alpha = (source.data[j + 3] ?? 255) / 255;
      r[t] += source.data[j]! * alpha + 255 * (1 - alpha); g[t] += source.data[j + 1]! * alpha + 255 * (1 - alpha); b[t] += source.data[j + 2]! * alpha + 255 * (1 - alpha); count[t] += 1;
    }
  }
  for (let i = 0; i < r.length; i += 1) { const c = count[i] || 1; r[i] /= c; g[i] /= c; b[i] /= c; }
  return { r, g, b, width, height };
}

/** Smooths flat areas but keeps the edges between them (a bilateral filter), so a shadow or a texture does not make lines. */
function smoothKeepingEdges(planes: Float32Array[], width: number, height: number, radius: number, range: number, rounds: number): Float32Array[] {
  let [r, g, b] = planes as [Float32Array, Float32Array, Float32Array];
  const inv = 1 / (2 * range * range);
  for (let round = 0; round < rounds; round += 1) {
    const nr = new Float32Array(r.length); const ng = new Float32Array(r.length); const nb = new Float32Array(r.length);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = y * width + x;
        let sr = 0; let sg = 0; let sb = 0; let sw = 0;
        for (let dy = -radius; dy <= radius; dy += 1) {
          const yy = Math.min(height - 1, Math.max(0, y + dy));
          for (let dx = -radius; dx <= radius; dx += 1) {
            const j = yy * width + Math.min(width - 1, Math.max(0, x + dx));
            const d = (r[j]! - r[i]!) ** 2 + (g[j]! - g[i]!) ** 2 + (b[j]! - b[i]!) ** 2;
            const w = Math.exp(-d * inv);
            sr += r[j]! * w; sg += g[j]! * w; sb += b[j]! * w; sw += w;
          }
        }
        nr[i] = sr / sw; ng[i] = sg / sw; nb[i] = sb / sw;
      }
    }
    r = nr; g = ng; b = nb;
  }
  return [r, g, b];
}

/** Sorts the pixels into `k` groups of similar colour. Starting colours are picked far apart, with a fixed pattern, so the same photo always gives the same page. */
function colourGroups(planes: Float32Array[], k: number): Uint8Array {
  const [r, g, b] = planes as [Float32Array, Float32Array, Float32Array];
  const total = r.length;
  const step = Math.max(1, Math.floor(total / 12000));
  const centres: number[][] = [[r[Math.floor(total / 2)]!, g[Math.floor(total / 2)]!, b[Math.floor(total / 2)]!]];
  while (centres.length < k) {
    let best = -1; let bestDistance = -1;
    for (let i = 0; i < total; i += step) {
      let nearest = Infinity;
      for (const c of centres) nearest = Math.min(nearest, (r[i]! - c[0]!) ** 2 + (g[i]! - c[1]!) ** 2 + (b[i]! - c[2]!) ** 2);
      if (nearest > bestDistance) { bestDistance = nearest; best = i; }
    }
    centres.push([r[best]!, g[best]!, b[best]!]);
  }
  const label = new Uint8Array(total);
  for (let round = 0; round < 9; round += 1) {
    const sum = centres.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < total; i += (round < 8 ? step : 1)) {
      let best = 0; let bestDistance = Infinity;
      for (let c = 0; c < centres.length; c += 1) { const d = (r[i]! - centres[c]![0]!) ** 2 + (g[i]! - centres[c]![1]!) ** 2 + (b[i]! - centres[c]![2]!) ** 2; if (d < bestDistance) { bestDistance = d; best = c; } }
      label[i] = best; const s = sum[best]!; s[0]! += r[i]!; s[1]! += g[i]!; s[2]! += b[i]!; s[3]! += 1;
    }
    sum.forEach((s, c) => { if (s[3]! > 0) { centres[c]![0] = s[0]! / s[3]!; centres[c]![1] = s[1]! / s[3]!; centres[c]![2] = s[2]! / s[3]!; } });
  }
  return label;
}

/** Joins every patch smaller than `least` pixels to the neighbouring patch it shares the longest edge with, so only shapes big enough to colour are left. Returns how many shapes remain. */
function mergeSmallPatches(label: Uint8Array, width: number, height: number, least: number): number {
  const ids = new Int32Array(width * height);
  let count = 0;
  for (let pass = 0; pass < 6; pass += 1) {
    ids.fill(-1);
    const sizes: number[] = []; const owner: number[] = [];
    const stack = new Int32Array(width * height);
    for (let start = 0; start < ids.length; start += 1) {
      if (ids[start] !== -1) continue;
      const id = sizes.length; let top = 0; let size = 0;
      stack[top++] = start; ids[start] = id;
      while (top > 0) {
        const at = stack[--top]!; size += 1;
        const x = at % width; const y = (at - x) / width;
        const visit = (next: number) => { if (ids[next] === -1 && label[next] === label[start]) { ids[next] = id; stack[top++] = next; } };
        if (x > 0) visit(at - 1); if (x < width - 1) visit(at + 1); if (y > 0) visit(at - width); if (y < height - 1) visit(at + width);
      }
      sizes.push(size); owner.push(start);
    }
    count = sizes.filter((size) => size >= least).length;
    const small = sizes.map((size, id) => (size < least ? id : -1)).filter((id) => id >= 0);
    if (!small.length) return count;
    // Shared edge length with each neighbouring label, for every small patch.
    const edge = new Map<number, Map<number, number>>();
    for (let i = 0; i < ids.length; i += 1) {
      const a = ids[i]!; if (sizes[a]! >= least) continue;
      const x = i % width;
      for (const j of [x < width - 1 ? i + 1 : -1, i + width < ids.length ? i + width : -1, x > 0 ? i - 1 : -1, i - width >= 0 ? i - width : -1]) {
        if (j < 0 || ids[j] === a) continue;
        const m = edge.get(a) ?? new Map<number, number>(); m.set(label[j]!, (m.get(label[j]!) ?? 0) + 1); edge.set(a, m);
      }
    }
    for (let i = 0; i < ids.length; i += 1) {
      const m = edge.get(ids[i]!); if (!m) continue;
      let best = label[i]!; let most = -1;
      m.forEach((n, l) => { if (n > most) { most = n; best = l; } });
      label[i] = best;
    }
  }
  return count;
}

/** Lines between the shapes of a simplified picture, drawn at the picture's own size. */
/** Gives every pixel the shape most of its neighbours belong to. This rounds off thin tendrils and loops, which look like chains, into plain blobs. */
function majority(label: Uint8Array, width: number, height: number, groups: number, radius: number): Uint8Array {
  const best = new Float32Array(label.length).fill(-1);
  const out = new Uint8Array(label.length);
  for (let k = 0; k < groups; k += 1) {
    const flag = new Float32Array(label.length);
    let any = false;
    for (let i = 0; i < label.length; i += 1) if (label[i] === k) { flag[i] = 1; any = true; }
    if (!any) continue;
    const share = blur(flag, width, height, radius);
    for (let i = 0; i < label.length; i += 1) if (share[i]! > best[i]!) { best[i] = share[i]!; out[i] = k; }
  }
  return out;
}

function shapeLines(source: Raster, options: LineOptions): { mask: Uint8Array; regions: number } {
  const { width, height } = source;
  const detail = options.detail;
  const small = reduce(source, 640);
  const [r, g, b] = smoothKeepingEdges([small.r, small.g, small.b], small.width, small.height, 3, 28, 2);
  const groups = { 1: 4, 2: 5, 3: 6, 4: 8, 5: 10 }[detail];
  const rough = colourGroups([r, g, b], groups);
  const label = options.clean ? majority(rough, small.width, small.height, groups, { 1: 9, 2: 7, 3: 5, 4: 3, 5: 2 }[detail]) : rough;
  const total = small.width * small.height;
  const least = Math.max(6, Math.round(total * { 1: 0.035, 2: 0.02, 3: 0.01, 4: 0.0045, 5: 0.002 }[detail] * (options.clean ? 1 : 0.35)));
  const regions = mergeSmallPatches(label, small.width, small.height, least);
  // A thin line wherever two neighbouring pixels belong to different shapes, softened, then enlarged smoothly to the picture's size.
  const edge = new Float32Array(total);
  for (let y = 0; y < small.height; y += 1) for (let x = 0; x < small.width; x += 1) {
    const i = y * small.width + x;
    if ((x < small.width - 1 && label[i] !== label[i + 1]) || (y < small.height - 1 && label[i] !== label[i + small.width])) { edge[i] = 1; if (x < small.width - 1) edge[i + 1] = Math.max(edge[i + 1]!, 0.6); if (y < small.height - 1) edge[i + small.width] = Math.max(edge[i + small.width]!, 0.6); }
  }
  const soft = blur(edge, small.width, small.height, 1);
  const mask = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const fy = Math.min(small.height - 1.001, (y + 0.5) * small.height / height - 0.5); const y0 = Math.max(0, Math.floor(fy)); const ty = Math.max(0, fy - y0);
    for (let x = 0; x < width; x += 1) {
      const fx = Math.min(small.width - 1.001, (x + 0.5) * small.width / width - 0.5); const x0 = Math.max(0, Math.floor(fx)); const tx = Math.max(0, fx - x0);
      const i = y0 * small.width + x0;
      const v = soft[i]! * (1 - tx) * (1 - ty) + soft[i + 1]! * tx * (1 - ty) + soft[i + small.width]! * (1 - tx) * ty + soft[i + small.width + 1]! * tx * ty;
      if (v > 0.2) mask[y * width + x] = 1;
    }
  }
  return { mask, regions };
}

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

  const lines = shapeLines(source, options);
  let mask: Uint8Array = lines.mask;
  if (options.fade) {
    for (let i = 0; i < total; i += 1) { if (mask[i]) { const x = i % width; const y = (i - x) / width; if (vignette(x, y, width, height) < 0.4) mask[i] = 0; } }
  }
  if (options.clean) dropSpecks(mask, width, height, Math.round(total * 0.0006));
  mask = thicken(mask, width, height, Math.max(0, Math.round(short * LINE_RADIUS[options.thickness]) - 1));

  let covered = 0;
  for (let i = 0; i < total; i += 1) {
    if (mask[i]) {
      covered += 1;
      const x = i % width; const y = (i - x) / width;
      paint(i, options.fade ? Math.max(0.35, vignette(x, y, width, height)) : 1);
    } else paint(i, 0);
  }

  const regions = lines.regions;
  const limit = { 1: 22, 2: 38, 3: 65, 4: 110, 5: 180 }[options.detail];
  return { pixels: out, width, height, ink: covered / total, regions, tooDetailed: regions > limit || covered / total > 0.2, tooPlain: covered / total < 0.004 };
}

/** The size to work at: the long side limited to `longSide` pixels. */
export const workingSize = (width: number, height: number, longSide = 1700): { width: number; height: number } => {
  const scale = Math.min(1, longSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
};
