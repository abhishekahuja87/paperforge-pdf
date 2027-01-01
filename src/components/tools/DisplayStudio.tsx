import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ColorField } from '../common/ColorPicker';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Clock3,
  FileImage,
  FileText,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { renderDisplayFile } from '../../lib/display/render';
import type { DisplaySlide } from '../../lib/display/types';
import { FileDropZone } from '../common/FileDropZone';
import { MakerSection } from '../common/MakerSection';
import { StarterChoices, starterSummary } from '../common/StarterChoices';
import STARTERS from '../../locales/packs/pdfstarters.en.json';
import { MakerPreview } from '../common/MakerPreview';
import { ToolNotes } from '../common/ToolNotes';
import { Eye, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ui from '../../locales/packs/displaystudio.ui.en.json';

type FitMode = 'contain' | 'cover' | 'fill';
type TransitionMode = 'none' | 'fade' | 'zoom';
type ClockPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const FILE_ACCEPT = '.pdf,.docx,.pptx,.ppt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/*';

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function formatTime(date: Date, use24Hour: boolean): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: !use24Hour,
  }).format(date);
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

const smallControl = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-45';
const iconControl = 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30';
const tinyField = 'w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-800 focus:border-orange-400 focus:outline-none';
const checkRow = 'flex items-center gap-2 self-end pb-2 text-xs font-semibold text-slate-700';
const clockPositionPreview: Record<ClockPosition, string> = { 'top-left': 'left-1.5 top-1.5', 'top-right': 'right-1.5 top-1.5', 'bottom-left': 'bottom-6 left-1.5', 'bottom-right': 'bottom-6 right-1.5' };
const selectClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100';

/** One slide on its own over the whole window, as it will look in the show. Esc or Close goes back. */
const SlideModal: React.FC<{ slide: DisplaySlide; background: string; fitMode: FitMode; onClose: () => void }> = ({ slide, background, fitMode, onClose }) => {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; opener?.focus(); };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Preview: ${slide.title}`} className="fixed inset-0 z-[100] flex flex-col" style={{ backgroundColor: background }}>
      <div className="flex items-center justify-between gap-2 bg-black/40 px-3 py-2 text-xs text-white">
        <span className="truncate">{slide.sourceName} · {slide.title}</span>
        <button ref={close} type="button" onClick={onClose} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-white px-3 font-semibold text-slate-900 hover:bg-slate-100"><X className="h-4 w-4" aria-hidden="true" />Close</button>
      </div>
      <div className="relative min-h-0 flex-1">
        <img src={slide.imageDataUrl} alt={slide.caption || slide.title} className="h-full w-full" style={{ objectFit: fitMode }} />
        {slide.caption && <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-6 pb-4 pt-10 text-center text-lg font-semibold text-white sm:text-2xl">{slide.caption}</div>}
      </div>
    </div>
  );
};

export const DisplayStudio: React.FC<{ onHasSlidesChange?: (hasSlides: boolean) => void }> = ({ onHasSlidesChange }) => {
  const { t, i18n } = useTranslation();
  const [slides, setSlides] = useState<DisplaySlide[]>([]);
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [defaultDuration, setDefaultDuration] = useState(10);
  const [loop, setLoop] = useState(true);
  const [shuffle, setShuffle] = useState(false);
  const [fitMode, setFitMode] = useState<FitMode>('contain');
  const [transition, setTransition] = useState<TransitionMode>('fade');
  const [background, setBackground] = useState('#111827');
  const [showClock, setShowClock] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [use24Hour, setUse24Hour] = useState(false);
  const [clockPosition, setClockPosition] = useState<ClockPosition>('top-right');
  // Quick start: a starter sets the main choices and shows as chosen only while they still match it.
  const starters = STARTERS.display;
  const pickStarter = (id: string) => { const st = starters.find((item) => item.id === id); if (!st) return; setDefaultDuration(st.duration); setTransition(st.transition as TransitionMode); setLoop(st.loop); setShuffle(st.shuffle); setFitMode(st.fit as FitMode); setShowClock(st.clock); };
  const activeStarter = starters.find((st) => st.duration === defaultDuration && st.transition === transition && st.loop === loop && st.shuffle === shuffle && st.fit === fitMode && st.clock === showClock)?.id ?? '';
  const [showSlideCounter, setShowSlideCounter] = useState(true);
  const [requestWakeLock, setRequestWakeLock] = useState(true);
  const [wakeLockMessage, setWakeLockMessage] = useState('');
  const [playerOpen, setPlayerOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackOrder, setPlaybackOrder] = useState<string[]>([]);
  const [currentSlideId, setCurrentSlideId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [controlPulse, setControlPulse] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const playerRef = useRef<HTMLDivElement>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const lastPointerPosition = useRef<{ x: number; y: number } | null>(null);
  const addMoreRef = useRef<HTMLInputElement>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [zoomed, setZoomed] = useState<DisplaySlide | null>(null);

  useEffect(() => {
    onHasSlidesChange?.(slides.length > 0);
  }, [onHasSlidesChange, slides.length]);

  const includedSlides = useMemo(() => slides.filter((slide) => slide.included), [slides]);
  const currentIndex = playbackOrder.indexOf(currentSlideId ?? '');
  const currentSlide = slides.find((slide) => slide.id === currentSlideId);
  const previewSlide = includedSlides[Math.min(previewIndex, Math.max(0, includedSlides.length - 1))];
  const closeZoom = useCallback(() => setZoomed(null), []);

  const updateSlide = (id: string, update: Partial<DisplaySlide>) => {
    setSlides((items) => items.map((slide) => (slide.id === id ? { ...slide, ...update } : slide)));
  };

  const addFiles = async (files: FileList | File[]) => {
    const selected = Array.from(files);
    if (!selected.length) return;
    setProcessing(true);
    setErrors([]);
    setNotice('');
    const addedSlides: DisplaySlide[] = [];
    const fileErrors: string[] = [];
    for (const file of selected) {
      if (file.size > MAX_FILE_BYTES) {
        fileErrors.push(`${file.name}: files must be 100 MB or smaller to help keep browser memory use manageable.`);
        continue;
      }
      try {
        addedSlides.push(...await renderDisplayFile(file));
      } catch (reason) {
        const detail = reason instanceof Error ? reason.message : 'The file could not be rendered.';
        fileErrors.push(`${file.name}: ${detail}`);
      }
    }
    if (addedSlides.length) {
      setSlides((items) => [...items, ...addedSlides]);
      const fromPowerPoint = addedSlides.some((slide) => slide.sourceKind === 'pptx');
      const unsupported = Array.from(new Set(addedSlides.flatMap((slide) => slide.warnings ?? [])));
      const base = `Added ${addedSlides.length} ${addedSlides.length === 1 ? 'slide' : 'slides'} from ${selected.length - fileErrors.length} file${selected.length - fileErrors.length === 1 ? '' : 's'}.`;
      const pptNote = fromPowerPoint
        ? ` PowerPoint slides are shown as pictures, so animations and transitions do not play${unsupported.length ? `, and ${unsupported.join(', ')}` : ''}. For an exact copy, save the deck as PDF from PowerPoint and add that instead.`
        : '';
      setNotice(base + pptNote);
    }
    setErrors(fileErrors);
    setProcessing(false);
  };

  // These words lie on top of the slide that the public sees, so they go away by themselves.
  useEffect(() => {
    if (!wakeLockMessage) return undefined;
    const timer = window.setTimeout(() => setWakeLockMessage(''), 8000);
    return () => window.clearTimeout(timer);
  }, [wakeLockMessage]);

  const requestScreenWakeLock = async () => {
    if (!requestWakeLock) return;
    if (!navigator.wakeLock) {
      setWakeLockMessage('This browser does not support screen wake lock. Use your TV or device display settings to prevent sleep.');
      return;
    }
    try {
      wakeLockRef.current = await navigator.wakeLock.request('screen');
      wakeLockRef.current.addEventListener('release', () => {
        wakeLockRef.current = null;
        setWakeLockMessage('The browser released its screen-awake request. Your device may sleep according to its display settings.');
      });
      setWakeLockMessage('');
    } catch {
      setWakeLockMessage('The browser could not keep the screen awake. Check your device display or power settings.');
    }
  };

  const releaseWakeLock = () => {
    const wakeLock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (wakeLock) void wakeLock.release().catch(() => {
      setWakeLockMessage('Could not release the screen-awake request. It will end when the browser closes this player.');
    });
  };

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    setControlPulse((value) => value + 1);
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const position = { x: event.clientX, y: event.clientY };
    const previous = lastPointerPosition.current;
    if (!previous) {
      lastPointerPosition.current = position;
      return;
    }
    if (Math.hypot(position.x - previous.x, position.y - previous.y) >= 10) {
      lastPointerPosition.current = position;
      revealControls();
    }
  };

  const advanceSlide = useCallback(() => {
    if (!playbackOrder.length || currentIndex < 0) return;
    if (currentIndex < playbackOrder.length - 1) {
      setCurrentSlideId(playbackOrder[currentIndex + 1]);
    } else if (loop) {
      const nextOrder = shuffle ? shuffled(playbackOrder) : playbackOrder;
      setPlaybackOrder(nextOrder);
      setCurrentSlideId(nextOrder[0]);
    } else {
      setIsPlaying(false);
    }
  }, [currentIndex, loop, playbackOrder, shuffle]);

  const goToPrevious = useCallback(() => {
    if (!playbackOrder.length || currentIndex < 0) return;
    const previousIndex = currentIndex > 0 ? currentIndex - 1 : loop ? playbackOrder.length - 1 : 0;
    setCurrentSlideId(playbackOrder[previousIndex]);
  }, [currentIndex, loop, playbackOrder]);

  const startShow = () => {
    const ids = includedSlides.map((slide) => slide.id);
    const order = shuffle ? shuffled(ids) : ids;
    setPlaybackOrder(order);
    setCurrentSlideId(order[0] ?? null);
    setPlayerOpen(true);
    setIsPlaying(true);
    setControlsVisible(true);
    lastPointerPosition.current = null;
    revealControls();
    setWakeLockMessage('');
    void requestScreenWakeLock();
  };

  const stopShow = () => {
    setIsPlaying(false);
    setPlayerOpen(false);
    releaseWakeLock();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {
      setWakeLockMessage('Could not exit fullscreen. Press Escape or use the browser fullscreen control.');
    });
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await playerRef.current?.requestFullscreen();
    } catch {
      setWakeLockMessage('Fullscreen could not be changed. Use F11 to enter or exit browser fullscreen.');
    }
  };

  const moveSlide = (index: number, offset: number) => {
    const target = index + offset;
    if (target < 0 || target >= slides.length) return;
    setSlides((items) => {
      const reordered = [...items];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return reordered;
    });
  };

  const removeSlide = (id: string) => {
    setSlides((items) => items.filter((slide) => slide.id !== id));
    setNotice('Slide removed from this show.');
  };

  const clearSlides = () => {
    setSlides([]);
    setNotice('The playlist and rendered files were cleared from this page.');
    setErrors([]);
  };

  useEffect(() => {
    if (!playerOpen || !isPlaying || !currentSlide) return undefined;
    const seconds = currentSlide.durationSeconds ?? defaultDuration;
    if (seconds <= 0) return undefined;
    const timer = window.setTimeout(advanceSlide, seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [advanceSlide, currentSlide, defaultDuration, isPlaying, playerOpen]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!playerOpen) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(target.tagName))) return;
      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        advanceSlide();
        revealControls();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        goToPrevious();
        revealControls();
      } else if (event.key === ' ' || event.key.toLowerCase() === 'p') {
        event.preventDefault();
        setIsPlaying((playing) => !playing);
        revealControls();
      } else if (event.key.toLowerCase() === 'f') {
        event.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [advanceSlide, goToPrevious, playerOpen, revealControls]);

  useEffect(() => {
    if (!playerOpen || !isPlaying || !controlsVisible) return undefined;
    const timer = window.setTimeout(() => setControlsVisible(false), 4500);
    return () => window.clearTimeout(timer);
  }, [controlPulse, controlsVisible, isPlaying, playerOpen]);

  useEffect(() => {
    if (!showClock && !showDate) return undefined;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [showClock, showDate]);

  useEffect(() => () => {
    if (wakeLockRef.current) void wakeLockRef.current.release().catch(() => undefined);
  }, []);

  const slideCount = includedSlides.length;
  const clockPositionClass: Record<ClockPosition, string> = {
    'top-left': 'left-4 top-4 sm:left-8 sm:top-8',
    'top-right': 'right-4 top-4 sm:right-8 sm:top-8',
    'bottom-left': 'bottom-28 left-4 sm:bottom-24 sm:left-8',
    'bottom-right': 'bottom-28 right-4 sm:bottom-24 sm:right-8',
  };

  return (
    <section className="min-w-0 space-y-5">
      {playerOpen ? (
        <div
          ref={playerRef}
          className="relative flex h-[70vh] min-h-[420px] max-h-[850px] items-center justify-center overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-white shadow-xl [&:fullscreen]:h-screen [&:fullscreen]:max-h-none [&:fullscreen]:min-h-0 [&:fullscreen]:w-screen [&:fullscreen]:rounded-none"
          style={{ backgroundColor: background }}
          onPointerMove={handlePointerMove}
          onTouchStart={revealControls}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              if (isPlaying) setIsPlaying(false);
              else setIsPlaying(true);
              revealControls();
            }
          }}
        >
          {currentSlide ? (
            <img
              key={currentSlide.id}
              src={currentSlide.imageDataUrl}
              alt={currentSlide.caption || currentSlide.title}
              className={`h-full w-full ${transition === 'fade' ? 'display-slide-fade' : ''} ${transition === 'zoom' ? 'display-slide-zoom' : ''}`}
              style={{ objectFit: fitMode, maxHeight: '100vh' }}
            />
          ) : (
            <p className="px-6 text-center text-slate-300">{ui.noSlidesAreAvailableExit}</p>
          )}

          {(showClock || showDate) && (
            <div className={`pointer-events-none absolute z-10 rounded-xl bg-black/55 px-4 py-3 text-right text-white shadow-lg backdrop-blur-sm ${clockPositionClass[clockPosition]}`}>
              {showClock && <div className="text-2xl font-semibold tabular-nums sm:text-4xl">{formatTime(now, use24Hour)}</div>}
              {showDate && <div className="mt-1 text-xs font-medium sm:text-base">{formatDate(now)}</div>}
            </div>
          )}

          {wakeLockMessage && (
            <div role="status" className="absolute left-1/2 top-3 z-20 max-w-[85%] -translate-x-1/2 rounded-lg bg-black/65 px-3 py-2 text-center text-xs text-white shadow backdrop-blur-sm sm:top-5 sm:text-xs">
              {wakeLockMessage}
            </div>
          )}

          {currentSlide?.caption && (
            <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 bg-gradient-to-t from-black/75 to-transparent px-6 pb-3 pt-10 text-center text-lg font-semibold text-white sm:bottom-20 sm:text-2xl">
              {currentSlide.caption}
            </div>
          )}

          {showSlideCounter && currentSlide && (
            <div className="pointer-events-none absolute bottom-24 left-4 z-10 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white sm:bottom-7 sm:left-8">
              {Math.max(0, currentIndex) + 1} / {playbackOrder.length}
            </div>
          )}

          <div className={`absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/85 via-black/60 to-transparent px-4 pb-12 pt-4 transition-opacity duration-300 sm:bottom-0 sm:top-auto sm:bg-gradient-to-t sm:px-8 sm:pb-7 sm:pt-12 ${controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-2">
              <button type="button" className="rounded-full p-3 text-white hover:bg-white/15" onClick={goToPrevious} aria-label={ui.previousSlide}><SkipBack className="h-5 w-5" /></button>
              <button type="button" className="rounded-full bg-white px-5 py-3 font-bold text-slate-900 hover:bg-indigo-100" onClick={() => setIsPlaying((value) => !value)}>
                {isPlaying ? <span className="inline-flex items-center gap-2"><Pause className="h-5 w-5" /> Pause</span> : <span className="inline-flex items-center gap-2"><Play className="h-5 w-5" /> Play</span>}
              </button>
              <button type="button" className="rounded-full p-3 text-white hover:bg-white/15" onClick={advanceSlide} aria-label={ui.nextSlide}><SkipForward className="h-5 w-5" /></button>
              <button type="button" className="rounded-full p-3 text-white hover:bg-white/15" onClick={() => setCurrentSlideId(playbackOrder[0] ?? null)} aria-label={ui.restartShow}><RotateCcw className="h-5 w-5" /></button>
              <button type="button" className="rounded-full p-3 text-white hover:bg-white/15" onClick={() => void toggleFullscreen()} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>{isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}</button>
              <button type="button" className="rounded-full p-3 text-white hover:bg-white/15" onClick={stopShow} aria-label={ui.closePlayer}><X className="h-5 w-5" /></button>
            </div>
            {currentSlide && (
              <div className="mx-auto mt-3 max-w-3xl truncate text-center text-xs text-white/80">
                {currentSlide.title} · {isPlaying ? (currentSlide.durationSeconds === 0 ? 'Manual advance' : `Next in ${currentSlide.durationSeconds ?? defaultDuration}s`) : 'Paused'}
              </div>
            )}
          </div>
        </div>
      ) : slides.length === 0 ? (
        <>
          <div className="mx-auto w-full rounded-[1.75rem] border border-stone-200 bg-[var(--theme-surface)] p-4 shadow-[0_24px_70px_-48px_var(--theme-card-shadow-color)] sm:p-6">
            <FileDropZone
              accept={FILE_ACCEPT}
              formatsLabel="PowerPoint (.pptx), PDF, Word (.docx) or pictures"
              multiple
              disabled={processing}
              readingPdf={processing}
              onFiles={(files) => { void addFiles(files); }}
            />
            {/* What the tool does, inside the upload box instead of a card of its own. */}
            {!processing && <p lang={i18n.language} className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-slate-500"><FileText className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" /><FileImage className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />{t('displayPage.empty')}</p>}
          </div>
          {errors.length > 0 && (
            <div role="alert" className="mx-auto space-y-1 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {errors.map((error) => <p key={error}>{error}</p>)}
            </div>
          )}
        </>
      ) : (
        // Trial: the printable makers' layout. Numbered options on the left, the slide preview and Start show sticky on the right.
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
          <div className="order-2 min-w-0 space-y-2.5 lg:order-1">
            {errors.length > 0 && (
              <div role="alert" className="space-y-1 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {errors.map((error) => <p key={error}>{error}</p>)}
              </div>
            )}

            <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop>
              <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
            </MakerSection>
            <MakerSection step={2} title={ui.yourSlidePlaylist} summary={`${slideCount} of ${slides.length} slides included`} openAlways openOnDesktop rememberAs="display-slides">
              <div className="flex flex-wrap items-center gap-1.5">
                <input ref={addMoreRef} type="file" accept={FILE_ACCEPT} multiple className="hidden" onChange={(event) => { if (event.target.files) void addFiles(event.target.files); event.target.value = ''; }} />
                <button type="button" disabled={processing} onClick={() => addMoreRef.current?.click()} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-orange-700 px-3 text-xs font-bold text-white hover:bg-orange-800 disabled:opacity-60"><Plus className="h-4 w-4" aria-hidden="true" />{processing ? 'Reading files…' : 'Add files'}</button>
                <button type="button" className={smallControl} onClick={() => setSlides((items) => items.map((slide) => ({ ...slide, included: true })))}><Check className="h-4 w-4" aria-hidden="true" />Show all</button>
                <button type="button" className={smallControl} onClick={() => setSlides((items) => items.map((slide) => ({ ...slide, included: false })))}>Hide all</button>
                <button type="button" className={`${smallControl} text-rose-700 hover:bg-rose-50`} onClick={clearSlides}><Trash2 className="h-4 w-4" aria-hidden="true" />Clear</button>
              </div>
              {/* What the last action did, as a quiet line in the playlist (the other tools have no coloured banners). */}
              <p role="status" aria-live="polite" className="mt-1.5 text-xs text-stone-500 empty:hidden">{notice}</p>
              {/* One small row per slide: thumbnail, name and remove; Show, preview, order and seconds; then the caption. It fits a phone. */}
              <ol className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-1.5 xl:grid-cols-2">
                {slides.map((slide, index) => {
                  const shownHere = slide.included && previewSlide?.id === slide.id;
                  return (
                    <li key={slide.id} className={`min-w-0 rounded-lg border p-1.5 transition ${shownHere ? 'border-orange-400 ring-1 ring-orange-200' : 'border-slate-200'} ${slide.included ? 'bg-white' : 'bg-slate-50 opacity-60'}`}>
                      <div className="flex items-start gap-2">
                        <button type="button" title="Show this slide in the live preview" onClick={() => { const at = includedSlides.findIndex((item) => item.id === slide.id); if (at >= 0) setPreviewIndex(at); }} className="relative block aspect-video w-16 shrink-0 overflow-hidden rounded bg-slate-100">
                          <img src={slide.imageDataUrl} alt={`Slide ${index + 1}: ${slide.title}`} className="h-full w-full object-contain" />
                          <span className="absolute left-0.5 top-0.5 rounded bg-black/65 px-1 text-[9px] font-semibold leading-tight text-white">{index + 1}</span>
                        </button>
                        <p className="line-clamp-2 min-w-0 flex-1 break-all text-xs font-bold leading-snug text-slate-800" title={`${slide.sourceName} · ${slide.title}`}>{slide.sourceName}<span className="font-normal text-slate-500"> · {slide.sourceKind === 'pdf' || slide.sourceKind === 'docx' ? `page ${slide.pageNumber}` : slide.sourceKind === 'pptx' ? `slide ${slide.pageNumber}` : 'image'}</span></p>
                        <button type="button" aria-label={`Remove slide ${index + 1}`} className={`${iconControl} hover:bg-rose-50 hover:text-rose-600`} onClick={() => removeSlide(slide.id)}><X className="h-4 w-4" /></button>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1">
                        <label className="mr-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                          <input type="checkbox" checked={slide.included} onChange={(event) => updateSlide(slide.id, { included: event.target.checked })} className="h-4 w-4 accent-orange-700" />
                          Show
                        </label>
                        <button type="button" aria-label={`Preview slide ${index + 1} full screen`} title="Preview full screen" className={iconControl} onClick={() => setZoomed(slide)}><Eye className="h-4 w-4" /></button>
                        <button type="button" aria-label={`Move slide ${index + 1} up`} className={iconControl} disabled={index === 0} onClick={() => moveSlide(index, -1)}><ArrowUp className="h-4 w-4" /></button>
                        <button type="button" aria-label={`Move slide ${index + 1} down`} className={iconControl} disabled={index === slides.length - 1} onClick={() => moveSlide(index, 1)}><ArrowDown className="h-4 w-4" /></button>
                        <label className="ml-auto flex items-center gap-1 text-xs text-slate-500" title={ui.blankUsesTheDefaultSet}>
                          <input aria-label={`Seconds for slide ${index + 1}`} type="number" min={0} max={86400} step={1} value={slide.durationSeconds ?? ''} onChange={(event) => updateSlide(slide.id, { durationSeconds: event.target.value === '' ? null : Math.max(0, Math.min(86400, Number(event.target.value))) })} placeholder={String(defaultDuration)} className={`${tinyField} w-14`} />
                          sec
                        </label>
                      </div>
                      <input aria-label={`Caption for slide ${index + 1}`} value={slide.caption} onChange={(event) => updateSlide(slide.id, { caption: event.target.value })} maxLength={160} placeholder="Caption shown on the slide (optional)" className={`${tinyField} mt-1`} />
                    </li>
                  );
                })}
              </ol>
            </MakerSection>

            <MakerSection step={3} title={ui.showAndScreenOptions} summary={`${defaultDuration}s a slide · ${transition === 'none' ? 'cut' : transition}${loop ? ' · loops' : ''}${shuffle ? ' · shuffled' : ''}`} openOnDesktop rememberAs="display-show">
              <div className="grid items-start gap-x-5 gap-y-3 sm:grid-cols-2 md:grid-cols-4">
                <label className="text-xs font-semibold text-slate-700">
                  Seconds per slide
                  <input type="number" min={1} max={86400} value={defaultDuration} onChange={(event) => setDefaultDuration(Math.max(1, Math.min(86400, Number(event.target.value) || 1)))} className={selectClass} />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Fit to the screen
                  <select value={fitMode} onChange={(event) => setFitMode(event.target.value as FitMode)} className={selectClass}>
                    <option value="contain">{ui.containShowTheWholePage}</option>
                    <option value="cover">{ui.coverFillScreenMayCrop}</option>
                    <option value="fill">{ui.stretchFillScreenMayDistort}</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Transition
                  <select value={transition} onChange={(event) => setTransition(event.target.value as TransitionMode)} className={selectClass}>
                    <option value="none">{ui.cutInstant}</option>
                    <option value="fade">{ui.fade}</option>
                    <option value="zoom">{ui.slowZoom}</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Background
                  <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1">
                    <ColorField value={background} onChange={setBackground} label="Screen background color" className="h-8 w-10" />
                    <span className="font-normal text-slate-500">{background}</span>
                  </span>
                </label>
                <label className={checkRow}><input type="checkbox" checked={loop} onChange={(event) => setLoop(event.target.checked)} className="h-4 w-4 accent-orange-700" />{ui.loopContinuously}</label>
                <label className={checkRow}><input type="checkbox" checked={shuffle} onChange={(event) => setShuffle(event.target.checked)} className="h-4 w-4 accent-orange-700" /><Shuffle className="h-4 w-4 text-slate-500" aria-hidden="true" />{ui.shuffleSlideOrder}</label>
                <label className={checkRow}><input type="checkbox" checked={showSlideCounter} onChange={(event) => setShowSlideCounter(event.target.checked)} className="h-4 w-4 accent-orange-700" />{ui.showSlideNumber}</label>
              </div>
            </MakerSection>

            <MakerSection step={4} title="Clock and screen" summary={[showClock ? 'time' : '', showDate ? 'date' : '', requestWakeLock ? 'keeps the screen on' : ''].filter(Boolean).join(' · ') || 'No clock'} openOnDesktop rememberAs="display-clock">
              <div className="grid items-start gap-x-5 gap-y-3 sm:grid-cols-2 md:grid-cols-4">
                <label className={checkRow}><input type="checkbox" checked={showClock} onChange={(event) => setShowClock(event.target.checked)} className="h-4 w-4 accent-orange-700" /><Clock3 className="h-4 w-4 text-slate-500" aria-hidden="true" />{ui.showLocalTime}</label>
                <label className={checkRow}><input type="checkbox" checked={showDate} onChange={(event) => setShowDate(event.target.checked)} className="h-4 w-4 accent-orange-700" /><CalendarDays className="h-4 w-4 text-slate-500" aria-hidden="true" />{ui.showLocalDate}</label>
                <label className={checkRow}><input type="checkbox" checked={use24Hour} onChange={(event) => setUse24Hour(event.target.checked)} className="h-4 w-4 accent-orange-700" />{ui.use24HourClock}</label>
                <label className="text-xs font-semibold text-slate-700">
                  Clock position
                  <select value={clockPosition} onChange={(event) => setClockPosition(event.target.value as ClockPosition)} className={selectClass}>
                    <option value="top-left">{ui.topLeft}</option><option value="top-right">{ui.topRight}</option><option value="bottom-left">{ui.bottomLeft}</option><option value="bottom-right">{ui.bottomRight}</option>
                  </select>
                </label>
                <label className={`${checkRow} sm:col-span-2`}><input type="checkbox" checked={requestWakeLock} onChange={(event) => setRequestWakeLock(event.target.checked)} className="h-4 w-4 accent-orange-700" /><Sun className="h-4 w-4 text-slate-500" aria-hidden="true" />{ui.askBrowserToKeepScreen}</label>
              </div>
            </MakerSection>

            <ToolNotes folded items={[ui.setADefaultForThe, ui.inThePlayerSpaceP, ui.blankUsesTheDefaultSet, 'Your files stay in this browser; nothing is uploaded.']} />
          </div>

          <div className="order-1 min-w-0 lg:order-2">
            {zoomed && <SlideModal slide={zoomed} background={background} fitMode={fitMode} onClose={closeZoom} />}
            <MakerPreview
              controls={previewSlide ? <button type="button" onClick={() => setZoomed(previewSlide)} aria-label="Full screen" title="See this slide full screen" className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"><Eye className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">Full screen</span></button> : undefined}
              size={previewSlide ? previewSlide.title : 'No slide included'}
              page={{ index: Math.min(previewIndex, Math.max(0, includedSlides.length - 1)), count: includedSlides.length, onChange: setPreviewIndex }}
              actions={(
                <button type="button" onClick={startShow} disabled={slideCount === 0 || processing} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-50">
                  <Play className="h-5 w-5" aria-hidden="true" />Start show<span className="rounded-full bg-white/20 px-1.5 text-xs font-semibold">{slideCount} {slideCount === 1 ? 'slide' : 'slides'}</span>
                </button>
              )}
              extras={wakeLockMessage ? <p role="status" className="text-xs text-amber-700">{wakeLockMessage}</p> : undefined}
            >
              {/* The chosen slide as it will look on the screen: background, fit, caption, clock and slide number. */}
              <div className="relative mx-auto aspect-video w-full overflow-hidden rounded-lg" style={{ backgroundColor: background }}>
                {previewSlide ? <img src={previewSlide.imageDataUrl} alt={previewSlide.caption || previewSlide.title} className="h-full w-full" style={{ objectFit: fitMode }} /> : <p className="flex h-full items-center justify-center px-4 text-center text-xs text-white/70">Tick Show on at least one slide.</p>}
                {previewSlide?.caption && <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2 pt-5 text-center text-xs font-semibold text-white">{previewSlide.caption}</div>}
                {(showClock || showDate) && (
                  <div className={`pointer-events-none absolute rounded bg-black/55 px-1.5 py-1 text-right text-white ${clockPositionPreview[clockPosition]}`}>
                    {showClock && <div className="text-xs font-semibold tabular-nums">{formatTime(now, use24Hour)}</div>}
                    {showDate && <div className="text-[8px]">{formatDate(now)}</div>}
                  </div>
                )}
                {showSlideCounter && previewSlide && <div className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-full bg-black/55 px-1.5 text-[9px] font-semibold text-white">{Math.min(previewIndex, includedSlides.length - 1) + 1} / {includedSlides.length}</div>}
              </div>
              <p className="text-xs text-slate-500">{previewSlide ? `${previewSlide.durationSeconds === 0 ? 'Waits for a tap' : `Shows for ${previewSlide.durationSeconds ?? defaultDuration} seconds`}` : ''}</p>
            </MakerPreview>
          </div>
        </div>
      )}
    </section>
  );
};

export default DisplayStudio;
