import type { Music } from '../globe/audio';

export type SampleId = 'upbeat' | 'bright' | 'calm' | 'lofi' | 'techno' | 'cinema';
export const SAMPLE_IDS: SampleId[] = ['upbeat', 'bright', 'calm', 'lofi', 'techno', 'cinema'];

const RATE = 44100;
const NOTE = (semi: number) => 440 * Math.pow(2, semi / 12);

interface Style { bpm: number; chords: number[][]; bass: boolean; wave: 'sine' | 'tri' | 'square' | 'saw'; beat: 'four' | 'soft' | 'off'; }
const STYLES: Record<SampleId, Style> = {
  upbeat: { bpm: 112, chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], bass: true, wave: 'tri', beat: 'four' },
  calm: { bpm: 72, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], bass: false, wave: 'sine', beat: 'soft' },
  bright: { bpm: 128, chords: [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 17]], bass: false, wave: 'tri', beat: 'four' },
  lofi: { bpm: 84, chords: [[0, 3, 7, 10], [5, 8, 12, 15], [3, 7, 10, 14], [7, 10, 14, 17]], bass: true, wave: 'sine', beat: 'soft' },
  cinema: { bpm: 60, chords: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-5, -2, 2]], bass: true, wave: 'saw', beat: 'soft' },
  techno: { bpm: 124, chords: [[0, 7, 12], [0, 7, 12], [-2, 5, 10], [-4, 3, 8]], bass: true, wave: 'square', beat: 'four' },
};

const osc = (wave: Style['wave'], phase: number) => {
  const p = phase - Math.floor(phase);
  if (wave === 'sine') return Math.sin(p * 2 * Math.PI);
  if (wave === 'tri') return 4 * Math.abs(p - 0.5) - 1;
  if (wave === 'saw') return (2 * p - 1) * 0.5;
  return p < 0.5 ? 0.6 : -0.6;
};

/** A short royalty-free loop made from plain tones, drawn on the device. The video repeats it to fit. */
export function makeSample(id: SampleId, name: string): Music {
  const style = STYLES[id];
  const beat = 60 / style.bpm;
  const bars = 8, seconds = bars * 4 * beat;
  const frames = Math.floor(seconds * RATE);
  const buffer = new AudioBuffer({ length: frames, sampleRate: RATE, numberOfChannels: 2 });
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  for (let i = 0; i < frames; i++) {
    const t = i / RATE, b = t / beat, bar = Math.floor(b / 4) % style.chords.length, inBeat = b - Math.floor(b);
    const chord = style.chords[bar]!;
    let s = 0;
    const padEnv = style.beat === 'soft' ? 0.5 + 0.5 * Math.sin((b / 4) * Math.PI) : 1;
    for (const semi of chord) s += osc(style.wave, t * NOTE(semi - 12)) * 0.08 * padEnv;
    const step = Math.floor(b * 2) % 8;
    if (style.beat !== 'soft') { const arp = chord[step % chord.length]!; const e = Math.exp(-((b * 2) % 1) * 4); s += osc('tri', t * NOTE(arp)) * 0.12 * e; }
    else { const e = Math.exp(-inBeat * 2.5); s += osc('sine', t * NOTE(chord[Math.floor(b) % chord.length]! + 12)) * 0.1 * e; }
    if (style.bass) s += osc('sine', t * NOTE(chord[0]! - 24)) * 0.22 * (0.6 + 0.4 * Math.exp(-inBeat * 5));
    if (style.beat === 'four') { const k = Math.exp(-inBeat * 14); s += Math.sin(2 * Math.PI * (50 + 90 * k) * inBeat * beat) * 0.35 * k; const hat = ((b * 2) % 1) < 0.04 ? (Math.random() - 0.5) * 0.12 : 0; s += hat; }
    s = Math.max(-0.95, Math.min(0.95, s));
    left[i] = s; right[i] = s;
  }
  return { buffer, name };
}
