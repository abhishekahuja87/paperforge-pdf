/** Sound as separate channels of numbers between -1 and 1. */
export type Channels = Float32Array[];

/** Left and right channels of a decoded sound; a mono sound is used for both sides. */
export function toStereo(channels: Channels): Channels {
  return channels.length >= 2 ? [channels[0]!, channels[1]!] : [channels[0]!, channels[0]!];
}

/** Several sounds one after another. */
export function joinChannels(parts: Channels[]): Channels {
  const total = parts.reduce((sum, part) => sum + part[0]!.length, 0);
  const out: Channels = [new Float32Array(total), new Float32Array(total)];
  let at = 0;
  for (const part of parts) {
    out[0]!.set(part[0]!, at); out[1]!.set(part[1]!, at);
    at += part[0]!.length;
  }
  return out;
}

export type JoinStyle = 'straight' | 'crossfade' | 'gap';

/** Several sounds one after another, with the second of each pair joined as the style says. Also says where each one starts, in seconds. */
export function joinWithStyle(parts: Channels[], rate: number, style: JoinStyle, seconds: number): { channels: Channels; starts: number[] } {
  if (style === 'straight' || parts.length < 2 || seconds <= 0) return { channels: joinChannels(parts), starts: startsOf(parts.map((part) => part[0]!.length), rate) };
  const span = Math.round(seconds * rate);
  if (style === 'gap') {
    const lengths = parts.map((part) => part[0]!.length);
    const total = lengths.reduce((sum, length) => sum + length, 0) + span * (parts.length - 1);
    const out: Channels = [new Float32Array(total), new Float32Array(total)];
    const starts: number[] = []; let at = 0;
    parts.forEach((part, index) => { starts.push(at / rate); out[0]!.set(part[0]!, at); out[1]!.set(part[1]!, at); at += part[0]!.length + (index < parts.length - 1 ? span : 0); });
    return { channels: out, starts };
  }
  // Crossfade: the end of each sound fades out while the start of the next fades in, with equal loudness through the join.
  const overlaps = parts.slice(1).map((part, index) => Math.min(span, Math.floor(parts[index]!.length === 0 ? 0 : Math.min(parts[index]![0]!.length, part[0]!.length) / 2)));
  const total = parts.reduce((sum, part) => sum + part[0]!.length, 0) - overlaps.reduce((sum, value) => sum + value, 0);
  const out: Channels = [new Float32Array(total), new Float32Array(total)];
  const starts: number[] = []; let at = 0;
  parts.forEach((part, index) => {
    const overlap = index === 0 ? 0 : overlaps[index - 1]!;
    at -= overlap; starts.push(at / rate);
    for (let side = 0; side < 2; side += 1) {
      const target = out[side]!; const source = part[side]!;
      for (let i = 0; i < source.length; i += 1) {
        if (i < overlap) { const t = (i + 0.5) / overlap; target[at + i] = target[at + i]! + source[i]! * Math.sin(t * Math.PI / 2); } else target[at + i] = source[i]!;
      }
    }
    // Fade out the end that the next sound will overlap.
    const next = overlaps[index] ?? 0;
    for (let side = 0; side < 2; side += 1) for (let i = 0; i < next; i += 1) { const position = at + part[0]!.length - next + i; const t = (i + 0.5) / next; out[side]![position] = out[side]![position]! * Math.cos(t * Math.PI / 2); }
    at += part[0]!.length;
  });
  return { channels: out, starts };
}

function startsOf(lengths: number[], rate: number): number[] {
  let at = 0;
  return lengths.map((length) => { const start = at / rate; at += length; return start; });
}

/** Everything except the part between two times, in seconds. */
export function removeRange(channels: Channels, rate: number, from: number, to: number): Channels {
  const length = channels[0]!.length;
  const a = Math.max(0, Math.min(length, Math.round(from * rate)));
  const b = Math.max(a, Math.min(length, Math.round(to * rate)));
  return channels.map((channel) => { const out = new Float32Array(length - (b - a)); out.set(channel.subarray(0, a), 0); out.set(channel.subarray(b), a); return out; });
}

/** The part between two times, in seconds. */
export function sliceChannels(channels: Channels, rate: number, from: number, to: number): Channels {
  const length = channels[0]!.length;
  const a = Math.max(0, Math.min(length, Math.round(from * rate)));
  const b = Math.max(a, Math.min(length, Math.round(to * rate)));
  return channels.map((channel) => channel.slice(a, b));
}

/** Fade in at the start and fade out at the end. Works on a copy. */
export function applyFades(channels: Channels, rate: number, fadeIn: number, fadeOut: number): Channels {
  const length = channels[0]!.length;
  const inSamples = Math.min(length, Math.round(fadeIn * rate));
  const outSamples = Math.min(length, Math.round(fadeOut * rate));
  return channels.map((channel) => {
    const copy = channel.slice();
    for (let i = 0; i < inSamples; i += 1) copy[i] = copy[i]! * (i / inSamples);
    for (let i = 0; i < outSamples; i += 1) copy[length - 1 - i] = copy[length - 1 - i]! * (i / outSamples);
    return copy;
  });
}

/** Scales the sound so its loudest point reaches the given level (0 to 1). */
export function normalise(channels: Channels, level = 0.95): Channels {
  let peak = 0;
  for (const channel of channels) for (let i = 0; i < channel.length; i += 1) peak = Math.max(peak, Math.abs(channel[i]!));
  if (peak === 0) return channels;
  const gain = level / peak;
  return channels.map((channel) => channel.map((value) => value * gain));
}

/** A 16-bit WAV file that plays everywhere. */
export function encodeWav(channels: Channels, rate: number): Uint8Array {
  const count = channels.length; const length = channels[0]!.length;
  const bytes = new Uint8Array(44 + length * count * 2);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => { for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + length * count * 2, true); text(8, 'WAVE'); text(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, count, true); view.setUint32(24, rate, true);
  view.setUint32(28, rate * count * 2, true); view.setUint16(32, count * 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, length * count * 2, true);
  let at = 44;
  for (let i = 0; i < length; i += 1) {
    for (let c = 0; c < count; c += 1) {
      const value = Math.max(-1, Math.min(1, channels[c]![i]!));
      view.setInt16(at, value < 0 ? Math.round(value * 32768) : Math.round(value * 32767), true);
      at += 2;
    }
  }
  return bytes;
}

/** Loudest value in each of `buckets` equal slices, for drawing the wave. */
export function peaks(channel: Float32Array, buckets: number): number[] {
  const size = Math.max(1, Math.floor(channel.length / buckets));
  const out: number[] = [];
  for (let b = 0; b < buckets; b += 1) {
    let peak = 0;
    for (let i = b * size; i < Math.min(channel.length, (b + 1) * size); i += 1) peak = Math.max(peak, Math.abs(channel[i]!));
    out.push(peak);
  }
  return out;
}

/** 3725.4 seconds as 1:02:05.4 */
export function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const h = Math.floor(safe / 3600); const m = Math.floor((safe % 3600) / 60); const s = safe % 60;
  const sec = s.toFixed(1).padStart(4, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** Reads "1:02.5", "62.5" or "0:01:02" into seconds; null when it is not a time. */
export function parseTime(text: string): number | null {
  const parts = text.trim().split(':');
  if (parts.length === 0 || parts.length > 3 || parts.some((part) => part.trim() === '' || Number.isNaN(Number(part)))) return null;
  return parts.reduce((sum, part) => sum * 60 + Number(part), 0);
}

/** One sound with both sides mixed together. */
export function toMono(channels: Channels): Channels {
  // Sound that is already one channel (the Smaller file choice makes it mono first) passes straight through.
  if (channels.length < 2) return [channels[0]!];
  const length = channels[0]!.length; const mixed = new Float32Array(length); const count = channels.length;
  for (let i = 0; i < length; i += 1) { let sum = 0; for (const channel of channels) sum += channel[i] ?? 0; mixed[i] = sum / count; }
  return [mixed];
}

/** The same sound at a lower sample rate (smaller file). Each new sample is the average of the old ones it covers, which avoids harsh whistling. */
export function downsample(channels: Channels, fromRate: number, toRate: number): Channels {
  if (toRate >= fromRate) return channels;
  const ratio = fromRate / toRate; const length = Math.round((channels[0]!.length * toRate) / fromRate);
  return channels.map((channel) => {
    const out = new Float32Array(length);
    for (let i = 0; i < length; i += 1) {
      const from = i * ratio; const to = Math.min(channel.length, (i + 1) * ratio);
      let sum = 0; let weight = 0;
      for (let k = Math.floor(from); k < Math.ceil(to); k += 1) { const w = Math.min(k + 1, to) - Math.max(k, from); sum += channel[k]! * w; weight += w; }
      out[i] = weight > 0 ? sum / weight : 0;
    }
    return out;
  });
}

/** Size of a 16-bit WAV file in bytes. */
export function wavBytes(seconds: number, rate: number, channelCount: number): number {
  return 44 + Math.round(seconds * rate) * channelCount * 2;
}

/**
 * The first and last moment that is not silence, with a little room kept around it. Null when the whole sound is silent.
 * `thresholdDb` is how quiet counts as silence (relative to the loudest possible sound).
 */
export function findSound(channels: Channels, rate: number, thresholdDb = -45, padding = 0.15): { start: number; end: number } | null {
  const limit = 10 ** (thresholdDb / 20); const length = channels[0]!.length;
  const loud = (i: number) => Math.abs(channels[0]![i]!) > limit || Math.abs(channels[1]![i]!) > limit;
  let first = 0; while (first < length && !loud(first)) first += 1;
  if (first >= length) return null;
  let last = length - 1; while (last > first && !loud(last)) last -= 1;
  return { start: Math.max(0, first / rate - padding), end: Math.min(length / rate, (last + 1) / rate + padding) };
}

/** Loudest value in each of `buckets` equal slices, for both sides together. Computed once, then drawn at any width with `resamplePeaks`. */
export function peakEnvelope(channels: Channels, buckets: number): Float32Array {
  const length = channels[0]!.length; const out = new Float32Array(buckets);
  if (length === 0) return out;
  for (let b = 0; b < buckets; b += 1) {
    const from = Math.floor((b * length) / buckets); const to = Math.max(from + 1, Math.floor(((b + 1) * length) / buckets));
    let peak = 0;
    for (let c = 0; c < channels.length; c += 1) for (let i = from; i < to && i < length; i += 1) { const v = Math.abs(channels[c]![i]!); if (v > peak) peak = v; }
    out[b] = peak;
  }
  return out;
}

/** Fits a computed envelope to `count` bars. */
export function resamplePeaks(envelope: Float32Array, count: number): number[] {
  const out: number[] = [];
  for (let b = 0; b < count; b += 1) {
    const from = Math.floor((b * envelope.length) / count); const to = Math.max(from + 1, Math.floor(((b + 1) * envelope.length) / count));
    let peak = 0;
    for (let i = from; i < to && i < envelope.length; i += 1) if (envelope[i]! > peak) peak = envelope[i]!;
    out.push(peak);
  }
  return out;
}
