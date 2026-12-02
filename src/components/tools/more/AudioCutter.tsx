import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Pause, Play, Plus, Scissors, Trash2, Undo2 } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Toggle, card, heading } from '../../common/PanelKit';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult, StartOverButton } from '../../common/SaveResult';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { useResultFile } from '../../../lib/useResultFile';
import { generateFileName } from '../../../lib/pdf/naming';
import {
  applyFades, downsample, encodeWav, findSound, formatTime, joinWithStyle, normalise, parseTime, peakEnvelope, removeRange, resamplePeaks, sliceChannels, toMono, toStereo,
  type Channels, type JoinStyle,
} from '../../../lib/more/audio';
import { FORMATS, RINGTONE_SECONDS, encodeAudio, estimateBytes, supportedFormats, type AudioFormat } from '../../../lib/more/audioFormats';

const RATE = 44100;
const SMALL_RATE = 22050;
const MAX_SECONDS = 30 * 60;
const HANDLE = 28;
type AudioContextClass = typeof AudioContext;
const contextClass = (): AudioContextClass | undefined => (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext);
interface Clip { id: number; name: string; size: number; channels: Channels; seconds: number; edited?: boolean }
type Mode = 'keep' | 'remove';
const smallButton = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40';

/** Join audio files and cut out the part you want (or cut a part out), with fades. Plays and saves in your browser as WAV, M4A, Opus, FLAC or an iPhone ringtone. */
export const AudioCutter: React.FC = () => {
  const saved = useResultFile();
  const [clips, setClips] = useState<Clip[]>([]);
  const [undoClips, setUndoClips] = useState<Clip[] | null>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
  const [joinStyle, setJoinStyle] = useState<JoinStyle>('straight');
  const [joinSeconds, setJoinSeconds] = useState('1');
  const [mode, setMode] = useState<Mode>('keep');
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [startText, setStartText] = useState('0:00.0');
  const [endText, setEndText] = useState('0:00.0');
  const [marker, setMarker] = useState<number | null>(null);
  const [playhead, setPlayhead] = useState<number | null>(null);
  const [fade, setFade] = useState('0');
  const [loud, setLoud] = useState(false);
  const [output, setOutput] = useState<'full' | 'small'>('full');
  const [format, setFormat] = useState<AudioFormat>('wav');
  const [formats, setFormats] = useState<AudioFormat[]>(['wav', 'flac']);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wide, setWide] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLInputElement>(null);
  const player = useRef<{ context: AudioContext; source: AudioBufferSourceNode } | null>(null);
  const frame = useRef(0);
  const dragging = useRef<'start' | 'end' | null>(null);
  const nextId = useRef(1);

  const joinedInfo = useMemo(() => (clips.length ? joinWithStyle(clips.map((clip) => clip.channels), RATE, joinStyle, Number(joinSeconds)) : null), [clips, joinStyle, joinSeconds]);
  const joined = joinedInfo?.channels ?? null;
  const total = joined ? joined[0]!.length / RATE : 0;
  const envelope = useMemo(() => (joined ? peakEnvelope(joined, 2400) : null), [joined]);
  const settingsKey = JSON.stringify([clips.map((clip) => clip.id), joinStyle, joinSeconds, mode, start, end, fade, loud, output, format]);
  const outdated = saved.isOutdated(settingsKey);
  const keptSeconds = mode === 'keep' ? Math.max(0, end - start) : Math.max(0, total - Math.max(0, end - start));
  const outRate = output === 'small' ? SMALL_RATE : RATE;
  const estimate = estimateBytes(format, output, keptSeconds);
  const info = FORMATS.find((item) => item.id === format) ?? FORMATS[0]!;
  const tooLongForRingtone = format === 'm4r' && keptSeconds > RINGTONE_SECONDS;

  useEffect(() => { let alive = true; void supportedFormats().then((found) => { if (alive) setFormats(found); }); return () => { alive = false; }; }, []);
  const stop = () => {
    cancelAnimationFrame(frame.current);
    try { player.current?.source.stop(); void player.current?.context.close(); } catch { /* already stopped */ }
    player.current = null; setPlaying(false); setPlayhead(null);
  };
  useEffect(() => stop, []);

  // New total length: select everything again.
  useEffect(() => { stop(); setStart(0); setEnd(total); setStartText(formatTime(0)); setEndText(formatTime(total)); setMarker(null); }, [total]);

  // Redraw the wave when the screen width changes.
  useEffect(() => {
    const element = strip.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => setWide(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, [joined !== null]);

  const addFiles = async (chosen: File[]) => {
    const Context = contextClass();
    if (!Context) { setMessage('This browser cannot read audio files. Try a recent Chrome, Edge, Firefox or Safari.'); return; }
    setReading(true); setMessage(''); saved.clear();
    const added: Clip[] = []; const failed: string[] = [];
    let seconds = clips.reduce((sum, clip) => sum + clip.seconds, 0);
    for (const file of chosen) {
      const context = new Context({ sampleRate: RATE });
      try {
        const buffer = await context.decodeAudioData(await file.arrayBuffer());
        if (seconds + buffer.duration > MAX_SECONDS) { failed.push(`${file.name} (too long to fit in memory; the limit is 30 minutes in total)`); continue; }
        seconds += buffer.duration;
        const channels = toStereo(Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index).slice()));
        added.push({ id: nextId.current++, name: file.name, size: file.size, channels, seconds: buffer.duration });
      } catch { failed.push(file.name); } finally { void context.close(); }
    }
    if (added.length) { setUndoClips(null); setClips((list) => [...list, ...added]); }
    if (failed.length) setMessage(`Could not read: ${failed.join(', ')}. Use a normal audio file such as MP3, M4A, WAV, OGG or a voice note.`);
    setReading(false);
  };

  const move = (index: number, by: number) => { saved.clear(); setUndoClips(null); setClips((list) => { const next = [...list]; const to = index + by; if (to < 0 || to >= next.length) return list; [next[index], next[to]] = [next[to]!, next[index]!]; return next; }); };
  const startOver = () => { stop(); saved.clear(); setClips([]); setUndoClips(null); setMessage(''); setJoinStyle('straight'); setMode('keep'); setFade('0'); setLoud(false); setOutput('full'); };

  const setRange = (nextStart: number, nextEnd: number) => {
    const a = Math.max(0, Math.min(nextStart, total)); const b = Math.max(a, Math.min(nextEnd, total));
    stop(); setStart(a); setEnd(b); setStartText(formatTime(a)); setEndText(formatTime(b));
  };
  const commitText = (text: string, which: 'start' | 'end') => {
    const seconds = parseTime(text);
    if (seconds === null) { setStartText(formatTime(start)); setEndText(formatTime(end)); return; }
    if (which === 'start') setRange(seconds, Math.max(seconds, end)); else setRange(Math.min(start, seconds), seconds);
  };

  // Dragging a handle, or tapping the wave to put a marker there.
  const timeAt = (clientX: number): number => {
    const box = strip.current?.getBoundingClientRect();
    if (!box || box.width === 0) return 0;
    return Math.round(Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * total * 100) / 100;
  };
  const dragTo = (clientX: number) => {
    const t = timeAt(clientX);
    if (dragging.current === 'start') setRange(Math.min(t, end), end); else if (dragging.current === 'end') setRange(start, Math.max(t, start));
  };
  const nudge = (which: 'start' | 'end', event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 1 : 0.1; const sign = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
    if (!sign) return;
    event.preventDefault();
    if (which === 'start') setRange(Math.min(start + sign * step, end), end); else setRange(start, Math.max(end + sign * step, start));
  };

  // Draw the wave with the chosen part highlighted and the places where files join.
  useEffect(() => {
    const element = canvas.current;
    if (!element || !joined || !envelope) return;
    const width = element.clientWidth || 600; const height = 112;
    element.width = width * 2; element.height = height * 2;
    const context = element.getContext('2d');
    if (!context) return;
    context.scale(2, 2);
    context.clearRect(0, 0, width, height);
    const bars = resamplePeaks(envelope, Math.max(1, Math.floor(width / 3)));
    const from = total ? (start / total) * width : 0; const to = total ? (end / total) * width : width;
    context.fillStyle = mode === 'keep' ? 'rgba(234,88,12,0.14)' : 'rgba(185,28,28,0.14)'; context.fillRect(from, 0, Math.max(1, to - from), height);
    bars.forEach((peak, index) => {
      const x = index * 3; const h = Math.max(2, peak * (height - 8)); const inside = x >= from && x <= to;
      context.fillStyle = mode === 'keep' ? (inside ? '#c2410c' : '#a8a29e') : (inside ? '#b91c1c' : '#c2410c');
      context.fillRect(x, (height - h) / 2, 2, h);
    });
    context.strokeStyle = '#1d4ed8'; context.lineWidth = 1; context.setLineDash([4, 3]);
    (joinedInfo?.starts ?? []).slice(1).forEach((at) => { if (!total) return; const x = Math.round((at / total) * width) + 0.5; context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke(); });
  }, [joined, envelope, joinedInfo, start, end, total, mode, wide]);

  // What will be saved, before choosing the file size.
  const result = (): Channels | null => {
    if (!joined) return null;
    let part = mode === 'keep' ? sliceChannels(joined, RATE, start, end) : removeRange(joined, RATE, start, end);
    if (Number(fade) > 0) part = applyFades(part, RATE, Number(fade), Number(fade));
    return loud ? normalise(part) : part;
  };

  const togglePlay = () => {
    if (playing) { const at = playhead; stop(); if (at !== null) setMarker(Math.round(at * 100) / 100); return; }
    const Context = contextClass(); const part = result();
    if (!Context || !part || part[0]!.length === 0) return;
    const context = new Context({ sampleRate: RATE });
    const buffer = context.createBuffer(2, part[0]!.length, RATE);
    buffer.copyToChannel(part[0]! as Float32Array<ArrayBuffer>, 0); buffer.copyToChannel(part[1]! as Float32Array<ArrayBuffer>, 1);
    const source = context.createBufferSource();
    source.buffer = buffer; source.connect(context.destination);
    source.onended = () => { if (player.current?.source === source) stop(); };
    const plan = { mode, start, end }; const began = context.currentTime;
    source.start();
    player.current = { context, source }; setPlaying(true);
    const tick = () => {
      if (player.current?.source !== source) return;
      const elapsed = context.currentTime - began;
      setPlayhead(plan.mode === 'keep' ? plan.start + elapsed : elapsed < plan.start ? elapsed : elapsed + (plan.end - plan.start));
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const trimSilence = () => {
    if (!joined) return;
    const found = findSound(joined, RATE);
    if (!found) { setMessage('This audio is silent, so there is nothing to keep.'); return; }
    setMessage(found.start <= 0.01 && found.end >= total - 0.01 ? 'There is no silence at the start or the end to trim.' : '');
    setMode('keep'); setRange(found.start, found.end);
  };

  const applyEdit = () => {
    const part = result();
    if (!part || part[0]!.length === 0 || !joined) { setMessage('Choose a part longer than zero seconds.'); return; }
    stop(); saved.clear(); setMessage('');
    setUndoClips(clips);
    setClips([{ id: nextId.current++, name: clips[0]?.name ?? 'audio.wav', size: 0, channels: part, seconds: part[0]!.length / RATE, edited: true }]);
    setMode('keep'); setFade('0'); setLoud(false); setJoinStyle('straight');
  };
  const undo = () => { if (!undoClips) return; stop(); saved.clear(); setClips(undoClips); setUndoClips(null); setMessage(''); };

  const finalSound = (): Channels | null => {
    const part = result();
    if (!part) return null;
    return output === 'small' ? downsample(toMono(part), RATE, SMALL_RATE) : part;
  };

  const save = () => {
    const lossy = format === 'm4a' || format === 'm4r' || format === 'opus';
    const part = lossy ? result() : finalSound();
    if (!part || part[0]!.length === 0) { setMessage('Choose a part longer than zero seconds.'); return; }
    if (tooLongForRingtone) { setMessage(`An iPhone ringtone can be up to ${RINGTONE_SECONDS} seconds. Choose a shorter part, or save as M4A.`); return; }
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      void (async () => {
      try {
        const rate = lossy ? RATE : outRate;
        const wav = format === 'wav' ? encodeWav(part, rate) : await encodeAudio(format, output, part, rate);
        const detail = `${formatTime(part[0]!.length / rate)} long, ${formatFileSize(wav.length)}, ${info.label}${format === 'wav' || format === 'flac' ? `, ${output === 'small' ? 'mono 22 kHz' : 'stereo 44.1 kHz'}` : ''}`;
        saved.set(bytesToBlob(wav, info.mime), generateFileName(clips.length > 1 ? 'joined-audio' : 'cut-audio', info.extension, { base: clips[0]?.name }), { key: settingsKey, detail });
      } catch { setMessage('Could not make the audio file. Choose a shorter part, or another file type, and try again.'); } finally { setBusy(false); }
      })();
    }, 20);
  };

  const percent = (seconds: number) => (total ? `${Math.max(0, Math.min(100, (seconds / total) * 100))}%` : '0%');
  const handleClass = 'absolute top-0 flex h-full cursor-ew-resize items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500';
  const label = mode === 'keep' ? 'keep' : 'remove';

  return (
    <section className="mx-auto min-w-0 space-y-4">
      {clips.length === 0 && <UploadNote>Add one or more audio files. Join them, then cut the part you want or cut a part out. Nothing is uploaded.</UploadNote>}
      {clips.length === 0 ? (
        <FileDropZone accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus,.flac,.amr" multiple readingPdf={reading} disabled={reading} onFiles={(files) => { void addFiles(files); }} />
      ) : (
        <div className="space-y-2">
          <ol className="space-y-1">
            {clips.map((clip, index) => (
              <li key={clip.id} className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-stone-700">
                <span className="min-w-0 flex-1 break-all">{index + 1}. {clip.name} <span className="text-stone-400">({clip.edited ? 'edited, ' : ''}{formatTime(clip.seconds)}{clip.size > 0 ? `, ${formatFileSize(clip.size)}` : ''})</span></span>
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${clip.name} up`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100 disabled:opacity-30"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === clips.length - 1} aria-label={`Move ${clip.name} down`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100 disabled:opacity-30"><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" onClick={() => { saved.clear(); setUndoClips(null); setClips((list) => list.filter((item) => item.id !== clip.id)); }} aria-label={`Remove ${clip.name}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-700 hover:bg-stone-100"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <input ref={more} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus,.flac,.amr" multiple className="hidden" onChange={(event) => { const list = Array.from(event.target.files ?? []); event.target.value = ''; if (list.length) void addFiles(list); }} />
            <button type="button" disabled={reading} onClick={() => more.current?.click()} className={smallButton}><Plus className="h-4 w-4" aria-hidden="true" />{reading ? 'Reading…' : 'Add more audio'}</button>
            <button type="button" onClick={startOver} className={smallButton}>Change files</button>
            {undoClips && <button type="button" onClick={undo} className={smallButton}><Undo2 className="h-4 w-4" aria-hidden="true" />Undo last apply</button>}
          </div>
        </div>
      )}

      {joined && clips.length > 1 && (
        <div className={`${card} space-y-3`}>
          <h2 className={heading}>How the files join</h2>
          <ChoiceButtons label="Between files" value={joinStyle} onChange={(value) => { saved.clear(); setJoinStyle(value as JoinStyle); }} options={[{ value: 'straight', label: 'Straight' }, { value: 'crossfade', label: 'Crossfade' }, { value: 'gap', label: 'Silent gap' }]} />
          {joinStyle !== 'straight' && <ChoiceButtons label={joinStyle === 'crossfade' ? 'Overlap length' : 'Gap length'} value={joinSeconds} onChange={(value) => { saved.clear(); setJoinSeconds(value); }} options={[{ value: '0.5', label: '0.5 s' }, { value: '1', label: '1 s' }, { value: '2', label: '2 s' }, { value: '3', label: '3 s' }]} />}
          <p className="text-xs text-slate-600">{joinStyle === 'straight' ? 'The next file starts the moment the last one ends.' : joinStyle === 'crossfade' ? 'The end of one file fades out while the next fades in, so there is no jump. Very short files use a shorter overlap.' : 'A short silence is put between the files.'} Dashed blue lines on the wave show where each file starts.</p>
        </div>
      )}

      {joined && (
        <div className={`${card} space-y-3`}>
          <h2 className={heading}>Choose the part</h2>
          <ChoiceButtons label="What to do" value={mode} onChange={(value) => { saved.clear(); setMode(value as Mode); }} options={[{ value: 'keep', label: 'Keep the part' }, { value: 'remove', label: 'Cut the part out' }]} />
          <div ref={strip} className="relative select-none rounded-lg bg-stone-50" style={{ touchAction: 'pan-y' }}
            onPointerUp={(event) => { if (dragging.current) return; setMarker(timeAt(event.clientX)); }}>
            <canvas ref={canvas} role="img" aria-label={`Sound wave. The part you ${label} is highlighted.`} className="block h-28 w-full rounded-lg" />
            {marker !== null && <div aria-hidden="true" className="pointer-events-none absolute top-0 h-full w-0.5 bg-blue-700" style={{ left: percent(marker) }} />}
            {playhead !== null && <div aria-hidden="true" data-testid="playhead" className="pointer-events-none absolute top-0 h-full w-0.5 bg-stone-900" style={{ left: percent(playhead) }} />}
            {([['start', start], ['end', end]] as const).map(([which, value]) => (
              <div key={which} role="slider" tabIndex={0} aria-label={which === 'start' ? 'Start handle' : 'End handle'} aria-valuemin={0} aria-valuemax={Math.round(total * 10) / 10} aria-valuenow={Math.round(value * 10) / 10} aria-valuetext={formatTime(value)}
                className={handleClass} style={{ left: `calc(${percent(value)} - ${HANDLE / 2}px)`, width: HANDLE, touchAction: 'pan-y' }}
                onPointerDown={(event) => { event.stopPropagation(); dragging.current = which; event.currentTarget.setPointerCapture(event.pointerId); }}
                onPointerMove={(event) => { if (dragging.current === which) dragTo(event.clientX); }}
                onPointerUp={(event) => { event.stopPropagation(); dragging.current = null; try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* not captured */ } }}
                onPointerCancel={() => { dragging.current = null; }}
                onKeyDown={(event) => nudge(which, event)}>
                <span aria-hidden="true" className="pointer-events-none flex h-full w-1 items-center bg-orange-700"><span className="-ml-2 h-8 w-5 rounded-md border-2 border-orange-700 bg-white" /></span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600">Drag the two handles, or tap the wave to put a marker and use the buttons below. Play, stop where you want, then use the marker.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={marker === null} onClick={() => marker !== null && setRange(marker, Math.max(marker, end))} className={smallButton}>Start here</button>
            <button type="button" disabled={marker === null} onClick={() => marker !== null && setRange(Math.min(start, marker), marker)} className={smallButton}>End here</button>
            <button type="button" onClick={() => setRange(0, total)} className={smallButton}>Select all</button>
            <button type="button" onClick={trimSilence} className={smallButton}><Scissors className="h-4 w-4" aria-hidden="true" />Trim silence</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-slate-700">Start<input value={startText} onChange={(event) => setStartText(event.target.value)} onBlur={(event) => commitText(event.target.value, 'start')} onKeyDown={(event) => { if (event.key === 'Enter') commitText(startText, 'start'); }} inputMode="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="1:23.5" className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-700">End<input value={endText} onChange={(event) => setEndText(event.target.value)} onBlur={(event) => commitText(event.target.value, 'end')} onKeyDown={(event) => { if (event.key === 'Enter') commitText(endText, 'end'); }} inputMode="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="2:10" className={fieldClass} /></label>
          </div>
          <label className="block text-xs font-semibold text-slate-700">Start point<input type="range" min={0} max={total} step={0.1} value={start} onChange={(event) => setRange(Number(event.target.value), Math.max(Number(event.target.value), end))} className="mt-1 w-full accent-orange-700" /></label>
          <label className="block text-xs font-semibold text-slate-700">End point<input type="range" min={0} max={total} step={0.1} value={end} onChange={(event) => setRange(Math.min(start, Number(event.target.value)), Number(event.target.value))} className="mt-1 w-full accent-orange-700" /></label>
          <p className="text-xs text-slate-700">
            {mode === 'keep'
              ? <>Keeping <span className="font-bold text-slate-900">{formatTime(Math.max(0, end - start))}</span> of {formatTime(total)}.</>
              : <>Cutting out <span className="font-bold text-slate-900">{formatTime(Math.max(0, end - start))}</span>, leaving <span className="font-bold text-slate-900">{formatTime(keptSeconds)}</span> of {formatTime(total)}.</>}
          </p>
          <ChoiceButtons label="Fade in and out" value={fade} onChange={setFade} options={[{ value: '0', label: 'No fade' }, { value: '0.5', label: '0.5 s' }, { value: '1', label: '1 s' }, { value: '2', label: '2 s' }, { value: '3', label: '3 s' }]} />
          <Toggle label="Make it as loud as possible without distortion" checked={loud} onChange={setLoud} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={togglePlay} className={smallButton}>{playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}{playing ? 'Stop' : mode === 'keep' ? 'Play the part you keep' : 'Play what is left'}</button>
            <button type="button" onClick={applyEdit} className={smallButton}><Check className="h-4 w-4" aria-hidden="true" />Apply and keep editing</button>
          </div>
        </div>
      )}

      {joined && (
        <div className={`${card} space-y-3`}>
          <h2 className={heading}>File type and size</h2>
          <ChoiceButtons label="File type" value={format} onChange={(value) => { saved.clear(); setFormat(value as AudioFormat); }} options={formats.map((id) => ({ value: id, label: `${FORMATS.find((item) => item.id === id)?.label ?? id} · ${formatFileSize(estimateBytes(id, output, keptSeconds))}` }))} />
          <p className="text-xs text-slate-600">{info.about}</p>
          {format !== 'm4r' && <ChoiceButtons label="Quality" value={output} onChange={(value) => { saved.clear(); setOutput(value as 'full' | 'small'); }} options={[{ value: 'full', label: 'Best quality' }, { value: 'small', label: 'Smaller file' }]} />}
          {format !== 'm4r' && <p className="text-xs text-slate-600">{format === 'm4a' || format === 'opus' ? (output === 'full' ? 'Music quality.' : 'Voice quality in one channel, the smallest file. Fine for speech, voice notes and WhatsApp.') : output === 'full' ? 'Stereo, 44.1 kHz, like a CD.' : 'Mono, 22 kHz. About a quarter of the size, fine for speech, voice notes and WhatsApp.'}</p>}
          {tooLongForRingtone && <p className="text-xs font-semibold text-red-700">This part is {formatTime(keptSeconds)} long. An iPhone ringtone can be up to {RINGTONE_SECONDS} seconds, so choose a shorter part.</p>}
          <p className="text-xs text-slate-600">The file will be about <span className="font-bold text-slate-900">{formatFileSize(estimate)}</span>.</p>
        </div>
      )}

      {joined && (!saved.result || outdated) && <MainActionButton onClick={save} busy={busy} busyLabel="Making the file...">{clips.length > 1 ? 'Join and save audio' : 'Cut audio'}</MainActionButton>}
      {saved.result && (
        <div className="space-y-3">
          <SaveResult href={saved.result.url} name={saved.result.name} label="Your audio is ready" saveLabel={`Save ${info.extension.toUpperCase()}`} detail={saved.result.detail} outdated={outdated} />
          {!outdated && <audio controls src={saved.result.url} className="w-full" />}
          {!outdated && <StartOverButton onClick={startOver}>Start with other audio</StartOverButton>}
        </div>
      )}
      {message && <Note>{message}</Note>}
    </section>
  );
};

export default AudioCutter;
