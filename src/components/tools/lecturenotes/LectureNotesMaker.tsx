import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ArrowLeft, ArrowRight, FileText, Trash2, Video } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { buttonClass, inputClass } from '../../common/styles';
import { MediaLayout, MediaPanel } from '../media/MediaLayout';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import { openVideo, seekVideo, type OpenedVideo } from '../../../lib/videoedit/source';
import ui from '../../../locales/packs/lecture.ui.en.json';
import type { NotesMode, Sensitivity } from '../../../lib/lecturenotes/pick';
import { cropArea, FULL_CROP, grabFrame, MAX_FRAMES, releaseFrames, scanVideo, type Crop, type Frame } from '../../../lib/lecturenotes/scan';
import { clock, makeNotesPdf, perPage, type NotesLayout } from '../../../lib/lecturenotes/pdf';

const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const CROPS: Record<keyof typeof ui.crops, Crop> = {
  full: FULL_CROP, right20: { ...FULL_CROP, right: 0.2 }, right30: { ...FULL_CROP, right: 0.3 }, left20: { ...FULL_CROP, left: 0.2 }, bottom15: { ...FULL_CROP, bottom: 0.15 },
};
const timeText = (seconds: number) => { const total = Math.max(0, Math.round(seconds)); const m = Math.floor(total / 60), s = total % 60; return m ? `${m} min ${s} s` : `${s} s`; };

/** Turn a lecture video into a PDF of its slides or board, with notes space. Made on your device; nothing is uploaded or saved. */
export const LectureNotesMaker: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [opened, setOpened] = useState<OpenedVideo | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<NotesMode>('slides');
  const [sensitivity, setSensitivity] = useState<Sensitivity>('normal');
  const [every, setEvery] = useState('2');
  const [crop, setCrop] = useState<Crop>(FULL_CROP);
  const [layout, setLayout] = useState<NotesLayout>('two');
  const [times, setTimes] = useState(true);
  const [title, setTitle] = useState('');
  const [frames, setFrames] = useState<Frame[]>([]);
  const [at, setAt] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ share: 0, found: 0 });
  const [message, setMessage] = useState('');
  const [making, setMaking] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const abort = useRef<AbortController | null>(null);
  const framesRef = useRef(frames); framesRef.current = frames;
  const openedRef = useRef(opened); openedRef.current = opened;
  const output = useResultFile();

  useEffect(() => () => { abort.current?.abort(); releaseFrames(framesRef.current); openedRef.current?.release(); }, []);

  // Draw the picture at the chosen moment, with the part that is hidden dimmed.
  useEffect(() => {
    if (!opened || !canvas.current) return;
    let live = true;
    void seekVideo(opened.video, at).then(() => {
      const target = canvas.current; if (!live || !target) return;
      const scale = Math.min(1, 640 / opened.width);
      target.width = Math.round(opened.width * scale); target.height = Math.round(opened.height * scale);
      const ctx = target.getContext('2d')!; ctx.drawImage(opened.video, 0, 0, target.width, target.height);
      const area = cropArea(target.width, target.height, crop);
      ctx.fillStyle = 'rgba(15,23,42,0.62)';
      ctx.fillRect(0, 0, target.width, area.y); ctx.fillRect(0, area.y + area.h, target.width, target.height - area.y - area.h);
      ctx.fillRect(0, area.y, area.x, area.h); ctx.fillRect(area.x + area.w, area.y, target.width - area.x - area.w, area.h);
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2; ctx.strokeRect(area.x, area.y, area.w, area.h);
    });
    return () => { live = false; };
  }, [opened, at, crop]);

  const clearResult = () => { output.clear(); setMessage(''); };
  const setFramesList = (next: Frame[]) => { setFrames(next); clearResult(); };

  const addFile = async (picked: File) => {
    abort.current?.abort(); releaseFrames(frames); opened?.release();
    setFrames([]); setOpened(null); setFile(picked); setAt(0); setError(''); clearResult(); setReading(true);
    try { setOpened(await openVideo(picked)); } catch { setFile(null); setError(ui.unreadable); }
    setReading(false);
  };

  const changeCrop = (patch: Partial<Crop>) => setCrop((now) => ({ ...now, ...patch }));

  const look = async () => {
    if (!opened) return;
    const keep = new AbortController(); abort.current = keep;
    releaseFrames(frames); setFrames([]); clearResult(); setScanning(true); setProgress({ share: 0, found: 0 });
    try {
      const result = await scanVideo(opened, { mode, sensitivity, every: Number(every), crop, signal: keep.signal, onProgress: (share, found) => setProgress({ share, found }) });
      setFrames(result.frames);
      setMessage(result.cancelled ? ui.stopped : result.capped ? ui.capped.replace('{n}', String(MAX_FRAMES)) : result.frames.length === 0 ? ui.none : '');
    } catch { setMessage(ui.error); }
    setScanning(false);
  };

  const grab = async () => {
    if (!opened || frames.length >= MAX_FRAMES) return;
    const frame = await grabFrame(opened, at, crop);
    const index = frames.findIndex((item) => item.seconds > at);
    const next = frames.slice(); next.splice(index < 0 ? next.length : index, 0, frame); setFramesList(next);
  };
  const remove = (id: number) => { const gone = frames.find((f) => f.id === id); if (gone) URL.revokeObjectURL(gone.url); setFramesList(frames.filter((f) => f.id !== id)); };
  const move = (index: number, by: number) => { const next = frames.slice(); const [item] = next.splice(index, 1); next.splice(index + by, 0, item!); setFramesList(next); };

  const makePdf = async () => {
    setMaking(true); setMessage('');
    try {
      const bytes = await makeNotesPdf(frames, { layout, times, title: title.trim() });
      output.set(new Blob([bytes as BlobPart], { type: 'application/pdf' }), generateFileName('lecture-notes', 'pdf'), { key: 'pdf', detail: `${ui.pages.replace('{n}', String(Math.ceil(frames.length / perPage(layout))))} · ${formatBytes(bytes.length)}` });
    } catch { setMessage(ui.error); }
    setMaking(false);
  };

  const startAgain = () => {
    abort.current?.abort(); releaseFrames(frames); opened?.release();
    setFrames([]); setOpened(null); setFile(null); setCrop(FULL_CROP); setAt(0); setTitle(''); setError(''); clearResult();
  };

  const cropKey = useMemo(() => (Object.keys(CROPS) as (keyof typeof CROPS)[]).find((key) => (Object.keys(FULL_CROP) as (keyof Crop)[]).every((side) => CROPS[key][side] === crop[side])) ?? '', [crop]);
  const long = opened && opened.duration > 1800;

  const starters = STARTERS.lecture;
  const activeStarter = starters.find((s) => s.mode === mode && s.sensitivity === sensitivity && s.every === every && s.crop === cropKey && s.layout === layout)?.id ?? '';
  const pickStarter = (id: string) => {
    const s = starters.find((item) => item.id === id);
    if (!s) return;
    setMode(s.mode as NotesMode); setSensitivity(s.sensitivity as Sensitivity); setEvery(s.every); setCrop(CROPS[s.crop as keyof typeof CROPS]); setLayout(s.layout as NotesLayout); clearResult();
  };
  return (
    <MediaLayout
      panelFirst
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="lecture-start">
          <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={2} title={ui.videoStep} summary={file?.name ?? ''} openAlways openOnDesktop rememberAs="lecture-1">
          <div className="space-y-2">
            <label className={`${buttonClass} cursor-pointer ${scanning ? 'pointer-events-none opacity-60' : ''}`}><Video className="h-4 w-4" aria-hidden="true" />{file ? ui.change : ui.choose}
              <input type="file" accept="video/*" className="sr-only" onChange={(event) => { const picked = event.target.files?.[0] ?? null; event.target.value = ''; if (picked) void addFile(picked); }} /></label>
            {reading && <p className="text-xs text-slate-600">{ui.reading}</p>}
            {opened && file && <p className="text-xs text-slate-700">{file.name} · {ui.facts.replace('{time}', timeText(opened.duration)).replace('{size}', formatBytes(file.size))}</p>}
            {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
          </div>
        </MakerSection>
        <MakerSection step={3} title={ui.lookStep} summary={ui.modes[mode]} openOnDesktop rememberAs="lecture-2">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.modeLabel}</p>
              <ChoiceButtons label={ui.modeLabel} value={mode} onChange={(value) => setMode(value as NotesMode)} options={names(ui.modes)} />
              <p className="mt-1 text-xs text-slate-500">{mode === 'slides' ? ui.modeSlides : ui.modeBoard}</p></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.sensitivityLabel}</p>
              <ChoiceButtons label={ui.sensitivityLabel} value={sensitivity} onChange={(value) => setSensitivity(value as Sensitivity)} options={names(ui.sensitivities)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.everyLabel}</p>
              <ChoiceButtons label={ui.everyLabel} value={every} onChange={setEvery} options={names(ui.everys)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.cropLabel}</p>
              <ChoiceButtons label={ui.cropLabel} value={cropKey} onChange={(value) => setCrop(CROPS[value as keyof typeof CROPS])} options={names(ui.crops)} />
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(['left', 'right', 'top', 'bottom'] as const).map((side) => (
                  <label key={side} className="block text-xs font-semibold text-slate-700">{ui.cropSide[side]}: {Math.round(crop[side] * 100)}%
                    <input type="range" min={0} max={60} value={Math.round(crop[side] * 100)} onChange={(event) => changeCrop({ [side]: Number(event.target.value) / 100 })} className="w-full accent-orange-700" /></label>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-500">{ui.cropHint}</p></div>
          </div>
        </MakerSection>
        <MakerSection step={4} title={ui.pdfStep} summary={ui.layouts[layout]} openOnDesktop rememberAs="lecture-3">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.layoutLabel}</p>
              <ChoiceButtons label={ui.layoutLabel} value={layout} onChange={(value) => { setLayout(value as NotesLayout); clearResult(); }} options={names(ui.layouts)} /></div>
            <Toggle label={ui.times} checked={times} onChange={(value) => { setTimes(value); clearResult(); }} />
            <label className="block text-xs font-semibold text-slate-700">{ui.titleLabel}
              <input type="text" value={title} maxLength={90} placeholder={ui.titlePlaceholder} onChange={(event) => { setTitle(event.target.value); clearResult(); }} className={inputClass} /></label>
          </div>
        </MakerSection>
        <ToolNotes folded items={[ui.notSaved, ui.limits]} />
      </>}
      panel={(
        <MediaPanel title={ui.previewTitle}>
          {!opened && <p className="mt-2 text-xs text-slate-600">{ui.previewEmpty}</p>}
          {opened && (
            <div className="mt-3 space-y-2">
              <div className="flex justify-center rounded-xl bg-slate-900 p-2"><canvas ref={canvas} role="img" aria-label={ui.canvasLabel} className="h-auto max-h-[40vh] w-auto max-w-full rounded" /></div>
              <label className="block text-xs font-semibold text-slate-700">{ui.timeLabel}: {clock(at)}
                <input type="range" min={0} max={Math.max(1, Math.floor(opened.duration))} step={1} value={Math.min(at, opened.duration)} onChange={(event) => setAt(Number(event.target.value))} className="w-full accent-orange-700" aria-label={ui.timeLabel} /></label>
              <button type="button" onClick={() => void grab()} disabled={scanning || frames.length >= MAX_FRAMES} className={`${buttonClass} w-full`}>{ui.grab}</button>
              {long && !scanning && <Note>{ui.longWarning.replace('{time}', timeText(opened.duration))}</Note>}
              {scanning
                ? <>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round(progress.share * 100)}%` }} /></div>
                  <p role="status" className="text-xs text-slate-700">{ui.scanning.replace('{percent}', String(Math.round(progress.share * 100))).replace('{found}', String(progress.found))}</p>
                  <button type="button" onClick={() => abort.current?.abort()} className={`${buttonClass} w-full`}>{ui.cancel}</button>
                </>
                : <MainActionButton onClick={() => void look()}><Video className="h-5 w-5" aria-hidden="true" />{ui.scan}</MainActionButton>}
            </div>
          )}
          {message && <Note>{message}</Note>}
          {frames.length > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-bold text-slate-900">{ui.pictures.replace('{n}', String(frames.length))}</p>
              <p className="text-xs text-slate-500">{ui.picturesHint}</p>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {frames.map((frame, index) => (
                  <li key={frame.id} className="rounded-lg border border-slate-200 p-1.5">
                    <img src={frame.url} alt={ui.pictureAt.replace('{time}', clock(frame.seconds))} loading="lazy" className="w-full rounded" />
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-700">{clock(frame.seconds)}</span>
                      <span className="flex gap-1">
                        <button type="button" onClick={() => move(index, -1)} disabled={index === 0 || scanning} aria-label={ui.left} title={ui.left} className="rounded border border-slate-200 p-1.5 disabled:opacity-30"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /></button>
                        <button type="button" onClick={() => move(index, 1)} disabled={index === frames.length - 1 || scanning} aria-label={ui.right} title={ui.right} className="rounded border border-slate-200 p-1.5 disabled:opacity-30"><ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></button>
                        <button type="button" onClick={() => remove(frame.id)} disabled={scanning} aria-label={ui.delete} title={ui.delete} className="rounded border border-slate-200 p-1.5 text-rose-700 disabled:opacity-30"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <MainActionButton onClick={() => void makePdf()} disabled={making || scanning}><FileText className="h-5 w-5" aria-hidden="true" />{making ? ui.making : ui.makePdf}</MainActionButton>
            </div>
          )}
          {output.result && (
            <div className="mt-3 rounded-xl border border-green-200 bg-green-50 p-3">
              <SaveResult href={output.result.url} name={output.result.name} label={ui.ready} saveLabel={ui.savePdf} detail={output.result.detail} />
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2"><ConfirmButton label={ui.startAgain} confirmLabel={ui.startAgainConfirm} onConfirm={startAgain} disabled={scanning || making} /></div>
        </MediaPanel>
      )}
    />
  );
};

export default LectureNotesMaker;
