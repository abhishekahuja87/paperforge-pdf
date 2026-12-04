import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize, Pause, Play, Pointer, X } from 'lucide-react';
import { NumberField } from '../../common/FieldKit';
import type { DeckModel } from '../../../lib/pptx/model';
import T from '../../../locales/packs/ppt.text.en.json';
import { SlideView } from './DeckPreview';

const c = T.common;
const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n', 'N']);
const BACK_KEYS = new Set(['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p', 'P']);
/** Many clickers and Bluetooth pens send these media or browser keys instead. */
const EXTRA_NEXT = new Set(['MediaTrackNext', 'BrowserForward']);
const EXTRA_BACK = new Set(['MediaTrackPrevious', 'BrowserBack']);
const keyName = (key: string) => (key === ' ' ? 'Space' : key);

/** Full-screen slide show for the deck being made: keys, clicker or pen, tap and swipe, and an optional timer that moves on by itself. Nothing is saved or sent. */
export const DeckPresenter: React.FC<{ deck: DeckModel; onClose: () => void }> = ({ deck, onClose }) => {
  const total = deck.slides.length;
  const [started, setStarted] = useState(false);
  const [auto, setAuto] = useState(false);
  const [seconds, setSeconds] = useState(8);
  const [loop, setLoop] = useState(false);
  const [index, setIndex] = useState(0);
  const [running, setRunning] = useState(true);
  const [black, setBlack] = useState(false);
  const [laser, setLaser] = useState(false);
  const [bar, setBar] = useState(true);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [tested, setTested] = useState('');
  const [left, setLeft] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const idle = useRef<number | undefined>(undefined);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const atEnd = index >= total - 1;

  const go = useCallback((to: number) => {
    setBlack(false);
    setIndex((now) => { const next = Math.max(0, Math.min(total - 1, typeof to === 'number' ? to : now)); return next; });
  }, [total]);
  const next = useCallback(() => {
    setBlack(false);
    setIndex((now) => (now < total - 1 ? now + 1 : loop && auto ? 0 : now));
  }, [total, loop, auto]);
  const back = useCallback(() => { setBlack(false); setIndex((now) => Math.max(0, now - 1)); }, []);
  const leave = useCallback(() => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); onClose(); }, [onClose]);
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void stage.current?.requestFullscreen?.().catch(() => undefined);
  }, []);

  // Keys and clickers. Before the show starts they only show which key was sent.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (!started) {
        if (target && /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) return;
        const kind = NEXT_KEYS.has(event.key) || EXTRA_NEXT.has(event.key) ? 'next' : BACK_KEYS.has(event.key) || EXTRA_BACK.has(event.key) ? 'back' : event.key === 'Escape' ? '' : 'other';
        if (kind === 'next') setTested(c.presentTestNext.replace('{key}', keyName(event.key)));
        else if (kind === 'back') setTested(c.presentTestBack.replace('{key}', keyName(event.key)));
        else if (kind === 'other') setTested(c.presentTestOther.replace('{key}', keyName(event.key)));
        if (event.key === 'Escape') onClose();
        return;
      }
      if (event.key === 'Escape') { event.preventDefault(); leave(); return; }
      if (NEXT_KEYS.has(event.key) || EXTRA_NEXT.has(event.key)) { event.preventDefault(); next(); }
      else if (BACK_KEYS.has(event.key) || EXTRA_BACK.has(event.key)) { event.preventDefault(); back(); }
      else if (event.key === 'Home') { event.preventDefault(); go(0); }
      else if (event.key === 'End') { event.preventDefault(); go(total - 1); }
      else if (event.key === 'b' || event.key === 'B' || event.key === '.') setBlack((now) => !now);
      else if (event.key === 'l' || event.key === 'L') setLaser((now) => !now);
      else if (event.key === 'f' || event.key === 'F') toggleFull();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, next, back, go, total, leave, onClose, toggleFull]);

  // Keep the page still behind the show and the screen awake.
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, []);
  useEffect(() => {
    if (!started) return undefined;
    let lock: WakeLockSentinel | null = null;
    void navigator.wakeLock?.request('screen').then((sentinel) => { lock = sentinel; }).catch(() => undefined);
    return () => { void lock?.release().catch(() => undefined); };
  }, [started]);

  // The timer: counts down on each slide, then moves on. Paused on a black screen, by the button, and at the end unless it loops.
  const timed = started && auto && running && !black && (!atEnd || loop);
  useEffect(() => {
    if (!timed) { setLeft(0); return undefined; }
    const begin = performance.now();
    const length = seconds * 1000;
    let frame = 0;
    const tick = () => {
      const spent = performance.now() - begin;
      if (spent >= length) { next(); return; }
      setLeft(1 - spent / length);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [timed, index, seconds, next]);

  // The control bar and the mouse pointer rest after a few quiet seconds.
  const wake = useCallback(() => {
    setBar(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setBar(false), 3000);
  }, []);
  useEffect(() => { if (started) wake(); return () => window.clearTimeout(idle.current); }, [started, wake]);

  const onPointerMove = (event: React.PointerEvent) => {
    wake();
    if (laser && stage.current) { const box = stage.current.getBoundingClientRect(); setPointer({ x: event.clientX - box.left, y: event.clientY - box.top }); }
  };
  const onClick = (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest('[data-bar]')) return;
    const share = event.clientX / window.innerWidth;
    if (share < 0.3) back(); else next();
  };

  if (!started) {
    return (
      <div role="dialog" aria-modal="true" aria-label={c.presentTitle} className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4">
        <div className="max-h-full w-full max-w-md space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">{c.presentTitle}</h2>
            <button type="button" onClick={onClose} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label={c.presentCancel}><X className="h-5 w-5" aria-hidden="true" /></button>
          </div>
          <p className="text-sm text-slate-700">{c.presentIntro}</p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900">
            <input type="checkbox" checked={auto} onChange={(event) => setAuto(event.target.checked)} className="h-5 w-5 accent-orange-500" />{c.presentAuto}
          </label>
          {auto && (
            <div className="space-y-3 rounded-xl bg-slate-50 p-3">
              <NumberField label={c.presentSeconds} value={seconds} min={2} max={300} onChange={setSeconds} />
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-slate-900">
                <input type="checkbox" checked={loop} onChange={(event) => setLoop(event.target.checked)} className="h-5 w-5 accent-orange-500" />{c.presentLoop}
              </label>
            </div>
          )}
          <div className="rounded-xl border border-dashed border-slate-300 p-3">
            <p className="text-sm font-bold text-slate-900">{c.presentTest}</p>
            <p className="mt-1 text-xs text-slate-600">{c.presentTestHint}</p>
            {tested && <p role="status" className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">{tested}</p>}
          </div>
          <p className="text-xs text-slate-600">{c.presentKeys}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" autoFocus onClick={() => { setIndex(0); setStarted(true); }} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white hover:bg-orange-600"><Play className="h-4 w-4" aria-hidden="true" />{c.presentStart}</button>
            <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">{c.presentCancel}</button>
          </div>
        </div>
      </div>
    );
  }

  const slide = deck.slides[index]!;
  const iconButton = 'inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-40';
  return (
    <div ref={stage} role="dialog" aria-modal="true" aria-label={c.presentTitle} onPointerMove={onPointerMove} onClick={onClick}
      onTouchStart={(event) => { const t = event.touches[0]!; swipe.current = { x: t.clientX, y: t.clientY }; }}
      onTouchEnd={(event) => {
        const from = swipe.current; swipe.current = null; if (!from) return;
        const t = event.changedTouches[0]!; const dx = t.clientX - from.x; const dy = t.clientY - from.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { event.preventDefault(); if (dx < 0) next(); else back(); }
      }}
      className="fixed inset-0 z-50 flex select-none items-center justify-center bg-black" style={{ cursor: bar || laser ? (laser ? 'none' : 'default') : 'none', touchAction: 'pan-y' }}>
      <div className="aspect-video" style={{ width: 'min(100vw, calc(100vh * 16 / 9))' }}>
        <SlideView slide={slide} theme={deck.theme} />
      </div>
      {black && <div className="absolute inset-0 bg-black" aria-hidden="true" />}
      {laser && pointer && <span aria-hidden="true" className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500/90 shadow-[0_0_14px_6px_rgba(239,68,68,0.55)]" style={{ left: pointer.x, top: pointer.y }} />}
      {timed && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/10"><div className="h-full bg-orange-500" style={{ width: `${left * 100}%` }} /></div>}
      {atEnd && !loop && auto && <p role="status" className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">{c.presentEnd}</p>}
      <div data-bar className={`absolute inset-x-0 bottom-3 flex justify-center px-3 transition-opacity ${bar ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <div className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full bg-black/60 px-3 py-2 backdrop-blur">
          <button type="button" onClick={back} disabled={index === 0} className={iconButton} aria-label={c.presentPrev}><ChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
          <span className="min-w-[4.5rem] text-center text-xs font-semibold text-white" aria-live="polite">{c.presentCount.replace('{n}', String(index + 1)).replace('{total}', String(total))}</span>
          <button type="button" onClick={next} disabled={atEnd && !(loop && auto)} className={iconButton} aria-label={c.presentNext}><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
          {auto && <button type="button" onClick={() => setRunning((now) => !now)} className={iconButton} aria-label={running ? c.presentPause : c.presentPlay}>{running ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}</button>}
          <button type="button" onClick={() => setLaser((now) => !now)} aria-pressed={laser} className={`${iconButton} ${laser ? '!bg-orange-500' : ''}`} aria-label={c.presentLaser}><Pointer className="h-5 w-5" aria-hidden="true" /></button>
          <button type="button" onClick={toggleFull} className={iconButton} aria-label={c.presentFull}><Maximize className="h-5 w-5" aria-hidden="true" /></button>
          <button type="button" onClick={leave} className={iconButton} aria-label={c.presentExit}><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
};
