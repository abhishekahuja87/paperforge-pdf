import type { Channels } from './audio';

/**
 * Sound effects and generators for the audio tools. Everything works on plain Float32Array channels, so it runs in the
 * browser and in node tests alike. Samples are between -1 and 1.
 */

const clone = (channels: Channels): Channels => channels.map((channel) => channel.slice());
export const peakOf = (channels: Channels): number => {
  let peak = 0;
  for (const channel of channels) for (let i = 0; i < channel.length; i += 1) { const value = Math.abs(channel[i]!); if (value > peak) peak = value; }
  return peak;
};

/** Scales the sound down only when it would clip, so effects never distort on their own. */
export function keepInRange(channels: Channels, ceiling = 0.98): Channels {
  const peak = peakOf(channels);
  if (peak <= ceiling) return channels;
  const scale = ceiling / peak;
  return channels.map((channel) => channel.map((value) => value * scale));
}

/** Reads the sound at a different speed by `factor` (2 is twice as fast and one octave higher). Like a tape or record. */
export function resample(channels: Channels, factor: number): Channels {
  if (!(factor > 0)) throw new Error('The speed must be above zero.');
  return channels.map((channel) => {
    const length = Math.max(1, Math.floor((channel.length - 1) / factor) + 1);
    const out = new Float32Array(length);
    for (let i = 0; i < length; i += 1) {
      const at = i * factor; const base = Math.floor(at); const frac = at - base;
      const a = channel[base] ?? 0; const b = channel[Math.min(base + 1, channel.length - 1)] ?? a;
      out[i] = a + (b - a) * frac;
    }
    return out;
  });
}

/** Re-samples from one sample rate to another (for the converter and for generators). */
export function changeRate(channels: Channels, fromRate: number, toRate: number): Channels {
  if (fromRate === toRate) return channels;
  const ratio = fromRate / toRate;
  if (ratio <= 1) return resample(channels, ratio);
  // Going down: average the samples that fall into each new one, so high sounds do not fold back as whistles.
  const length = Math.max(1, Math.round(channels[0]!.length / ratio));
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

/**
 * Makes the sound longer (`factor` above 1) or shorter (below 1) without changing its pitch. Overlapping pieces are
 * lined up by their shape (WSOLA), which keeps voices clear up to about half or double speed.
 */
export function stretch(channels: Channels, rate: number, factor: number): Channels {
  if (!(factor > 0)) throw new Error('The stretch must be above zero.');
  if (Math.abs(factor - 1) < 1e-6) return channels;
  const length = channels[0]!.length;
  const frame = rate >= 32000 ? 2048 : 1024; const hop = frame / 4; const search = Math.round(frame / 8);
  const analysisHop = hop / factor;
  const outLength = Math.round(length * factor);
  const window = new Float32Array(frame);
  for (let i = 0; i < frame; i += 1) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / frame);
  const mono = new Float32Array(length);
  for (let i = 0; i < length; i += 1) { let sum = 0; for (const channel of channels) sum += channel[i]!; mono[i] = sum / channels.length; }
  const outs = channels.map(() => new Float32Array(outLength + frame));
  const weight = new Float32Array(outLength + frame);
  const probe = frame / 2; const skip = 4;
  let previous = 0;
  for (let k = 0; ; k += 1) {
    const outAt = k * hop;
    if (outAt >= outLength) break;
    const nominal = Math.round(k * analysisHop);
    let chosen = nominal;
    if (k > 0) {
      const target = previous + hop;
      let best = -Infinity;
      for (let delta = -search; delta <= search; delta += 2) {
        const at = nominal + delta;
        if (at < 0 || at + probe >= length || target + probe >= length) continue;
        let sum = 0;
        for (let i = 0; i < probe; i += skip) sum += mono[at + i]! * mono[target + i]!;
        if (sum > best) { best = sum; chosen = at; }
      }
    }
    previous = chosen;
    channels.forEach((channel, index) => {
      const out = outs[index]!;
      for (let i = 0; i < frame; i += 1) { const source = channel[chosen + i]; if (source === undefined) break; out[outAt + i]! += source * window[i]!; }
    });
    for (let i = 0; i < frame; i += 1) weight[outAt + i]! += window[i]!;
  }
  return outs.map((out) => {
    const result = new Float32Array(outLength);
    for (let i = 0; i < outLength; i += 1) result[i] = weight[i]! > 1e-3 ? out[i]! / weight[i]! : 0;
    return result;
  });
}

/** Speed: `keepPitch` makes people sound the same, otherwise the pitch moves with the speed. */
export function changeSpeed(channels: Channels, rate: number, speed: number, keepPitch: boolean): Channels {
  return keepPitch ? stretch(channels, rate, 1 / speed) : resample(channels, speed);
}

/** Moves the pitch by `semitones` (12 is one octave). With `keepLength` the sound lasts as long as before. */
export function shiftPitch(channels: Channels, rate: number, semitones: number, keepLength: boolean): Channels {
  const ratio = 2 ** (semitones / 12);
  return keepLength ? resample(stretch(channels, rate, ratio), ratio) : resample(channels, ratio);
}

export function reverse(channels: Channels): Channels {
  return channels.map((channel) => channel.slice().reverse());
}

/** The sound repeated `times` times, with an optional short crossfade where it joins itself, so a loop has no click. */
export function loop(channels: Channels, rate: number, times: number, crossfade = 0): Channels {
  const length = channels[0]!.length;
  const fade = Math.min(Math.round(crossfade * rate), Math.floor(length / 2));
  const step = length - fade;
  const total = step * (times - 1) + length;
  return channels.map((channel) => {
    const out = new Float32Array(total);
    for (let n = 0; n < times; n += 1) {
      const at = n * step;
      for (let i = 0; i < length; i += 1) {
        let value = channel[i]!;
        if (fade > 0 && n > 0 && i < fade) value *= i / fade;
        if (fade > 0 && n < times - 1 && i >= length - fade) value *= (length - 1 - i) / fade;
        out[at + i]! += value;
      }
    }
    return out;
  });
}

/** Volume in decibels (+6 is about twice as loud). With `limit` the loud peaks are rounded off softly instead of clipping. */
export function gainDb(channels: Channels, db: number, limit: boolean): Channels {
  const gain = 10 ** (db / 20); const knee = 0.8;
  return channels.map((channel) => channel.map((value) => {
    const scaled = value * gain;
    if (!limit) return Math.max(-1, Math.min(1, scaled));
    const magnitude = Math.abs(scaled);
    if (magnitude <= knee) return scaled;
    return Math.sign(scaled) * (knee + (1 - knee) * Math.tanh((magnitude - knee) / (1 - knee)));
  }));
}

export type FilterKind = 'lowShelf' | 'highShelf' | 'peaking' | 'lowPass' | 'highPass';

/** One filter (RBJ biquad). Used for bass, treble and the equalizer. */
export function filter(channels: Channels, rate: number, kind: FilterKind, frequency: number, gain = 0, q = 0.9): Channels {
  const f0 = Math.min(frequency, rate / 2 - 100);
  const A = 10 ** (gain / 40); const w = (2 * Math.PI * f0) / rate; const cos = Math.cos(w); const sin = Math.sin(w);
  const alpha = sin / (2 * q); const beta = 2 * Math.sqrt(A) * (sin / 2) * Math.sqrt((A + 1 / A) * (1 / 0.9 - 1) + 2);
  let b0: number; let b1: number; let b2: number; let a0: number; let a1: number; let a2: number;
  if (kind === 'lowShelf') {
    b0 = A * ((A + 1) - (A - 1) * cos + beta); b1 = 2 * A * ((A - 1) - (A + 1) * cos); b2 = A * ((A + 1) - (A - 1) * cos - beta);
    a0 = (A + 1) + (A - 1) * cos + beta; a1 = -2 * ((A - 1) + (A + 1) * cos); a2 = (A + 1) + (A - 1) * cos - beta;
  } else if (kind === 'highShelf') {
    b0 = A * ((A + 1) + (A - 1) * cos + beta); b1 = -2 * A * ((A - 1) + (A + 1) * cos); b2 = A * ((A + 1) + (A - 1) * cos - beta);
    a0 = (A + 1) - (A - 1) * cos + beta; a1 = 2 * ((A - 1) - (A + 1) * cos); a2 = (A + 1) - (A - 1) * cos - beta;
  } else if (kind === 'peaking') {
    b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A;
  } else if (kind === 'lowPass') {
    b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  } else {
    b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  }
  const nb0 = b0 / a0; const nb1 = b1 / a0; const nb2 = b2 / a0; const na1 = a1 / a0; const na2 = a2 / a0;
  return channels.map((channel) => {
    const out = new Float32Array(channel.length);
    let x1 = 0; let x2 = 0; let y1 = 0; let y2 = 0;
    for (let i = 0; i < channel.length; i += 1) {
      const x = channel[i]!;
      const y = nb0 * x + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
      out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
    }
    return out;
  });
}

/** Stronger low sound. `amount` is 0 to 100; the boost reaches up to 15 dB around 100 Hz. */
export function boostBass(channels: Channels, rate: number, amount: number, frequency = 120): Channels {
  const db = (amount / 100) * 15;
  if (db === 0) return channels;
  return keepInRange(filter(channels, rate, 'lowShelf', frequency, db, 0.8));
}

export const EQ_BANDS = [
  { frequency: 60, label: '60 Hz', kind: 'lowShelf' as const },
  { frequency: 230, label: '230 Hz', kind: 'peaking' as const },
  { frequency: 910, label: '910 Hz', kind: 'peaking' as const },
  { frequency: 3600, label: '3.6 kHz', kind: 'peaking' as const },
  { frequency: 12000, label: '12 kHz', kind: 'highShelf' as const },
];

/** Five-band equalizer; each gain is in decibels, -12 to +12. */
export function equalize(channels: Channels, rate: number, gains: number[]): Channels {
  let result = channels;
  EQ_BANDS.forEach((band, index) => {
    const gain = gains[index] ?? 0;
    if (gain !== 0) result = filter(result, rate, band.kind, band.frequency, gain, 1);
  });
  return result === channels ? channels : keepInRange(result);
}

/** Repeats of the sound that fade away. `delay` in seconds, `feedback` 0 to 0.9, `mix` 0 to 1 is how loud the echoes are. */
export function echo(channels: Channels, rate: number, delay: number, feedback: number, mix: number): Channels {
  const step = Math.max(1, Math.round(delay * rate));
  const repeats = feedback > 0.01 ? Math.min(40, Math.ceil(Math.log(0.01) / Math.log(feedback))) : 1;
  const tail = Math.min(step * repeats, Math.round(12 * rate));
  const length = channels[0]!.length + tail;
  return keepInRange(channels.map((channel) => {
    const out = new Float32Array(length); const wet = new Float32Array(length);
    for (let i = 0; i < length; i += 1) {
      const input = i - step >= 0 && i - step < channel.length ? channel[i - step]! : 0;
      wet[i] = input + (i - step >= 0 ? wet[i - step]! * feedback : 0);
      out[i] = (i < channel.length ? channel[i]! : 0) + wet[i]! * mix;
    }
    return out;
  }));
}

/** Room sound (a Freeverb-style reverb). `size` 0 to 1 is the room, `damping` 0 to 1 softens the highs, `mix` 0 to 1 is how much room you hear. */
export function reverb(channels: Channels, rate: number, size: number, damping: number, mix: number): Channels {
  const scale = rate / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617]; const alls = [556, 441, 341, 225];
  const feedback = 0.7 + size * 0.28; const damp = damping * 0.4;
  const tail = Math.round((0.5 + size * 3.5) * rate);
  const length = channels[0]!.length + tail;
  const dry = channels.length === 1 ? [channels[0]!, channels[0]!] : channels;
  const wetChannels = dry.slice(0, 2).map((channel, side) => {
    const spread = side === 0 ? 0 : 23;
    const input = new Float32Array(length); input.set(channel);
    const out = new Float32Array(length);
    for (const base of combs) {
      const size2 = Math.max(1, Math.round((base + spread) * scale)); const buffer = new Float32Array(size2); let at = 0; let store = 0;
      for (let i = 0; i < length; i += 1) {
        const value = buffer[at]!;
        store = value * (1 - damp) + store * damp;
        buffer[at] = input[i]! * 0.015 + store * feedback;
        at = (at + 1) % size2; out[i]! += value;
      }
    }
    for (const base of alls) {
      const size2 = Math.max(1, Math.round((base + spread) * scale)); const buffer = new Float32Array(size2); let at = 0;
      for (let i = 0; i < length; i += 1) {
        const buffered = buffer[at]!; const value = out[i]!;
        buffer[at] = value + buffered * 0.5; out[i] = buffered - value; at = (at + 1) % size2;
      }
    }
    return out;
  });
  const result = dry.slice(0, 2).map((channel, index) => {
    const out = new Float32Array(length);
    for (let i = 0; i < length; i += 1) out[i] = (i < channel.length ? channel[i]! : 0) * (1 - mix * 0.5) + wetChannels[index]![i]! * mix * 1.6;
    return out;
  });
  return keepInRange(result);
}

/** Brings the average loudness to about -16 dB so a quiet recording is easy to hear, without clipping. */
export function matchLoudness(channels: Channels, targetDb = -16): Channels {
  let sum = 0; let count = 0;
  for (const channel of channels) for (let i = 0; i < channel.length; i += 1) { sum += channel[i]! * channel[i]!; count += 1; }
  const rms = Math.sqrt(sum / Math.max(1, count));
  if (rms < 1e-5) return channels;
  const db = targetDb - 20 * Math.log10(rms);
  return gainDb(channels, Math.max(-20, Math.min(30, db)), true);
}

/* ---------- Generators ---------- */

export type NoiseKind = 'white' | 'pink' | 'brown';

/** A steady background sound. A short fade at both ends so it starts and stops without a click. */
export function noise(kind: NoiseKind, seconds: number, rate: number, seed = 1): Channels {
  const length = Math.round(seconds * rate);
  let state = seed >>> 0 || 1;
  const random = () => { state ^= state << 13; state >>>= 0; state ^= state >>> 17; state ^= state << 5; state >>>= 0; return (state / 4294967296) * 2 - 1; };
  const makeChannel = (): Float32Array => {
    const out = new Float32Array(length);
    let b0 = 0; let b1 = 0; let b2 = 0; let b3 = 0; let b4 = 0; let b5 = 0; let b6 = 0; let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = random();
      if (kind === 'white') out[i] = white * 0.5;
      else if (kind === 'pink') {
        b0 = 0.99886 * b0 + white * 0.0555179; b1 = 0.99332 * b1 + white * 0.0750759; b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856; b4 = 0.55 * b4 + white * 0.5329522; b5 = -0.7616 * b5 - white * 0.016898;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11; b6 = white * 0.115926;
      } else { last = (last + 0.02 * white) / 1.02; out[i] = last * 3.2; }
    }
    return out;
  };
  const fade = Math.min(Math.round(0.05 * rate), Math.floor(length / 4));
  return [makeChannel(), makeChannel()].map((channel) => {
    for (let i = 0; i < fade; i += 1) { const f = i / fade; channel[i]! *= f; channel[length - 1 - i]! *= f; }
    return channel;
  });
}

/** Two slightly different tones, one in each ear. The difference (`beat` Hz) is what the brain follows. Needs headphones. */
export function binaural(carrier: number, beat: number, seconds: number, rate: number, level = 0.4): Channels {
  const length = Math.round(seconds * rate);
  const left = new Float32Array(length); const right = new Float32Array(length);
  const fade = Math.min(Math.round(3 * rate), Math.floor(length / 4));
  for (let i = 0; i < length; i += 1) {
    const edge = fade > 0 ? Math.min(1, i / fade, (length - 1 - i) / fade) : 1;
    left[i] = Math.sin((2 * Math.PI * (carrier - beat / 2) * i) / rate) * level * edge;
    right[i] = Math.sin((2 * Math.PI * (carrier + beat / 2) * i) / rate) * level * edge;
  }
  return [left, right];
}

/** A metronome: `bars` bars of `beats` clicks at `bpm`; the first click of each bar is higher when `accent` is on. */
export function metronome(bpm: number, beats: number, bars: number, accent: boolean, rate: number): Channels {
  const beatLength = Math.round((60 / bpm) * rate);
  const length = beatLength * beats * bars;
  const out = new Float32Array(length);
  const click = Math.round(0.04 * rate);
  for (let n = 0; n < beats * bars; n += 1) {
    const high = accent && n % beats === 0; const frequency = high ? 1600 : 1000; const at = n * beatLength;
    for (let i = 0; i < click && at + i < length; i += 1) out[at + i] = Math.sin((2 * Math.PI * frequency * i) / rate) * Math.exp((-6 * i) / click) * (high ? 0.9 : 0.7);
  }
  return [out, out.slice()];
}

/** Adds `music` under `voice` at the given volume (0 to 1), repeated to cover the voice and faded out at the end. */
export function mixUnder(voice: Channels, music: Channels, level: number, rate: number): Channels {
  const length = voice[0]!.length;
  const tail = Math.min(length, Math.round(2 * rate));
  const out = clone(voice);
  out.forEach((channel, index) => {
    const bed = music[Math.min(index, music.length - 1)]!;
    if (bed.length === 0) return;
    for (let i = 0; i < length; i += 1) {
      const fade = i >= length - tail ? (length - 1 - i) / tail : 1;
      channel[i]! += bed[i % bed.length]! * level * fade;
    }
  });
  return keepInRange(out);
}
