import type { Channels } from './audio';
import { toMono } from './audio';
import { encodeFlac } from './flac';
import { canEncodeAac, encodeAac } from '../globe/audio';
import { writeM4a } from '../globe/mp4';

/** The file types the audio cutter can save, with what each is good for. */
export type AudioFormat = 'wav' | 'm4a' | 'opus' | 'flac' | 'm4r';
export type AudioQuality = 'full' | 'small';

export interface FormatInfo { id: AudioFormat; label: string; extension: string; mime: string; about: string }

export const FORMATS: FormatInfo[] = [
  { id: 'wav', label: 'WAV', extension: 'wav', mime: 'audio/wav', about: 'Plays everywhere and is the biggest.' },
  { id: 'm4a', label: 'M4A (AAC)', extension: 'm4a', mime: 'audio/mp4', about: 'Small, and plays on iPhone, Android, WhatsApp and computers. The best everyday choice.' },
  { id: 'opus', label: 'Opus (OGG)', extension: 'ogg', mime: 'audio/ogg', about: 'The smallest for the sound, made for voice. Plays on Android, Chrome, Firefox and VLC, but not in older iPhone apps.' },
  { id: 'flac', label: 'FLAC', extension: 'flac', mime: 'audio/flac', about: 'Exactly the same sound as WAV in about half the size. For music you want to keep perfect.' },
  { id: 'm4r', label: 'iPhone ringtone (M4R)', extension: 'm4r', mime: 'audio/mp4', about: 'An iPhone ringtone, up to 40 seconds.' },
];

export const RINGTONE_SECONDS = 40;

/** Bits a second for the sound formats that squeeze the sound. */
const BITRATE: Record<'m4a' | 'opus', Record<AudioQuality, number>> = { m4a: { full: 192000, small: 64000 }, opus: { full: 128000, small: 32000 } };

/** About how many bytes the file will be, so the person sees the size of each type before saving. */
export function estimateBytes(format: AudioFormat, quality: AudioQuality, seconds: number): number {
  const wavRate = quality === 'small' ? 22050 : 44100;
  const wavChannels = quality === 'small' ? 1 : 2;
  const wav = 44 + Math.round(seconds * wavRate) * wavChannels * 2;
  if (format === 'wav') return wav;
  if (format === 'flac') return Math.round(wav * 0.6);
  const kind = format === 'opus' ? 'opus' : 'm4a';
  return Math.round((BITRATE[kind][quality] / 8) * seconds * 1.02) + 2000;
}

/** The types this browser can make. WAV and FLAC always work; the others need the browser's own encoder. */
export async function supportedFormats(): Promise<AudioFormat[]> {
  const found: AudioFormat[] = ['wav', 'flac'];
  const w = window as unknown as { AudioEncoder?: typeof AudioEncoder; AudioData?: unknown };
  if (await canEncodeAac()) found.push('m4a', 'm4r');
  if (w.AudioEncoder && w.AudioData) {
    try { if ((await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 64000 })).supported) found.push('opus'); } catch { /* not supported */ }
  }
  const order: AudioFormat[] = ['wav', 'm4a', 'opus', 'flac', 'm4r'];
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

async function encodeM4aFile(channels: Channels, rate: number, bitrate: number): Promise<Uint8Array> {
  const track = await encodeAac(await to48k(channels, rate), bitrate);
  return writeM4a(track, bitrate);
}

/** Makes the file in the chosen type. `channels` is the sound at `rate`; the quality picks the size. */
export async function encodeAudio(format: AudioFormat, quality: AudioQuality, channels: Channels, rate: number): Promise<Uint8Array> {
  const sound = quality === 'small' && (format === 'm4a' || format === 'm4r' || format === 'opus') ? [toMono(channels)[0]!] : channels;
  if (format === 'flac') return encodeFlac(sound, rate);
  if (format === 'opus') return encodeOpusOgg(sound, rate, BITRATE.opus[quality]);
  if (format === 'm4a' || format === 'm4r') return encodeM4aFile(sound, rate, BITRATE.m4a[quality]);
  throw new Error('Use encodeWav for WAV.');
}
