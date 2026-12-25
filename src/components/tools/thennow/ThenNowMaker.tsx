import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, Video } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import ui from '../../../locales/packs/thennow.ui.en.json';
import examples from '../../../locales/packs/thennow.examples.en.json';
import '../shops/posterFonts.css';
import { emptyMoment, MAX_MOMENTS, missingSources, momentUsed, type EndId, type LayoutId, type Moment, type ThemeId, type ThenNowOptions } from '../../../lib/thennow/model';
import { makeThenNowRenderer, samplePictures, type Media, type Pic } from '../../../lib/thennow/scene';
import { makeSample, SAMPLE_IDS, type SampleId } from '../../../lib/compare/samples';
import { openVideo, readVideoSound, soundPart, type OpenedVideo } from '../../../lib/videoedit/source';
import { canEncodeAac, encodeAac, readMusic, renderMusic, type Music as MusicTrack } from '../../../lib/globe/audio';
import { canEncodeOffline, encodeOffline } from '../../../lib/globe/encode';
import { recordCanvas, recordSupport, videoSize } from '../../../lib/globe/record';
import { MakerSection } from '../../common/MakerSection';
import { MediaLayout, MediaPanel, PreviewScrubber } from '../media/MediaLayout';
import { ToolNotes } from '../../common/ToolNotes';
import { buttonClass, inputClass } from '../../common/styles';
import { joinSummary, labelOf } from '../../../lib/ui/summary';

type ShapeId = 'reel' | 'square' | 'portrait' | 'wide';
type PresetId = keyof typeof examples.presets;
const PRESET_IDS = Object.keys(examples.presets) as PresetId[];
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const RATE = 48000;

/** What was added for one moment: a photo, or a clip with the part of it to use. Nothing here is saved anywhere. */
interface Added { kind: 'photo' | 'clip'; file: File | null; pic?: Pic; opened?: OpenedVideo; start: string; end: string }

const DEFAULT_OPTIONS: ThenNowOptions = { title: '', layout: 'split', theme: 'light', end: 'longest', quotes: false, gaps: true, fill: false, photoSeconds: 5 };
const toNumber = (text: string) => { const value = Number(text.replace(',', '.')); return Number.isFinite(value) ? value : NaN; };
const timeText = (seconds: number) => { const total = Math.max(0, Math.round(seconds)); const m = Math.floor(total / 60), s = total % 60; return m ? `${m} min ${s} s` : `${s} s`; };

async function readPic(file: File): Promise<Pic> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  return { source: canvas, width: canvas.width, height: canvas.height };
}

/** Compare the same thing at two to four moments, as photos, video clips or words, side by side or one after another, with dates, a source and the time between. Made on your device. */
export const ThenNowMaker: React.FC = () => {
  const [count, setCount] = useState(2);
  const [moments, setMoments] = useState<Moment[]>(() => Array.from({ length: MAX_MOMENTS }, emptyMoment));
  const [added, setAdded] = useState<(Added | null)[]>([null, null, null, null]);
  const [options, setOptions] = useState<ThenNowOptions>(DEFAULT_OPTIONS);
  const [shape, setShape] = useState<ShapeId>('reel');
  const [quality, setQuality] = useState<720 | 1080>(1080);
  const [preset, setPreset] = useState<PresetId | ''>('');
  const [soundFrom, setSoundFrom] = useState(-1);
  const [music, setMusic] = useState<MusicTrack | null>(null);
  const [musicKind, setMusicKind] = useState<'none' | 'file' | SampleId>('none');
  const [mediaMessage, setMediaMessage] = useState<Record<number, string>>({});
  const [musicMessage, setMusicMessage] = useState('');
  const [reading, setReading] = useState(-1);
  const [fontTick, setFontTick] = useState(0);
  const [mediaTick, setMediaTick] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [making, setMaking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [eta, setEta] = useState('');
  const [message, setMessage] = useState('');
  const [smooth, setSmooth] = useState<{ ok: boolean; codec: string }>({ ok: false, codec: '' });
  const [aac, setAac] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const abort = useRef<AbortController | null>(null);
  const addedRef = useRef(added);
  addedRef.current = added;
  const output = useResultFile();
  const full = videoSize(shape, quality);

  useEffect(() => () => { abort.current?.abort(); addedRef.current.forEach((item) => item?.opened?.release()); }, []);
  useEffect(() => { let live = true; void canEncodeOffline(full.width, full.height, 30).then((found) => { if (live) setSmooth(found); }); return () => { live = false; }; }, [full.width, full.height]);
  useEffect(() => { let live = true; void canEncodeAac().then((ok) => { if (live) setAac(ok); }); return () => { live = false; }; }, []);
  useEffect(() => { let live = true; void document.fonts.load('700 30px Poppins', 'AaBb').catch(() => undefined).then(() => { if (live) setFontTick((tick) => tick + 1); }); return () => { live = false; }; }, []);

  const list = moments.slice(0, count);
  const mediaList: Media[] = useMemo(() => list.map((_, i): Media => {
    const item = added[i];
    if (!item) return null;
    if (item.kind === 'photo' && item.pic) return { kind: 'photo', pic: item.pic };
    if (item.kind === 'clip' && item.opened) {
      const total = item.opened.duration;
      const start = Math.max(0, Math.min(total - 0.5, Number.isNaN(toNumber(item.start)) ? 0 : toNumber(item.start)));
      const end = Math.max(start + 0.5, Math.min(total, Number.isNaN(toNumber(item.end)) ? total : toNumber(item.end)));
      return { kind: 'clip', video: item.opened.video, width: item.opened.width, height: item.opened.height, start, seconds: end - start };
    }
    return null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [added, count, mediaTick]);
  const trimBad = (i: number) => { const item = added[i]; if (!item || item.kind !== 'clip' || !item.opened) return false; const s = toNumber(item.start), e = toNumber(item.end); return Number.isNaN(s) || Number.isNaN(e) || s < 0 || e <= s || e > item.opened.duration + 0.01 || s >= item.opened.duration; };
  const anyTrimBad = list.some((_, i) => trimBad(i));
  const usedCount = list.filter((moment, i) => momentUsed(moment, !!mediaList[i])).length;
  const missing = missingSources(list, mediaList.map((m) => m !== null), options.quotes);
  const clipIndexes = list.flatMap((_, i) => (added[i]?.kind === 'clip' ? [i] : []));
  const effectiveSound = clipIndexes.includes(soundFrom) ? soundFrom : -1;

  const previewScale = Math.min(1, 540 / Math.max(full.width, full.height));
  const previewW = Math.round(full.width * previewScale), previewH = Math.round(full.height * previewScale);
  const words = ui.words;
  const renderer = useMemo(() => makeThenNowRenderer(list, mediaList, options, previewW, previewH, { source: '', sourcePrefix: words.sourcePrefix, empty: words.empty }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(list), mediaList, options, previewW, previewH, fontTick]);
  const duration = renderer.duration;
  const hasContent = usedCount > 0;

  // One preview paint at a time; a newer request replaces one that is waiting.
  const busy = useRef(false);
  const want = useRef<{ t: number; live: boolean } | null>(null);
  const request = (t: number, live: boolean) => {
    want.current = { t, live };
    if (busy.current) return;
    busy.current = true;
    const run = async () => {
      while (want.current) {
        const job = want.current; want.current = null;
        const element = canvas.current, ctx = element?.getContext('2d');
        if (element && ctx) { if (element.width !== previewW) element.width = previewW; if (element.height !== previewH) element.height = previewH; try { await renderer.paint(ctx, job.t, job.live); } catch { /* a clip that cannot seek: keep the last picture */ } }
      }
      busy.current = false;
    };
    void run();
  };
  useEffect(() => { if (!playing) request(time, false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [renderer, time, playing, previewW, previewH]);

  useEffect(() => {
    if (!playing) { renderer.stop(); return undefined; }
    const begin = performance.now() - (time >= duration - 0.05 ? 0 : time) * 1000; let raf = 0;
    const step = () => { const seconds = (performance.now() - begin) / 1000; if (seconds >= duration) { setPlaying(false); setTime(duration); return; } setTime(seconds); request(seconds, true); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); renderer.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, renderer, duration]);

  // Sound in the preview: the chosen clip is unmuted while playing, and the music starts where the slider is.
  useEffect(() => { added.forEach((item, i) => { if (item?.opened) item.opened.video.muted = !(playing && i === effectiveSound); }); }, [playing, effectiveSound, added]);
  const previewSound = useRef<{ context: AudioContext; source: AudioBufferSourceNode } | null>(null);
  const stopSound = () => { const current = previewSound.current; previewSound.current = null; if (!current) return; try { current.source.stop(); } catch { /* already stopped */ } void current.context.close().catch(() => undefined); };
  useEffect(() => {
    stopSound();
    if (!playing || !music) return undefined;
    try {
      const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return undefined;
      const context = new Context(); const source = context.createBufferSource(); const gain = context.createGain();
      source.buffer = music.buffer; source.loop = true; gain.gain.value = effectiveSound >= 0 ? 0.25 : 0.8; source.connect(gain).connect(context.destination);
      source.start(0, (time >= duration - 0.05 ? 0 : time) % music.buffer.duration); void context.resume().catch(() => undefined);
      previewSound.current = { context, source };
    } catch { /* no sound in this browser */ }
    return stopSound;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, music]);

  const reset = () => { output.clear(); setMessage(''); setTime(0); setPlaying(false); };
  const changeMoment = (i: number, patch: Partial<Moment>) => { reset(); setMoments((current) => current.map((moment, k) => (k === i ? { ...moment, ...patch } : moment))); };
  const changeOptions = (patch: Partial<ThenNowOptions>) => { reset(); setOptions((current) => ({ ...current, ...patch })); };
  const setAddedAt = (i: number, value: Added | null) => { addedRef.current[i]?.opened?.release(); setAdded((current) => current.map((item, k) => (k === i ? value : item))); setMediaTick((tick) => tick + 1); reset(); };

  const addFile = async (i: number, file: File) => {
    setMediaMessage((current) => ({ ...current, [i]: '' }));
    const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name);
    setReading(i);
    try {
      if (isVideo) {
        const opened = await openVideo(file);
        setAddedAt(i, { kind: 'clip', file, opened, start: '0', end: String(Math.round(opened.duration * 100) / 100) });
      } else {
        setAddedAt(i, { kind: 'photo', file, pic: await readPic(file), start: '0', end: '0' });
      }
    } catch { setMediaMessage((current) => ({ ...current, [i]: ui.readFailed })); }
    finally { setReading(-1); }
  };
  const changeTrim = (i: number, patch: Partial<Pick<Added, 'start' | 'end'>>) => { setAdded((current) => current.map((item, k) => (k === i && item ? { ...item, ...patch } : item))); setMediaTick((tick) => tick + 1); reset(); };

  const applyPreset = (id: PresetId) => { const p = examples.presets[id]; setPreset(id); setCount(p.count); changeOptions({ title: p.title, quotes: p.quotes, layout: p.layout as LayoutId, theme: p.theme as ThemeId }); };
  const tryExample = () => {
    const e = examples.example, pics = samplePictures();
    setCount(2); setPreset(''); changeOptions({ title: e.title, quotes: false, layout: 'split', theme: 'light' });
    setMoments((current) => current.map((moment, i) => (e.moments[i] ? { ...e.moments[i]! } : moment)));
    added.forEach((item) => item?.opened?.release());
    setAdded([{ kind: 'photo', file: null, pic: pics[0]!, start: '0', end: '0' }, { kind: 'photo', file: null, pic: pics[1]!, start: '0', end: '0' }, null, null]);
    setMediaTick((tick) => tick + 1); setSoundFrom(-1);
  };
  const pickMusic = (id: SampleId | 'none') => { setMusicMessage(''); output.clear(); setMusicKind(id); setMusic(id === 'none' ? null : makeSample(id, ui.sampleNames[id])); };
  const addMusic = async (file: File) => { setMusicMessage(''); try { setMusic(await readMusic(file)); setMusicKind('file'); output.clear(); } catch { setMusicMessage(ui.musicFailed); } };

  const useOffline = smooth.ok && (!(music || effectiveSound >= 0) || aac);
  const hasSound = !!music || effectiveSound >= 0;
  const support = useMemo(() => recordSupport(hasSound), [hasSound]);
  const canMake = usedCount >= 2 && missing.length === 0 && !anyTrimBad && (useOffline || support.ok);

  /** All the sound for the video, as stereo at 48 kHz, exactly as long as the video. Null when there is none. */
  const buildSound = async (made: typeof renderer): Promise<{ channels: Float32Array[]; clipMissing: boolean } | null> => {
    if (!hasSound) return null;
    const total = Math.ceil(made.duration * RATE);
    const channels = [new Float32Array(total), new Float32Array(total)];
    let clipMissing = false;
    if (effectiveSound >= 0) {
      const item = added[effectiveSound], media = mediaList[effectiveSound], slot = made.slotOf(effectiveSound);
      const voice = item?.file ? await readVideoSound(item.file) : null;
      if (voice && media?.kind === 'clip' && slot) {
        const length = Math.min(media.seconds, slot.end - slot.start);
        const part = await soundPart(voice, media.start, length);
        const offset = Math.round(slot.start * RATE);
        for (let c = 0; c < 2; c += 1) { const source = part[c]!; for (let k = 0; k < source.length && offset + k < total; k += 1) channels[c]![offset + k] = source[k]!; }
      } else clipMissing = true;
    }
    if (music) {
      const bed = await renderMusic(music, made.duration, effectiveSound >= 0 && !clipMissing ? 0.22 : 0.8);
      for (let c = 0; c < 2; c += 1) { const source = bed[c]!; for (let k = 0; k < total && k < source.length; k += 1) channels[c]![k] = Math.max(-1, Math.min(1, channels[c]![k]! + source[k]!)); }
    }
    return { channels, clipMissing };
  };

  const makeVideo = async () => {
    if (!canMake) return;
    setPlaying(false); setMessage(''); output.clear(); setProgress(0); setEta(''); setMaking(true);
    const target = document.createElement('canvas'); target.width = full.width; target.height = full.height;
    const ctx = target.getContext('2d')!;
    const control = new AbortController(); abort.current = control;
    let lock: { release: () => Promise<void> } | null = null;
    try { lock = await (navigator as unknown as { wakeLock?: { request: (type: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* not allowed: carry on */ }
    const started = performance.now();
    const onProgress = (fraction: number) => { setProgress(fraction); const spent = (performance.now() - started) / 1000; setEta(fraction > 0.03 ? timeText((spent / fraction) * (1 - fraction)) : ''); };
    const muted = added.map((item) => item?.opened?.video.muted);
    added.forEach((item) => { if (item?.opened) item.opened.video.muted = true; });
    try {
      const made = makeThenNowRenderer(list, mediaList, options, target.width, target.height, { source: '', sourcePrefix: words.sourcePrefix, empty: words.empty });
      let mixed: { channels: Float32Array[]; clipMissing: boolean } | null = null;
      try { mixed = await buildSound(made); } catch { mixed = null; if (effectiveSound >= 0) setMessage(ui.soundMissing); }
      if (mixed?.clipMissing) setMessage(ui.soundMissing);
      if (useOffline) {
        const audio = mixed ? await encodeAac(mixed.channels) : undefined;
        const done = await encodeOffline({ canvas: target, codec: smooth.codec, duration: made.duration, fps: 30, paint: (seconds) => made.paint(ctx, seconds, false), onProgress, signal: control.signal, audio });
        if (done) output.set(done.blob, generateFileName('then-and-now', 'mp4'), { key: 'mp4', detail: formatBytes(done.blob.size) });
        return;
      }
      let buffer: AudioBuffer | undefined;
      if (mixed) { buffer = new AudioBuffer({ length: mixed.channels[0]!.length, numberOfChannels: 2, sampleRate: RATE }); buffer.copyToChannel(mixed.channels[0]! as Float32Array<ArrayBuffer>, 0); buffer.copyToChannel(mixed.channels[1]! as Float32Array<ArrayBuffer>, 1); }
      const done = await recordCanvas({ canvas: target, duration: made.duration, fps: 30, paint: (seconds) => { void made.paint(ctx, seconds, true); }, onProgress, signal: control.signal, music: buffer ? { buffer, volume: 1, plain: true } : undefined });
      made.stop();
      if (done) output.set(done.blob, generateFileName('then-and-now', done.support.extension), { key: done.support.extension, detail: formatBytes(done.blob.size) });
    } catch { setMessage(ui.failed); }
    finally { added.forEach((item, i) => { if (item?.opened) item.opened.video.muted = muted[i] ?? true; }); void lock?.release().catch(() => undefined); setMaking(false); abort.current = null; setMediaTick((tick) => tick + 1); }
  };

  const startAgain = () => {
    abort.current?.abort(); added.forEach((item) => item?.opened?.release());
    setAdded([null, null, null, null]); setMoments(Array.from({ length: MAX_MOMENTS }, emptyMoment)); setOptions(DEFAULT_OPTIONS); setCount(2); setPreset('');
    setSoundFrom(-1); setMusic(null); setMusicKind('none'); setMediaMessage({}); setMusicMessage(''); setMediaTick((tick) => tick + 1); reset();
  };

  const sel = (on: boolean) => `inline-flex min-h-10 items-center rounded-lg border px-3 py-2 text-xs font-semibold transition ${on ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;
  const clipsDiffer = clipIndexes.length >= 2 && options.layout === 'split';
  const totalSeconds = duration;

  return (
    <MediaLayout
      panelFirst
      options={<>
        <MakerSection step={1} title={ui.start} summary={preset ? examples.presets[preset].label : ui.summaryOwn} openAlways openOnDesktop rememberAs="thennow-1">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.starters}</p>
              <ChoiceButtons label={ui.starters} value={preset} onChange={(value) => applyPreset(value as PresetId)} options={PRESET_IDS.map((id) => ({ value: id, label: examples.presets[id].label }))} />
              <p className="mt-1 text-xs text-slate-500">{ui.startersHint}</p></div>
            <button type="button" onClick={tryExample} disabled={making} className={buttonClass}>{ui.tryExample}</button>
          </div>
        </MakerSection>
        <MakerSection step={2} title={ui.momentsTitle} summary={`${usedCount}/${count}`} openAlways rememberAs="thennow-2">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.countLabel}</p>
              <ChoiceButtons label={ui.countLabel} value={String(count)} onChange={(value) => { reset(); setCount(Number(value)); }} options={names(ui.counts)} /></div>
            {list.map((moment, i) => {
              const item = added[i];
              return (
                <div key={i} className="space-y-2 rounded-xl border border-slate-200 p-2.5">
                  <p className="text-xs font-bold text-slate-900">{ui.momentN.replace('{n}', String(i + 1))}</p>
                  <label className="block text-xs font-semibold text-slate-700">{ui.dateLabel}
                    <input type="date" value={moment.date} onChange={(event) => changeMoment(i, { date: event.target.value })} className={inputClass} /></label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`${buttonClass} cursor-pointer ${making ? 'pointer-events-none opacity-60' : ''}`}><ImagePlus className="h-4 w-4" aria-hidden="true" />{item ? ui.replace : ui.choose}
                      <input type="file" accept="image/*,video/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; if (file) void addFile(i, file); }} /></label>
                    {item && <button type="button" onClick={() => setAddedAt(i, null)} className={buttonClass}>{ui.removeMedia}</button>}
                  </div>
                  {reading === i && <p className="text-xs text-slate-600">{ui.readingVideo}</p>}
                  {item && <p className="text-xs text-slate-700">{item.file?.name ?? ''}{item.kind === 'clip' && item.opened ? ` · ${ui.clipLength.replace('{time}', timeText(item.opened.duration))}` : ''}</p>}
                  {item?.kind === 'clip' && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-xs font-semibold text-slate-700">{ui.trimStart}
                        <input type="text" inputMode="decimal" value={item.start} onChange={(event) => changeTrim(i, { start: event.target.value })} className={inputClass} /></label>
                      <label className="block text-xs font-semibold text-slate-700">{ui.trimEnd}
                        <input type="text" inputMode="decimal" value={item.end} onChange={(event) => changeTrim(i, { end: event.target.value })} className={inputClass} /></label>
                      <p className="col-span-2 text-xs text-slate-500">{trimBad(i) ? ui.trimBad : ui.trimHint}</p>
                    </div>
                  )}
                  {mediaMessage[i] && <Note>{mediaMessage[i]}</Note>}
                  {!item && moment.caption.trim() !== '' && <p className="text-xs text-slate-500">{ui.noMedia}</p>}
                  <label className="block text-xs font-semibold text-slate-700">{ui.captionLabel}
                    <input type="text" value={moment.caption} maxLength={160} placeholder={ui.captionPlaceholder} onChange={(event) => changeMoment(i, { caption: event.target.value })} className={inputClass} /></label>
                  <label className="block text-xs font-semibold text-slate-700">{options.quotes ? ui.sourceLabelRequired : ui.sourceLabel}
                    <input type="text" value={moment.source} maxLength={120} placeholder={ui.sourcePlaceholder} onChange={(event) => changeMoment(i, { source: event.target.value })} className={inputClass} /></label>
                </div>
              );
            })}
            <p className="text-xs text-slate-500">{ui.notInOrder}</p>
          </div>
        </MakerSection>
        <MakerSection step={3} title={ui.look} summary={joinSummary(labelOf(ui.layouts, options.layout), labelOf(ui.themes, options.theme), labelOf(ui.shapes, shape))} openOnDesktop rememberAs="thennow-3">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">{ui.titleLabel}
              <input type="text" value={options.title} maxLength={50} placeholder={ui.titlePlaceholder} onChange={(event) => changeOptions({ title: event.target.value })} className={inputClass} /></label>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.layout}</p>
              <ChoiceButtons label={ui.layout} value={options.layout} onChange={(value) => changeOptions({ layout: value as LayoutId })} options={names(ui.layouts)} />
              <p className="mt-1 text-xs text-slate-500">{ui.layoutHint}</p></div>
            {clipsDiffer && <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.end}</p>
              <ChoiceButtons label={ui.end} value={options.end} onChange={(value) => changeOptions({ end: value as EndId })} options={names(ui.ends)} />
              <p className="mt-1 text-xs text-slate-500">{ui.endHint}</p></div>}
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.theme}</p>
              <ChoiceButtons label={ui.theme} value={options.theme} onChange={(value) => changeOptions({ theme: value as ThemeId })} options={names(ui.themes)} /></div>
            <Toggle label={ui.quotes} hint={ui.quotesHint} checked={options.quotes} onChange={(value) => changeOptions({ quotes: value })} />
            <Toggle label={ui.gaps} hint={ui.gapsHint} checked={options.gaps} onChange={(value) => changeOptions({ gaps: value })} />
            <Toggle label={ui.fill} hint={ui.fillHint} checked={options.fill} onChange={(value) => changeOptions({ fill: value })} />
            <label className="block text-xs font-semibold text-slate-700">{ui.photoSeconds}
              <input type="number" min={2} max={30} step={1} value={options.photoSeconds} onChange={(event) => { const value = Number(event.target.value); if (value >= 2 && value <= 30) changeOptions({ photoSeconds: value }); }} className={inputClass} /></label>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.shape}</p>
              <ChoiceButtons label={ui.shape} value={shape} onChange={(value) => { reset(); setShape(value as ShapeId); }} options={names(ui.shapes)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.quality}</p>
              <ChoiceButtons label={ui.quality} value={String(quality)} onChange={(value) => { reset(); setQuality(value === '720' ? 720 : 1080); }} options={names(ui.qualities)} /></div>
          </div>
        </MakerSection>
        <MakerSection step={4} title={ui.sound} summary={joinSummary(effectiveSound >= 0 ? ui.soundMoment.replace('{n}', String(effectiveSound + 1)) : '', music ? music.name : '')} openOnDesktop rememberAs="thennow-4">
          <div className="space-y-3">
            {clipIndexes.length > 0 && (
              <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.soundFrom}</p>
                <div role="group" aria-label={ui.soundFrom} className="flex flex-wrap gap-2">
                  <button type="button" aria-pressed={effectiveSound < 0} onClick={() => { reset(); setSoundFrom(-1); }} className={sel(effectiveSound < 0)}>{ui.soundNone}</button>
                  {clipIndexes.map((i) => <button key={i} type="button" aria-pressed={effectiveSound === i} onClick={() => { reset(); setSoundFrom(i); }} className={sel(effectiveSound === i)}>{ui.soundMoment.replace('{n}', String(i + 1))}</button>)}
                </div>
                <p className="mt-1 text-xs text-slate-500">{ui.soundHint}</p>
                {effectiveSound >= 0 && totalSeconds > 300 && <Note>{ui.soundLong}</Note>}
              </div>
            )}
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.music}</p>
              <p className="mb-2 text-xs text-slate-500">{ui.musicHint}</p>
              <div role="group" aria-label={ui.music} className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={musicKind === 'none'} onClick={() => pickMusic('none')} className={sel(musicKind === 'none')}>{ui.musicNone}</button>
                {SAMPLE_IDS.map((id) => <button key={id} type="button" aria-pressed={musicKind === id} onClick={() => pickMusic(id)} className={sel(musicKind === id)}>{ui.sampleNames[id]}</button>)}
                <label className={`${sel(musicKind === 'file')} cursor-pointer`}>{ui.musicOwn}
                  <input type="file" accept="audio/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; if (file) void addMusic(file); }} /></label>
              </div>
              {musicKind === 'file' && music && <p className="mt-1 text-xs text-slate-800">{ui.musicOwnName.replace('{name}', music.name)}</p>}
              {musicMessage && <Note>{musicMessage}</Note>}</div>
          </div>
        </MakerSection>
        <ToolNotes folded items={[ui.notSaved]} />
      </>}
      panel={(
        <MediaPanel>
          {!hasContent && <p className="mt-2 text-xs text-slate-600">{ui.previewEmpty}</p>}
          <div className={hasContent ? 'mt-3 space-y-2' : 'hidden'}>
            <div className="flex justify-center rounded-xl bg-slate-900 p-2"><canvas ref={canvas} role="img" aria-label={ui.canvasLabel} className="h-auto max-h-[46vh] w-auto max-w-full rounded" style={{ aspectRatio: `${previewW} / ${previewH}` }} /></div>
            <PreviewScrubber playing={playing} onToggle={() => { if (playing) setPlaying(false); else { if (time >= duration - 0.05) setTime(0); setPlaying(true); } }} max={duration} value={time} onSeek={(seconds) => { setPlaying(false); setTime(seconds); }} playLabel={ui.play} pauseLabel={ui.pause} label={ui.scrub} />
          </div>
          {hasContent && duration > 120 && <Note>{ui.longWarning.replace('{time}', timeText(duration))}</Note>}
          {usedCount < 2 && hasContent && <Note>{ui.needMedia}</Note>}
          {missing.length > 0 && <Note>{ui.needSource.replace('{list}', missing.map((i) => ui.momentN.replace('{n}', String(i + 1))).join(', '))}</Note>}
          {anyTrimBad && <Note>{ui.badTrim}</Note>}
          {!useOffline && !support.ok && <Note>{ui.noRecord}</Note>}
          {making && <><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round(progress * 100)}%` }} /></div><p className="text-xs text-slate-700">{ui.making.replace('{done}', String(Math.round(progress * 100)))}{eta ? ` · ${ui.left.replace('{time}', eta)}` : ''}</p></>}
          {making
            ? <button type="button" onClick={() => abort.current?.abort()} className={`${buttonClass} w-full`}>{ui.cancel}</button>
            : <MainActionButton onClick={() => void makeVideo()} disabled={!canMake}><Video className="h-5 w-5" aria-hidden="true" />{ui.make}</MainActionButton>}
          {message && <Note>{message}</Note>}
          {output.result && (
            <div className="space-y-2 rounded-xl border border-green-200 bg-green-50 p-3">
              <details className="rounded-lg border border-slate-200 bg-white p-2"><summary className="cursor-pointer text-xs font-semibold text-slate-700">{ui.watch}</summary><video src={output.result.url} controls playsInline className="mx-auto mt-2 max-h-[50vh] w-auto max-w-full rounded" /></details>
              <p className="text-xs text-slate-700">{output.result.key === 'mp4' ? ui.mp4Note : ui.webmNote}</p>
              <SaveResult href={output.result.url} name={output.result.name} label={ui.ready} saveLabel={ui.saveVideo} detail={output.result.detail} />
            </div>
          )}
          <div className="flex flex-wrap gap-2"><ConfirmButton label={ui.startAgain} confirmLabel={ui.startAgainConfirm} onConfirm={startAgain} disabled={making} /></div>
        </MediaPanel>
      )}
    />
  );
};

export default ThenNowMaker;
