import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Crop, FlipHorizontal2, ImagePlus, Maximize, Minimize, RotateCcw, RotateCw, Scissors, X } from 'lucide-react';
import { pictureUrl } from '../../../lib/board/art';
import { cutOut, drawPhoto, isPhoto, joinPhoto, PLAIN, readPhoto, settle, splitPhoto, zooms, type Box, type Framing } from '../../../lib/board/photo';
import { facesOf, onPictures, paintCanvas, showsPicture, spotOf, swapPicture, type Scene } from '../../../lib/board/paint';
import { loadFaces } from '../../../lib/board/text';
import { LargeView } from '../../common/LargeView';

/** The screens of the board being made, so the editor can show a photo in its real place. */
export const BoardScenes = createContext<{ scenes: Scene[]; tall: boolean }>({ scenes: [], tall: false });
const BUTTON = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-500 bg-slate-700 px-3 text-xs font-semibold text-white hover:bg-slate-600 disabled:opacity-40';
const SQUARE = (c: CanvasRenderingContext2D, b: Box) => { c.beginPath(); c.rect(b.x, b.y, b.w, b.h); };

/**
 * Full screen: the photo with the exact shape of its place on the board, and the whole board beside it. Drag to move, pinch, wheel or
 * slider to zoom. What lies inside the bright shape is what people will see.
 */
const PhotoEditor: React.FC<{ value: string; name: string; onDone: (value: string) => void; onCancel: () => void }> = ({ value, name, onDone, onCancel }) => {
  const { scenes, tall } = useContext(BoardScenes), first = useMemo(() => splitPhoto(value), [value]);
  const [src, setSrc] = useState(first.src), [frame, setFrame] = useState<Framing>(first.frame), [image, setImage] = useState<HTMLImageElement | null>(null), [strength, setStrength] = useState(24), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const scene = useMemo(() => scenes.find((s) => showsPicture(s, value)), [scenes, value]), draft = joinPhoto(src, frame), cutNow = src !== first.src;
  // A cut-out is drawn without a frame, so its place can have another shape than the photo's.
  const spot = useMemo(() => { if (!scene) return undefined; const probe = frame.cut === first.frame.cut ? value : joinPhoto(first.src, { ...first.frame, cut: frame.cut }); return spotOf(swapPicture(scene, value, probe), tall, probe); }, [scene, value, tall, frame.cut, first]);
  const cover = spot?.cover ?? !frame.cut, shape = spot ? spot.box : { x: 0, y: 0, w: 4, h: 3 }, trace = spot?.trace ?? SQUARE;
  useEffect(() => { let live = true; const next = new Image(); next.onload = () => { if (live) setImage(next); }; next.src = src; return () => { live = false; }; }, [src]);

  const stage = useRef<HTMLCanvasElement>(null), [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => { const canvas = stage.current; if (!canvas) return undefined; const read = () => setSize({ w: canvas.clientWidth, h: canvas.clientHeight }); read(); const watch = new ResizeObserver(read); watch.observe(canvas); return () => watch.disconnect(); }, []);
  const fitK = Math.min(size.w * 0.84 / shape.w, size.h * 0.84 / shape.h) || 0, box: Box = useMemo(() => ({ x: (size.w - shape.w * fitK) / 2, y: (size.h - shape.h * fitK) / 2, w: shape.w * fitK, h: shape.h * fitK }), [size, shape.w, shape.h, fitK]);
  const change = useCallback((next: Partial<Framing>) => setFrame((now) => { const f = { ...now, ...next, zoom: Math.min(6, Math.max(0.2, next.zoom ?? now.zoom)) }; return image ? settle(image, { x: 0, y: 0, w: shape.w, h: shape.h }, f, cover) : f; }), [image, shape.w, shape.h, cover]);

  useEffect(() => {
    const canvas = stage.current, c = canvas?.getContext('2d'); if (!canvas || !c || !image || !box.w) return; const k = window.devicePixelRatio || 1; canvas.width = Math.round(size.w * k); canvas.height = Math.round(size.h * k); c.scale(k, k);
    // The painter's own shape, moved and scaled to this view.
    const path = () => { c.save(); c.translate(box.x, box.y); c.scale(fitK, fitK); c.translate(-shape.x, -shape.y); trace(c, shape); c.restore(); };
    const board = () => { const s = 12; for (let y = 0; y * s < box.h; y += 1) for (let x = 0; x * s < box.w; x += 1) { c.fillStyle = (x + y) % 2 ? '#cbd5e1' : '#f1f5f9'; c.fillRect(box.x + x * s, box.y + y * s, s, s); } };
    c.save(); c.globalAlpha = cover ? 0.28 : 0.35; drawPhoto(c, image, box, frame, cover); c.restore();
    c.save(); if (cover) path(); else { c.beginPath(); c.rect(box.x, box.y, box.w, box.h); } c.clip(); if (cover) { c.fillStyle = '#475569'; c.fillRect(box.x, box.y, box.w, box.h); } else board(); drawPhoto(c, image, box, frame, cover); c.restore(); if (!cover) drawPhoto(c, image, box, frame, cover);
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; if (cover) path(); else { c.setLineDash([8, 6]); c.beginPath(); c.rect(box.x, box.y, box.w, box.h); } c.stroke(); c.setLineDash([]);
    if (cover) { c.save(); path(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (const t of [1 / 3, 2 / 3]) { c.beginPath(); c.moveTo(box.x + box.w * t, box.y); c.lineTo(box.x + box.w * t, box.y + box.h); c.moveTo(box.x, box.y + box.h * t); c.lineTo(box.x + box.w, box.y + box.h * t); c.stroke(); } c.restore(); }
  }, [image, frame, box, size, shape, trace, cover, fitK]);

  const board = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const canvas = board.current; if (!canvas || !scene) return undefined; const now = swapPicture(scene, value, draft), paint = () => paintCanvas(canvas, now); void loadFaces(facesOf(now)).then(paint); return onPictures(paint); }, [scene, value, draft]);

  const fingers = useRef(new Map<number, { x: number; y: number }>()), live = useRef(frame); live.current = frame;
  const move = (event: React.PointerEvent) => {
    const old = fingers.current.get(event.pointerId); if (!old || !box.w) return; const at = { x: event.clientX, y: event.clientY }, other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
    fingers.current.set(event.pointerId, at); const two = other ? 0.5 : 1, zoom = other ? Math.hypot(at.x - other.x, at.y - other.y) / Math.max(20, Math.hypot(old.x - other.x, old.y - other.y)) : 1; live.current = { ...live.current, x: live.current.x + (at.x - old.x) * two / box.w, y: live.current.y + (at.y - old.y) * two / box.h, zoom: live.current.zoom * zoom }; change(live.current);
  };
  const end = (event: React.PointerEvent) => { fingers.current.delete(event.pointerId); };
  useEffect(() => { const canvas = stage.current; if (!canvas) return undefined; const wheel = (event: WheelEvent) => { event.preventDefault(); change({ zoom: live.current.zoom * Math.exp(-event.deltaY * 0.0015) }); }; canvas.addEventListener('wheel', wheel, { passive: false }); return () => canvas.removeEventListener('wheel', wheel); }, [change]);
  const keys = (event: React.KeyboardEvent) => { const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[event.key]; if (step) { event.preventDefault(); change({ x: frame.x + step[0]!, y: frame.y + step[1]! }); } else if (event.key === '+' || event.key === '=') change({ zoom: frame.zoom * 1.08 }); else if (event.key === '-') change({ zoom: frame.zoom / 1.08 }); };
  const cut = async (power: number) => { setBusy(true); setError(''); try { const next = await cutOut(first.src, power); setSrc(next); setFrame((now) => ({ ...PLAIN, turn: now.turn, flip: now.flip, cut: true })); } catch (reason) { setError(reason instanceof Error ? reason.message : 'The background could not be taken away.'); } setBusy(false); };
  const limits = image && box.w ? zooms(image, box, frame.turn, cover) : { whole: 1, fill: 1 }, low = Math.min(limits.whole, 1) * 0.6, high = Math.max(4, limits.fill * 1.5);

  return (
    <LargeView title={`Adjust the photo: ${name}`} onClose={onCancel} wide actions={<button type="button" onClick={() => onDone(draft)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-orange-700 px-3 text-xs font-bold text-white hover:bg-orange-800"><Check className="h-4 w-4" aria-hidden="true" />Use this photo</button>}>
      <div className={`grid gap-3 ${scene ? (tall ? 'lg:grid-cols-[minmax(0,1fr)_auto]' : 'lg:grid-cols-2') : ''}`}>
        <div className="flex min-w-0 flex-col gap-3">
          <canvas ref={stage} tabIndex={0} role="img" aria-label="Your photo in its place. Drag to move it, or use the arrow keys, plus and minus." onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={keys} className="block h-[42dvh] w-full cursor-move touch-none rounded-lg bg-slate-950 outline-none focus-visible:ring-2 focus-visible:ring-orange-400 lg:h-[calc(100dvh-16rem)]" />
          <label className="flex items-center gap-3 text-xs font-semibold text-white">Zoom<input type="range" min={Math.log(low)} max={Math.log(high)} step={0.01} value={Math.log(frame.zoom)} onChange={(event) => change({ zoom: Math.exp(Number(event.target.value)) })} className="h-10 min-w-0 flex-1 accent-orange-600" /><span className="w-12 text-right tabular-nums">{Math.round(frame.zoom * 100)}%</span></label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => change({ zoom: limits.fill, x: 0, y: 0 })} className={BUTTON}><Maximize className="h-4 w-4" aria-hidden="true" />Fill</button>
            <button type="button" onClick={() => change({ zoom: limits.whole, x: 0, y: 0 })} className={BUTTON}><Minimize className="h-4 w-4" aria-hidden="true" />Whole photo</button>
            <button type="button" onClick={() => change({ turn: (frame.turn + 1) % 4, x: 0, y: 0 })} className={BUTTON}><RotateCw className="h-4 w-4" aria-hidden="true" />Turn</button>
            <button type="button" onClick={() => change({ flip: !frame.flip })} className={BUTTON}><FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />Mirror</button>
            <button type="button" disabled={busy} aria-pressed={cutNow} onClick={() => { if (cutNow) { setSrc(first.src); setFrame({ ...first.frame, turn: frame.turn, flip: frame.flip }); } else void cut(strength); }} className={`${BUTTON} ${cutNow ? '!border-orange-400 !bg-orange-900' : ''}`}><Scissors className="h-4 w-4" aria-hidden="true" />{busy ? 'Working...' : cutNow ? 'Put the background back' : 'Cut out the background'}</button>
            <button type="button" onClick={() => { setSrc(first.src); setFrame({ ...PLAIN, cut: first.frame.cut }); }} className={BUTTON}><RotateCcw className="h-4 w-4" aria-hidden="true" />Reset</button>
          </div>
          {cutNow && <label className="flex items-center gap-3 text-xs font-semibold text-white">Take away more<input type="range" min={4} max={100} value={strength} disabled={busy} onChange={(event) => setStrength(Number(event.target.value))} onPointerUp={(event) => void cut(Number(event.currentTarget.value))} onKeyUp={(event) => void cut(Number(event.currentTarget.value))} className="h-10 min-w-0 flex-1 accent-orange-600" /></label>}
          {error && <p role="alert" className="text-xs font-semibold text-red-200">{error}</p>}
          <p className="text-xs text-slate-300">{cutNow || frame.cut ? 'Cutting out works best with a plain background, such as a plate on a white table.' : 'Drag the photo to move it. Pinch or turn the mouse wheel to zoom.'}</p>
        </div>
        {scene && <div className="min-w-0"><p className="mb-2 text-xs font-semibold text-white">On your board</p><canvas ref={board} width={tall ? 1080 : 1600} height={tall ? 1920 : 900} role="img" aria-label="The board with this photo" className={`block rounded-lg ${tall ? 'mx-auto max-h-[calc(100dvh-7rem)] w-auto max-w-full' : 'w-full'}`} /></div>}
      </div>
    </LargeView>
  );
};

/** Choosing a photo opens the editor at once. Close without "Use this photo" puts back what was there before. */
export function usePhotoEditor(value: string, onChange: (value: string) => void, name: string): { choose: (file: File) => Promise<boolean>; adjust: () => void; editor: React.ReactNode; error: string } {
  const [before, setBefore] = useState<string | null>(null), [error, setError] = useState('');
  const choose = async (file: File) => { setError(''); try { const photo = await readPhoto(file); setBefore(value); onChange(photo); return true; } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not read that picture.'); return false; } };
  const editor = before !== null && isPhoto(value) ? <PhotoEditor key={before === value ? 'same' : 'new'} value={value} name={name} onDone={(next) => { onChange(next); setBefore(null); }} onCancel={() => { onChange(before); setBefore(null); }} /> : null;
  return { choose, adjust: () => setBefore(value), editor, error };
}

const SECOND = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50';
/** One photo or logo of the board: add, adjust, change, remove. */
export const PhotoField: React.FC<{ label: string; add: string; value: string; onChange: (value: string) => void }> = ({ label, add, value, onChange }) => {
  const input = useRef<HTMLInputElement>(null), photo = usePhotoEditor(value, onChange, label.replace(/ \(optional\)$/, ''));
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-700">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        {value && <img src={pictureUrl(value)} alt="" className="h-10 w-14 rounded-lg border border-slate-200 bg-slate-100 object-contain" />}
        <button type="button" onClick={() => input.current?.click()} className={SECOND}><ImagePlus className="h-4 w-4" aria-hidden="true" />{value ? 'Change' : add}</button>
        {value && <><button type="button" onClick={photo.adjust} className={SECOND}><Crop className="h-4 w-4" aria-hidden="true" />Crop and adjust</button><button type="button" aria-label={`Remove: ${label}`} onClick={() => onChange('')} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"><X className="h-4 w-4" aria-hidden="true" /></button></>}
      </div>
      {photo.error && <p role="alert" className="mt-1.5 text-xs font-semibold text-red-700">{photo.error}</p>}
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void photo.choose(file); }} />
      {photo.editor}
    </div>
  );
};
