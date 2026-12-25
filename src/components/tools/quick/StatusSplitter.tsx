import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Scissors, Video } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { MakerSection } from '../../common/MakerSection';
import { MediaLayout, MediaPanel } from '../media/MediaLayout';
import { ToolNotes } from '../../common/ToolNotes';
import { inputClass } from '../../common/styles';
import { formatBytes } from '../../../lib/browserTools';
import { saveBlob } from '../../../lib/images/canvas';
import { fitSize, openVideo, planBitrate, readVideoSound, type OpenedVideo } from '../../../lib/videoedit/source';
import { canWriteSmooth, renderVideo } from '../../../lib/videoedit/render';
import type { Voice } from '../../../lib/sequence/voice';
import { canEncodeAac } from '../../../lib/globe/audio';
import { canEncodeOffline } from '../../../lib/globe/encode';
import { recordSupport } from '../../../lib/globe/record';
import { MAX_CLIPS, MAX_VIDEO_SECONDS, STATUS_DEFAULTS, clipName, planClips } from '../../../lib/quick/splitPlan';

const MAX_FILE_MB = 2000;
const LENGTHS = [{ value: '15', label: '15 s' }, { value: '20', label: '20 s' }, { value: '30', label: '30 s' }, { value: '45', label: '45 s' }, { value: '60', label: '60 s' }];
const SIZES = [{ value: '480', label: 'Small (480p)' }, { value: '720', label: 'Medium (720p)' }, { value: '1080', label: 'Large (1080p)' }];
const mb = (bytes: number) => `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;
const num = (text: string, fallback: number, min: number, max: number) => { const v = Number(text); return Number.isFinite(v) && v > 0 ? Math.min(max, Math.max(min, v)) : fallback; };

/** Ready-made settings. Apps change their limits, so each one can still be edited below. */
const STARTERS = [
  { id: 'whatsapp', label: 'WhatsApp status', hint: '30 second parts, each under 15 MB. Cut into equal parts.', clip: 30, limit: 15, short: 720, equal: true },
  { id: 'story', label: 'Instagram story', hint: '15 second parts, each under 25 MB, a little smaller on screen.', clip: 15, limit: 25, short: 720, equal: true },
  { id: 'chat', label: 'Send in a chat', hint: 'One-minute parts, each under 15 MB, to send in a family group.', clip: 60, limit: 15, short: 480, equal: true },
  { id: 'sharp', label: 'Sharper, shorter parts', hint: '20 second parts at the large picture size, each under 30 MB.', clip: 20, limit: 30, short: 1080, equal: true },
] as const;

interface Made { name: string; url: string; size: number; seconds: number; blob: Blob }

/** Cut a long video into short parts that fit a chat status, each made smaller to fit a size limit. Made on your device. */
const StatusSplitter: React.FC = () => {
  const [clipText, setClipText] = useState(String(STATUS_DEFAULTS.clipSeconds));
  const [limitText, setLimitText] = useState(String(STATUS_DEFAULTS.limitMb));
  const [short, setShort] = useState<number>(STATUS_DEFAULTS.short);
  const [equal, setEqual] = useState(true);
  const [keepSound, setKeepSound] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [opened, setOpened] = useState<OpenedVideo | null>(null);
  const [voice, setVoice] = useState<Voice | null>(null);
  const [soundBusy, setSoundBusy] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [doing, setDoing] = useState({ part: 0, of: 0, fraction: 0 });
  const [made, setMade] = useState<Made[]>([]);
  const [message, setMessage] = useState('');
  const [encoder, setEncoder] = useState<{ ok: boolean; codec: string }>({ ok: false, codec: '' });
  const [aac, setAac] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const live = useRef<OpenedVideo | null>(null);
  const madeRef = useRef<Made[]>([]);
  const supportWithSound = useMemo(() => recordSupport(true), []);
  const support = useMemo(() => recordSupport(false), []);

  const clipSeconds = num(clipText, STATUS_DEFAULTS.clipSeconds, 3, 600);
  const limitMb = num(limitText, STATUS_DEFAULTS.limitMb, 1, 500);
  const total = Math.min(opened?.duration ?? 0, MAX_VIDEO_SECONDS);
  const clips = useMemo(() => planClips(total, clipSeconds, equal), [total, clipSeconds, equal]);
  const size = useMemo(() => (opened ? fitSize(opened.width, opened.height, short) : { width: 0, height: 0 }), [opened, short]);
  const useSound = keepSound && !!voice;
  const longest = clips.reduce((top, clip) => Math.max(top, clip.duration), 0);
  const plan = useMemo(() => (opened && clips.length ? planBitrate(size.width, size.height, 30, longest, 'medium', limitMb, useSound) : null), [opened, clips.length, size, longest, limitMb, useSound]);

  useEffect(() => () => { abort.current?.abort(); live.current?.release(); madeRef.current.forEach((item) => URL.revokeObjectURL(item.url)); }, []);
  useEffect(() => { let on = true; void canEncodeAac().then((ok) => { if (on) setAac(ok); }); return () => { on = false; }; }, []);
  useEffect(() => {
    if (!opened) return undefined;
    let on = true;
    void canEncodeOffline(size.width, size.height, 30).then((found) => { if (on) setEncoder(found); });
    return () => { on = false; };
  }, [opened, size.width, size.height]);

  const clearMade = () => { madeRef.current.forEach((item) => URL.revokeObjectURL(item.url)); madeRef.current = []; setMade([]); setMessage(''); };

  const addFile = async (picked: File) => {
    setNote(''); clearMade();
    if (picked.size > MAX_FILE_MB * 1048576) { setNote(`That video is larger than ${MAX_FILE_MB} MB. Try a shorter one.`); return; }
    try {
      const next = await openVideo(picked);
      live.current?.release(); live.current = next;
      setFile(picked); setOpened(next); setVoice(null); setSoundBusy(true);
      void readVideoSound(picked).then((found) => { if (live.current !== next) return; setVoice(found); setSoundBusy(false); if (!found) setNote('This video has no sound that the browser can read, so the parts will be silent.'); });
    } catch { setNote('This video could not be opened. Try an MP4 or MOV from your phone.'); }
  };

  const smoothOk = !!opened && canWriteSmooth({ encoder, aac, sound: useSound ? voice : null });
  const canMake = !!opened && clips.length > 0 && !!plan && (smoothOk || (useSound ? supportWithSound.ok : support.ok));
  const base = (file?.name ?? 'video').replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';

  const make = async () => {
    if (!opened || !plan) return;
    clearMade(); setBusy(true);
    const control = new AbortController(); abort.current = control;
    let lock: { release: () => Promise<void> } | null = null;
    try { lock = await (navigator as unknown as { wakeLock?: { request: (type: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* not allowed: carry on */ }
    try {
      const list: Made[] = [];
      for (const clip of clips) {
        if (control.signal.aborted) break;
        setDoing({ part: clip.index + 1, of: clips.length, fraction: 0 });
        const done = await renderVideo({ opened, start: clip.start, duration: clip.duration, width: size.width, height: size.height, fps: 30, bitrate: plan.bitrate, sound: useSound ? voice : null, encoder, aac, onProgress: (fraction) => setDoing({ part: clip.index + 1, of: clips.length, fraction }), signal: control.signal });
        if (!done) break;
        list.push({ name: clipName(base, clip.index, clips.length, done.extension), url: URL.createObjectURL(done.blob), size: done.blob.size, seconds: clip.duration, blob: done.blob });
        madeRef.current = [...list]; setMade([...list]);
      }
    } catch { setMessage('Something went wrong while making the parts. Try a smaller picture size or a shorter video.'); }
    finally { void lock?.release().catch(() => undefined); setBusy(false); abort.current = null; }
  };

  const saveZip = async () => {
    const zip = new (await import('jszip')).default();
    made.forEach((item) => zip.file(item.name, item.blob, { compression: 'STORE' }));
    saveBlob(await zip.generateAsync({ type: 'blob' }), `${base}-parts.zip`);
  };

  const startAgain = () => { abort.current?.abort(); live.current?.release(); live.current = null; setFile(null); setOpened(null); setVoice(null); setNote(''); clearMade(); };
  const tooLong = !!opened && opened.duration > MAX_VIDEO_SECONDS;
  const startId = STARTERS.find((item) => String(item.clip) === clipText && String(item.limit) === limitText && item.short === short && item.equal === equal)?.id ?? '';
  const pickStarter = (id: string) => { const found = STARTERS.find((item) => item.id === id); if (!found) return; setClipText(String(found.clip)); setLimitText(String(found.limit)); setShort(found.short); setEqual(found.equal); };
  const tooMany = !!opened && opened.duration / clipSeconds > MAX_CLIPS;

  return (
    <MediaLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={STARTERS.find((item) => item.id === startId)?.label ?? 'Your own numbers'} openAlways openOnDesktop rememberAs="statussplit-start">
          <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Pick where it is going</p>
            <ChoiceButtons label="Where it is going" value={startId} onChange={pickStarter} options={STARTERS.map((item) => ({ value: item.id, label: item.label }))} />
            <p className="text-[11px] text-slate-500">{STARTERS.find((item) => item.id === startId)?.hint ?? 'You changed the numbers. Pick one again to go back to a ready-made set.'} (These are the usual limits today. Apps change them from time to time, so check the app and change the numbers below if they differ.)</p></div>
        </MakerSection>
        <MakerSection step={2} title="Add your video" summary={file ? file.name : 'Not added yet'} openAlways openOnDesktop rememberAs="statussplit-1">
          <div className="space-y-3">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800">
              <Video className="h-4 w-4" aria-hidden="true" />{opened ? 'Change video' : 'Add a video'}
              <input type="file" accept="video/*" className="sr-only" onChange={(event) => { const picked = event.target.files?.[0] ?? null; event.target.value = ''; if (picked) void addFile(picked); }} />
            </label>
            {note && <Note>{note}</Note>}
            {opened && file && <p className="text-xs text-slate-800">{file.name} · {formatBytes(file.size)} · {opened.width}×{opened.height} · {opened.duration.toFixed(1)} seconds</p>}
            {tooLong && <Note>Only the first {MAX_VIDEO_SECONDS / 60} minutes are used.</Note>}
          </div>
        </MakerSection>
        <MakerSection step={3} title="How long is each part" summary={`${clips.length || '–'} parts of about ${longest ? longest.toFixed(0) : clipSeconds} s`} openOnDesktop rememberAs="statussplit-2">
          <div className="space-y-3">
            <ChoiceButtons label="Seconds per part" value={String(clipSeconds)} onChange={(value) => setClipText(value)} options={LENGTHS} />
            <label className="block text-xs font-semibold text-slate-700">Or type your own number of seconds
              <input type="number" inputMode="numeric" min={3} max={600} step={1} value={clipText} onChange={(event) => setClipText(event.target.value)} className={inputClass} />
            </label>
            <p className="text-[11px] text-slate-500">(Starting value: {STATUS_DEFAULTS.clipSeconds} seconds, which is the usual length of a WhatsApp status clip. Apps change their limits from time to time, so check the app and change this number if it is different.)</p>
            <Toggle label="Make the parts equal" checked={equal} onChange={setEqual} hint="A 70 second video becomes three parts of 23 seconds instead of 30, 30 and 10." />
            {tooMany && <Note>That would make more than {MAX_CLIPS} parts. Choose longer parts.</Note>}
          </div>
        </MakerSection>
        <MakerSection step={4} title="How big is each part" summary={`up to ${limitMb} MB · ${SIZES.find((item) => item.value === String(short))?.label ?? ''}`} openOnDesktop rememberAs="statussplit-3">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">Largest size for each part (MB)
              <input type="number" inputMode="decimal" min={1} max={500} step={1} value={limitText} onChange={(event) => setLimitText(event.target.value)} className={inputClass} />
            </label>
            <p className="text-[11px] text-slate-500">(Starting value: {STATUS_DEFAULTS.limitMb} MB, a little under the 16 MB that WhatsApp allows for a video you send. This can change too, so type the number you need.)</p>
            <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Picture size</p>
              <ChoiceButtons label="Picture size" value={String(short)} onChange={(value) => setShort(Number(value))} options={SIZES} /></div>
            <Toggle label="Keep the sound" checked={keepSound} onChange={setKeepSound} />
            {opened && plan && <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-800">{clips.length} parts, each about {longest.toFixed(0)} seconds and under {mb(plan.bytes)}. Picture {size.width}×{size.height}.</p>}
            {plan?.tooSmall && <Note>Even at the lowest quality a part this long will not fit that size. Choose shorter parts or a higher limit.</Note>}
          </div>
        </MakerSection>
        <ToolNotes folded items={['Your video is cut on your device. It is not uploaded, and nothing is saved in the browser.']} />
      </>}
      panel={(
        <MediaPanel title="Your video">
          {opened ? <video src={opened.url} controls playsInline preload="metadata" className="mx-auto max-h-[40vh] w-full rounded-lg bg-black" aria-label="Your video" /> : <div className="flex aspect-video items-center justify-center rounded-lg bg-slate-100 px-4 text-center text-xs text-slate-500">Add a video to see it here.</div>}
          {opened && !canMake && clips.length > 0 && <Note>This browser cannot make videos. Try Chrome or Edge.</Note>}
          {opened && canMake && !smoothOk && <Note>This browser makes each part at normal speed, so it takes as long as the video. Keep this page open.</Note>}
          {busy && <><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round(((doing.part - 1 + doing.fraction) / Math.max(1, doing.of)) * 100)}%` }} /></div><p className="text-xs text-slate-700">Making part {doing.part} of {doing.of}. Keep this page open.</p></>}
          {busy
            ? <button type="button" onClick={() => abort.current?.abort()} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">Cancel</button>
            : <MainActionButton onClick={() => void make()} disabled={!canMake || soundBusy}><Scissors className="h-5 w-5" aria-hidden="true" />{clips.length ? `Make ${clips.length} part${clips.length === 1 ? '' : 's'}` : 'Make the parts'}</MainActionButton>}
          {message && <Note>{message}</Note>}
          {made.length > 0 && (
            <div className="space-y-2 rounded-xl border border-green-200 bg-green-50 p-3">
              <p className="text-xs font-semibold text-slate-800">{made.length} of {clips.length} parts ready{busy ? ' so far' : ''}.</p>
              <ul className="space-y-2">
                {made.map((item) => <li key={item.name}><SaveResult href={item.url} name={item.name} label={`${item.seconds.toFixed(0)} seconds`} saveLabel="Save" detail={formatBytes(item.size)} /></li>)}
              </ul>
              {made.length > 1 && !busy && <button type="button" onClick={() => void saveZip()} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50"><Download className="h-4 w-4" aria-hidden="true" />Save all as one ZIP</button>}
            </div>
          )}
          <div className="flex flex-wrap gap-2"><ConfirmButton label="Start again" confirmLabel="Remove the video and the parts?" onConfirm={startAgain} disabled={busy} /></div>
        </MediaPanel>
      )}
    />
  );
};

export default StatusSplitter;
