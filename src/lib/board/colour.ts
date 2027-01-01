/** Small colour sums for the boards. */
export const bright = (colour: string): boolean => { const hex = /^#(..)(..)(..)/.exec(colour); if (!hex) return true; const [r, g, b] = [1, 2, 3].map((i) => parseInt(hex[i]!, 16)) as [number, number, number]; return r * 0.299 + g * 0.587 + b * 0.114 > 150; };
/** Black or white lettering, whichever can be read on this colour. */
export const inkOn = (colour: string): string => (bright(colour) ? '#1c1917' : '#ffffff');
const parts = (hex: string) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
/** A colour between two others: 0 is the first, 1 the second. */
export const mix = (a: string, b: string, at: number): string => { if (!/^#.{6}$/.test(a) || !/^#.{6}$/.test(b)) return a; const from = parts(a), to = parts(b); return `#${from.map((n, i) => Math.round(n + (to[i]! - n) * at).toString(16).padStart(2, '0')).join('')}`; };
