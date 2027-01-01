import { writeMp4, type Mp4Audio, type Mp4Sample } from './mp4';
import { videoBitrate } from './record';

/** True when the browser can encode H.264 frame by frame (Chrome, Edge and recent Safari). Checked for the real size, because limits depend on it. */
export async function canEncodeOffline(width: number, height: number, fps: number): Promise<{ ok: boolean; codec: string }> {
  const none = { ok: false, codec: '' };
  const w = window as unknown as { VideoEncoder?: typeof VideoEncoder; VideoFrame?: unknown };
  if (!w.VideoEncoder || !w.VideoFrame) return none;
  for (const codec of ['avc1.640034', 'avc1.640033', 'avc1.64002a', 'avc1.4d0033', 'avc1.42003e']) {
    try {
      const result = await VideoEncoder.isConfigSupported({ codec, width, height, bitrate: videoBitrate(width, height, fps), framerate: fps, avc: { format: 'avc' } });
      if (result.supported) return { ok: true, codec };
    } catch { /* try the next one */ }
  }
  return none;
}

const chosen = new Map<string, HardwareAcceleration>();

/**
 * Some graphics cards write colours in the full 0 to 255 range but do not say so in the video, so every player shows it too bright.
 * One test frame tells: when that happens and the browser has its own (software) encoder, that one is used, because its colours are right.
 */
async function pickEncoder(config: VideoEncoderConfig): Promise<HardwareAcceleration> {
  const key = `${config.codec} ${config.width}x${config.height}`, known = chosen.get(key); if (known) return known;
  let answer: HardwareAcceleration = 'no-preference';
  try {
    let full = false;
    const probe = new VideoEncoder({ output: (_, meta) => { if (meta?.decoderConfig?.colorSpace?.fullRange) full = true; }, error: () => undefined });
    probe.configure(config);
    const canvas = document.createElement('canvas'); canvas.width = config.width; canvas.height = config.height; canvas.getContext('2d')!.fillRect(0, 0, 1, 1);
    const frame = new VideoFrame(canvas, { timestamp: 0 }); probe.encode(frame, { keyFrame: true }); frame.close();
    await probe.flush(); probe.close();
    if (full && (await VideoEncoder.isConfigSupported({ ...config, hardwareAcceleration: 'prefer-software' })).supported) answer = 'prefer-software';
  } catch { /* the test did not work: carry on as the browser prefers */ }
  chosen.set(key, answer);
  return answer;
}

export interface EncodeJob {
  canvas: HTMLCanvasElement;
  codec: string;
  duration: number;
  fps: number;
  /** Paints the picture for this many seconds from the start. It may wait (for a video to move to that moment) before it returns. */
  paint: (seconds: number) => void | Promise<void>;
  /** Bits per second for the picture. Left out, a high quality figure for animations is used. */
  bitrate?: number;
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
  /** Puts the finished pictures in the file this many times in a row (a long video for a TV that does not repeat), up to `maxBytes`. */
  repeat?: number;
  maxBytes?: number;
  /** Small blocks in the file, for TV sets. */
  forTv?: boolean;
  /** Sound to put in the file, already encoded. */
  audio?: Mp4Audio;
}

/**
 * Draws every frame at its exact time and encodes it, so no frame is ever skipped. A slow device takes longer to finish but the video is always
 * the same smooth length. Resolves with an MP4 file, or null if cancelled.
 */
export async function encodeOffline(job: EncodeJob): Promise<{ blob: Blob; frames: number } | null> {
  const { canvas, fps } = job;
  const total = Math.max(1, Math.round(job.duration * fps));
  const samples: Mp4Sample[] = [];
  let description: Uint8Array | null = null;
  let failure: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
      samples.push({ data, key: chunk.type === 'key' });
      const config = meta?.decoderConfig?.description;
      if (config && !description) {
        const view = config as ArrayBuffer | ArrayBufferView;
        description = ArrayBuffer.isView(view) ? new Uint8Array(view.buffer, view.byteOffset, view.byteLength) : new Uint8Array(view);
      }
    },
    error: (error) => { failure = error instanceof Error ? error : new Error('Encoding failed.'); },
  });
  const config: VideoEncoderConfig = { codec: job.codec, width: canvas.width, height: canvas.height, bitrate: job.bitrate ?? videoBitrate(canvas.width, canvas.height, fps), framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality', hardwareAcceleration: 'no-preference' };
  // For a TV the software encoder comes first: graphics cards write a higher level (5.0) than asked, which old TV sets refuse to play.
  const software = job.forTv && (await VideoEncoder.isConfigSupported({ ...config, hardwareAcceleration: 'prefer-software' })).supported;
  encoder.configure({ ...config, hardwareAcceleration: software ? 'prefer-software' : await pickEncoder(config) });
  try {
    for (let index = 0; index < total; index++) {
      if (job.signal.aborted) return null;
      if (failure) throw failure;
      await job.paint(Math.min(job.duration, index / fps));
      const frame = new VideoFrame(canvas, { timestamp: Math.round((index * 1_000_000) / fps), duration: Math.round(1_000_000 / fps) });
      encoder.encode(frame, { keyFrame: index % (fps * 2) === 0 });
      frame.close();
      job.onProgress((index + 1) / total);
      // Let the encoder catch up and the page breathe, so the phone does not run out of memory or freeze.
      if (encoder.encodeQueueSize > 8) await new Promise<void>((resolve) => { const check = () => (encoder.encodeQueueSize <= 2 ? resolve() : setTimeout(check, 5)); check(); });
      else if (index % 4 === 0) await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    await encoder.flush();
    if (failure) throw failure;
    if (!description || samples.length === 0) throw new Error('Encoding failed.');
    const bytes = samples.reduce((sum, sample) => sum + sample.data.length, 0), times = Math.max(1, Math.min(Math.round(job.repeat ?? 1), Math.floor((job.maxBytes ?? Infinity) / bytes)));
    const all = times === 1 ? samples : Array.from({ length: times }, () => samples).flat();
    return { blob: new Blob([writeMp4(all, description, canvas.width, canvas.height, fps, job.audio, job.forTv ? fps : undefined) as BlobPart], { type: 'video/mp4' }), frames: all.length };
  } finally {
    try { encoder.close(); } catch { /* already closed */ }
  }
}
