import { canEncodeOffline, encodeOffline } from '../globe/encode';
import { recordCanvas, recordSupport } from '../globe/record';
import { canvasToBlob, makeCanvas } from '../images/canvas';
import { paintCanvas, paintTicker, ready, SETTLED, tickerPass, units, type Scene, type Turn } from './paint';

/** A whole board: its screens one after the other, with an optional moving line and clock. */
export interface Show { scenes: Scene[]; ticker: string; clock: boolean }

/** A file plays for weeks and cannot count the days, so a countdown shows its date there. */
export const forFile = (show: Show): Show => (show.scenes.some((s) => s.kind === 'notice' && s.days !== undefined) ? { ...show, scenes: show.scenes.map((s) => (s.kind === 'notice' ? { ...s, days: undefined } : s)) } : show);
export const showSeconds = (show: Show): number => show.scenes.reduce((sum, scene) => sum + scene.seconds, 0);
export function sceneAt(show: Show, seconds: number): { index: number; t: number } {
  const total = showSeconds(show); let left = total > 0 ? ((seconds % total) + total) % total : 0;
  for (let index = 0; index < show.scenes.length; index += 1) { const own = show.scenes[index]!.seconds; if (left < own) return { index, t: left }; left -= own; }
  return { index: 0, t: 0 };
}

/** How fast the moving line goes: the width of the screen in about 14 seconds, whatever the text. */
const tickerSpeed = (W: number) => W / 14;
let ruler: CanvasRenderingContext2D | null = null;
export function tickerAt(text: string, width: number, height: number, seconds: number): number {
  ruler ??= document.createElement('canvas').getContext('2d'); if (!text || !ruler) return 0;
  const { W, H } = units(width, height); return ((seconds * tickerSpeed(W)) / tickerPass(ruler, text, W, H)) % 1;
}

/** Paints a show at a moment in time and skips the work when nothing has changed since the last picture. */
export class ShowPainter {
  private readonly canvas: HTMLCanvasElement;
  private readonly turn: Turn;
  private last: { scene?: Scene; state: string } = { state: '' };
  constructor(canvas: HTMLCanvasElement, turn: Turn = 'none') { this.canvas = canvas; this.turn = turn; }
  reset(): void { this.last = { state: '' }; }
  /** `line` is how far the moving line has gone (0 to 1). */
  paint(show: Show, index: number, t: number, line: number, now?: Date): void {
    const scene = show.scenes[index]; if (!scene) return;
    const playing = scene.kind === 'notice' && !!scene.video, settled = t > SETTLED && !playing, state = settled ? `${show.ticker}|${this.canvas.width}x${this.canvas.height}|${now ? Math.floor(now.getTime() / 60000) : ''}` : '';
    if (settled && scene === this.last.scene && state === this.last.state) { if (show.ticker) paintTicker(this.canvas, scene, show.ticker, line, this.turn); return; }
    this.last = { scene, state };
    const before = show.scenes.length > 1 && scene.kind !== 'token' ? show.scenes[(index + show.scenes.length - 1) % show.scenes.length] : undefined;
    paintCanvas(this.canvas, scene, { ticker: show.ticker, tickerAt: line, clock: now }, t, this.turn, before);
  }
}

// ---- Files for a pen drive ----
/** How the TV hangs: wide, upright with a picture that is upright too, or on its side with a wide picture that must be turned. */
export type Hang = 'wide' | 'upright' | 'left' | 'right';
export const HANG: Array<{ value: Hang; label: string }> = [{ value: 'wide', label: 'Wide (normal)' }, { value: 'right', label: 'Standing, turned right' }, { value: 'left', label: 'Standing, turned left' }, { value: 'upright', label: 'Standing, TV turns the picture' }];
const fileSize = (hang: Hang): { width: number; height: number; turn: Turn } => (hang === 'upright' ? { width: 1080, height: 1920, turn: 'none' } : { width: 1920, height: 1080, turn: hang === 'left' ? 'left' : hang === 'right' ? 'right' : 'none' });

const clean = (text: string, fallback: string) => text.replace(/[\\/:*?"<>|#%\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || fallback;
const sceneName = (scene: Scene, index: number) => clean(scene.kind === 'token' ? scene.heading : scene.title, `Screen ${index + 1}`);

export async function showPictures(show: Show, hang: Hang, name: string, onProgress: (share: number) => void): Promise<{ blob: Blob; name: string; count: number }> {
  await ready(show.scenes);
  const { width, height, turn } = fileSize(hang), canvas = makeCanvas(width, height), files: Array<{ name: string; blob: Blob }> = [];
  for (const [index, scene] of show.scenes.entries()) {
    paintCanvas(canvas, scene, { ticker: show.ticker }, Infinity, turn);
    files.push({ name: `${String(index + 1).padStart(2, '0')} ${sceneName(scene, index)}.jpg`, blob: await canvasToBlob(canvas, 'image/jpeg', 0.93) });
    onProgress((index + 1) / show.scenes.length);
  }
  if (files.length === 1) return { blob: files[0]!.blob, name: `${clean(name, 'Board')}.jpg`, count: 1 };
  const zip = new (await import('jszip')).default(); files.forEach((file) => zip.file(file.name, file.blob));
  return { blob: await zip.generateAsync({ type: 'blob' }), name: `${clean(name, 'Board')} images.zip`, count: files.length };
}

/** The best H.264 setting that TV sets can also play. Level 4.0 plays on old Full HD sets; higher levels only when the browser has nothing else. */
async function tvCodec(width: number, height: number, fps: number, bitrate: number): Promise<string> {
  if ('VideoEncoder' in window) for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.640029', 'avc1.42e028']) { try { if ((await VideoEncoder.isConfigSupported({ codec, width, height, bitrate, framerate: fps, avc: { format: 'avc' } })).supported) return codec; } catch { /* try the next one */ } }
  const other = await canEncodeOffline(width, height, fps); return other.ok ? other.codec : '';
}

const seek = (video: HTMLVideoElement, time: number) => new Promise<void>((resolve) => {
  if (Math.abs(video.currentTime - time) < 0.001 && video.readyState >= 2) { resolve(); return; }
  const done = () => { window.clearTimeout(timer); video.removeEventListener('seeked', done); resolve(); }, timer = window.setTimeout(done, 1500);
  video.addEventListener('seeked', done); video.currentTime = time;
});

export interface ShowVideo { blob: Blob; name: string; seconds: number; /** False when the browser could only make a WebM file, which many TVs do not play. */ mp4: boolean }
const FPS = 30, BITRATE = 8_000_000, MAX_BYTES = 900_000_000;
/** One MP4 of the whole show. It ends exactly where it began, so it can repeat on a TV without a jump. */
export async function showVideo(show: Show, hang: Hang, name: string, minutes: number, onProgress: (share: number) => void, signal: AbortSignal): Promise<ShowVideo | null> {
  await ready(show.scenes);
  const { width, height, turn } = fileSize(hang), canvas = makeCanvas(width, height), painter = new ShowPainter(canvas, turn), once = Math.max(1, showSeconds(show));
  let round = once, passes = 0;
  if (show.ticker) { // whole passes of the moving line in every round
    const u = turn === 'none' ? units(width, height) : units(height, width), pass = tickerPass(document.createElement('canvas').getContext('2d')!, show.ticker, u.W, u.H), need = pass / tickerSpeed(u.W);
    while (round < need * 0.75) round += once; passes = Math.max(1, Math.round(round / need));
  }
  const videos = show.scenes.map((scene) => (scene.kind === 'notice' ? scene.video : undefined)), paused = videos.map((video) => !video || video.paused);
  videos.forEach((video) => video?.pause());
  const paint = async (seconds: number) => {
    const { index, t } = sceneAt(show, seconds), video = videos[index]; if (video?.duration) await seek(video, t % video.duration);
    // A single screen stands still from the first picture, or it would empty itself at every repeat.
    painter.paint(show, index, show.scenes.length > 1 ? t : t + SETTLED + 1, passes ? ((seconds / round) * passes) % 1 : 0);
  };
  try {
    const codec = await tvCodec(width, height, FPS, BITRATE), times = Math.max(1, Math.round((minutes * 60) / round)), base = clean(name, 'Board');
    if (codec) {
      const made = await encodeOffline({ canvas, codec, duration: round, fps: FPS, bitrate: BITRATE, paint, onProgress, signal, repeat: times, maxBytes: MAX_BYTES, forTv: true });
      return made && { blob: made.blob, name: `${base}.mp4`, seconds: made.frames / FPS, mp4: true };
    }
    if (!recordSupport().ok) throw new Error('This browser cannot make a video. Save the pictures instead, or open this page in Chrome or Edge.');
    const made = await recordCanvas({ canvas, duration: round, fps: FPS, bitrate: BITRATE, paint: (seconds) => { void paint(seconds); }, onProgress, signal });
    return made && { blob: made.blob, name: `${base}.${made.support.extension}`, seconds: round, mp4: made.support.extension === 'mp4' };
  } finally { videos.forEach((video, index) => { if (video && !paused[index]) void video.play().catch(() => undefined); }); }
}
