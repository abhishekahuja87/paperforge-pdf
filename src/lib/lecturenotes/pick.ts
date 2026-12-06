/**
 * Deciding which pictures of a lecture video are worth keeping.
 * The video is looked at every second or two as a small grey picture. A big change only counts once the next look shows it has settled,
 * and the last settled picture of a stretch is the one that is kept, so a slide that builds up line by line is kept once, finished.
 */
export type NotesMode = 'slides' | 'board';
export type Sensitivity = 'low' | 'normal' | 'high';

/** Width of the small grey pictures. */
export const GRAY_W = 96;

const CHANGE_AT: Record<Sensitivity, number> = { low: 0.2, normal: 0.1, high: 0.045 };
/** A pixel counts as changed when its brightness moved by more than this (0 to 255). */
const PIXEL_STEP = 24;
/** Below this share of changed pixels two pictures count as the same picture (video noise). */
const SAME = 0.006;
/** On a whiteboard, a change this big between two looks means someone or something is moving in front of it. */
const MOVING_BOARD = 0.06;

/** Share of pixels that differ clearly between two grey pictures of the same size. */
export function changedShare(a: Uint8Array, b: Uint8Array): number {
  const n = Math.min(a.length, b.length);
  if (!n) return 0;
  let count = 0;
  for (let i = 0; i < n; i++) if (Math.abs(a[i]! - b[i]!) > PIXEL_STEP) count++;
  return count / n;
}

/** Share of pixels that stand out from the picture's average, which is writing on a board of one colour. */
export function inkShare(a: Uint8Array): number {
  if (!a.length) return 0;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i]!;
  const mean = sum / a.length;
  let count = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]! - mean) > 45) count++;
  return count / a.length;
}

export interface PickStep {
  /** The picture held until now is final: keep it. */
  commit: boolean;
  /** Hold this look as the new picture (it replaces the held one if that was not committed). */
  take: boolean;
}

export interface Picker { step: (gray: Uint8Array, seconds: number) => PickStep; finish: () => boolean }

export function createPicker(mode: NotesMode, sensitivity: Sensitivity): Picker {
  const limit = CHANGE_AT[sensitivity];
  let previous: Uint8Array | null = null;
  let held: Uint8Array | null = null;
  let committed: Uint8Array | null = null;
  /** A big change that has not yet been seen twice in a row: it may be a fade or a scroll, not a new slide. */
  let pending: Uint8Array | null = null;

  /** Whether the held picture is worth keeping, given the last one that was. */
  const worthKeeping = () => !!held && (!committed || changedShare(held, committed) > (mode === 'board' ? SAME : Math.max(SAME, limit / 4)));

  const step = (gray: Uint8Array): PickStep => {
    const moving = mode === 'board' && previous ? changedShare(previous, gray) > MOVING_BOARD : false;
    previous = gray;
    if (moving) return { commit: false, take: false };
    if (!held) { held = gray; return { commit: false, take: true }; }
    if (mode === 'board') {
      const before = inkShare(held), now = inkShare(gray);
      if (before > 0.01 && now < before * 0.5) {
        const keep = worthKeeping();
        if (keep) committed = held;
        held = gray; return { commit: keep, take: true };
      }
      if (now >= before) { held = gray; return { commit: false, take: true }; }
      return { commit: false, take: false };
    }
    const share = changedShare(held, gray);
    if (share < SAME) return { commit: false, take: false };
    if (share < limit) { pending = null; held = gray; return { commit: false, take: true }; }
    // A big change counts as a new slide once the next look shows it has settled.
    if (!pending || changedShare(pending, gray) >= limit) { pending = gray; return { commit: false, take: false }; }
    pending = null;
    const keep = worthKeeping();
    if (keep) committed = held;
    held = gray; return { commit: keep, take: true };
  };
  /** At the end of the video: whether the held picture is kept. */
  const finish = () => worthKeeping();
  return { step, finish };
}
