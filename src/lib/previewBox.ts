import type { CSSProperties } from 'react';

/**
 * Size for a picture or canvas preview that keeps its true shape. A box that is "100% wide" with a maximum height gets squashed when the
 * height limit is hit (a tall preview on a phone), so the width is limited by the height instead: the smaller of the space available,
 * `maxRem`, and the width that makes the height equal `maxVh` of the screen. Pass the ratio as a number or as "width / height".
 */
export function fitBox(ratio: number | string, maxVh = 70, maxRem = 28): CSSProperties {
  const value = typeof ratio === 'number' ? ratio : (() => { const [w, h] = ratio.split('/').map((part) => Number(part.trim())); return w && h ? w / h : 1; })();
  return { aspectRatio: String(value), height: 'auto', width: `min(100%, ${maxRem}rem, ${(maxVh * value).toFixed(2)}vh)` };
}
