import type { Channels } from './audio';
import { toMono } from './audio';
import { changeRate } from './audioFx';
import { encodeFlac } from './flac';
import { canEncodeAac, encodeAac } from '../globe/audio';
import { writeM4a } from '../globe/mp4';

/** The file types the audio cutter can save, with what each is good for. */
export type AudioFormat = 'wav' | 'mp3' | 'm4a' | 'opus' | 'flac' | 'm4r';
export type AudioQuality = 'full' | 'small';

export interface FormatInfo { id: AudioFormat; label: string; extension: string; mime: string; about: string }

export const FORMATS: FormatInfo[] = [
  { id: 'wav', label: 'WAV', extension: 'wav', mime: 'audio/wav', about: 'Plays everywhere and is the biggest.' },
  { id: 'mp3', label: 'MP3', extension: 'mp3', mime: 'audio/mpeg', about: 'The file type everything plays: phones, cars, TVs, WhatsApp and old players.' },
  { id: 'm4a', label: 'M4A (AAC)', extension: 'm4a', mime: 'audio/mp4', about: 'Small, and plays on iPhone, Android, WhatsApp and computers. The best everyday choice.' },
  { id: 'opus', label: 'Opus (OGG)', extension: 'ogg', mime: 'audio/ogg', about: 'The smallest for the sound, made for voice. Plays on Android, Chrome, Firefox and VLC, but not in older iPhone apps.' },
  { id: 'flac', label: 'FLAC', extension: 'flac', mime: 'audio/flac', about: 'Exactly the same sound as WAV in about half the size. For music you want to keep perfect.' },
  { id: 'm4r', label: 'iPhone ringtone (M4R)', extension: 'm4r', mime: 'audio/mp4', about: 'An iPhone ringtone, up to 40 seconds.' },
];

export const RINGTONE_SECONDS = 40;

/** Bits a second for the sound formats that squeeze the sound. */
const BITRATE: Record<'mp3' | 'm4a' | 'opus', Record<AudioQuality, number>> = { mp3: { full: 192000, small: 64000 }, m4a: { full: 192000, small: 64000 }, opus: { full: 128000, small: 32000 } };
/** The smaller-file AAC bitrate this browser really makes, found by supportedFormats, so the size shown matches the saved file. */
let aacSmall = BITRATE.m4a.small;

/** About how many bytes the file will be, so the person sees the size of each type before saving. */
export function estimateBytes(format: AudioFormat, quality: AudioQuality, seconds: number): number {
  const wavRate = quality === 'small' ? 22050 : 44100;
  const wavChannels = quality === 'small' ? 1 : 2;
  const wav = 44 + Math.round(seconds * wavRate) * wavChannels * 2;
  if (format === 'wav') return wav;
  if (format === 'flac') return Math.round(wav * 0.6);
  const kind = format === 'opus' ? 'opus' : format === 'mp3' ? 'mp3' : 'm4a';
  const bitrate = kind === 'm4a' && quality === 'small' ? aacSmall : BITRATE[kind][quality];
  return Math.round((bitrate / 8) * seconds * 1.02) + 2000;
}

/** The types this browser can make. WAV and FLAC always work; the others need the browser's own encoder. */
export async function supportedFormats(): Promise<AudioFormat[]> {
  const found: AudioFormat[] = ['wav', 'mp3', 'flac'];
  const w = window as unknown as { AudioEncoder?: typeof AudioEncoder; AudioData?: unknown };
  if (await canEncodeAac()) { found.push('m4a', 'm4r'); aacSmall = await aacBitrate(BITRATE.m4a.small); }
  if (w.AudioEncoder && w.AudioData) {
    try { if ((await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 64000 })).supported) found.push('opus'); } catch { /* not supported */ }
  }
  const order: AudioFormat[] = ['wav', 'mp3', 'm4a', 'opus', 'flac', 'm4r'];
  return order.filter((id) => found.includes(id));
}

/** Stereo sound at 48 kHz, which is what the AAC and Opus encoders take. */
async function to48k(channels: Channels, rate: number): Promise<Float32Array[]> {
  const frames = channels[0]!.length;
  const target = Math.max(1, Math.ceil((frames * 48000) / rate));
  const offline = new OfflineAudioContext(2, target, 48000);
  const buffer = offline.createBuffer(channels.length, frames, rate);
  channels.forEach((channel, index) => buffer.copyToChannel(channel as Float32Array<ArrayBuffer>, index));
  const source = offline.createBufferSource();
  source.buffer = buffer; source.connect(offline.destination); source.start(0);
  const done = await offline.startRendering();
  return [done.getChannelData(0), done.getChannelData(1)];
}

// ---- Opus inside an OGG file ----
const OGG_CRC = (() => { const table = new Uint32Array(256); for (let i = 0; i < 256; i += 1) { let r = i << 24; for (let b = 0; b < 8; b += 1) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; table[i] = r >>> 0; } return table; })();

function oggPage(packets: Uint8Array[], flags: number, granule: number, serial: number, sequence: number): Uint8Array {
  const lacing: number[] = [];
  for (const packet of packets) { let left = packet.length; while (left >= 255) { lacing.push(255); left -= 255; } lacing.push(left); }
  const body = packets.reduce((sum, packet) => sum + packet.length, 0);
  const out = new Uint8Array(27 + lacing.length + body);
  const view = new DataView(out.buffer);
  out.set([0x4f, 0x67, 0x67, 0x53, 0, flags]);
  view.setUint32(6, granule % 4294967296, true); view.setUint32(10, Math.floor(granule / 4294967296), true);
  view.setUint32(14, serial, true); view.setUint32(18, sequence, true);
  out[26] = lacing.length; out.set(lacing, 27);
  let at = 27 + lacing.length;
  for (const packet of packets) { out.set(packet, at); at += packet.length; }
  let crc = 0;
  for (const byte of out) crc = ((crc << 8) ^ OGG_CRC[((crc >>> 24) ^ byte) & 255]!) >>> 0;
  view.setUint32(22, crc, true);
  return out;
}

const text = (value: string) => new TextEncoder().encode(value);

async function encodeOpusOgg(channels: Channels, rate: number, bitrate: number): Promise<Uint8Array> {
  const sound = await to48k(channels, rate);
  const total = sound[0]!.length;
  const packets: { data: Uint8Array; samples: number }[] = [];
  let preSkip = 312;
  let failure: Error | null = null;
  const encoder = new AudioEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
      packets.push({ data, samples: chunk.duration ? Math.round((chunk.duration * 48000) / 1_000_000) : 960 });
      const config = meta?.decoderConfig?.description;
      if (config && packets.length === 1) { const view = ArrayBuffer.isView(config) ? new Uint8Array(config.buffer, config.byteOffset, config.byteLength) : new Uint8Array(config as ArrayBuffer); if (view.length >= 12 && view[0] === 0x4f) preSkip = view[10]! | (view[11]! << 8); }
    },
    error: (error) => { failure = error instanceof Error ? error : new Error('Audio encoding failed.'); },
  });
  encoder.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate });
  try {
    const block = 4800;
    for (let at = 0; at < total; at += block) {
      if (failure) throw failure;
      const length = Math.min(block, total - at);
      const planar = new Float32Array(length * 2);
      planar.set(sound[0]!.subarray(at, at + length), 0); planar.set(sound[1]!.subarray(at, at + length), length);
      const data = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: length, numberOfChannels: 2, timestamp: Math.round((at / 48000) * 1_000_000), data: planar });
      encoder.encode(data); data.close();
      if (encoder.encodeQueueSize > 20) await new Promise<void>((resolve) => setTimeout(resolve, 5));
    }
    await encoder.flush();
    if (failure) throw failure;
  } finally { try { encoder.close(); } catch { /* already closed */ } }
  if (packets.length === 0) throw new Error('Audio encoding failed.');

  const serial = Math.floor(Math.random() * 0xffffffff);
  const head = new Uint8Array(19);
  head.set(text('OpusHead')); head[8] = 1; head[9] = 2; head[10] = preSkip & 255; head[11] = preSkip >> 8;
  new DataView(head.buffer).setUint32(12, 48000, true);
  const vendor = text('mydailyutils.in');
  const tags = new Uint8Array(8 + 4 + vendor.length + 4);
  tags.set(text('OpusTags')); new DataView(tags.buffer).setUint32(8, vendor.length, true); tags.set(vendor, 12);
  const pages: Uint8Array[] = [oggPage([head], 0x02, 0, serial, 0), oggPage([tags], 0, 0, serial, 1)];
  const finalGranule = preSkip + total;
  let sequence = 2; let samples = preSkip; let group: Uint8Array[] = []; let groupSamples = 0;
  packets.forEach((packet, index) => {
    group.push(packet.data); samples += packet.samples; groupSamples += packet.samples;
    const last = index === packets.length - 1;
    if (last || group.length >= 40 || group.reduce((sum, item) => sum + item.length, 0) > 12000) {
      pages.push(oggPage(group, last ? 0x04 : 0, last ? finalGranule : samples, serial, sequence)); sequence += 1; group = []; groupSamples = 0;
    }
  });
  void groupSamples;
  const out = new Uint8Array(pages.reduce((sum, page) => sum + page.length, 0));
  let at = 0;
  for (const page of pages) { out.set(page, at); at += page.length; }
  return out;
}

/** Common AAC bitrates. Some browsers (Chrome on Windows) only make 96 to 192 kbps, so a smaller wish uses the nearest one they accept. */
const AAC_BITRATES = [64000, 96000, 128000, 160000, 192000];

async function aacBitrate(wanted: number): Promise<number> {
  const supported = async (bitrate: number) => {
    try { return !!(await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate })).supported; } catch { return false; }
  };
  if (await supported(wanted)) return wanted;
  const others = AAC_BITRATES.filter((bitrate) => bitrate !== wanted).sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted) || a - b);
  for (const bitrate of others) if (await supported(bitrate)) return bitrate;
  return wanted;
}

async function encodeM4aFile(channels: Channels, rate: number, bitrate: number): Promise<Uint8Array> {
  const usable = await aacBitrate(bitrate);
  const track = await encodeAac(await to48k(channels, rate), usable);
  return writeM4a(track, usable);
}

/** The MP3 maker, loaded only when someone chooses MP3, so it adds nothing to pages that never save one. */
interface Mp3Encoder { encodeBuffer(left: Int16Array, right?: Int16Array): Int8Array | Uint8Array; flush(): Int8Array | Uint8Array }
interface Mp3Library { Mp3Encoder: new (channels: number, sampleRate: number, kbps: number) => Mp3Encoder }

/** MP3 sample rates the encoder accepts; other rates are converted to the nearest one above. */
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

const toInt16 = (channel: Float32Array): Int16Array => {
  const out = new Int16Array(channel.length);
  for (let i = 0; i < channel.length; i += 1) { const value = Math.max(-1, Math.min(1, channel[i]!)); out[i] = value < 0 ? value * 32768 : value * 32767; }
  return out;
};

export async function encodeMp3(channels: Channels, rate: number, kbps: number): Promise<Uint8Array> {
  // @ts-ignore The package is added with `pnpm add @breezystack/lamejs`; it has no types we rely on.
  const library = (await import('@breezystack/lamejs')) as unknown as Mp3Library & { default?: Mp3Library };
  const Encoder = (library.Mp3Encoder ?? library.default?.Mp3Encoder) as Mp3Library['Mp3Encoder'];
  const wanted = MP3_RATES.find((candidate) => candidate >= rate) ?? 48000;
  let sound = channels;
  if (wanted !== rate) sound = changeRate(channels, rate, wanted);
  const stereo = sound.length > 1;
  const encoder = new Encoder(stereo ? 2 : 1, wanted, kbps);
  const left = toInt16(sound[0]!); const right = stereo ? toInt16(sound[1]!) : undefined;
  const block = 1152 * 8; const parts: Uint8Array[] = []; let size = 0;
  for (let at = 0; at < left.length; at += block) {
    const chunk = stereo ? encoder.encodeBuffer(left.subarray(at, at + block), right!.subarray(at, at + block)) : encoder.encodeBuffer(left.subarray(at, at + block));
    if (chunk.length) { const copy = new Uint8Array(chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.length)); parts.push(copy); size += copy.length; }
    if ((at / block) % 40 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  const end = encoder.flush();
  if (end.length) { parts.push(new Uint8Array(end.buffer.slice(end.byteOffset, end.byteOffset + end.length))); size += end.length; }
  const out = new Uint8Array(size); let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
}

/** Makes the file in the chosen type. `channels` is the sound at `rate`; the quality picks the size, or `kbps` sets it exactly. */
export async function encodeAudio(format: AudioFormat, quality: AudioQuality, channels: Channels, rate: number, kbps?: number): Promise<Uint8Array> {
  const mono = quality === 'small' && (format === 'm4a' || format === 'm4r' || format === 'opus' || format === 'mp3');
  const sound = mono ? [toMono(channels)[0]!] : channels;
  if (format === 'flac') return encodeFlac(sound, rate);
  if (format === 'mp3') return encodeMp3(sound, rate, kbps ?? BITRATE.mp3[quality] / 1000);
  if (format === 'opus') return encodeOpusOgg(sound, rate, kbps ? kbps * 1000 : BITRATE.opus[quality]);
  if (format === 'm4a' || format === 'm4r') return encodeM4aFile(sound, rate, kbps ? kbps * 1000 : BITRATE.m4a[quality]);
  throw new Error('Use encodeWav for WAV.');
}
