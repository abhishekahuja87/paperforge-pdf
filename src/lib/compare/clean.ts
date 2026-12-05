import { removeBackground } from '../bgremove/remove';
import type { Pic } from '../beforeafter/scene';

/**
 * Makes a copy of a product photo with a plain background removed and the empty edges trimmed, so the product fills its card.
 * Colour matching on the device (see lib/bgremove), at most 900 pixels on the long side. Returns null if almost nothing was left.
 */
export function cleanPic(pic: Pic): Pic | null {
  const scale = Math.min(1, 900 / Math.max(pic.width, pic.height));
  const w = Math.max(1, Math.round(pic.width * scale)), h = Math.max(1, Math.round(pic.height * scale));
  const source = document.createElement('canvas'); source.width = w; source.height = h;
  const sctx = source.getContext('2d', { willReadFrequently: true })!; sctx.drawImage(pic.source, 0, 0, w, h);
  const cut = removeBackground(sctx.getImageData(0, 0, w, h), { tolerance: 28, edgesOnly: true, shrink: 1, smooth: 1, background: null });
  let minX = w, minY = h, maxX = -1, maxY = -1, solid = 0;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (cut.data[(y * w + x) * 4 + 3]! > 24) { solid += 1; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  if (solid < w * h * 0.03 || maxX < 0) return null;
  const padX = Math.round((maxX - minX) * 0.03), padY = Math.round((maxY - minY) * 0.03);
  const x0 = Math.max(0, minX - padX), y0 = Math.max(0, minY - padY), x1 = Math.min(w - 1, maxX + padX), y1 = Math.min(h - 1, maxY + padY);
  const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  const full = document.createElement('canvas'); full.width = w; full.height = h; full.getContext('2d')!.putImageData(cut, 0, 0);
  out.getContext('2d')!.drawImage(full, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return { source: out, width: out.width, height: out.height };
}
