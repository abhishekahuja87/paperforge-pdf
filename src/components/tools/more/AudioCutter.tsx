import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ArrowDown, ArrowUp, Check, Pause, Pencil, Play, Plus, Scissors, Trash2, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MediaLayout, MediaPanel, MediaStartCard } from '../media/MediaLayout';
import { sampleTune } from '../audiotools/kit';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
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
type PlayKind = 'all' | 'selection' | 'parts' | 'left' | 'region' | 'file';
/** What is playing now, shown in words under the wave and highlighted in the lists. */
interface Now { kind: PlayKind; id: number | null; text: string }
interface Spot { at: number; id?: number; text: string }
/** A part picked one at a time. Several can be kept and joined, or cut out together. */
interface Region { id: number; start: number; end: number; on: boolean }
const REGION_COLOURS = ['#ea580c', '#0d9488', '#7c3aed', '#be123c', '#0369a1', '#a16207'];
const mergeRanges = (list: { start: number; end: number }[]): [number, number][] => {
  const sorted = list.map((item) => [item.start, item.end] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const range of sorted) { const last = out[out.length - 1]; if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]); else out.push([range[0], range[1]]); }
  return out;
};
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
  const [now, setNow] = useState<Now | null>(null);
  const viewNow = useRef({ from: 0, to: 0, total: 0 });
  const [fade, setFade] = useState('0');
  const [loud, setLoud] = useState(false);
  const [output, setOutput] = useState<'full' | 'small'>('full');
  const [format, setFormat] = useState<AudioFormat>('wav');
  const [formats, setFormats] = useState<AudioFormat[]>(['wav', 'flac']);
  const [, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wide, setWide] = useState(0);
  const [regions, setRegions] = useState<Region[]>([]);
  const [regionJoin, setRegionJoin] = useState<JoinStyle>('straight');
  const [regionSeconds, setRegionSeconds] = useState('0.5');
  const [view, setView] = useState({ from: 0, to: 0 });
  const nextRegion = useRef(1);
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
  // The part of the wave on screen. Zoomed in, only this part is drawn and handles outside it are hidden.
  const vFrom = Math.max(0, Math.min(view.from, total)); const vTo = view.to > vFrom ? Math.min(view.to, total) : total;
  const span = Math.max(0.01, vTo - vFrom); const zoomed = total > 0 && span < total - 0.05;
  const viewEnvelope = useMemo(() => (joined && zoomed ? peakEnvelope(sliceChannels(joined, RATE, vFrom, vTo), 2400) : envelope), [joined, envelope, zoomed, vFrom, vTo]);
  const active = regions.filter((region) => region.on && region.end - region.start > 0.01);
  const cuts = mergeRanges(active);
  const settingsKey = JSON.stringify([clips.map((clip) => clip.id), joinStyle, joinSeconds, mode, start, end, fade, loud, output, format, regions, regionJoin, regionSeconds]);
  const outdated = saved.isOutdated(settingsKey);
  const regionLink = regionJoin === 'gap' ? Number(regionSeconds) : regionJoin === 'crossfade' ? -Number(regionSeconds) : 0;
  const keptSeconds = active.length
    ? mode === 'keep' ? Math.max(0, active.reduce((sum, region) => sum + region.end - region.start, 0) + regionLink * (active.length - 1)) : Math.max(0, total - cuts.reduce((sum, [from, to]) => sum + to - from, 0))
    : mode === 'keep' ? Math.max(0, end - start) : Math.max(0, total - Math.max(0, end - start));
  const outRate = output === 'small' ? SMALL_RATE : RATE;
  const estimate = estimateBytes(format, output, keptSeconds);
  const info = FORMATS.find((item) => item.id === format) ?? FORMATS[0]!;
  const tooLongForRingtone = format === 'm4r' && keptSeconds > RINGTONE_SECONDS;

  useEffect(() => { let alive = true; void supportedFormats().then((found) => { if (alive) setFormats(found); }); return () => { alive = false; }; }, []);
  const stop = () => {
    cancelAnimationFrame(frame.current);
    try { player.current?.source.stop(); void player.current?.context.close(); } catch { /* already stopped */ }
    player.current = null; setPlaying(false); setPlayhead(null); setNow(null);
  };
  useEffect(() => stop, []);

  // New total length: select everything again.
  useEffect(() => { stop(); setStart(0); setEnd(total); setStartText(formatTime(0)); setEndText(formatTime(total)); setMarker(null); setRegions([]); setView({ from: 0, to: total }); }, [total]);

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
  const startOver = () => { stop(); saved.clear(); setClips([]); setUndoClips(null); setMessage(''); setJoinStyle('straight'); setMode('keep'); setFade('0'); setLoud(false); setOutput('full'); setRegions([]); setRegionJoin('straight'); };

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
    return Math.round((vFrom + Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * span) * 100) / 100;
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
    if (!element || !joined || !viewEnvelope) return;
    const width = element.clientWidth || 600; const height = 112;
    element.width = width * 2; element.height = height * 2;
    const context = element.getContext('2d');
    if (!context) return;
    context.scale(2, 2);
    context.clearRect(0, 0, width, height);
    const x = (seconds: number) => ((seconds - vFrom) / span) * width;
    const bars = resamplePeaks(viewEnvelope, Math.max(1, Math.floor(width / 3)));
    const from = x(start); const to = x(end);
    context.fillStyle = mode === 'keep' ? 'rgba(234,88,12,0.14)' : 'rgba(185,28,28,0.14)'; context.fillRect(from, 0, Math.max(1, to - from), height);
    bars.forEach((peak, index) => {
      const at = index * 3; const h = Math.max(2, peak * (height - 8)); const inside = at >= from && at <= to;
      context.fillStyle = mode === 'keep' ? (inside ? '#c2410c' : '#a8a29e') : (inside ? '#b91c1c' : '#c2410c');
      context.fillRect(at, (height - h) / 2, 2, h);
    });
    // Parts already added to the list: a coloured band with its number.
    regions.forEach((region, index) => {
      const left = x(region.start); const right = x(region.end);
      if (right < 0 || left > width) return;
      const colour = mode === 'keep' ? REGION_COLOURS[index % REGION_COLOURS.length]! : '#b91c1c';
      context.globalAlpha = region.on ? 0.28 : 0.1; context.fillStyle = colour; context.fillRect(left, 0, Math.max(2, right - left), height);
      context.globalAlpha = 1; context.fillStyle = colour; context.fillRect(left, 0, Math.max(2, right - left), 4);
      context.font = 'bold 11px sans-serif'; context.fillText(String(index + 1), Math.max(2, left + 3), 16);
      if (now && now.id === region.id) { context.strokeStyle = '#111827'; context.lineWidth = 2; context.strokeRect(left + 1, 1, Math.max(2, right - left) - 2, height - 2); }
    });
    if (clips.length > 1) {
      context.font = '10px sans-serif'; context.fillStyle = '#1d4ed8';
      (joinedInfo?.starts ?? []).forEach((at, index) => { const left = x(at); if (left < -4 || left > width) return; context.fillText(`${index + 1}. ${clips[index]?.name ?? ''}`.slice(0, 16), Math.max(3, left + 3), height - 5); });
    }
    context.strokeStyle = '#1d4ed8'; context.lineWidth = 1; context.setLineDash([4, 3]);
    (joinedInfo?.starts ?? []).slice(1).forEach((at) => { if (!total) return; const line = Math.round(x(at)) + 0.5; if (line < 0 || line > width) return; context.beginPath(); context.moveTo(line, 0); context.lineTo(line, height); context.stroke(); });
  }, [joined, viewEnvelope, joinedInfo, start, end, total, mode, wide, vFrom, span, regions, now?.id, clips]);

  // Which uploaded file a moment of the wave belongs to.
  const fileAt = (seconds: number): number => { let found = 0; (joinedInfo?.starts ?? [0]).forEach((at, index) => { if (seconds >= at - 0.001) found = index; }); return found; };
  const fileName = (index: number): string => clips[index]?.name ?? '';
  const fileText = (seconds: number): string => (clips.length > 1 ? `file ${fileAt(seconds) + 1}, ${fileName(fileAt(seconds))}` : '');
  const partNumber = (id: number): number => regions.findIndex((region) => region.id === id) + 1;

  /** The ticked parts joined as the person chose, with where each one starts in the result. */
  const joinParts = () => joinWithStyle(active.map((region) => sliceChannels(joined!, RATE, region.start, region.end)), RATE, regionJoin, Number(regionSeconds));
  const finish = (part: Channels): Channels => {
    const faded = Number(fade) > 0 ? applyFades(part, RATE, Number(fade), Number(fade)) : part;
    return loud ? normalise(faded) : faded;
  };
  const withoutCuts = (): Channels => { let part = joined!; for (const [from, to] of [...cuts].reverse()) part = removeRange(part, RATE, from, to); return part; };

  // What will be saved, before choosing the file size.
  const result = (): Channels | null => {
    if (!joined) return null;
    let part: Channels;
    if (active.length === 0) part = mode === 'keep' ? sliceChannels(joined, RATE, start, end) : removeRange(joined, RATE, start, end);
    else if (mode === 'keep') part = joinParts().channels;
    else part = withoutCuts();
    return finish(part);
  };

  /** Plays `part`. `where` says, for the seconds played so far, where on the wave that is and what to tell the person. */
  const playPart = (kind: PlayKind, id: number | null, part: Channels | null, where: (elapsed: number) => Spot) => {
    const Context = contextClass();
    if (!Context || !part || part[0]!.length === 0) return;
    const context = new Context({ sampleRate: RATE });
    const buffer = context.createBuffer(2, part[0]!.length, RATE);
    buffer.copyToChannel(part[0]! as Float32Array<ArrayBuffer>, 0); buffer.copyToChannel(part[1]! as Float32Array<ArrayBuffer>, 1);
    const source = context.createBufferSource();
    source.buffer = buffer; source.connect(context.destination);
    source.onended = () => { if (player.current?.source === source) stop(); };
    const began = context.currentTime;
    source.start();
    player.current = { context, source }; setPlaying(true); setNow({ kind, id, text: where(0).text });
    const tick = () => {
      if (player.current?.source !== source) return;
      const spot = where(context.currentTime - began);
      setPlayhead(spot.at);
      setNow((current) => (current && current.text === spot.text && current.id === (spot.id ?? id) ? current : { kind, id: spot.id ?? id, text: spot.text }));
      // Zoomed in: carry the view along so the moving line never leaves the screen.
      const seen = viewNow.current; const size = seen.to - seen.from;
      if (size < seen.total - 0.05 && (spot.at < seen.from || spot.at > seen.to)) { const from = Math.max(0, Math.min(seen.total - size, spot.at - size * 0.1)); setView({ from, to: from + size }); }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  /** One tap starts a play button; tapping the one that is playing stops it and leaves a marker there. */
  const play = (kind: PlayKind, id: number | null, build: () => { part: Channels | null; where: (elapsed: number) => Spot }) => {
    if (now && now.kind === kind && now.id === id) { const at = playhead; stop(); if (at !== null) setMarker(Math.round(at * 100) / 100); return; }
    stop(); setMessage('');
    const made = build();
    playPart(kind, id, made.part, made.where);
  };
  const playAll = () => play('all', null, () => ({ part: joined, where: (elapsed) => ({ at: elapsed, text: clips.length > 1 ? `everything, now in ${fileText(elapsed)}` : 'everything' }) }));
  const playSelection = () => play('selection', null, () => ({ part: joined ? finish(sliceChannels(joined, RATE, start, end)) : null, where: (elapsed) => ({ at: start + elapsed, text: `the selection, ${formatTime(start)} to ${formatTime(end)}` }) }));
  const playLeft = () => play('left', null, () => {
    const gone = active.length ? cuts : ([[start, end]] as [number, number][]);
    return { part: result(), where: (elapsed) => { let at = elapsed; for (const [from, to] of gone) if (at >= from) at += to - from; return { at, text: 'what is left after the cuts' }; } };
  });
  const playParts = () => play('parts', null, () => {
    if (!joined) return { part: null, where: () => ({ at: 0, text: '' }) };
    const joinedParts = joinParts();
    return {
      part: finish(joinedParts.channels),
      where: (elapsed) => {
        let index = 0; joinedParts.starts.forEach((at, position) => { if (elapsed >= at - 0.001) index = position; });
        const region = active[index]!; const local = elapsed - (joinedParts.starts[index] ?? 0);
        return { at: Math.min(region.start + local, region.end), id: region.id, text: `part ${partNumber(region.id)} of ${regions.length}, ${formatTime(region.start)} to ${formatTime(region.end)}${clips.length > 1 ? `, ${fileText(region.start)}` : ''}` };
      },
    };
  });
  const playRegion = (region: Region) => play('region', region.id, () => ({ part: joined ? sliceChannels(joined, RATE, region.start, region.end) : null, where: (elapsed) => ({ at: region.start + elapsed, text: `part ${partNumber(region.id)}, ${formatTime(region.start)} to ${formatTime(region.end)}` }) }));
  const fileRange = (index: number): [number, number] => { const starts = joinedInfo?.starts ?? [0]; return [starts[index] ?? 0, index + 1 < starts.length ? starts[index + 1]! : total]; };
  const playFile = (index: number) => play('file', clips[index]!.id, () => {
    const [from, to] = fileRange(index);
    return { part: joined ? sliceChannels(joined, RATE, from, to) : null, where: (elapsed) => ({ at: from + elapsed, text: `file ${index + 1}, ${fileName(index)}` }) };
  });

  const addRegion = () => {
    if (end - start < 0.05) { setMessage('Choose a part longer than a fraction of a second, then add it.'); return; }
    stop(); saved.clear();
    setMessage(`Added as part ${regions.length + 1} (${formatTime(start)} to ${formatTime(end)}). Pick the next part, or play your parts.`);
    setRegions((list) => [...list, { id: nextRegion.current++, start, end, on: true }]);
  };
  const changeRegions = (change: (list: Region[]) => Region[]) => { stop(); saved.clear(); setRegions(change); };
  const moveRegion = (index: number, by: number) => changeRegions((list) => { const next = [...list]; const to = index + by; if (to < 0 || to >= next.length) return list; [next[index], next[to]] = [next[to]!, next[index]!]; return next; });
  const editRegion = (region: Region) => { changeRegions((list) => list.filter((item) => item.id !== region.id)); setRange(region.start, region.end); };

  const zoomTo = (from: number, to: number) => {
    const least = Math.min(total, 0.5); let a = Math.max(0, from); let b = Math.min(total, to);
    if (b - a < least) { const middle = (a + b) / 2; a = Math.max(0, middle - least / 2); b = Math.min(total, a + least); a = Math.max(0, b - least); }
    setView({ from: a, to: b });
  };
  const zoomBy = (factor: number) => {
    const centre = factor < 1 && marker !== null && marker >= vFrom && marker <= vTo ? marker : (vFrom + vTo) / 2;
    const size = Math.min(total, Math.max(Math.min(total, 0.5), span * factor));
    const a = Math.max(0, Math.min(total - size, centre - size / 2));
    setView({ from: a, to: a + size });
  };
  const zoomToSelection = () => { const pad = Math.max(0.2, (end - start) * 0.15); zoomTo(start - pad, end + pad); };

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
    setMode('keep'); setFade('0'); setLoud(false); setJoinStyle('straight'); setRegions([]);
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
        saved.set(bytesToBlob(wav, info.mime), generateFileName(clips.length > 1 || active.length > 1 ? 'joined-audio' : 'cut-audio', info.extension, { base: clips[0]?.name }), { key: settingsKey, detail });
      } catch (error) { console.error('Audio cutter save failed', error); setMessage('Could not make the audio file. Choose a shorter part, or another file type, and try again.'); } finally { setBusy(false); }
      })();
    }, 20);
  };

  const percent = (seconds: number) => (total ? `${Math.max(0, Math.min(100, ((seconds - vFrom) / span) * 100))}%` : '0%');
  const inView = (seconds: number) => seconds >= vFrom - 0.001 && seconds <= vTo + 0.001;
  const handleClass = 'absolute top-0 flex h-full cursor-ew-resize items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500';
  const label = mode === 'keep' ? 'keep' : 'remove';
  const usingRegions = active.length > 0;
  viewNow.current = { from: vFrom, to: vTo, total };

  const loadSample = () => {
    const channels = sampleTune(RATE);
    saved.clear(); setUndoClips(null); setMessage('');
    setClips((list) => [...list, { id: nextId.current++, name: 'sample-tune.wav', size: encodeWav(channels, RATE).length, channels, seconds: channels[0]!.length / RATE }]);
  };

  if (clips.length === 0) {
    return (
      <MediaStartCard>
        <FileDropZone accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus,.flac,.amr" multiple readingPdf={reading} disabled={reading} onFiles={(files) => { void addFiles(files); }} onSample={loadSample} sampleLabel="No file handy? Try a sample tune" />
        {message && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-800">{message}</p>}
        <UploadNote>Add one or more audio files. Join them, then cut the part you want or cut a part out. Nothing is uploaded.</UploadNote>
      </MediaStartCard>
    );
  }

  let step = 0;
  // Quick start: each starter sets what to do with the part, the fade, the loudness and the quality.
  const starters = STARTERS.cutter;
  const cutterMatch: Record<string, boolean> = {
    trim: mode === 'keep' && fade === '0' && !loud && output === 'full',
    ringtone: mode === 'keep' && fade === '1' && loud,
    cut: mode === 'remove' && fade === '0' && !loud && output === 'full',
    voice: mode === 'keep' && fade === '0' && !loud && output === 'small',
  };
  const activeStarter = starters.find((item) => cutterMatch[item.id])?.id ?? '';
  const pickStarter = (id: string) => {
    setMode(id === 'cut' ? 'remove' : 'keep');
    setFade(id === 'ringtone' ? '1' : '0');
    setLoud(id === 'ringtone');
    setOutput(id === 'voice' ? 'small' : 'full');
    if (id === 'ringtone' && formats.includes('m4r')) setFormat('m4r');
    if (id === 'voice') { const small = formats.find((item) => item === 'opus' || item === 'm4a' || item === 'mp3'); if (small && (format === 'wav' || format === 'flac' || format === 'm4r')) setFormat(small); }
  };
  const resultKind: PlayKind = usingRegions && mode === 'keep' ? 'parts' : mode === 'remove' ? 'left' : 'selection';
  const playResult = usingRegions && mode === 'keep' ? playParts : mode === 'remove' ? playLeft : playSelection;
  const resultOn = now?.kind === resultKind && now.id === null;
  const actionLabel = clips.length > 1 || active.length > 1 ? 'Join and save audio' : 'Cut audio';

  return (
    <MediaLayout
      options={<>
        <MakerSection step={++step} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="cutter-start">
          <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={++step} title={clips.length > 1 ? 'Your files' : 'Your file'} summary={`${clips.length} ${clips.length === 1 ? 'file' : 'files'} · ${formatTime(clips.reduce((sum, clip) => sum + clip.seconds, 0))}`} openOnDesktop rememberAs="cutter-files">
          <div className="space-y-2">
            <ol className="space-y-1">
              {clips.map((clip, index) => (
                <li key={clip.id} className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs text-stone-700 ${now?.kind === 'file' && now.id === clip.id ? 'border-stone-900 bg-orange-50' : 'border-stone-200 bg-white'}`}>
                  <span className="min-w-0 flex-1 break-all">{index + 1}. {clip.name} <span className="text-stone-400">({clip.edited ? 'edited, ' : ''}{formatTime(clip.seconds)}{clip.size > 0 ? `, ${formatFileSize(clip.size)}` : ''})</span></span>
                  {clips.length > 1 && joined && <button type="button" onClick={() => playFile(index)} aria-label={now?.kind === 'file' && now.id === clip.id ? `Stop ${clip.name}` : `Play ${clip.name}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100">{now?.kind === 'file' && now.id === clip.id ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}</button>}
                  {clips.length > 1 && joined && <button type="button" onClick={() => { const [from, to] = fileRange(index); setView({ from, to }); }} aria-label={`Show ${clip.name} on the wave`} className="inline-flex min-h-9 items-center justify-center rounded-lg px-2 text-xs font-semibold hover:bg-stone-100">Show</button>}
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${clip.name} up`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100 disabled:opacity-30"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === clips.length - 1} aria-label={`Move ${clip.name} down`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100 disabled:opacity-30"><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                  <button type="button" onClick={() => { saved.clear(); setUndoClips(null); setClips((list) => list.filter((item) => item.id !== clip.id)); }} aria-label={`Remove ${clip.name}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-700 hover:bg-stone-100"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              <input ref={more} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus,.flac,.amr" multiple className="hidden" onChange={(event) => { const list = Array.from(event.target.files ?? []); event.target.value = ''; if (list.length) void addFiles(list); }} />
              <button type="button" disabled={reading} onClick={() => more.current?.click()} className={smallButton}><Plus className="h-4 w-4" aria-hidden="true" />{reading ? 'Reading…' : 'Add more audio'}</button>
              {undoClips && <button type="button" onClick={undo} className={smallButton}><Undo2 className="h-4 w-4" aria-hidden="true" />Undo last apply</button>}
            </div>
          </div>
        </MakerSection>

        {joined && clips.length > 1 && (
          <MakerSection step={++step} title="How the files join" summary={joinStyle === 'straight' ? 'Straight' : `${joinStyle === 'crossfade' ? 'Crossfade' : 'Silent gap'} · ${joinSeconds} s`} openOnDesktop rememberAs="cutter-join">
            <div className="space-y-3">
              <ChoiceButtons label="Between files" value={joinStyle} onChange={(value) => setJoinStyle(value as JoinStyle)} options={[{ value: 'straight', label: 'Straight' }, { value: 'crossfade', label: 'Crossfade' }, { value: 'gap', label: 'Silent gap' }]} />
              {joinStyle !== 'straight' && <ChoiceButtons label={joinStyle === 'crossfade' ? 'Overlap length' : 'Gap length'} value={joinSeconds} onChange={setJoinSeconds} options={[{ value: '0.5', label: '0.5 s' }, { value: '1', label: '1 s' }, { value: '2', label: '2 s' }, { value: '3', label: '3 s' }]} />}
              <p className="text-xs text-slate-600">{joinStyle === 'straight' ? 'The next file starts the moment the last one ends.' : joinStyle === 'crossfade' ? 'The end of one file fades out while the next fades in, so there is no jump. Very short files use a shorter overlap.' : 'A short silence is put between the files.'} Dashed blue lines on the wave show where each file starts.</p>
            </div>
          </MakerSection>
        )}

        {joined && (
          <MakerSection step={++step} title="Choose the part" summary={`${mode === 'keep' ? 'Keep' : 'Cut out'} ${usingRegions ? `${active.length} ${active.length === 1 ? 'part' : 'parts'}` : `${formatTime(start)} to ${formatTime(end)}`}`} openAlways openOnDesktop rememberAs="cutter-part">
            <div className="space-y-3">
              <ChoiceButtons label="What to do" value={mode} onChange={(value) => setMode(value as Mode)} options={[{ value: 'keep', label: 'Keep the part' }, { value: 'remove', label: 'Cut the part out' }]} />
              <div ref={strip} className="relative select-none rounded-lg bg-stone-50" style={{ touchAction: 'pan-y' }}
                onPointerUp={(event) => { if (dragging.current) return; setMarker(timeAt(event.clientX)); }}>
                <canvas ref={canvas} role="img" aria-label={`Sound wave. The part you ${label} is highlighted.`} className="block h-28 w-full rounded-lg" />
                {marker !== null && inView(marker) && <div aria-hidden="true" className="pointer-events-none absolute top-0 h-full w-0.5 bg-blue-700" style={{ left: percent(marker) }} />}
                {playhead !== null && inView(playhead) && <div aria-hidden="true" data-testid="playhead" className="pointer-events-none absolute top-0 h-full w-0.5 bg-stone-900" style={{ left: percent(playhead) }} />}
                {([['start', start], ['end', end]] as const).filter(([, value]) => inView(value)).map(([which, value]) => (
                  <div key={which} role="slider" tabIndex={0} aria-label={which === 'start' ? 'Start handle' : 'End handle'} aria-valuemin={0} aria-valuemax={Math.round(total * 10) / 10} aria-valuenow={Math.round(value * 10) / 10} aria-valuetext={formatTime(value)}
                    className={handleClass} style={{ left: `calc(${percent(value)} - ${HANDLE / 2}px)`, width: HANDLE, touchAction: 'pan-y' }}
                    onPointerDown={(event) => { event.stopPropagation(); dragging.current = which; event.currentTarget.setPointerCapture(event.pointerId); }}
                    onPointerMove={(event) => { if (dragging.current === which) dragTo(event.clientX); }}
                    onPointerUp={(event) => { event.stopPropagation(); dragging.current = null; try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* not captured */ } }}
                    onPointerCancel={() => { dragging.current = null; }}
                    onKeyDown={(event) => nudge(which, event)}>
                    <span aria-hidden="true" className="pointer-events-none flex h-full w-1 items-center bg-orange-700"><span className="-ml-2 h-8 w-5 rounded-lg border-2 border-orange-700 bg-white" /></span>
                  </div>
                ))}
              </div>
              <div className="space-y-2" role="group" aria-label="Listen">
                <div className="flex flex-wrap gap-2">
                  {([
                    ['all', 'Play everything', playAll, true],
                    ['selection', 'Play selection', playSelection, end - start >= 0.05],
                    ...(usingRegions && mode === 'keep' ? [['parts', 'Play my parts', playParts, true]] : mode === 'remove' ? [['left', 'Play what is left', playLeft, active.length > 0 || end - start >= 0.05]] : []),
                  ] as [PlayKind, string, () => void, boolean][]).map(([kind, text, action, enabled]) => {
                    const on = now?.kind === kind && now.id === null;
                    return (
                      <button key={kind} type="button" onClick={action} disabled={!enabled && !on} aria-pressed={on}
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold disabled:opacity-40 ${on ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'}`}>
                        {on ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}{on ? 'Stop' : text}
                      </button>
                    );
                  })}
                </div>
                <p aria-live="polite" className={`rounded-lg px-3 py-2 text-xs ${now ? 'bg-stone-900 font-semibold text-white' : 'bg-stone-100 text-stone-600'}`}>
                  {now ? <>Playing {now.text} <span className="tabular-nums opacity-80">at {formatTime(playhead ?? 0)} of {formatTime(total)}</span></> : 'Tap a play button to listen. A black line moves along the wave, and what is playing is written here.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => zoomBy(0.5)} disabled={span <= Math.min(total, 0.5) + 0.001} className={smallButton}><ZoomIn className="h-4 w-4" aria-hidden="true" />Zoom in</button>
                <button type="button" onClick={() => zoomBy(2)} disabled={!zoomed} className={smallButton}><ZoomOut className="h-4 w-4" aria-hidden="true" />Zoom out</button>
                <button type="button" onClick={zoomToSelection} disabled={end - start < 0.05} className={smallButton}>Zoom to selection</button>
                <button type="button" onClick={() => setView({ from: 0, to: total })} disabled={!zoomed} className={smallButton}>Show all</button>
              </div>
              <p className="text-xs text-slate-600" aria-live="polite">Showing {formatTime(vFrom)} to {formatTime(vTo)} of {formatTime(total)}{zoomed ? '. Zoomed in, so the handles move in smaller steps.' : '.'}</p>
              {zoomed && (
                <label className="block text-xs font-semibold text-slate-700">Move along the wave
                  <input type="range" min={0} max={Math.max(0.1, total - span)} step={Math.max(0.01, span / 100)} value={vFrom} onChange={(event) => { const from = Number(event.target.value); setView({ from, to: from + span }); }} className="mt-1 w-full accent-orange-700" />
                </label>
              )}
              <p className="text-xs text-slate-600">Drag the two handles, or tap the wave to put a marker and use the buttons below. Play, stop where you want, then use the marker. To take several parts from one recording, set a part and tap Add this part, then pick the next.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={marker === null} onClick={() => marker !== null && setRange(marker, Math.max(marker, end))} className={smallButton}>Start here</button>
                <button type="button" disabled={marker === null} onClick={() => marker !== null && setRange(Math.min(start, marker), marker)} className={smallButton}>End here</button>
                <button type="button" onClick={() => setRange(0, total)} className={smallButton}>Select all</button>
                <button type="button" onClick={trimSilence} className={smallButton}><Scissors className="h-4 w-4" aria-hidden="true" />Trim silence</button>
                <button type="button" onClick={applyEdit} className={smallButton}><Check className="h-4 w-4" aria-hidden="true" />Apply and keep editing</button>
                <button type="button" onClick={addRegion} disabled={end - start < 0.05} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-orange-700 px-3 text-xs font-bold text-white hover:bg-orange-800 disabled:opacity-40"><Plus className="h-4 w-4" aria-hidden="true" />{mode === 'keep' ? 'Add this part to the list' : 'Add this part to cut out'}</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-slate-700">Start<input value={startText} onChange={(event) => setStartText(event.target.value)} onBlur={(event) => commitText(event.target.value, 'start')} onKeyDown={(event) => { if (event.key === 'Enter') commitText(startText, 'start'); }} inputMode="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="1:23.5" className={fieldClass} /></label>
                <label className="text-xs font-semibold text-slate-700">End<input value={endText} onChange={(event) => setEndText(event.target.value)} onBlur={(event) => commitText(event.target.value, 'end')} onKeyDown={(event) => { if (event.key === 'Enter') commitText(endText, 'end'); }} inputMode="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="2:10" className={fieldClass} /></label>
              </div>
            </div>
          </MakerSection>
        )}

        {joined && regions.length > 0 && (
          <MakerSection step={++step} title={mode === 'keep' ? 'Parts to keep' : 'Parts to cut out'} summary={`${active.length} of ${regions.length} ticked`} openOnDesktop rememberAs="cutter-regions">
            <div className="space-y-3">
              <p className="text-xs text-slate-600">{mode === 'keep' ? 'Tick the parts you want and put them in the order you want them. The file is made from the ticked parts only.' : 'Everything ticked here is cut out of the recording. Parts that overlap are cut once.'}</p>
              <ol className="space-y-1">
                {regions.map((region, index) => (
                  <li key={region.id} className={`flex flex-wrap items-center gap-1 rounded-lg border px-2 py-1 text-xs text-stone-700 ${now?.id === region.id ? 'border-stone-900 bg-orange-50 ring-2 ring-stone-900' : 'border-stone-200 bg-white'}`}>
                    <label className="flex min-h-9 min-w-0 flex-1 items-center gap-2">
                      <input type="checkbox" checked={region.on} onChange={(event) => changeRegions((list) => list.map((item) => (item.id === region.id ? { ...item, on: event.target.checked } : item)))} className="h-4 w-4 accent-orange-700" />
                      <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: mode === 'keep' ? REGION_COLOURS[index % REGION_COLOURS.length] : '#b91c1c' }} aria-hidden="true" />
                      <span className="min-w-0">{index + 1}. {formatTime(region.start)} to {formatTime(region.end)} <span className="text-stone-400">({formatTime(region.end - region.start)}{clips.length > 1 ? `, ${fileAt(region.start) === fileAt(region.end - 0.01) ? `file ${fileAt(region.start) + 1}` : `files ${fileAt(region.start) + 1} to ${fileAt(region.end - 0.01) + 1}`}` : ''})</span>{now?.id === region.id && <span className="ml-1 font-bold text-stone-900">playing</span>}</span>
                    </label>
                    <button type="button" onClick={() => playRegion(region)} aria-label={now?.kind === 'region' && now.id === region.id ? `Stop part ${index + 1}` : `Play part ${index + 1}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100">{now?.kind === 'region' && now.id === region.id ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}</button>
                    <button type="button" onClick={() => editRegion(region)} aria-label={`Change part ${index + 1}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                    {mode === 'keep' && <button type="button" onClick={() => moveRegion(index, -1)} disabled={index === 0} aria-label={`Move part ${index + 1} up`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100 disabled:opacity-30"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>}
                    {mode === 'keep' && <button type="button" onClick={() => moveRegion(index, 1)} disabled={index === regions.length - 1} aria-label={`Move part ${index + 1} down`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-stone-100 disabled:opacity-30"><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>}
                    <button type="button" onClick={() => changeRegions((list) => list.filter((item) => item.id !== region.id))} aria-label={`Remove part ${index + 1}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-700 hover:bg-stone-100"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </li>
                ))}
              </ol>
              {mode === 'keep' && active.length > 1 && (
                <>
                  <ChoiceButtons label="Between the parts" value={regionJoin} onChange={(value) => setRegionJoin(value as JoinStyle)} options={[{ value: 'straight', label: 'Straight' }, { value: 'crossfade', label: 'Crossfade' }, { value: 'gap', label: 'Silent gap' }]} />
                  {regionJoin !== 'straight' && <ChoiceButtons label={regionJoin === 'crossfade' ? 'Overlap length' : 'Gap length'} value={regionSeconds} onChange={setRegionSeconds} options={[{ value: '0.25', label: '0.25 s' }, { value: '0.5', label: '0.5 s' }, { value: '1', label: '1 s' }, { value: '2', label: '2 s' }]} />}
                  <p className="text-xs text-slate-600">{regionJoin === 'straight' ? 'Each part starts the moment the one before it ends.' : regionJoin === 'crossfade' ? 'The end of one part fades out while the next fades in. Very short parts use a shorter overlap.' : 'A short silence is put between the parts.'}</p>
                </>
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => changeRegions(() => [])} className={smallButton}>Clear the list</button>
              </div>
            </div>
          </MakerSection>
        )}

        {joined && (
          <MakerSection step={++step} title="Fade and loudness" summary={[fade === '0' ? 'No fade' : `${fade} s fade`, loud ? 'as loud as possible' : ''].filter(Boolean).join(' · ')} openOnDesktop rememberAs="cutter-finish">
            <div className="space-y-3">
              <ChoiceButtons label="Fade in and out" value={fade} onChange={setFade} options={[{ value: '0', label: 'No fade' }, { value: '0.5', label: '0.5 s' }, { value: '1', label: '1 s' }, { value: '2', label: '2 s' }, { value: '3', label: '3 s' }]} />
              <Toggle label="Make it as loud as possible without distortion" checked={loud} onChange={setLoud} />
            </div>
          </MakerSection>
        )}

        {joined && (
          <MakerSection step={++step} title="File type and size" summary={`${info.label} · ${format === 'm4r' ? 'ringtone' : output === 'full' ? 'best quality' : 'smaller file'} · about ${formatFileSize(estimate)}`} openOnDesktop rememberAs="cutter-output">
            <div className="space-y-3">
              <ChoiceButtons label="File type" value={format} onChange={(value) => setFormat(value as AudioFormat)} options={formats.map((id) => ({ value: id, label: `${FORMATS.find((item) => item.id === id)?.label ?? id} · ${formatFileSize(estimateBytes(id, output, keptSeconds))}` }))} />
              <p className="text-xs text-slate-600">{info.about}</p>
              {format !== 'm4r' && <ChoiceButtons label="Quality" value={output} onChange={(value) => setOutput(value as 'full' | 'small')} options={[{ value: 'full', label: 'Best quality' }, { value: 'small', label: 'Smaller file' }]} />}
              {format !== 'm4r' && <p className="text-xs text-slate-600">{format === 'm4a' || format === 'opus' ? (output === 'full' ? 'Music quality.' : 'Voice quality in one channel, the smallest file. Fine for speech, voice notes and WhatsApp.') : output === 'full' ? 'Stereo, 44.1 kHz, like a CD.' : 'Mono, 22 kHz. About a quarter of the size, fine for speech, voice notes and WhatsApp.'}</p>}
              {tooLongForRingtone && <p className="text-xs font-semibold text-red-700">This part is {formatTime(keptSeconds)} long. An iPhone ringtone can be up to {RINGTONE_SECONDS} seconds, so choose a shorter part.</p>}
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={['Everything happens in this browser. Your files are not uploaded.', 'Up to 30 minutes of audio in total can be opened at once; longer files may be too big for a phone’s memory.', 'Apply and keep editing makes the cut the new starting point, so you can make another cut on top. Undo last apply takes it back.']} />
      </>}
      panel={(
        <MediaPanel
          title="Your result"
          status={`${formatTime(keptSeconds)} long`}
          error={message.startsWith('Could not') ? message : undefined}
          action={<MainActionButton onClick={save} busy={busy} busyLabel="Making the file...">{actionLabel}</MainActionButton>}
          extras={<>
            {saved.result && (
              <div className="space-y-2">
                <SaveResult href={saved.result.url} name={saved.result.name} label="Your audio is ready" saveLabel={`Save ${info.extension.toUpperCase()}`} detail={saved.result.detail} outdated={outdated} />
                {!outdated && <audio controls src={saved.result.url} className="w-full" aria-label="The finished audio" />}
              </div>
            )}
            <ConfirmButton label="Start again" onConfirm={startOver} />
          </>}
        >
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-700">
              {usingRegions
                ? <>{mode === 'keep' ? 'Keeping' : 'Cutting out'} <span className="font-bold text-slate-900">{active.length}</span> {active.length === 1 ? 'part' : 'parts'}, {mode === 'keep' ? 'giving' : 'leaving'} <span className="font-bold text-slate-900">{formatTime(keptSeconds)}</span>.</>
                : mode === 'keep'
                ? <>Keeping <span className="font-bold text-slate-900">{formatTime(Math.max(0, end - start))}</span> of {formatTime(total)}{clips.length > 1 ? `, from ${clips.length} files joined` : ''}.</>
                : <>Cutting out <span className="font-bold text-slate-900">{formatTime(Math.max(0, end - start))}</span>, leaving <span className="font-bold text-slate-900">{formatTime(keptSeconds)}</span> of {formatTime(total)}.</>}
              {fade !== '0' ? ` ${fade} s fade in and out.` : ''}{loud ? ' Made as loud as possible.' : ''}
            </p>
            <button type="button" onClick={playResult} disabled={keptSeconds < 0.05 && !resultOn} aria-pressed={resultOn}
              className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold disabled:opacity-40 ${resultOn ? 'border-stone-900 bg-stone-900 text-white' : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'}`}>
              {resultOn ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}{resultOn ? 'Stop' : 'Play the result'}
            </button>
            {message && !message.startsWith('Could not') && <p className="text-xs text-slate-600" role="status">{message}</p>}
          </div>
          <p className="text-xs text-slate-600">You will get {info.label}, about <span className="font-bold text-slate-900">{formatFileSize(estimate)}</span>.</p>
        </MediaPanel>
      )}
    />
  );
};

export default AudioCutter;
