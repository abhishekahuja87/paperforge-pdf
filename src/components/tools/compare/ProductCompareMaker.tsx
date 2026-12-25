import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2, Video } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import ui from '../../../locales/packs/compare.ui.en.json';
import examples from '../../../locales/packs/compare.examples.en.json';
import '../shops/posterFonts.css';
import { emptyRow, MAX_PRODUCTS, MAX_ROWS, rowUsed, type BestRule, type CompareModel, type CompareOptions, type CompareRow, type PaceId, type ThemeId } from '../../../lib/compare/model';
import { makeCompareRenderer, samplePhones, PRODUCT_COLOURS, type Pic } from '../../../lib/compare/scene';
import { makeSample, SAMPLE_IDS, type SampleId } from '../../../lib/compare/samples';
import { cleanPic } from '../../../lib/compare/clean';
import { canEncodeAac, encodeAac, readMusic, renderMusic, type Music as MusicTrack } from '../../../lib/globe/audio';
import { canEncodeOffline, encodeOffline } from '../../../lib/globe/encode';
import { recordCanvas, recordSupport, videoSize } from '../../../lib/globe/record';
import { MakerSection } from '../../common/MakerSection';
import { MediaLayout, MediaPanel, PreviewScrubber } from '../media/MediaLayout';
import { ToolNotes } from '../../common/ToolNotes';
import { buttonClass, inputClass } from '../../common/styles';
import { joinSummary, labelOf } from '../../../lib/ui/summary';

const STORAGE_KEY = 'mdu_product_compare_v1';
type ShapeId = 'reel' | 'square' | 'portrait' | 'wide';
interface Saved { count: number; names: string[]; colours: string[]; rows: CompareRow[]; options: CompareOptions; shape: ShapeId; quality: 720 | 1080 }
type PresetId = keyof typeof examples.presets;
const SWATCHES = ['#2563eb', '#ea580c', '#16a34a', '#9333ea', '#dc2626', '#0f766e', '#db2777', '#1e293b'];
const PRESET_IDS = Object.keys(examples.presets) as PresetId[];
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const presetRows = (id: PresetId, keep: CompareRow[] = []): CompareRow[] => examples.presets[id].rows.map(([label, best]) => {
  const same = keep.find((row) => label !== '' && row.label.trim().toLowerCase() === label.toLowerCase());
  return { ...emptyRow(), label: label!, best: best as BestRule, values: same ? same.values : ['', '', '', ''], note: same ? same.note : '' };
});
const DEFAULTS: Saved = {
  count: 2, names: ['', '', '', ''], colours: [...PRODUCT_COLOURS], rows: presetRows('phones'),
  options: { title: '', theme: 'light', pace: 'normal', highlight: true, summary: true, score: false },
  shape: 'reel', quality: 1080,
};

const BESTS = new Set(['none', 'higher', 'lower', '0', '1', '2', '3']);
function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null;
    if (raw && typeof raw.count === 'number' && Array.isArray(raw.rows) && Array.isArray(raw.names)) {
      const rows = raw.rows.slice(0, MAX_ROWS).map((row): CompareRow => ({
        label: String(row?.label ?? ''), note: String(row?.note ?? ''), best: BESTS.has(String(row?.best)) ? (row!.best as BestRule) : 'none',
        values: Array.from({ length: MAX_PRODUCTS }, (_, i) => String(row?.values?.[i] ?? '')),
      }));
      return {
        ...DEFAULTS, ...raw, count: Math.max(2, Math.min(MAX_PRODUCTS, raw.count)), rows: rows.length ? rows : DEFAULTS.rows,
        names: Array.from({ length: MAX_PRODUCTS }, (_, i) => String(raw.names![i] ?? '')),
        colours: Array.from({ length: MAX_PRODUCTS }, (_, i) => (typeof raw.colours?.[i] === 'string' && /^#[0-9a-f]{6}$/i.test(raw.colours[i]!) ? raw.colours[i]! : PRODUCT_COLOURS[i]!)), options: { ...DEFAULTS.options, ...raw.options },
      };
    }
  } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

async function readPic(file: File): Promise<Pic> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  return { source: canvas, width: canvas.width, height: canvas.height };
}

/** Put two to four products side by side and save a short video that shows one comparison at a time, with notes, the better value marked, and a score. Made on your device. */
export const ProductCompareMaker: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const { count, shape, quality, options, rows } = saved;
  const [pics, setPics] = useState<(Pic | null)[]>([null, null, null, null]);
  const [cleaned, setCleaned] = useState<boolean[]>([false, false, false, false]);
  const [cleanPics, setCleanPics] = useState<(Pic | null)[]>([null, null, null, null]);
  const [picTick, setPicTick] = useState(0);
  const [music, setMusic] = useState<MusicTrack | null>(null);
  const [photoMessage, setPhotoMessage] = useState('');
  const [musicKind, setMusicKind] = useState<'none' | 'file' | SampleId>('none');
  const [preset, setPreset] = useState<PresetId | ''>('');
  const [musicMessage, setMusicMessage] = useState('');
  const [fontTick, setFontTick] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [making, setMaking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [smooth, setSmooth] = useState<{ ok: boolean; codec: string }>({ ok: false, codec: '' });
  const [aac, setAac] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const abort = useRef<AbortController | null>(null);
  const output = useResultFile();
  const full = videoSize(shape, quality);
  const support = useMemo(() => recordSupport(!!music), [music]);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ } }, [saved]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { let live = true; void canEncodeOffline(full.width, full.height, 30).then((found) => { if (live) setSmooth(found); }); return () => { live = false; }; }, [full.width, full.height]);
  useEffect(() => { let live = true; void canEncodeAac().then((ok) => { if (live) setAac(ok); }); return () => { live = false; }; }, []);
  useEffect(() => { let live = true; void document.fonts.load('700 30px Poppins', 'AaBb').catch(() => undefined).then(() => { if (live) setFontTick((tick) => tick + 1); }); return () => { live = false; }; }, []);

  const shown = useMemo(() => pics.map((pic, i) => (cleaned[i] && cleanPics[i] ? cleanPics[i]! : pic)), [pics, cleaned, cleanPics]);
  const model: CompareModel = useMemo(() => ({ names: saved.names.slice(0, count), colours: saved.colours.slice(0, count), rows, options }), [saved.names, saved.colours, count, rows, options]);
  const previewScale = Math.min(1, 540 / Math.max(full.width, full.height));
  const previewW = Math.round(full.width * previewScale), previewH = Math.round(full.height * previewScale);
  const words = ui.words;
  const modelKey = JSON.stringify(model);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const renderer = useMemo(() => (shown.slice(0, count).some(Boolean) || rows.some((row) => rowUsed(row, count)) ? makeCompareRenderer(model, shown.slice(0, count), previewW, previewH, words) : null), [modelKey, shown, count, previewW, previewH, fontTick]);
  const duration = renderer?.duration ?? 0;
  const usedRows = rows.filter((row) => rowUsed(row, count)).length;
  const allPics = shown.slice(0, count).every(Boolean);

  useEffect(() => {
    const element = canvas.current, ctx = element?.getContext('2d'); if (!element || !ctx) return;
    element.width = previewW; element.height = previewH;
    if (renderer) renderer.paint(ctx, Math.min(time, duration)); else { ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, 0, previewW, previewH); }
  }, [renderer, time, duration, previewW, previewH]);

  useEffect(() => {
    if (!playing || !renderer) return undefined;
    const begin = performance.now() - (time >= duration - 0.05 ? 0 : time) * 1000; let raf = 0;
    const step = () => { const seconds = (performance.now() - begin) / 1000; if (seconds >= duration) { setPlaying(false); setTime(duration); return; } setTime(seconds); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, renderer, duration]);

  // Sound in the preview: starts where the slider is and stops on pause, seek or when the music changes.
  const previewSound = useRef<{ context: AudioContext; source: AudioBufferSourceNode } | null>(null);
  const stopSound = () => { const current = previewSound.current; previewSound.current = null; if (!current) return; try { current.source.stop(); } catch { /* already stopped */ } void current.context.close().catch(() => undefined); };
  useEffect(() => {
    stopSound();
    if (!playing || !music) return undefined;
    try {
      const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return undefined;
      const context = new Context(); const source = context.createBufferSource(); const gain = context.createGain();
      source.buffer = music.buffer; source.loop = true; gain.gain.value = 0.8; source.connect(gain).connect(context.destination);
      const from = time >= duration - 0.05 ? 0 : time;
      source.start(0, from % music.buffer.duration); void context.resume().catch(() => undefined);
      previewSound.current = { context, source };
    } catch { /* no sound in this browser */ }
    return stopSound;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, music]);
  useEffect(() => { if (!playing) stopSound(); }, [playing]);

  const change = (patch: Partial<Saved>) => { output.clear(); setMessage(''); setSaved((current) => ({ ...current, ...patch })); };
  const changeOptions = (patch: Partial<CompareOptions>) => change({ options: { ...options, ...patch } });
  const changeName = (i: number, value: string) => change({ names: saved.names.map((name, k) => (k === i ? value : name)) });
  const changeRow = (index: number, patch: Partial<CompareRow>) => change({ rows: rows.map((row, k) => (k === index ? { ...row, ...patch } : row)) });
  const changeValue = (index: number, col: number, value: string) => changeRow(index, { values: rows[index]!.values.map((v, k) => (k === col ? value : v)) });
  const moveRow = (index: number, by: number) => { const to = index + by; if (to < 0 || to >= rows.length) return; const next = rows.slice(); [next[index], next[to]] = [next[to]!, next[index]!]; change({ rows: next }); };
  const removeRow = (index: number) => change({ rows: rows.filter((_, k) => k !== index) });
  const addRow = () => { if (rows.length < MAX_ROWS) change({ rows: [...rows, emptyRow()] }); };
  const touchPics = () => { output.clear(); setTime(0); setPlaying(false); setPicTick((tick) => tick + 1); };

  const addPhoto = async (i: number, file: File) => {
    setPhotoMessage('');
    try {
      const pic = await readPic(file);
      setPics((current) => current.map((p, k) => (k === i ? pic : p)));
      setCleanPics((current) => current.map((p, k) => (k === i ? null : p)));
      setCleaned((current) => current.map((v, k) => (k === i ? false : v)));
      touchPics();
    } catch { setPhotoMessage(ui.readFailed); }
  };
  const toggleClean = (i: number, on: boolean) => {
    setPhotoMessage('');
    if (!on) { setCleaned((current) => current.map((v, k) => (k === i ? false : v))); touchPics(); return; }
    const pic = pics[i]; if (!pic) return;
    setTimeout(() => {
      const result = cleanPic(pic);
      if (!result) { setPhotoMessage(ui.cleanFailed); return; }
      setCleanPics((current) => current.map((p, k) => (k === i ? result : p)));
      setCleaned((current) => current.map((v, k) => (k === i ? true : v)));
      touchPics();
    }, 0);
  };
  const addMusic = async (file: File) => { setMusicMessage(''); try { setMusic(await readMusic(file)); setMusicKind('file'); output.clear(); } catch { setMusicMessage(ui.musicFailed); } };
  const applyPreset = (id: PresetId) => { setPreset(id); setTime(0); setPlaying(false); change({ rows: presetRows(id, rows) }); };
  const pickMusic = (id: SampleId | 'none') => { setMusicMessage(''); output.clear(); setMusicKind(id); setMusic(id === 'none' ? null : makeSample(id, ui.sampleNames[id])); };
  const changeColour = (i: number, value: string) => change({ colours: saved.colours.map((colour, k) => (k === i ? value : colour)) });
  const tryExample = () => {
    const e = examples.example;
    change({
      count: 2, names: [...e.names, '', ''], options: { ...options, title: e.title },
      rows: e.rows.map(([label, a, b, note, best]) => ({ label: label!, values: [a!, b!, '', ''], note: note!, best: best as BestRule })),
    });
    const phones = samplePhones();
    setPics([phones[0]!, phones[1]!, null, null]); setCleanPics([null, null, null, null]); setCleaned([false, false, false, false]); touchPics();
  };

  const useOffline = smooth.ok && (!music || aac);
  const canMake = allPics && usedRows > 0 && (useOffline || support.ok);
  const makeVideo = async () => {
    if (!allPics || usedRows === 0) return;
    setPlaying(false); setMessage(''); output.clear(); setProgress(0); setMaking(true);
    const target = document.createElement('canvas'); target.width = full.width; target.height = full.height;
    const control = new AbortController(); abort.current = control;
    let lock: { release: () => Promise<void> } | null = null;
    try { lock = await (navigator as unknown as { wakeLock?: { request: (type: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* not allowed: carry on */ }
    try {
      const made = makeCompareRenderer(model, shown.slice(0, count), target.width, target.height, words); const ctx = target.getContext('2d')!; const paint = (seconds: number) => made.paint(ctx, seconds);
      if (useOffline) {
        const sound = music ? await encodeAac(await renderMusic(music, made.duration, 0.8)) : undefined;
        const done = await encodeOffline({ canvas: target, codec: smooth.codec, duration: made.duration, fps: 30, paint, onProgress: setProgress, signal: control.signal, audio: sound });
        if (done) output.set(done.blob, generateFileName('product-comparison', 'mp4'), { key: 'mp4', detail: formatBytes(done.blob.size) });
        return;
      }
      const done = await recordCanvas({ canvas: target, duration: made.duration, fps: 30, paint, onProgress: setProgress, signal: control.signal, music: music ? { buffer: music.buffer, volume: 0.8 } : undefined });
      if (done) output.set(done.blob, generateFileName('product-comparison', done.support.extension), { key: done.support.extension, detail: formatBytes(done.blob.size) });
    } catch { setMessage(ui.failed); }
    finally { void lock?.release().catch(() => undefined); setMaking(false); abort.current = null; }
  };

  const startAgain = () => {
    abort.current?.abort(); setPics([null, null, null, null]); setCleanPics([null, null, null, null]); setCleaned([false, false, false, false]); setMusic(null); setMusicKind('none');
    setTime(0); setPlaying(false); setMessage(''); setPhotoMessage(''); setMusicMessage(''); output.clear(); setSaved(DEFAULTS); setPreset(''); setPicTick((tick) => tick + 1);
  };
  const productName = (i: number) => saved.names[i]?.trim() || ui.namePlaceholder.replace('{n}', String(i + 1));
  const sel = `${inputClass} bg-white`;
  const musicButton = (on: boolean) => `inline-flex min-h-10 items-center rounded-lg border px-3 py-2 text-xs font-semibold transition ${on ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;
  void picTick;

  return (
    <MediaLayout
      panelFirst
      options={<>
        <MakerSection step={1} title={ui.start} summary={preset ? examples.presets[preset].label : ui.summaryOwn} openAlways openOnDesktop rememberAs="compare-1">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.starters}</p>
              <ChoiceButtons label={ui.starters} value={preset} onChange={(value) => applyPreset(value as PresetId)} options={PRESET_IDS.map((id) => ({ value: id, label: examples.presets[id].label }))} />
              <p className="mt-1 text-xs text-slate-500">{ui.startersHint}</p>
              {preset && <p role="status" className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-900">{preset === 'blank' ? ui.startersEmpty : ui.startersDone.replace('{n}', String(rows.length))}</p>}</div>
            <button type="button" onClick={tryExample} disabled={making} className={buttonClass}>{ui.tryExample}</button>
          </div>
        </MakerSection>
        <MakerSection step={2} title={ui.products} summary={`${count} · ${shown.slice(0, count).filter(Boolean).length}/${count}`} openOnDesktop rememberAs="compare-2">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.countLabel}</p>
              <ChoiceButtons label={ui.countLabel} value={String(count)} onChange={(value) => change({ count: Number(value) })} options={names(ui.counts)} /></div>
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: count }, (_, i) => (
                <div key={i} className="space-y-1.5 rounded-xl border border-slate-200 p-2">
                  <label className="block text-xs font-semibold text-slate-700">{ui.nameLabel.replace('{n}', String(i + 1))}
                    <input type="text" value={saved.names[i] ?? ''} maxLength={40} placeholder={ui.namePlaceholder.replace('{n}', String(i + 1))} onChange={(event) => changeName(i, event.target.value)} className={inputClass} /></label>
                  <label className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-2 text-center text-xs font-bold text-slate-700 hover:bg-slate-100 ${making ? 'pointer-events-none opacity-60' : ''}`}>
                    {shown[i] ? <ThumbView pic={shown[i]!} /> : <ImagePlus className="h-6 w-6" aria-hidden="true" />}
                    <span>{shown[i] ? ui.replace : ui.choose}</span>
                    <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; if (file) void addPhoto(i, file); }} />
                  </label>
                  <div role="group" aria-label={ui.colourLabel.replace('{name}', productName(i))} className="flex flex-wrap gap-1.5">
                    {SWATCHES.map((colour) => (
                      <button key={colour} type="button" onClick={() => changeColour(i, colour)} aria-pressed={saved.colours[i] === colour} aria-label={`${ui.colourN.replace('{n}', String(i + 1))} ${colour}`} className={`h-7 w-7 rounded-full border-2 ${saved.colours[i] === colour ? 'border-slate-900 ring-2 ring-orange-300' : 'border-white ring-1 ring-slate-300'}`} style={{ backgroundColor: colour }} />
                    ))}
                  </div>
                  {pics[i] && <Toggle label={ui.clean} checked={cleaned[i]!} onChange={(value) => toggleClean(i, value)} />}
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">{ui.cleanHint}</p>
            {photoMessage && <Note>{photoMessage}</Note>}
          </div>
        </MakerSection>
        <MakerSection step={3} title={ui.rows} summary={`${usedRows}`} openAlways rememberAs="compare-3">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">{ui.rowsHint}</p>
            {rows.map((row, r) => (
              <div key={r} className="space-y-2 rounded-xl border border-slate-200 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{ui.rowN.replace('{n}', String(r + 1))}</p>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => moveRow(r, -1)} disabled={r === 0} aria-label={ui.moveUp} title={ui.moveUp} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" onClick={() => moveRow(r, 1)} disabled={r === rows.length - 1} aria-label={ui.moveDown} title={ui.moveDown} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" onClick={() => removeRow(r)} aria-label={ui.removeRow} title={ui.removeRow} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-red-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </div>
                </div>
                <label className="block text-xs font-semibold text-slate-700">{ui.rowLabel}
                  <input type="text" value={row.label} maxLength={40} placeholder={ui.rowPlaceholder} onChange={(event) => changeRow(r, { label: event.target.value })} className={inputClass} /></label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Array.from({ length: count }, (_, i) => (
                    <label key={i} className="block text-xs font-semibold text-slate-700">{ui.valueFor.replace('{name}', productName(i))}
                      <input type="text" value={row.values[i] ?? ''} maxLength={60} placeholder={ui.valuePlaceholder} onChange={(event) => changeValue(r, i, event.target.value)} className={inputClass} /></label>
                  ))}
                </div>
                <label className="block text-xs font-semibold text-slate-700">{ui.noteLabel}
                  <input type="text" value={row.note} maxLength={140} placeholder={ui.notePlaceholder} onChange={(event) => changeRow(r, { note: event.target.value })} className={inputClass} /></label>
                <label className="block text-xs font-semibold text-slate-700">{ui.bestLabel}
                  <select value={row.best} onChange={(event) => changeRow(r, { best: event.target.value as BestRule })} className={sel}>
                    <option value="none">{ui.bestNone}</option>
                    <option value="higher">{ui.bestHigher}</option>
                    <option value="lower">{ui.bestLower}</option>
                    {Array.from({ length: count }, (_, i) => <option key={i} value={String(i)}>{ui.bestIs.replace('{name}', productName(i))}</option>)}
                  </select></label>
              </div>
            ))}
            <button type="button" onClick={addRow} disabled={rows.length >= MAX_ROWS} className={buttonClass}><Plus className="h-4 w-4" aria-hidden="true" />{ui.addRow}</button>
            {rows.length >= MAX_ROWS && <Note>{ui.maxRows.replace('{max}', String(MAX_ROWS))}</Note>}
            {usedRows > 8 && <Note>{ui.manyRows}</Note>}
          </div>
        </MakerSection>
        <MakerSection step={4} title={ui.look} summary={joinSummary(labelOf(ui.themes, options.theme), labelOf(ui.paces, options.pace), labelOf(ui.shapes, shape))} openOnDesktop rememberAs="compare-4">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">{ui.titleLabel}
              <input type="text" value={options.title} maxLength={50} placeholder={ui.titlePlaceholder} onChange={(event) => changeOptions({ title: event.target.value })} className={inputClass} /></label>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.theme}</p>
              <ChoiceButtons label={ui.theme} value={options.theme} onChange={(value) => changeOptions({ theme: value as ThemeId })} options={names(ui.themes)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.pace}</p>
              <ChoiceButtons label={ui.pace} value={options.pace} onChange={(value) => changeOptions({ pace: value as PaceId })} options={names(ui.paces)} /></div>
            <Toggle label={ui.highlight} hint={ui.highlightHint} checked={options.highlight} onChange={(value) => changeOptions({ highlight: value })} />
            <Toggle label={ui.summary} checked={options.summary} onChange={(value) => changeOptions({ summary: value })} />
            <Toggle label={ui.score} hint={ui.scoreHint} checked={options.score} onChange={(value) => changeOptions({ score: value })} />
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.shape}</p>
              <ChoiceButtons label={ui.shape} value={shape} onChange={(value) => change({ shape: value as ShapeId })} options={names(ui.shapes)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.quality}</p>
              <ChoiceButtons label={ui.quality} value={String(quality)} onChange={(value) => change({ quality: value === '720' ? 720 : 1080 })} options={names(ui.qualities)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.music}</p>
              <p className="mb-2 text-xs text-slate-500">{ui.musicHint}</p>
              <div role="group" aria-label={ui.music} className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={musicKind === 'none'} onClick={() => pickMusic('none')} className={musicButton(musicKind === 'none')}>{ui.musicNone}</button>
                {SAMPLE_IDS.map((id) => <button key={id} type="button" aria-pressed={musicKind === id} onClick={() => pickMusic(id)} className={musicButton(musicKind === id)}>{ui.sampleNames[id]}</button>)}
                <label className={`${musicButton(musicKind === 'file')} cursor-pointer`}>{ui.musicOwn}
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
          {!renderer && <p className="mt-2 text-xs text-slate-600">{ui.previewEmpty}</p>}
          <div className={renderer ? 'mt-3 space-y-2' : 'hidden'}>
            <div className="flex justify-center rounded-xl bg-slate-900 p-2"><canvas ref={canvas} role="img" aria-label={ui.photoCanvas} className="h-auto max-h-[46vh] w-auto max-w-full rounded" style={{ aspectRatio: `${previewW} / ${previewH}` }} /></div>
            <PreviewScrubber playing={playing} onToggle={() => { if (playing) setPlaying(false); else { if (time >= duration - 0.05) setTime(0); setPlaying(true); } }} max={duration} value={time} onSeek={(seconds) => { setPlaying(false); setTime(seconds); }} playLabel={ui.play} pauseLabel={ui.pause} label={ui.scrub} />
          </div>
          {!allPics && renderer && <Note>{ui.needPhotos}</Note>}
          {allPics && !canMake && usedRows > 0 && <Note>{ui.noRecord}</Note>}
          {making && <><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round(progress * 100)}%` }} /></div><p className="text-xs text-slate-700">{ui.making.replace('{done}', String(Math.round(progress * 100)))}</p></>}
          {making
            ? <button type="button" onClick={() => abort.current?.abort()} className={`${buttonClass} w-full`}>{ui.cancel}</button>
            : <MainActionButton onClick={() => void makeVideo()} disabled={!canMake}><Video className="h-5 w-5" aria-hidden="true" />{ui.make}</MainActionButton>}
          {message && <Note>{message}</Note>}
          {output.result && (
            <div className="space-y-2 rounded-xl border border-green-200 bg-green-50 p-3">
              <details className="rounded-lg border border-slate-200 bg-white p-2"><summary className="cursor-pointer text-xs font-semibold text-slate-700">Watch the saved video</summary><video src={output.result.url} controls playsInline className="mx-auto mt-2 max-h-[50vh] w-auto max-w-full rounded" /></details>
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

/** A small picture of a photo the person added. */
const ThumbView: React.FC<{ pic: Pic }> = ({ pic }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = ref.current, ctx = element?.getContext('2d'); if (!element || !ctx) return;
    const scale = 160 / Math.max(pic.width, pic.height); element.width = Math.max(1, Math.round(pic.width * scale)); element.height = Math.max(1, Math.round(pic.height * scale));
    ctx.clearRect(0, 0, element.width, element.height); ctx.drawImage(pic.source, 0, 0, element.width, element.height);
  }, [pic]);
  return <canvas ref={ref} className="max-h-24 w-auto max-w-full rounded" aria-hidden="true" />;
};

export default ProductCompareMaker;
