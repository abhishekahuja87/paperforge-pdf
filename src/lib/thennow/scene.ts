/** Draws the "then and now" video: each moment's picture or clip with its date, caption and source, in split screen or one after another. */
import { clamp, ease, fit, FONT, roundRect, drawLines } from '../compare/scene';
import { seekVideo } from '../videoedit/source';
import { dateLabel, gapText, orderOf, timelineOf, type Moment, type MomentLength, type ThemeId, type ThenNowOptions } from './model';

export interface Pic { source: CanvasImageSource; width: number; height: number }
export type Media =
  | { kind: 'photo'; pic: Pic }
  | { kind: 'clip'; video: HTMLVideoElement; width: number; height: number; /** Where the part starts, in seconds. */ start: number; /** How long the part is. */ seconds: number }
  | null;

export interface ThenNowWords { source: string; sourcePrefix: string; empty: string }
export interface ThenNowRenderer {
  duration: number;
  /** When a moment (by its place in the list that was passed in) is on screen, in seconds, or null when it is not shown. */
  slotOf: (momentIndex: number) => { start: number; end: number } | null;
  /** Paints the picture for this moment. With `live` set, clips are left playing (for the preview and the real-time recorder) and the call returns at once. Otherwise each clip is moved to the exact moment first. */
  paint: (ctx: CanvasRenderingContext2D, seconds: number, live?: boolean) => Promise<void>;
  /** Pauses every clip. */
  stop: () => void;
}

interface Look { bg: string; card: string; text: string; muted: string; pill: string; pillText: string; accent: string }
export const LOOKS: Record<ThemeId, Look> = {
  light: { bg: '#f1f5f9', card: '#ffffff', text: '#0f172a', muted: '#64748b', pill: '#0f172a', pillText: '#ffffff', accent: '#ea580c' },
  dark: { bg: '#0b1220', card: '#162033', text: '#f8fafc', muted: '#94a3b8', pill: '#f8fafc', pillText: '#0f172a', accent: '#fb923c' },
  news: { bg: '#7f1d1d', card: '#fef2f2', text: '#1c0a0a', muted: '#7f1d1d', pill: '#facc15', pillText: '#450a0a', accent: '#b91c1c' },
};

const hasMedia = (media: Media) => media !== null;

export function lengthsOf(media: Media[]): MomentLength[] {
  return media.map((item) => (item?.kind === 'clip' ? { clip: true, seconds: item.seconds } : { clip: false, seconds: 0 }));
}

function drawFit(ctx: CanvasRenderingContext2D, source: CanvasImageSource, sw: number, sh: number, x: number, y: number, w: number, h: number, fill: boolean, back: string): void {
  ctx.save(); roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.04); ctx.clip();
  ctx.fillStyle = back; ctx.fillRect(x, y, w, h);
  if (sw > 0 && sh > 0) {
    const scale = fill ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh);
    const dw = sw * scale, dh = sh * scale;
    ctx.drawImage(source, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  ctx.restore();
}

export function makeThenNowRenderer(moments: Moment[], media: Media[], options: ThenNowOptions, width: number, height: number, words: ThenNowWords): ThenNowRenderer {
  const look = LOOKS[options.theme];
  const all = moments.map((moment, i) => ({ moment, media: media[i] ?? null, index: i })).filter((item) => item.moment.caption.trim() !== '' || hasMedia(item.media) || item.moment.date !== '');
  const order = orderOf(all.map((item) => item.moment));
  const shown = order.map((i) => all[i]!);
  // The timeline works on positions in `shown`.
  const lengths = shown.map((item) => (item.media?.kind === 'clip' ? { clip: true, seconds: item.media.seconds } : { clip: false, seconds: 0 }));
  const timeline = timelineOf(shown.map((_, i) => i), lengths, options);
  const unit = Math.min(width, height);
  const margin = unit * 0.045;
  const titleH = options.title.trim() ? unit * 0.1 : 0;

  const clips = shown.flatMap((item) => (item.media?.kind === 'clip' ? [item.media.video] : []));
  const stop = () => clips.forEach((video) => { try { video.pause(); } catch { /* nothing playing */ } });

  const clipPosition = (media: Extract<Media, { kind: 'clip' }>, local: number) => media.start + Math.max(0, Math.min(local, media.seconds - 0.05));

  const placeClip = (media: Extract<Media, { kind: 'clip' }>, local: number, live: boolean, active: boolean): Promise<void> | void => {
    const video = media.video, target = clipPosition(media, local);
    if (live) {
      if (!active || local >= media.seconds) { if (!video.paused) video.pause(); if (local >= media.seconds && Math.abs(video.currentTime - target) > 0.2) video.currentTime = target; return; }
      if (video.paused) { if (Math.abs(video.currentTime - target) > 0.2) video.currentTime = target; void video.play().catch(() => undefined); }
      else if (Math.abs(video.currentTime - target) > 0.45) video.currentTime = target;
      return;
    }
    return seekVideo(video, target);
  };

  const drawMedia = (ctx: CanvasRenderingContext2D, item: (typeof shown)[number], x: number, y: number, w: number, h: number) => {
    const m = item.media;
    if (m?.kind === 'photo') drawFit(ctx, m.pic.source, m.pic.width, m.pic.height, x, y, w, h, options.fill, look.card);
    else if (m?.kind === 'clip') drawFit(ctx, m.video, m.width, m.height, x, y, w, h, options.fill, '#000000');
    else {
      // A moment with only words: the caption becomes a large quote card.
      ctx.save(); roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.04); ctx.fillStyle = look.card; ctx.fill(); ctx.restore();
      const text = item.moment.caption.trim();
      if (text) {
        const body = options.quotes ? `“${text}”` : text;
        const f = fit(ctx, body, w * 0.84, 7, unit * 0.075, unit * 0.026);
        drawLines(ctx, f.lines, f.size, x + w / 2, y + h / 2, look.text);
      } else { drawLines(ctx, [words.empty], unit * 0.03, x + w / 2, y + h / 2, look.muted); }
    }
  };

  const drawText = (ctx: CanvasRenderingContext2D, item: (typeof shown)[number], x: number, y: number, w: number, h: number, big: boolean) => {
    // Caption (when a picture or clip is shown) and then the source.
    const showsCaption = hasMedia(item.media) && item.moment.caption.trim() !== '';
    const source = item.moment.source.trim();
    const srcH = source ? h * 0.3 : 0, capH = h - srcH;
    if (showsCaption) {
      const text = options.quotes ? `“${item.moment.caption.trim()}”` : item.moment.caption.trim();
      const f = fit(ctx, text, w, big ? 4 : 3, unit * (big ? 0.05 : 0.04), unit * 0.02);
      drawLines(ctx, f.lines, f.size, x + w / 2, y + capH / 2, look.text);
    }
    if (source) {
      const f = fit(ctx, `${words.sourcePrefix} ${source}`, w, 2, unit * 0.026, unit * 0.014);
      drawLines(ctx, f.lines, f.size, x + w / 2, y + h - srcH / 2, look.muted);
    }
  };

  const drawDate = (ctx: CanvasRenderingContext2D, label: string, cx: number, cy: number, maxW: number, size: number) => {
    if (!label) return;
    ctx.font = FONT(size);
    const f = fit(ctx, label, maxW, 1, size, size * 0.6);
    ctx.font = FONT(f.size);
    const w = Math.min(maxW, ctx.measureText(label).width + f.size * 1.4), h = f.size * 1.9;
    ctx.save(); roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = look.pill; ctx.fill(); ctx.restore();
    drawLines(ctx, f.lines, f.size, cx, cy, look.pillText);
  };

  const drawTitle = (ctx: CanvasRenderingContext2D, alpha: number) => {
    if (!titleH) return;
    const f = fit(ctx, options.title.trim(), width - margin * 2, 1, unit * 0.05, unit * 0.026);
    ctx.save(); ctx.globalAlpha = alpha; drawLines(ctx, f.lines, f.size, width / 2, margin + titleH / 2 - unit * 0.01, options.theme === 'news' ? '#ffffff' : look.text); ctx.restore();
  };

  const paintSplit = async (ctx: CanvasRenderingContext2D, t: number, live: boolean) => {
    const n = shown.length;
    const wide = width >= height * 0.9;
    const top = margin + titleH, areaH = height - top - margin, areaW = width - margin * 2;
    const chipText = options.gaps && n >= 2 ? gapText(shown[0]!.moment.date, shown[n - 1]!.moment.date) : '';
    // Stacked boxes get room between them for the time-gap chip.
    const gap = !wide && chipText && n === 2 ? unit * 0.03 + unit * 0.07 : unit * 0.03;
    const cols = wide ? n : 1, rows = wide ? 1 : n;
    const cw = (areaW - gap * (cols - 1)) / cols, ch = (areaH - gap * (rows - 1)) / rows;
    const a = ease(clamp((t - 0.1) / 0.6));
    for (let k = 0; k < n; k += 1) {
      const item = shown[k]!;
      const col = wide ? k : 0, row = wide ? 0 : k;
      const x = margin + col * (cw + gap), y = top + row * (ch + gap);
      const dateH = Math.min(unit * 0.075, ch * 0.12), textH = Math.min(ch * 0.3, unit * (wide ? 0.2 : 0.17));
      const mediaH = ch - dateH - textH - gap * 0.5;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * unit * 0.03);
      drawDate(ctx, dateLabel(item.moment.date), x + cw / 2, y + dateH / 2, cw, Math.min(unit * 0.036, dateH * 0.5));
      const my = y + dateH + gap * 0.25;
      const local = t - timeline.segments[k]!.start;
      const m = item.media;
      if (m?.kind === 'clip') { const r = placeClip(m, local, live, t >= timeline.segments[k]!.start && t < timeline.segments[k]!.end); if (r) await r; }
      drawMedia(ctx, item, x, my, cw, mediaH);
      drawText(ctx, item, x, my + mediaH + gap * 0.25, cw, textH, wide);
      ctx.restore();
    }
    // The time between the first and last moment, on the seam between the boxes (side by side: only for two moments).
    if (chipText && (n === 2 || (wide && false))) {
      const p = ease(clamp((t - 1.2) / 0.5));
      if (p > 0) {
        const size = unit * 0.03; ctx.font = FONT(size);
        const w = ctx.measureText(chipText).width + size * 1.6, h = size * 2;
        const cx = width / 2, cy = wide ? top + Math.min(unit * 0.075, ch * 0.12) / 2 : top + ch + gap / 2;
        ctx.save(); ctx.globalAlpha = p; roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = look.accent; ctx.fill();
        drawLines(ctx, [chipText], size, cx, cy, '#ffffff'); ctx.restore();
      }
    }
  };

  const paintSteps = async (ctx: CanvasRenderingContext2D, t: number, live: boolean) => {
    const seg = timeline.segments.findIndex((s) => t >= s.start && t < s.end);
    for (let k = 0; k < shown.length; k += 1) {
      const m = shown[k]!.media;
      if (m?.kind === 'clip' && k !== seg) { const r = placeClip(m, t >= timeline.segments[k]!.end ? m.seconds : 0, live, false); if (r) await r; }
    }
    if (seg >= 0) {
      const part = timeline.segments[seg]!, item = shown[seg]!;
      const p = t - part.start;
      const a = ease(clamp(p / 0.4)) * (1 - ease(clamp((t - (part.end - 0.3)) / 0.3)));
      const top = margin + titleH;
      const dateH = unit * 0.09, textH = Math.min(height * 0.2, unit * 0.26);
      const mediaH = height - top - margin - dateH - textH - margin * 0.5;
      ctx.save(); ctx.globalAlpha = a;
      drawDate(ctx, dateLabel(item.moment.date), width / 2, top + dateH / 2, width - margin * 2, unit * 0.05);
      const m = item.media;
      if (m?.kind === 'clip') { const r = placeClip(m, p, live, true); if (r) await r; }
      drawMedia(ctx, item, margin, top + dateH, width - margin * 2, mediaH);
      drawText(ctx, item, margin, top + dateH + mediaH + margin * 0.5, width - margin * 2, textH, true);
      ctx.restore();
      return;
    }
    const gap = timeline.gaps.find((g) => t >= g.start && t < g.end);
    if (gap) {
      const p = t - gap.start, a = ease(clamp(p / 0.4)) * (1 - ease(clamp((t - (gap.end - 0.3)) / 0.3)));
      const from = shown[gap.from]!.moment.date, to = shown[gap.to]!.moment.date;
      ctx.save(); ctx.globalAlpha = a;
      drawLines(ctx, [dateLabel(from)], unit * 0.06, width / 2, height * 0.38, look.text);
      ctx.strokeStyle = look.accent; ctx.lineWidth = unit * 0.01; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(width / 2, height * 0.43); ctx.lineTo(width / 2, height * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(width / 2 - unit * 0.025, height * 0.525); ctx.lineTo(width / 2, height * 0.555); ctx.lineTo(width / 2 + unit * 0.025, height * 0.525); ctx.stroke();
      drawLines(ctx, [dateLabel(to)], unit * 0.06, width / 2, height * 0.62, look.text);
      const text = gapText(from, to);
      if (text) { const f = fit(ctx, text, width - margin * 2, 1, unit * 0.055, unit * 0.03); drawLines(ctx, f.lines, f.size, width / 2, height * 0.74, look.accent); }
      ctx.restore();
    }
  };

  return {
    duration: timeline.duration,
    stop,
    slotOf: (momentIndex) => { const k = shown.findIndex((item) => item.index === momentIndex); const seg = k >= 0 ? timeline.segments[k] : undefined; return seg ? { start: seg.start, end: seg.end } : null; },
    paint: async (ctx, seconds, live = false) => {
      const t = Math.max(0, Math.min(seconds, timeline.duration));
      ctx.save(); ctx.clearRect(0, 0, width, height); ctx.fillStyle = look.bg; ctx.fillRect(0, 0, width, height);
      if (shown.length === 0) { drawLines(ctx, [words.empty], unit * 0.035, width / 2, height / 2, look.muted); ctx.restore(); return; }
      drawTitle(ctx, ease(clamp(t / 0.6)));
      const outro = clamp((timeline.duration - t) / 0.6);
      ctx.globalAlpha = options.layout === 'split' ? Math.min(1, ease(outro) + 0.0) : 1;
      if (options.layout === 'split') await paintSplit(ctx, t, live); else await paintSteps(ctx, t, live);
      ctx.restore();
    },
  };
}

/** Two drawn sample pictures so the example shows something before any file is added. */
export function samplePictures(): Pic[] {
  const make = (draw: (ctx: CanvasRenderingContext2D) => void): Pic => {
    const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 480;
    draw(canvas.getContext('2d')!);
    return { source: canvas, width: 640, height: 480 };
  };
  return [
    make((ctx) => { ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, 640, 480); ctx.fillStyle = '#64748b'; ctx.fillRect(60, 300, 520, 120); ctx.fillStyle = '#94a3b8'; ctx.fillRect(120, 180, 140, 120); ctx.fillRect(300, 140, 180, 160); }),
    make((ctx) => { ctx.fillStyle = '#bae6fd'; ctx.fillRect(0, 0, 640, 480); ctx.fillStyle = '#16a34a'; ctx.fillRect(0, 340, 640, 140); ctx.fillStyle = '#0369a1'; ctx.fillRect(120, 140, 140, 200); ctx.fillRect(300, 80, 180, 260); ctx.fillRect(500, 200, 100, 140); }),
  ];
}
