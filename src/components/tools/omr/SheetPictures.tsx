import React, { useEffect, useRef, useState } from 'react';
import { lettersFor, OPTION_PITCH } from '../../../lib/omr/layout';
import type { Mark, Scan } from '../../../lib/omr/scan';
import type { Graded } from '../../../lib/omr/grade';

/** One sheet that was read: what the reader saw, a copy of the picture, and what the person changed. */
export interface Entry {
  id: number;
  name: string;
  scan: Scan;
  picture: Blob | null;
  pictureScale: number;
  /** The roll number typed by the person, or null for the one that was read. */
  roll: string | null;
  /** Answers set by hand: the option number, -1 for blank, -2 for two marks. */
  fixes: Record<number, number>;
}

const smallButton = (on: boolean) => `min-h-10 min-w-10 rounded-lg border px-3 text-xs font-semibold ${on ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;

/** A, B, C, D and Blank for one question. */
export const AnswerButtons: React.FC<{ label: string; options: number; mark: Mark; onPick: (value: number) => void; blank: string }> = ({ label, options, mark, onPick, blank }) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-2">
    {[...lettersFor(options)].map((letter, o) => <button key={letter} type="button" aria-pressed={mark.chosen === o} onClick={() => onPick(o)} className={smallButton(mark.chosen === o)}>{letter}</button>)}
    <button type="button" aria-pressed={mark.chosen < 0 && !mark.multiple} onClick={() => onPick(-1)} className={smallButton(mark.chosen < 0 && !mark.multiple)}>{blank}</button>
  </div>
);

/** Opens the stored picture once and shares it with everything drawn from it. */
export function usePicture(picture: Blob | null): ImageBitmap | null {
  const [held, setHeld] = useState<{ of: Blob; bitmap: ImageBitmap } | null>(null);
  useEffect(() => {
    let live = true, open: ImageBitmap | null = null;
    if (picture) void createImageBitmap(picture).then((b) => { if (live) { open = b; setHeld({ of: picture, bitmap: b }); } else b.close(); }).catch(() => undefined);
    return () => { live = false; setHeld(null); open?.close(); };
  }, [picture]);
  // Never hand out the bitmap of the sheet before: it is closed as soon as the next sheet is shown, and drawing a closed one is an error.
  return held && held.of === picture ? held.bitmap : null;
}

const CROP_SCALE = 9;
/** The row of one question cut out of the photo and turned upright. */
export const RowPicture: React.FC<{ bitmap: ImageBitmap | null; entry: Entry; question: number; label: string }> = ({ bitmap, entry, question, label }) => {
  const ref = useRef<HTMLCanvasElement>(null), row = entry.scan.answerPoints[question], last = (row?.length ?? 2) - 1, width = last * OPTION_PITCH + 18, height = 8;
  useEffect(() => {
    const canvas = ref.current; if (!canvas || !bitmap || !row) return;
    const s = entry.pictureScale, from = { x: row[0]!.x * s, y: row[0]!.y * s }, u = { x: ((row[last]!.x - row[0]!.x) * s) / (last * OPTION_PITCH), y: ((row[last]!.y - row[0]!.y) * s) / (last * OPTION_PITCH) }, k = CROP_SCALE / (u.x * u.x + u.y * u.y);
    const ctx = canvas.getContext('2d')!; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    // From the photo to millimetres on the sheet: along the row (u) and down the page (u turned by 90 degrees).
    ctx.setTransform(u.x * k, -u.y * k, u.y * k, u.x * k, 13 * CROP_SCALE - (from.x * u.x + from.y * u.y) * k, (height / 2) * CROP_SCALE - (-from.x * u.y + from.y * u.x) * k);
    ctx.drawImage(bitmap, 0, 0);
  }, [bitmap, entry, row, last]);
  return <canvas ref={ref} role="img" aria-label={label} width={width * CROP_SCALE} height={height * CROP_SCALE} className="block h-10 w-auto max-w-full rounded-lg border border-slate-200 bg-white" />;
};

const ring = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width: number) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };

/** The photo with the marking drawn on it. A tap on a circle changes that answer. Shown only in the full screen view (SheetView). */
export const MarkedPicture: React.FC<{ entry: Entry; verdict: Graded['verdict'] | null; answerKey: number[]; marks: Mark[]; label: string; onTap: (question: number, option: number) => void }> = ({ entry, verdict, answerKey, marks, label, onTap }) => {
  const ref = useRef<HTMLCanvasElement>(null), bitmap = usePicture(entry.picture), shrink = bitmap ? Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height)) : 1, s = entry.pictureScale * shrink;
  useEffect(() => {
    const canvas = ref.current; if (!canvas || !bitmap) return;
    canvas.width = Math.round(bitmap.width * shrink); canvas.height = Math.round(bitmap.height * shrink);
    const ctx = canvas.getContext('2d')!; ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const r = entry.scan.radius * s, line = Math.max(1.5, r * 0.45);
    entry.scan.answerPoints.forEach((row, q) => {
      const v = verdict?.[q], mark = marks[q]; if (!mark) return;
      const at = (o: number, color: string) => ring(ctx, row[o]!.x * s, row[o]!.y * s, r * 1.25, color, line);
      // With no key yet, blue rings show what was read.
      if (!v || v === 'nokey') { if (mark.chosen >= 0) at(mark.chosen, '#2563eb'); return; }
      const right = answerKey[q]!;
      if (v === 'right') at(right, '#16a34a');
      else {
        at(right, '#ea580c');
        if (v === 'wrong') at(mark.chosen, '#dc2626');
        if (v === 'multiple') mark.scores.forEach((score, o) => { if (score >= 0.25) at(o, '#dc2626'); });
      }
    });
  }, [bitmap, entry, verdict, answerKey, marks, s, shrink]);
  const tap = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = ref.current; if (!canvas) return;
    const box = canvas.getBoundingClientRect(), x = ((event.clientX - box.left) / box.width) * canvas.width / s, y = ((event.clientY - box.top) / box.height) * canvas.height / s;
    let best = { q: -1, o: -1, d: entry.scan.radius * 1.5 };
    entry.scan.answerPoints.forEach((row, q) => row.forEach((p, o) => { const d = Math.hypot(p.x - x, p.y - y); if (d < best.d) best = { q, o, d }; }));
    if (best.q >= 0) onTap(best.q, best.o);
  };
  return <canvas ref={ref} role="img" aria-label={label} onClick={tap} className="block h-auto w-full cursor-pointer rounded-lg bg-white" />;
};
