import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Pencil, Play, Plus, Square, Undo2, Video } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle, heading } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import ui from '../../../locales/packs/whiteboardrec.ui.en.json';
import face from '../../../locales/packs/screenrec.ui.en.json';
import starters from '../../../locales/packs/whiteboardrec.examples.en.json';
import { Board, BOARD_SIZE, PEN_ROLES, PEN_WIDTH, TEXT_SIZE, penColor, sampleStrokes, type Page, type BoardId, type PenRole, type ShapeId, type ToolId, type WidthId, type TextSizeId } from '../../../lib/whiteboard/board';
import { bubbleBox, drawBubble, type BubbleOptions, type BubbleShapeId, type BubbleSizeId, type CornerId } from '../../../lib/screenrec/session';
import { pickRecorderMime, startTake, stopStream, type Take } from '../../../lib/teleprompter/session';
import { TeachingTools, TEACH_DEFAULTS, MODES, type Mode, type Teach } from './TeachingTools';
import { MakerSection } from '../../common/MakerSection';
import { MediaLayout, MediaPanel } from '../media/MediaLayout';
import { ToolNotes } from '../../common/ToolNotes';
import { buttonClass } from '../../common/styles';

const STORAGE_KEY = 'mdu_whiteboard_rec_v1';
interface Saved { board: BoardId; shape: ShapeId; width: WidthId; voice: boolean; bubble: BubbleOptions; fullscreen: boolean }
type StarterId = keyof typeof starters;
const STARTER_IDS = Object.keys(starters) as StarterId[];
const DEFAULTS: Saved = { board: 'white', shape: 'wide', width: 'medium', voice: true, fullscreen: true, bubble: { show: false, corner: 'br', size: 'medium', shape: 'circle', mirror: true } };
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null;
    if (raw && typeof raw.board === 'string') return { ...DEFAULTS, ...raw, bubble: { ...DEFAULTS.bubble, ...(raw.bubble ?? {}) } };
  } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

/** Draw on a board with your finger or a pen while you talk, and save a video of the drawing with your voice. */
export const WhiteboardRecorder: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const { board: look, shape, width, voice, bubble, fullscreen } = saved;
  const size = BOARD_SIZE[shape];
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useMemo(() => new Board(size.width, size.height), [size.width, size.height]);
  const [tool, setTool] = useState<ToolId>('main');
  const [teach, setTeach] = useState<Teach>(TEACH_DEFAULTS);
  const pagesData = useRef<Page[]>([{ strokes: [], image: null }]);
  const [pageCount, setPageCount] = useState(1);
  const [pageIndex, setPageIndex] = useState(0);
  const [hasPicture, setHasPicture] = useState(false);
  const pictureUrl = useRef<string | null>(null);
  const [strokes, setStrokes] = useState(0);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState('');
  const [full, setFull] = useState(false);
  const [pensOpen, setPensOpen] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const realFull = useRef(false);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);
  const output = useResultFile();
  const take = useRef<Take | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const camera = useRef<{ stream: MediaStream; video: HTMLVideoElement } | null>(null);
  const clockStart = useRef(0);
  const clockBase = useRef(0);
  const drawing = useRef(false);
  const choice = useMemo(() => pickRecorderMime(), []);
  const supported = choice !== null && typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype;

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ } }, [saved]);
  const repaint = () => {
    const ctx = canvas.current?.getContext('2d'); if (!ctx) return;
    board.compose(ctx, look);
    if (!bubble.show) return;
    if (camera.current) { drawBubble(ctx, camera.current.video, board.width, board.height, bubble); return; }
    // Not recording yet: a dashed circle shows where the face will be.
    const { x, y, d } = bubbleBox(board.width, board.height, bubble);
    ctx.save(); ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = look === 'chalk' || look === 'black' ? '#e2e8f0' : '#64748b'; ctx.beginPath();
    if (bubble.shape === 'circle') ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2); else ctx.roundRect(x, y, d, d, d * 0.18);
    ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = ctx.strokeStyle; ctx.font = `${Math.round(d * 0.14)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ui.bubblePlaceholder, x + d / 2, y + d / 2); ctx.restore();
  };
  useEffect(() => { board.setTheme(look); repaint(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, look, shape, bubble.show, bubble.corner, bubble.size, bubble.shape]);
  useEffect(() => { if (!recording) return undefined; const timer = window.setInterval(repaint, 40); return () => window.clearInterval(timer); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, board, look]);
  useEffect(() => { if (!recording || paused) return undefined; const timer = window.setInterval(() => setSeconds(clockBase.current + (performance.now() - clockStart.current) / 1000), 250); return () => window.clearInterval(timer); }, [recording, paused]);
  const closeCamera = () => { stopStream(camera.current?.stream ?? null); camera.current = null; };
  useEffect(() => () => { void take.current?.stop(); stopStream(mic.current); closeCamera(); void wake.current?.release().catch(() => undefined); if (pictureUrl.current) URL.revokeObjectURL(pictureUrl.current); }, []);

  /** Full screen: the real browser full screen where it exists, and always a page-sized cover, so phones that cannot do the real one still work. */
  const enterFull = () => {
    setFull(true); setPensOpen(false);
    const element = stage.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    try { const asked = element?.requestFullscreen?.({ navigationUI: 'hide' }); if (asked) void asked.then(() => { realFull.current = true; }).catch(() => undefined); else element?.webkitRequestFullscreen?.(); } catch { /* the cover is enough */ }
  };
  const exitFull = () => { realFull.current = false; setFull(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); };
  useEffect(() => {
    // Esc (or the browser's own way out) leaves full screen but keeps the recording going in the normal view.
    const onChange = () => { if (!document.fullscreenElement && realFull.current) { realFull.current = false; setFull(false); } };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  useEffect(() => {
    if (!full) return undefined;
    const before = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const measure = () => setPortrait(window.innerHeight > window.innerWidth); measure(); window.addEventListener('resize', measure);
    return () => { document.body.style.overflow = before; window.removeEventListener('resize', measure); };
  }, [full]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - rect.left) / rect.width) * board.width, ((event.clientY - rect.top) / rect.height) * board.height];
  };
  /** The kind of mark in use: the eraser is always free-hand, so choosing it overrides a shape. */
  const active: Mode = tool === 'eraser' && teach.mode !== 'laser' ? 'free' : teach.mode;
  const down = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId); output.clear();
    const [x, y] = point(event);
    const role = tool === 'eraser' ? 'main' : tool;
    if (active === 'laser') { drawing.current = true; board.pointLaser([x, y]); repaint(); return; }
    if (active === 'text') {
      if (!teach.text.trim()) { setMessage(ui.textNeeded); return; }
      setMessage(''); board.addText(role, teach.text.trim(), TEXT_SIZE[teach.textSize as TextSizeId], x, y); setStrokes(board.strokes.length); repaint(); return;
    }
    if (active === 'aid') { board.addAid(role, teach.aid, PEN_WIDTH[width as WidthId], x, y); setStrokes(board.strokes.length); repaint(); return; }
    drawing.current = true;
    if (active === 'free') board.begin(tool, PEN_WIDTH[width as WidthId], x, y); else board.beginShape(active, role, PEN_WIDTH[width as WidthId], teach.fill, x, y);
    repaint();
  };
  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const events = (event.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? [];
    const rect = event.currentTarget.getBoundingClientRect();
    for (const item of events.length > 0 ? events : [event.nativeEvent as PointerEvent]) {
      const x = ((item.clientX - rect.left) / rect.width) * board.width, y = ((item.clientY - rect.top) / rect.height) * board.height;
      if (active === 'laser') board.pointLaser([x, y]); else if (active === 'free') board.extend(x, y); else board.extendShape(x, y);
    }
    repaint();
  };
  const up = () => {
    if (!drawing.current) return; drawing.current = false;
    if (active === 'laser') { if (!recording) board.pointLaser(null); repaint(); return; }
    if (active === 'free') board.finish(); else board.finishShape();
    setStrokes(board.strokes.length); repaint();
  };

  const change = (patch: Partial<Saved>) => { output.clear(); setSaved((current) => ({ ...current, ...patch })); };
  const applyStarter = (id: StarterId) => { const s = starters[id]; const next: Saved = { board: s.board as BoardId, shape: s.shape as ShapeId, width: s.width as WidthId, voice: s.voice, bubble, fullscreen }; if (next.shape !== shape) setStrokes(0); change(next); };
  const activeStarter = STARTER_IDS.find((id) => (['board', 'shape', 'width', 'voice'] as const).every((field) => starters[id][field] === saved[field])) ?? '';
  const undo = () => { if (board.undo()) { setStrokes(board.strokes.length); repaint(); } };
  const clear = () => { board.clear(); setStrokes(0); repaint(); };
  const savePage = () => { pagesData.current[pageIndex] = board.getPage(); };
  const showPage = (index: number) => { board.setPage(pagesData.current[index]!); setPageIndex(index); setStrokes(board.strokes.length); setHasPicture(board.image !== null); repaint(); };
  const goPage = (index: number) => { if (index < 0 || index >= pageCount || index === pageIndex) return; output.clear(); savePage(); showPage(index); };
  const newPage = () => { output.clear(); savePage(); pagesData.current.splice(pageIndex + 1, 0, { strokes: [], image: null }); setPageCount(pagesData.current.length); showPage(pageIndex + 1); };
  const deletePage = () => {
    if (pagesData.current.length < 2) { clear(); removePicture(); return; }
    pagesData.current.splice(pageIndex, 1); setPageCount(pagesData.current.length); showPage(Math.min(pageIndex, pagesData.current.length - 1));
  };
  const removePicture = () => { board.setImage(null); setHasPicture(false); if (pictureUrl.current) { URL.revokeObjectURL(pictureUrl.current); pictureUrl.current = null; } repaint(); };
  const addPicture = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file); const image = new Image();
    image.onload = () => { if (pictureUrl.current) URL.revokeObjectURL(pictureUrl.current); pictureUrl.current = url; board.setImage(image); setHasPicture(true); output.clear(); repaint(); };
    image.onerror = () => { URL.revokeObjectURL(url); setMessage(ui.pictureFailed); };
    image.src = url;
  };
  const addSample = () => { board.add(sampleStrokes(board.width, board.height)); setStrokes(board.strokes.length); repaint(); };

  const begin = async () => {
    const element = canvas.current; if (!element || !choice) return;
    setMessage(''); output.clear();
    if (fullscreen) enterFull(); // asked first, while the tap still counts as a person's action
    let sound: MediaStream | null = null;
    if (voice) { try { sound = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { exitFull(); setMessage(ui.denied); return; } }
    mic.current = sound;
    if (bubble.show) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
        const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream;
        await video.play().catch(() => undefined);
        if (!video.videoWidth) await new Promise<void>((resolve) => { video.addEventListener('loadedmetadata', () => resolve(), { once: true }); window.setTimeout(resolve, 4000); });
        camera.current = { stream, video };
      } catch { stopStream(sound); mic.current = null; exitFull(); setMessage(ui.cameraBlocked); return; }
    }
    repaint();
    const picture = element.captureStream(30);
    const mixed = new MediaStream([...picture.getVideoTracks(), ...(sound?.getAudioTracks() ?? [])]);
    take.current = startTake(mixed, choice);
    clockBase.current = 0; clockStart.current = performance.now(); setSeconds(0); setPaused(false); setRecording(true);
    try { const lock = await (navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen'); if (lock) wake.current = lock; } catch { /* the screen may sleep; the recording still works */ }
  };
  const pause = () => { if (paused) { take.current?.resume(); clockStart.current = performance.now(); setPaused(false); } else { take.current?.pause(); clockBase.current += (performance.now() - clockStart.current) / 1000; setPaused(true); } };
  const stop = async () => {
    const current = take.current; if (!current) return;
    take.current = null; setRecording(false); setPaused(false); exitFull(); void wake.current?.release().catch(() => undefined); wake.current = null;
    try {
      const done = await current.stop(); stopStream(mic.current); mic.current = null; closeCamera(); repaint();
      if (done.seconds < 1.5 || done.blob.size === 0) { setMessage(ui.tooShort); return; }
      output.set(done.blob, generateFileName('whiteboard', done.extension), { detail: `${clock(done.seconds)}, ${formatBytes(done.blob.size)}`, key: done.extension });
    } catch { closeCamera(); setMessage(ui.failed); }
  };
  const startAgain = () => { board.setPage({ strokes: [], image: null }); pagesData.current = [board.getPage()]; setPageCount(1); setPageIndex(0); removePicture(); setTeach(TEACH_DEFAULTS); setStrokes(0); setTool('main'); output.clear(); setMessage(''); setSaved(DEFAULTS); repaint(); };

  const dark = look === 'chalk' || look === 'black';
  const swatch = (role: PenRole) => penColor(look, role);
  const aspect = size.width / size.height;
  return (
    <MediaLayout
      options={<>
        {!supported && <Note>{ui.unsupported}</Note>}
        <MakerSection step={1} title={ui.start} summary={activeStarter ? starters[activeStarter as StarterId].label : ui.summaryOwn} openAlways openOnDesktop rememberAs="whiteboard-1">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.starters}</p>
              <ChoiceButtons label={ui.starters} value={activeStarter} onChange={(value) => applyStarter(value as StarterId)} options={STARTER_IDS.map((id) => ({ value: id, label: starters[id].label }))} />
              <p className="mt-1 text-xs text-slate-500">{activeStarter ? starters[activeStarter].hint : ui.startersHint}</p></div>
            <button type="button" onClick={addSample} disabled={recording} className={buttonClass}>{ui.sample}</button>
          </div>
        </MakerSection>
        <MakerSection step={2} title={ui.board} summary={ui.summaryPages.replace('{n}', String(pageCount))} openAlways openOnDesktop rememberAs="whiteboard-2">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">{ui.boardHint}</p>
            <TeachingTools value={teach} onChange={(patch) => { if (patch.mode && tool === 'eraser' && patch.mode !== 'free') setTool('main'); setMessage(''); setTeach((current) => ({ ...current, ...patch })); }} />
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={ui.pen}>
              {PEN_ROLES.map((role) => (
                <button key={role} type="button" aria-pressed={tool === role} aria-label={ui.pens[role]} title={ui.pens[role]} onClick={() => setTool(role)}
                  className={`h-10 w-10 rounded-full border-2 ${tool === role ? 'border-orange-600' : dark ? 'border-slate-300' : 'border-slate-200'}`} style={{ background: swatch(role) }} />
              ))}
              <button type="button" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')} className={`min-h-10 rounded-xl border px-3 text-xs font-bold ${tool === 'eraser' ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700'}`}>{ui.eraser}</button>
            </div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.thickness}</p>
              <ChoiceButtons label={ui.thickness} value={width} onChange={(value) => change({ width: value as WidthId })} options={names(ui.widths)} /></div>
            <div ref={stage} className={full ? 'fixed inset-0 z-[100] flex flex-col items-center justify-center gap-2 bg-slate-900 p-2' : ''}>
              <div className="mx-auto" style={{ width: full ? `min(100%, calc((100dvh - ${pensOpen ? '13.5rem' : '5.5rem'}) * ${aspect}))` : `min(100%, ${70 * aspect}vh)` }}>
                <canvas ref={canvas} width={size.width} height={size.height} role="img" aria-label={ui.boardLabel} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                  className="block h-auto w-full touch-none rounded-xl border border-slate-300" style={{ aspectRatio: `${size.width} / ${size.height}`, cursor: 'crosshair', touchAction: 'none' }} />
              </div>
              {full && (
                <div role="group" aria-label={ui.fullBar} className="w-full max-w-3xl space-y-2">
                  {portrait && shape === 'wide' && <p className="text-center text-xs text-slate-300">{ui.turnPhone}</p>}
                  {pensOpen && (
                    <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label={ui.pen}>
                      {PEN_ROLES.map((role) => (
                        <button key={role} type="button" aria-pressed={tool === role} aria-label={ui.pens[role]} onClick={() => setTool(role)}
                          className={`h-10 w-10 rounded-full border-2 ${tool === role ? 'border-orange-400 ring-2 ring-orange-300' : 'border-slate-300'}`} style={{ background: swatch(role) }} />
                      ))}
                      <button type="button" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')} className={`min-h-10 rounded-xl border px-3 text-xs font-bold ${tool === 'eraser' ? 'border-orange-300 bg-orange-100 text-orange-900' : 'border-slate-500 bg-slate-800 text-white'}`}>{ui.eraser}</button>
                      <button type="button" onClick={undo} disabled={strokes === 0} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-500 bg-slate-800 px-3 text-xs font-bold text-white disabled:opacity-40"><Undo2 className="h-4 w-4" aria-hidden="true" />{ui.undo}</button>
                    </div>
                  )}
                  {pensOpen && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label={ui.tools}>
                      {MODES.map((id) => (
                        <button key={id} type="button" aria-pressed={teach.mode === id} onClick={() => { if (tool === 'eraser' && id !== 'free') setTool('main'); setMessage(''); setTeach((current) => ({ ...current, mode: id })); }}
                          className={`min-h-10 rounded-lg border px-2.5 text-xs font-bold ${teach.mode === id ? 'border-orange-300 bg-orange-100 text-orange-900' : 'border-slate-500 bg-slate-800 text-white'}`}>{(ui.modes as Record<string, string>)[id]}</button>
                      ))}
                      <span className="mx-1 text-xs font-bold text-slate-300" aria-live="polite">{ui.pageOf.replace('{page}', String(pageIndex + 1)).replace('{total}', String(pageCount))}</span>
                      <button type="button" onClick={() => goPage(pageIndex - 1)} disabled={pageIndex === 0} aria-label={ui.prevPage} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-500 bg-slate-800 text-white disabled:opacity-40"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => goPage(pageIndex + 1)} disabled={pageIndex >= pageCount - 1} aria-label={ui.nextPage} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-500 bg-slate-800 text-white disabled:opacity-40"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
                      <button type="button" onClick={newPage} aria-label={ui.newPage} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-500 bg-slate-800 text-white"><Plus className="h-4 w-4" aria-hidden="true" /></button>
                    </div>
                  )}
                  {message && <p className="text-center text-xs font-semibold text-orange-200">{message}</p>}
                  <div className="flex items-center justify-center gap-2">
                    <button type="button" onClick={() => void stop()} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-sm font-bold text-white"><Square className="h-4 w-4 fill-white" aria-hidden="true" />{ui.stopShort}</button>
                    <button type="button" onClick={pause} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-800 px-3 text-sm font-bold text-white">{paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}{paused ? ui.resume : ui.pause}</button>
                    <span className="flex items-center gap-1.5 text-sm font-bold tabular-nums text-white"><span className={`h-2.5 w-2.5 rounded-full bg-red-500 ${paused ? '' : 'animate-pulse'}`} />{clock(seconds)}</span>
                    <button type="button" onClick={() => setPensOpen((open) => !open)} aria-expanded={pensOpen} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-800 px-3 text-sm font-bold text-white"><Pencil className="h-4 w-4" aria-hidden="true" />{pensOpen ? ui.pensClose : ui.pensOpen}</button>
                    <button type="button" onClick={exitFull} aria-label={ui.exitFull} title={ui.exitFull} className="inline-flex min-h-10 min-w-11 items-center justify-center rounded-lg border border-slate-500 bg-slate-800 text-white"><Minimize2 className="h-4 w-4" aria-hidden="true" /></button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={undo} disabled={strokes === 0} className={buttonClass}><Undo2 className="h-4 w-4" aria-hidden="true" />{ui.undo}</button>
              <ConfirmButton label={ui.clear} confirmLabel={ui.clearConfirm} onConfirm={clear} disabled={strokes === 0} />
            </div>
            <div className="space-y-1" role="group" aria-label={ui.pages}>
              <p className="text-xs font-semibold text-slate-700">{ui.pages}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => goPage(pageIndex - 1)} disabled={pageIndex === 0} aria-label={ui.prevPage} className={buttonClass}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
                <span className="min-w-24 text-center text-xs font-bold text-slate-800" aria-live="polite">{ui.pageOf.replace('{page}', String(pageIndex + 1)).replace('{total}', String(pageCount))}</span>
                <button type="button" onClick={() => goPage(pageIndex + 1)} disabled={pageIndex >= pageCount - 1} aria-label={ui.nextPage} className={buttonClass}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" onClick={newPage} className={buttonClass}><Plus className="h-4 w-4" aria-hidden="true" />{ui.newPage}</button>
                <ConfirmButton label={ui.deletePage} confirmLabel={ui.deletePageConfirm} onConfirm={deletePage} disabled={pageCount < 2 && strokes === 0 && !hasPicture} />
              </div>
              <p className="text-xs text-slate-500">{ui.pagesHint}</p>
            </div>
            <div>
              <div className="mt-3 space-y-3">
                <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.background}</p>
                  <ChoiceButtons label={ui.background} value={look} onChange={(value) => change({ board: value as BoardId })} options={names(ui.boards)} /></div>
                <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.picture}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`${buttonClass} cursor-pointer`}>{ui.addPicture}<input type="file" accept="image/*" className="sr-only" onChange={(event) => { addPicture(event.target.files?.[0]); event.target.value = ''; }} /></label>
                    {hasPicture && <button type="button" onClick={removePicture} className={buttonClass}>{ui.removePicture}</button>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{ui.pictureHint}</p></div>
                <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.shape}</p>
                  <ChoiceButtons label={ui.shape} value={shape} onChange={(value) => { if (recording || value === shape) return; board.clear(); board.setImage(null); pagesData.current = [{ strokes: board.strokes, image: null }]; setPageCount(1); setPageIndex(0); setHasPicture(false); setStrokes(0); change({ shape: value as ShapeId }); }} options={names(ui.shapes)} />
                  <p className="mt-1 text-xs text-slate-500">{ui.shapeHint}</p></div>
                <Toggle label={ui.voice} hint={ui.voiceHint} checked={voice} onChange={(value) => { if (!recording) change({ voice: value }); }} />
                <Toggle label={ui.fullscreen} hint={ui.fullscreenHint} checked={fullscreen} onChange={(value) => { if (!recording) change({ fullscreen: value }); }} />
                <Toggle label={face.face} hint={face.faceHint} checked={bubble.show} onChange={(value) => { if (!recording) change({ bubble: { ...bubble, show: value } }); }} />
                {bubble.show && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500">{ui.bubbleHint}</p>
                    <div><p className="mb-1 text-xs font-semibold text-slate-700">{face.corner}</p>
                      <ChoiceButtons label={face.corner} value={bubble.corner} onChange={(value) => { if (!recording) change({ bubble: { ...bubble, corner: value as CornerId } }); }} options={names(face.corners)} /></div>
                    <div><p className="mb-1 text-xs font-semibold text-slate-700">{face.bubbleSize}</p>
                      <ChoiceButtons label={face.bubbleSize} value={bubble.size} onChange={(value) => { if (!recording) change({ bubble: { ...bubble, size: value as BubbleSizeId } }); }} options={names(face.sizes)} /></div>
                    <div><p className="mb-1 text-xs font-semibold text-slate-700">{face.shape}</p>
                      <ChoiceButtons label={face.shape} value={bubble.shape} onChange={(value) => { if (!recording) change({ bubble: { ...bubble, shape: value as BubbleShapeId } }); }} options={names(face.shapes)} /></div>
                    <Toggle label={face.mirror} hint={face.mirrorHint} checked={bubble.mirror} onChange={(value) => { if (!recording) change({ bubble: { ...bubble, mirror: value } }); }} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </MakerSection>
        <ToolNotes folded items={[ui.notSaved]} />
      </>}
      panel={(
        <MediaPanel title="Recorder">
            <h2 className={heading}>{ui.record}</h2>
            <p className="text-xs text-slate-500">{ui.recordHint}</p>
            {message && <Note>{message}</Note>}
            {recording && <p className="flex items-center gap-2 text-sm font-bold text-slate-900"><span className={`h-2.5 w-2.5 rounded-full bg-red-500 ${paused ? '' : 'animate-pulse'}`} />{paused ? ui.paused : ui.recording} {clock(seconds)}</p>}
            {recording
              ? <div className="space-y-2">{!full && <button type="button" onClick={enterFull} className={`${buttonClass} w-full`}><Maximize2 className="h-4 w-4" aria-hidden="true" />{ui.goFull}</button>}<button type="button" onClick={pause} className={`${buttonClass} w-full`}>{paused ? <><Play className="h-4 w-4" aria-hidden="true" />{ui.resume}</> : <><Pause className="h-4 w-4" aria-hidden="true" />{ui.pause}</>}</button>
                <MainActionButton onClick={() => void stop()}><Square className="h-5 w-5" aria-hidden="true" />{ui.stopSave}</MainActionButton></div>
              : <MainActionButton onClick={() => void begin()} disabled={!supported}><Video className="h-5 w-5" aria-hidden="true" />{ui.begin}</MainActionButton>}
            {output.result && (
              <div className="space-y-2 rounded-xl border border-green-200 bg-green-50 p-3">
                <details className="rounded-lg border border-slate-200 bg-white p-2"><summary className="cursor-pointer text-xs font-semibold text-slate-700">Watch the saved video</summary><video src={output.result.url} controls playsInline className="mx-auto mt-2 max-h-[50vh] w-full max-w-md rounded-lg bg-black" style={{ aspectRatio: `${size.width} / ${size.height}` }} /></details>
                <p className="text-xs text-slate-700">{output.result.key === 'mp4' ? ui.mp4Note : ui.webmNote}</p>
                <SaveResult href={output.result.url} name={output.result.name} label={ui.ready} saveLabel={ui.saveVideo} detail={output.result.detail} />
              </div>
            )}
            <div className="flex flex-wrap gap-2"><ConfirmButton label={ui.startAgain} confirmLabel={ui.startAgainConfirm} onConfirm={startAgain} disabled={recording} /></div>
        </MediaPanel>
      )}
    />
  );
};

export default WhiteboardRecorder;
