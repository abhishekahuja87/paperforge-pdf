import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { beep } from '../../../lib/screens/beep';
import { PHASE_COLOUR, type LookId } from '../../../lib/screens/timerLooks';
import { formatClock, type Theme, type TimedSlide } from '../../../lib/screens/timed';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { FLIP_CSS } from '../shared/flipCss';
import { ScreenShell } from './ScreenShell';

interface Props {
  slides: TimedSlide[];
  label: string;
  /** Start again from the first slide when the last timed slide ends. */
  loop?: boolean;
  showTimer: boolean;
  sound: boolean;
  /** Screen colours when a slide has no theme of its own. */
  theme: Theme;
  /** Optional logo or picture shown in a corner. */
  logo?: string;
  /** How the countdown looks. Leave out for the plain big number. */
  look?: LookId;
  onClose: () => void;
}

const TONE_SURFACE = {
  work: 'bg-gradient-to-br from-green-500 via-green-700 to-emerald-950 text-white',
  rest: 'bg-gradient-to-br from-sky-500 via-blue-700 to-indigo-950 text-white',
  ready: 'bg-gradient-to-br from-amber-500 via-orange-600 to-rose-800 text-white',
  info: '',
  reveal: 'bg-orange-600 text-white',
} as const;
/** The same phases on a flat colour, for the looks that draw big numbers. */
const FLAT_SURFACE = { work: 'bg-green-800 text-white', rest: 'bg-blue-900 text-white', ready: 'bg-orange-700 text-white' } as const;
/** The lighter colour that rises up the screen in the "rising colour" look. */
const RISE: Record<string, string> = { work: 'bg-green-600', rest: 'bg-blue-700', ready: 'bg-orange-600' };
const TONE_LABEL: Record<string, string> = { work: 'Work', rest: 'Rest', ready: 'Get ready' };

interface RingStyle { stroke: string; lowStroke: string; track: string; inner: string; glow?: string; label: string; number: string }

/** A ring that empties as the time runs out, with the time in the middle. */
const TimerRing: React.FC<{ remaining: number; total: number; low: boolean; label: string; look: RingStyle }> = ({ remaining, total, low, label, look }) => {
  const fraction = total > 0 ? Math.min(1, Math.max(0, remaining / total)) : 0;
  const circumference = 2 * Math.PI * 45;
  const clock = formatClock(remaining);
  const stroke = low ? look.lowStroke : look.stroke;
  return (
    <div role="timer" aria-label="Time left" className="relative mx-auto aspect-square w-[min(78vw,52vh,40rem)] shrink-0 [@media(max-height:520px)]:w-[min(60vw,40vh)]" style={{ containerType: 'size' }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90 overflow-visible" aria-hidden="true">
        <circle cx="50" cy="50" r="45" fill={look.inner} stroke={look.track} strokeWidth="5" />
        <circle cx="50" cy="50" r="45" fill="none" stroke={stroke} strokeWidth="5" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - fraction)} className="transition-[stroke-dashoffset] duration-200 ease-linear" style={look.glow ? { filter: `drop-shadow(0 0 ${low ? 6 : 4}px ${stroke})` } : undefined} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {label && <span className={`font-bold uppercase tracking-[0.25em] ${look.label}`} style={{ fontSize: '5cqw' }}>{label}</span>}
        <span className={`font-black leading-none tabular-nums ${look.number} ${low ? 'motion-safe:animate-pulse' : ''}`} style={{ fontSize: `${clock.length >= 6 ? 17 : clock.length === 5 ? 21 : 26}cqw` }}>{clock}</span>
      </div>
    </div>
  );
};

/** One player for every timed show: it follows a list of slides, counts down each one, and waits for a click when a slide has no time. */
export const TimedPlayer: React.FC<Props> = ({ slides, label, loop = false, showTimer, sound, theme: defaultTheme, logo, look, onClose }) => {
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(slides[0]?.seconds ?? 0);
  const [paused, setPaused] = useState(false);
  const lastTick = useRef(Date.now());
  const slide: TimedSlide = slides[Math.min(index, slides.length - 1)] ?? { key: 'end', title: '', seconds: 0, tone: 'info' };
  const last = index >= slides.length - 1;
  const timed = slide.seconds > 0;
  // A phone held upright gets a one-off tip: the timer is bigger on its side, and a tap anywhere pauses it.
  const [upright] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(orientation: portrait) and (max-width: 640px)').matches === true);
  const manual = useMemo(() => slides.every((entry) => entry.seconds === 0), [slides]);

  const go = useCallback((target: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, target));
    setIndex(next);
    setRemaining(slides[next]?.seconds ?? 0);
    lastTick.current = Date.now();
  }, [slides]);

  useEffect(() => {
    if (paused || !timed) return undefined;
    lastTick.current = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const elapsed = Math.min(1, (now - lastTick.current) / 1000);
      lastTick.current = now;
      setRemaining((value) => value - elapsed);
    }, 200);
    return () => window.clearInterval(id);
  }, [paused, timed, index]);

  useEffect(() => {
    if (!timed || remaining > 0) return;
    if (!last) go(index + 1);
    else if (loop) go(0);
  }, [remaining, timed, last, loop, index, go]);

  // A short beep for the last three seconds and a longer one when a new slide starts.
  const beeped = useRef(-1);
  useEffect(() => {
    if (!sound || !timed || paused) return;
    const whole = Math.ceil(remaining);
    if (whole >= 1 && whole <= 3 && beeped.current !== index * 10 + whole) { beeped.current = index * 10 + whole; beep(660, 120); }
  }, [sound, timed, paused, remaining, index]);
  useEffect(() => { if (sound && index > 0) beep(980, 320); }, [sound, index]);

  const onKey = useCallback((event: KeyboardEvent) => {
    if (event.key === 'ArrowRight' || (manual && (event.key === ' ' || event.key === 'Enter'))) { event.preventDefault(); go(index + 1); }
    else if (event.key === 'ArrowLeft') go(index - 1);
    else if (event.key === ' ') { event.preventDefault(); setPaused((value) => !value); }
  }, [go, index, manual]);

  const style = THEME_STYLES[slide.theme ?? defaultTheme];
  const phase = slide.tone === 'work' || slide.tone === 'rest' || slide.tone === 'ready' ? slide.tone : null;
  const toneSurface = phase && look === 'neon' ? 'bg-slate-950 text-white' : phase && look === 'clean' ? '' : phase && (look === 'digits' || look === 'fill') ? FLAT_SURFACE[phase] : TONE_SURFACE[slide.tone];
  const surface = toneSurface || style.surface;
  const muted = toneSurface || !style.onLight ? 'text-white/85' : style.muted;
  const progress = slides.length > 1 ? (index / (slides.length - 1)) * 100 : 100;
  const low = timed && slide.tone !== 'reveal' && remaining <= 3;
  const lowColour = !toneSurface && style.onLight ? 'text-red-600' : 'text-red-300';
  const btn = 'bg-black/20 hover:bg-black/30';
  const showRing = (look === 'ring' || look === 'neon' || look === 'clean') && showTimer && timed;
  const showRise = look === 'fill' && timed && phase !== null;
  const clean = look === 'clean' && phase !== null;
  const ringLook: RingStyle = look === 'neon' && phase
    ? { stroke: PHASE_COLOUR[phase].neon, lowStroke: '#fb7185', track: 'rgba(255,255,255,0.08)', inner: 'rgba(255,255,255,0.03)', glow: 'yes', label: 'text-white/70', number: 'text-white' }
    : clean && phase
      ? { stroke: PHASE_COLOUR[phase].clean, lowStroke: '#dc2626', track: '#e7e5e4', inner: '#fafaf9', label: 'text-stone-500', number: 'text-stone-900' }
      : { stroke: '#ffffff', lowStroke: '#fecaca', track: 'rgba(255,255,255,0.22)', inner: 'rgba(0,0,0,0.18)', glow: 'yes', label: 'text-white/80', number: 'text-white' };
  const risen = slide.seconds > 0 ? Math.min(100, Math.max(0, (1 - remaining / slide.seconds) * 100)) : 0;

  const bar = (
    <>
      <button type="button" aria-label="Previous" onClick={() => go(index - 1)} disabled={index === 0} className={`flex h-12 w-12 items-center justify-center rounded-full ${btn} disabled:opacity-40`}><ChevronLeft className="h-6 w-6" aria-hidden="true" /></button>
      {!manual && <button type="button" aria-label={paused ? 'Resume' : 'Pause'} onClick={() => setPaused((value) => !value)} className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-700 text-white hover:bg-orange-800">{paused ? <Play className="h-6 w-6" aria-hidden="true" /> : <Pause className="h-6 w-6" aria-hidden="true" />}</button>}
      <button type="button" aria-label="Next" onClick={() => go(index + 1)} disabled={last} className={`flex h-12 w-12 items-center justify-center rounded-full ${manual ? 'bg-orange-700 text-white hover:bg-orange-800' : btn} disabled:opacity-40`}><ChevronRight className="h-6 w-6" aria-hidden="true" /></button>
    </>
  );

  return (
    <ScreenShell surface={`${surface} transition-colors duration-300`} label={label} onClose={onClose} bar={bar} onKey={onKey} onScreenClick={manual ? () => go(index + 1) : look && timed ? () => setPaused((value) => !value) : undefined} logo={logo}>
      <style>{FLIP_CSS}</style>
      {showRise && phase && <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 -z-10 transition-[height] duration-200 ease-linear ${RISE[phase]}`} style={{ height: `${risen}%` }} />}
      <div className={`h-1.5 w-full ${clean ? 'bg-stone-200' : 'bg-black/20'}`}><div className={`h-full transition-[width] duration-300 ${clean ? 'bg-stone-800' : 'bg-white/80'}`} style={{ width: `${progress}%` }} /></div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4 sm:px-10">
        <div className="m-auto flex w-full max-w-6xl flex-col items-center gap-4 text-center">
          {look && paused && <p role="status" className="rounded-full bg-black/30 px-4 py-1.5 text-[clamp(0.9rem,2vw,1.4rem)] font-bold">Paused · tap anywhere to continue</p>}
          {look && upright && index === 0 && !paused && timed && <p className="rounded-full bg-black/20 px-4 py-1.5 text-xs font-semibold">Tip: turn your phone sideways for a bigger timer. Tap anywhere to pause.</p>}
          {slide.chip && <p className={`text-[clamp(0.95rem,2vw,1.6rem)] font-bold uppercase tracking-wider ${muted}`}>{slide.chip}</p>}
          {slide.video && <video key={slide.video} src={slide.video} autoPlay muted loop playsInline className="max-h-[38vh] max-w-full rounded-2xl bg-black" />}
          {slide.image && !slide.video && (slide.image2
            ? <span className="relative block aspect-[3/2] w-[min(100%,calc(34vh*1.5))] overflow-hidden rounded-2xl bg-stone-200">
              {slide.middle && slide.middle.length === 2
                ? [slide.image, ...slide.middle, slide.image2].map((src, layer) => <img key={layer} src={src} alt="" aria-hidden={layer === 0 ? undefined : true} className={`absolute inset-0 h-full w-full object-cover${layer === 0 ? '' : ` mdu-y${layer}`}`} />)
                : <><img src={slide.image} alt="" className="absolute inset-0 h-full w-full object-cover" /><img src={slide.image2} alt="" aria-hidden="true" className="mdu-wk-b absolute inset-0 h-full w-full object-cover" /></>}
            </span>
            : <img src={slide.image} alt="" className="max-h-[34vh] max-w-full rounded-2xl bg-white object-contain" />)}
          <h2 className={`break-words font-black leading-[1.05] tracking-tight ${slide.rows ? 'text-[clamp(1.8rem,5vw,4rem)]' : showRing ? 'text-[clamp(1.6rem,6.5vw,7rem)] [@media(max-height:520px)]:text-[clamp(1.3rem,5vh,2rem)]' : 'text-[clamp(2.2rem,8vw,7rem)]'}`}>{slide.title}</h2>
          {slide.rows && (
            <ul className="w-full max-w-4xl space-y-2 text-left">
              {slide.rows.map((row, position) => (
                <li key={position} className="border-b border-current/20 pb-2">
                  <div className="flex items-center gap-3">
                    {row.image && <img src={row.image} alt="" className="h-[clamp(2.6rem,7vw,5rem)] w-[clamp(3.4rem,9vw,6.5rem)] shrink-0 rounded-lg bg-white object-cover" />}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline justify-between gap-4 text-[clamp(1.2rem,3.4vw,2.6rem)] font-bold leading-tight"><span className="min-w-0 break-words">{row.left}</span>{row.right && <span className="shrink-0 tabular-nums">{row.right}</span>}</p>
                      {row.sub && <p className={`text-[clamp(0.9rem,1.8vw,1.4rem)] ${muted}`}>{row.sub}</p>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {slide.note && <p className={`max-w-4xl whitespace-pre-wrap break-words ${slide.tone === 'reveal' ? 'text-[clamp(1.4rem,4vw,3.4rem)] font-bold tracking-[0.2em]' : `text-[clamp(1.1rem,2.8vw,2.4rem)] ${muted}`}`}>{slide.note}</p>}
          {showRing && <TimerRing remaining={remaining} total={slide.seconds} low={low} label={TONE_LABEL[slide.tone] ?? ''} look={ringLook} />}
          {showTimer && timed && !showRing && <p aria-label="Time left" className={`${look === 'fill' || look === 'digits' ? 'text-[clamp(5rem,26vw,16rem)]' : 'text-[clamp(4rem,18vw,13rem)]'} font-black leading-none tabular-nums ${low ? lowColour : ''}`}>{formatClock(remaining)}</p>}
          {slide.next && <p className={`text-[clamp(1rem,2.2vw,1.8rem)] ${muted}`}>Next: <span className="font-bold">{slide.next}</span></p>}
          {manual && index === 0 && <p className={`text-sm ${muted}`}>Click, press space or the right arrow to move on.</p>}
        </div>
      </div>
    </ScreenShell>
  );
};

export default TimedPlayer;
