/**
 * Working out how to cut a long video into parts for a chat status. The numbers here are only the starting values:
 * the apps change their limits from time to time, so every one of them can be changed on the page.
 */
export const STATUS_DEFAULTS = { clipSeconds: 30, limitMb: 15, short: 720 } as const;

/** The most parts one video is cut into, so a very long video does not make a hundred files. */
export const MAX_CLIPS = 40;
export const MAX_VIDEO_SECONDS = 20 * 60;

export interface Clip { index: number; start: number; duration: number }

/**
 * The parts of a video of `total` seconds when each part may be up to `clipSeconds` long.
 * Equal parts share the time evenly (70 seconds at 30 gives three parts of 23.3 seconds, not 30, 30 and 10).
 * Otherwise every part is as long as allowed and the last one is whatever is left.
 */
export function planClips(total: number, clipSeconds: number, equal: boolean): Clip[] {
  const length = Math.max(1, clipSeconds);
  if (!(total > 0)) return [];
  const count = Math.min(MAX_CLIPS, Math.max(1, Math.ceil(total / length - 1e-6)));
  const clips: Clip[] = [];
  if (equal || count === MAX_CLIPS) {
    const each = total / count;
    for (let i = 0; i < count; i += 1) clips.push({ index: i, start: round(i * each), duration: round(each) });
    return clips;
  }
  for (let i = 0; i < count; i += 1) {
    const start = i * length;
    const duration = Math.min(length, total - start);
    if (duration >= 0.5) clips.push({ index: i, start: round(start), duration: round(duration) });
  }
  return clips;
}

const round = (value: number): number => Math.round(value * 100) / 100;

/** `holiday-trip-part-02-of-06.mp4` */
export function clipName(base: string, index: number, count: number, extension: string): string {
  const width = Math.max(2, String(count).length);
  const pad = (value: number) => String(value).padStart(width, '0');
  return `${base}-part-${pad(index + 1)}-of-${pad(count)}.${extension}`;
}
