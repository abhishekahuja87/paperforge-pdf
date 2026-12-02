import type { Channels } from './audio';

/**
 * A small FLAC writer: lossless, usually about half the size of a WAV file, and it plays on phones, computers and TVs.
 * Each block of 4096 sounds is stored as silence, as small differences from a simple prediction, or as it is.
 */
const BLOCK = 4096;

class Bits {
  bytes: number[] = [];
  private acc = 0;
  private used = 0;
  /** Writes the lowest `count` bits of a whole number, count up to 32. */
  put(value: number, count: number): void {
    if (count > 16) { this.put(Math.floor(value / 65536), count - 16); this.put(value % 65536, 16); return; }
    this.acc = (this.acc << count) | (value & ((1 << count) - 1));
    this.used += count;
    while (this.used >= 8) { this.used -= 8; this.bytes.push((this.acc >> this.used) & 255); }
    this.acc &= (1 << this.used) - 1;
  }
  /** `count` zeros then a one, which is how FLAC writes the big part of a number. */
  zerosThenOne(count: number): void { let left = count; while (left >= 16) { this.put(0, 16); left -= 16; } this.put(1, left + 1); }
  align(): void { if (this.used > 0) this.put(0, 8 - this.used); }
}

const CRC8 = (() => { const table = new Uint8Array(256); for (let i = 0; i < 256; i += 1) { let c = i; for (let b = 0; b < 8; b += 1) c = c & 128 ? ((c << 1) ^ 7) & 255 : (c << 1) & 255; table[i] = c; } return table; })();
const CRC16 = (() => { const table = new Uint16Array(256); for (let i = 0; i < 256; i += 1) { let c = i << 8; for (let b = 0; b < 8; b += 1) c = c & 0x8000 ? ((c << 1) ^ 0x8005) & 0xffff : (c << 1) & 0xffff; table[i] = c; } return table; })();
const crc8 = (bytes: number[]) => bytes.reduce((crc, byte) => CRC8[crc ^ byte]!, 0);
const crc16 = (bytes: number[]) => bytes.reduce((crc, byte) => ((crc << 8) & 0xffff) ^ CRC16[(crc >> 8) ^ byte]!, 0);

const toInt16 = (channels: Channels): Int16Array[] => channels.map((channel) => {
  const out = new Int16Array(channel.length);
  for (let i = 0; i < channel.length; i += 1) { const v = Math.max(-1, Math.min(1, channel[i]!)); out[i] = Math.round(v < 0 ? v * 32768 : v * 32767); }
  return out;
});

/** Differences from a prediction of the given order (0 to 4). */
function residual(samples: Int16Array, from: number, length: number, order: number): Int32Array {
  const out = new Int32Array(length - order);
  const s = (i: number) => samples[from + i]!;
  for (let i = order; i < length; i += 1) {
    let r: number;
    if (order === 0) r = s(i);
    else if (order === 1) r = s(i) - s(i - 1);
    else if (order === 2) r = s(i) - 2 * s(i - 1) + s(i - 2);
    else if (order === 3) r = s(i) - 3 * s(i - 1) + 3 * s(i - 2) - s(i - 3);
    else r = s(i) - 4 * s(i - 1) + 6 * s(i - 2) - 4 * s(i - 3) + s(i - 4);
    out[i - order] = r;
  }
  return out;
}

const fold = (value: number) => (value >= 0 ? value * 2 : -value * 2 - 1);

/** The best Rice setting for these differences and what it costs in bits. */
function riceCost(values: Int32Array): { k: number; bits: number } {
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) sum += fold(values[i]!);
  const mean = values.length ? sum / values.length : 0;
  const guess = Math.max(0, Math.min(14, Math.floor(Math.log2(mean + 1))));
  let best = { k: guess, bits: Infinity };
  for (let k = Math.max(0, guess - 1); k <= Math.min(14, guess + 1); k += 1) {
    let bits = 0;
    for (let i = 0; i < values.length; i += 1) bits += (fold(values[i]!) >> k) + 1 + k;
    if (bits < best.bits) best = { k, bits };
  }
  return best;
}

function writeSubframe(out: Bits, samples: Int16Array, from: number, length: number): void {
  let constant = true;
  for (let i = 1; i < length && constant; i += 1) if (samples[from + i] !== samples[from]) constant = false;
  if (constant) { out.put(0, 1); out.put(0, 6); out.put(0, 1); out.put(samples[from]! & 0xffff, 16); return; }
  let best = { order: -1, k: 0, bits: length * 16 };
  for (let order = 0; order <= Math.min(4, length - 1); order += 1) {
    const diffs = residual(samples, from, length, order);
    const cost = riceCost(diffs);
    const total = order * 16 + 2 + 4 + 4 + cost.bits;
    if (total < best.bits) best = { order, k: cost.k, bits: total };
  }
  if (best.order < 0) {
    out.put(0, 1); out.put(1, 6); out.put(0, 1);
    for (let i = 0; i < length; i += 1) out.put(samples[from + i]! & 0xffff, 16);
    return;
  }
  out.put(0, 1); out.put(8 + best.order, 6); out.put(0, 1);
  for (let i = 0; i < best.order; i += 1) out.put(samples[from + i]! & 0xffff, 16);
  out.put(0, 2); out.put(0, 4); out.put(best.k, 4);
  const diffs = residual(samples, from, length, best.order);
  for (let i = 0; i < diffs.length; i += 1) {
    const u = fold(diffs[i]!);
    out.zerosThenOne(u >> best.k);
    if (best.k > 0) out.put(u & ((1 << best.k) - 1), best.k);
  }
}

/** The number of the frame, written the way FLAC asks (like UTF-8). */
function frameNumber(value: number): number[] {
  if (value < 0x80) return [value];
  if (value < 0x800) return [0xc0 | (value >> 6), 0x80 | (value & 63)];
  if (value < 0x10000) return [0xe0 | (value >> 12), 0x80 | ((value >> 6) & 63), 0x80 | (value & 63)];
  if (value < 0x200000) return [0xf0 | (value >> 18), 0x80 | ((value >> 12) & 63), 0x80 | ((value >> 6) & 63), 0x80 | (value & 63)];
  return [0xf8 | (value >> 24), 0x80 | ((value >> 18) & 63), 0x80 | ((value >> 12) & 63), 0x80 | ((value >> 6) & 63), 0x80 | (value & 63)];
}

/** Lossless 16-bit FLAC file from one or two channels. */
export function encodeFlac(channels: Channels, rate: number): Uint8Array {
  const count = Math.min(2, channels.length);
  const pcm = toInt16(channels.slice(0, count));
  const total = pcm[0]!.length;
  const head = new Bits();
  for (const char of 'fLaC') head.put(char.charCodeAt(0), 8);
  head.put(0x80, 8); head.put(34, 24);
  head.put(BLOCK, 16); head.put(BLOCK, 16); head.put(0, 24); head.put(0, 24);
  head.put(rate, 20); head.put(count - 1, 3); head.put(15, 5); head.put(Math.floor(total / 4294967296), 4); head.put(total % 4294967296, 32);
  for (let i = 0; i < 16; i += 1) head.put(0, 8);
  const parts: number[][] = [head.bytes];
  for (let start = 0, frame = 0; start < total; start += BLOCK, frame += 1) {
    const length = Math.min(BLOCK, total - start);
    const frameBits = new Bits();
    const header = new Bits();
    header.put(0xfff8, 16);
    header.put(length === BLOCK ? 12 : 7, 4); header.put(0, 4);
    header.put(count - 1, 4); header.put(4, 3); header.put(0, 1);
    for (const byte of frameNumber(frame)) header.put(byte, 8);
    if (length !== BLOCK) header.put(length - 1, 16);
    const headBytes = header.bytes.slice();
    for (const byte of headBytes) frameBits.put(byte, 8);
    frameBits.put(crc8(headBytes), 8);
    for (let c = 0; c < count; c += 1) writeSubframe(frameBits, pcm[c]!, start, length);
    frameBits.align();
    frameBits.put(crc16(frameBits.bytes), 16);
    parts.push(frameBits.bytes);
  }
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}
