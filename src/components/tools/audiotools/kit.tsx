import React, { useEffect, useState } from 'react';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle, card, heading } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { StarterChoices, starterSummary, type Starter } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { encodeWav, formatTime, toMono, type Channels } from '../../../lib/more/audio';
import { FORMATS, encodeAudio, supportedFormats, type AudioFormat } from '../../../lib/more/audioFormats';
import { encodeFlac } from '../../../lib/more/flac';

export const RATE = 44100;
export const MAX_SECONDS = 30 * 60;
export const smallButton = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40';

type AudioContextClass = typeof AudioContext;
export const contextClass = (): AudioContextClass | undefined => (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext);

/** Reads an audio or video file into stereo sound at 44.1 kHz. Throws a plain sentence when it cannot. */
export async function readSound(file: File, maxSeconds = MAX_SECONDS): Promise<{ channels: Channels; seconds: number }> {
  const Context = contextClass();
  if (!Context) throw new Error('This browser cannot read audio.');
  const context = new Context({ sampleRate: RATE });
  try {
    const buffer = await context.decodeAudioData(await file.arrayBuffer());
    if (buffer.duration > maxSeconds) throw new Error(`This is ${formatTime(buffer.duration)} long. The limit here is ${Math.round(maxSeconds / 60)} minutes.`);
    const list = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index).slice());
    return { channels: list.length === 1 ? [list[0]!, list[0]!.slice()] : [list[0]!, list[1]!], seconds: buffer.duration };
  } finally { void context.close(); }
}

/** What the person chose for the saved file. */
export interface Output { format: AudioFormat; kbps: number; mono: boolean }

export const KBPS: Record<'mp3' | 'm4a' | 'opus', number[]> = { mp3: [64, 96, 128, 192, 256, 320], m4a: [64, 96, 128, 192, 256], opus: [24, 32, 64, 96, 128] };
export const kbpsFor = (format: AudioFormat): number[] => (format === 'mp3' ? KBPS.mp3 : format === 'm4a' ? KBPS.m4a : format === 'opus' ? KBPS.opus : []);
export const isLossy = (format: AudioFormat): format is 'mp3' | 'm4a' | 'opus' => format === 'mp3' || format === 'm4a' || format === 'opus';

export function estimateOutput(output: Output, seconds: number): number {
  const channels = output.mono ? 1 : 2;
  const wav = 44 + Math.round(seconds * RATE) * channels * 2;
  if (output.format === 'wav') return wav;
  if (output.format === 'flac') return Math.round(wav * 0.6);
  return Math.round(((output.kbps * 1000) / 8) * seconds * 1.02) + 2000;
}

/** Makes the file for the chosen type. The sound is at `rate` samples a second. */
export async function makeOutput(sound: Channels, rate: number, output: Output): Promise<{ bytes: Uint8Array; mime: string; extension: string; label: string }> {
  const info = FORMATS.find((item) => item.id === output.format) ?? FORMATS[0]!;
  const prepared = output.mono ? [toMono(sound)[0]!] : sound;
  let bytes: Uint8Array;
  if (output.format === 'wav') bytes = encodeWav(prepared, rate);
  else if (output.format === 'flac') bytes = encodeFlac(prepared, rate);
  else bytes = await encodeAudio(output.format, 'full', prepared, rate, output.kbps);
  return { bytes, mime: info.mime, extension: info.extension, label: info.label };
}

export function useFormats(allowed: AudioFormat[]): AudioFormat[] {
  const [found, setFound] = useState<AudioFormat[]>(allowed.filter((id) => id === 'wav' || id === 'mp3' || id === 'flac'));
  useEffect(() => { let alive = true; void supportedFormats().then((list) => { if (alive) setFound(list.filter((id) => allowed.includes(id))); }); return () => { alive = false; }; }, [allowed.join(',')]);
  return found;
}

interface PickerProps {
  formats: AudioFormat[];
  value: Output;
  onChange: (value: Output) => void;
  seconds: number;
  /** Hide the bitrate choice (the tool sets it itself). */
  fixedKbps?: boolean;
  title?: string;
  /** Hide the format choice (the tool saves one type only). */
  lockFormat?: boolean;
  /** No card and heading, for use inside a numbered section. */
  bare?: boolean;
}

/** File type, quality and size, the same in every audio tool. */
export const OutputPicker: React.FC<PickerProps> = ({ formats, value, onChange, seconds, fixedKbps, title = 'File type and size', lockFormat, bare = false }) => {
  const available = useFormats(formats);
  const info = FORMATS.find((item) => item.id === value.format) ?? FORMATS[0]!;
  const choices = kbpsFor(value.format);
  const set = (patch: Partial<Output>) => onChange({ ...value, ...patch });
  return (
    <div className={bare ? 'space-y-3' : `${card} space-y-3`}>
      {!bare && <h2 className={heading}>{title}</h2>}
      {!lockFormat && available.length > 1 && (
        <ChoiceButtons label="File type" value={value.format} onChange={(id) => { const format = id as AudioFormat; set({ format, kbps: kbpsFor(format).length ? (kbpsFor(format).includes(value.kbps) ? value.kbps : kbpsFor(format)[2]!) : value.kbps }); }}
          options={available.map((id) => ({ value: id, label: FORMATS.find((item) => item.id === id)?.label ?? id }))} />
      )}
      <p className="text-xs text-slate-600">{info.about}</p>
      {!fixedKbps && choices.length > 0 && (
        <ChoiceButtons label="Quality (kilobits a second)" value={String(value.kbps)} onChange={(kbps) => set({ kbps: Number(kbps) })} options={choices.map((kbps) => ({ value: String(kbps), label: String(kbps) }))} />
      )}
      {!fixedKbps && choices.length > 0 && <p className="text-xs text-slate-600">Voice sounds fine from 64. Music sounds good from 128, and 192 or more is for careful listening.</p>}
      <Toggle label="Mono (one channel)" checked={value.mono} onChange={(mono) => set({ mono })} hint="About half the size. Good for speech and voice notes; music loses its stereo width." />
      <p className="text-xs text-slate-600">The file will be about <span className="font-bold text-slate-900">{formatFileSize(estimateOutput(value, seconds))}</span>.</p>
    </div>
  );
};

export const defaultOutput = (format: AudioFormat = 'mp3'): Output => ({ format, kbps: 128, mono: false });

/** A short made-up tune (12 seconds of chords, a melody and a soft beat), so people can try a tool without a file of their own. */
export function sampleTune(rate = RATE): Channels {
  const seconds = 12;
  const length = seconds * rate;
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const chords = [[220, 277.18, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [196, 246.94, 329.63]];
  const tune = [659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 0, 587.33, 587.33, 587.33, 0, 659.25, 783.99, 783.99, 0, 659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 659.25];
  const beat = seconds / tune.length;
  for (let i = 0; i < length; i += 1) {
    const t = i / rate;
    const chord = chords[Math.floor(t / 3) % chords.length]!;
    let pad = 0;
    for (const f of chord) pad += Math.sin(2 * Math.PI * f * t);
    const step = Math.floor(t / beat);
    const note = tune[step] ?? 0;
    const into = t - step * beat;
    const env = note ? Math.exp(-into * 4) * Math.min(1, into * 200) : 0;
    const lead = note ? (Math.sin(2 * Math.PI * note * t) + 0.3 * Math.sin(4 * Math.PI * note * t)) * env : 0;
    const k = t % 0.75;
    const kick = k < 0.12 ? Math.sin(2 * Math.PI * 60 * k) * Math.exp(-k * 30) : 0;
    const fade = Math.min(1, t * 4, (seconds - t) * 2);
    left[i] = (pad * 0.07 + lead * 0.3 + kick * 0.5) * fade;
    right[i] = (pad * 0.07 + lead * 0.22 + kick * 0.5) * fade;
  }
  return [left, right];
}

/** A short WAV of the first seconds of the result, so the person can listen before the full file is made. */
export function previewBlob(sound: Channels, rate: number, seconds = 15): Blob {
  const length = Math.min(sound[0]!.length, Math.round(seconds * rate));
  return bytesToBlob(encodeWav(sound.map((channel) => channel.subarray(0, length)), rate), 'audio/wav');
}

interface OutputStarter extends Starter { output: Output }

/** Ready file settings for the audio tools' Quick start, worked out from the file types the tool can save. */
export function outputStarters(formats: AudioFormat[], base: AudioFormat, lockFormat = false): OutputStarter[] {
  const text = (id: string): Starter => STARTERS.audioOutput.find((item) => item.id === id) ?? { id, label: id, hint: '' };
  const list: OutputStarter[] = [];
  if (isLossy(base)) {
    list.push({ ...text('everyday'), output: { format: base, kbps: 128, mono: false } });
    list.push({ ...text('voice'), output: { format: base, kbps: 64, mono: true } });
    list.push({ ...text('best'), output: { format: base, kbps: Math.max(...kbpsFor(base)), mono: false } });
  } else list.push({ ...text('full'), output: { format: base, kbps: 128, mono: false } });
  if (!lockFormat && base !== 'wav' && formats.includes('wav')) list.push({ ...text('edit'), output: { format: 'wav', kbps: 128, mono: false } });
  return list;
}

const sameOutput = (a: Output, b: Output): boolean => a.format === b.format && a.mono === b.mono && (!isLossy(a.format) || a.kbps === b.kbps);

/** Step 1 of the audio file tools and makers (Quick start): ready file settings that fill in the File type and size step. */
export const OutputQuickStart: React.FC<{ step: number; formats: AudioFormat[]; base: AudioFormat; lockFormat?: boolean; value: Output; onChange: (output: Output) => void; rememberAs: string }> = ({ step, formats, base, lockFormat, value, onChange, rememberAs }) => {
  const starters = outputStarters(formats, base, lockFormat);
  const active = starters.find((item) => sameOutput(item.output, value))?.id ?? '';
  return (
    <MakerSection step={step} title="Quick start" summary={starterSummary(starters, active)} openAlways openOnDesktop rememberAs={rememberAs}>
      <StarterChoices starters={starters} active={active} onPick={(id) => { const found = starters.find((item) => item.id === id); if (found) onChange({ ...found.output }); }} />
    </MakerSection>
  );
};
