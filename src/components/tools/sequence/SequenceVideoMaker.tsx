import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Mic, Video } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { formatBytes } from '../../../lib/browserTools';
import ui from '../../../locales/packs/sequence.ui.en.json';
import examples from '../../../locales/packs/sequence.examples.en.json';
import '../shops/posterFonts.css';
import { parseDiagram, type Item } from '../../../lib/sequence/parse';
import { buildTimeline, countSteps, isStep, makeRenderer, THEMES, type FontId, type Renderer, type SeqOptions, type SpeedId, type ThemeId } from '../../../lib/sequence/scene';
import { canRecordVoice, paddedVoice, playVoice, readVoiceFile, renderVoice, seekFace, startFaceRecording, startVoiceRecording, type FaceClip, type FaceRecorder, type Voice, type VoiceRecorder } from '../../../lib/sequence/voice';
import { drawBubble, type BubbleOptions } from '../../../lib/screenrec/session';
import { canEncodeAac, encodeAac } from '../../../lib/globe/audio';
import { canEncodeOffline, encodeOffline } from '../../../lib/globe/encode';
import { recordCanvas, recordSupport, videoSize } from '../../../lib/globe/record';
import { MakerSection } from '../../common/MakerSection';
import { MediaLayout, MediaPanel, PreviewScrubber } from '../media/MediaLayout';
import { ToolNotes } from '../../common/ToolNotes';
import { fitBox } from '../../../lib/previewBox';
import { joinSummary, labelOf } from '../../../lib/ui/summary';

const STORAGE_KEY = 'mdu_sequence_video_v1';
type Shape = 'reel' | 'wide' | 'square' | 'portrait';
interface Saved { code: string; options: SeqOptions; shape: Shape; quality: 720 | 1080 | 2160; face: BubbleOptions }
type ExampleId = keyof typeof examples;

const DEFAULTS: Saved = { code: examples.order.code, options: { arrows: true, numbers: false, theme: 'light', font: 'clean', speed: 'normal' }, shape: 'reel', quality: 1080, face: { show: false, corner: 'br', size: 'medium', shape: 'circle', mirror: true } };
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const MAX_CODE = 6000;

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null;
    if (raw && typeof raw.code === 'string') return { ...DEFAULTS, ...raw, options: { ...DEFAULTS.options, ...raw.options }, face: { ...DEFAULTS.face, ...raw.face } } as Saved;
  } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

/** A short description of a step, shown while recording so you know what to say next. */
function describe(item: Item): string {
  if (item.kind === 'message') return `${item.from ?? ''} → ${item.to ?? ''}${item.text ? `: ${item.text}` : ''}`.replace(/\n/g, ' ');
  if (item.kind === 'note' || item.kind === 'state' || item.kind === 'divider' || item.kind === 'delay') return item.text.replace(/\n/g, ' ');
  if (item.kind === 'destroy') return item.who;
  return '';
}

/** Type a sequence diagram as text and save a video where it draws itself step by step, with an optional voice-over. Drawn and recorded on your device. */
export const SequenceVideoMaker: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const { code, options, shape, quality, face } = saved;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fontTick, setFontTick] = useState(0);
  // Starts on the finished picture, so every change shows at once. Play starts from the beginning.
  const [time, setTime] = useState(1e9);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [started, setStarted] = useState(0);
  const [wasSmooth, setWasSmooth] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<{ url: string; name: string; size: number; extension: string; sound: boolean } | null>(null);
  const [picture, setPicture] = useState<{ url: string; name: string } | null>(null);
  const [smooth, setSmooth] = useState<{ ok: boolean; codec: string }>({ ok: false, codec: '' });
  const [fourK, setFourK] = useState(false);
  const [aac, setAac] = useState(false);
  const [voice, setVoice] = useState<Voice | null>(null);
  const [stepTimes, setStepTimes] = useState<number[] | null>(null);
  const [fit, setFit] = useState(true);
  const [voiceMessage, setVoiceMessage] = useState('');
  const [tapping, setTapping] = useState(false);
  const [taps, setTaps] = useState(0);
  const tapTimes = useRef<number[]>([]);
  const recorder = useRef<VoiceRecorder | null>(null);
  // The camera: live while recording the voice, then the recorded clip. Never saved, never uploaded.
  const liveFace = useRef<FaceRecorder | null>(null);
  const [faceClip, setFaceClip] = useState<FaceClip | null>(null);
  const [faceTick, setFaceTick] = useState(0);
  const heard = useRef<{ stop: () => void } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const support = useMemo(() => recordSupport(false), []);
  const supportWithSound = useMemo(() => recordSupport(true), []);
  const full = videoSize(shape, quality);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ } }, [saved]);
  useEffect(() => () => { abort.current?.abort(); recorder.current?.cancel(); liveFace.current?.cancel(); heard.current?.stop(); }, []);
  useEffect(() => () => { if (faceClip) { faceClip.video.pause(); URL.revokeObjectURL(faceClip.url); } }, [faceClip]);
  useEffect(() => { if (!faceClip) return undefined; const video = faceClip.video; const again = () => setFaceTick((tick) => tick + 1); video.addEventListener('seeked', again); return () => video.removeEventListener('seeked', again); }, [faceClip]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);
  useEffect(() => { let live = true; void canEncodeOffline(full.width, full.height, 30).then((found) => { if (live) setSmooth(found); }); return () => { live = false; }; }, [full.width, full.height]);
  useEffect(() => { let live = true; const big = videoSize(shape, 2160); void canEncodeOffline(big.width, big.height, 30).then((found) => { if (live) setFourK(found.ok); }); return () => { live = false; }; }, [shape]);
  useEffect(() => { let live = true; void canEncodeAac().then((ok) => { if (live) setAac(ok); }); return () => { live = false; }; }, []);
  // The fonts load the first time they are used; draw again once they are here.
  useEffect(() => { let live = true; void Promise.all(['500 30px Poppins', '500 30px Fredoka'].map((font) => document.fonts.load(font, 'AaBb'))).catch(() => undefined).then(() => { if (live) setFontTick((tick) => tick + 1); }); return () => { live = false; }; }, []);

  const diagram = useMemo(() => parseDiagram(code), [code]);
  const stepCount = countSteps(diagram);
  const validTimes = voice && stepTimes && stepTimes.length === stepCount ? stepTimes : null;
  const timeline = useMemo(() => buildTimeline(diagram, options.speed, { stepTimes: validTimes, minDuration: voice ? voice.seconds + 0.6 : 0, fitTo: voice && fit && !validTimes ? voice.seconds : undefined }), [diagram, options.speed, validTimes, voice, fit]);
  const duration = timeline.duration;

  const reset = () => { setResult(null); setPicture(null); };
  const update = (patch: Partial<SeqOptions>) => { reset(); setSaved((current) => ({ ...current, options: { ...current.options, ...patch } })); };
  const setCode = (next: string) => { reset(); setSaved((current) => ({ ...current, code: next.slice(0, MAX_CODE) })); };

  const previewScale = Math.min(1, 640 / Math.max(full.width, full.height));
  const previewW = Math.round(full.width * previewScale), previewH = Math.round(full.height * previewScale);
  const ready = diagram.participants.length > 0 && diagram.items.length > 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const preview: Renderer | null = useMemo(() => (ready ? makeRenderer(diagram, options, previewW, previewH, timeline) : null), [diagram, options, previewW, previewH, timeline, ready, fontTick]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    if (preview) preview.paint(ctx, Math.min(time, duration)); else { ctx.fillStyle = THEMES[options.theme].bg; ctx.fillRect(0, 0, previewW, previewH); }
    // The bubble: the live camera while recording the voice, then the recorded clip.
    if (tapping && liveFace.current) drawBubble(ctx, liveFace.current.video, previewW, previewH, face);
    else if (faceClip && time <= faceClip.seconds) drawBubble(ctx, faceClip.video, previewW, previewH, face);
  }, [preview, time, duration, options.theme, previewW, previewH, tapping, faceClip, faceTick, face]);

  // Keep the recorded camera clip in step with the preview: playing runs it, and a pause or a drag of the slider shows the frame for that moment.
  useEffect(() => {
    if (!faceClip) return;
    const video = faceClip.video;
    if (playing) { void seekFace(video, Math.min(time, faceClip.seconds)).then(() => video.play().catch(() => undefined)); return () => video.pause(); }
    video.pause(); void seekFace(video, Math.min(time, faceClip.seconds));
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faceClip, playing, playing ? 0 : time]);

  // Play the preview, with the voice if there is one.
  useEffect(() => {
    if (!playing) return undefined;
    const begin = performance.now() - time * 1000;
    heard.current?.stop(); heard.current = voice ? playVoice(voice, time) : null;
    let raf = 0;
    const step = () => {
      const seconds = (performance.now() - begin) / 1000;
      if (seconds >= duration) { setPlaying(false); setTime(duration); return; }
      setTime(seconds);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); heard.current?.stop(); heard.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, duration]);

  // While recording a voice, the picture shows the step that was last tapped.
  useEffect(() => {
    if (!tapping) return undefined;
    let raf = 0;
    const step = () => {
      const first = timeline.steps[0]; const k = taps - 1;
      if (first) {
        if (k < 0) setTime(Math.max(0, first.start - 0.01));
        else { const current = timeline.steps[k]; if (current) setTime(current.start + Math.min((recorder.current?.elapsed() ?? 0) - (tapTimes.current[k] ?? 0), current.end - current.start - 0.001)); }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [tapping, taps, timeline]);

  const togglePlay = () => { if (playing) setPlaying(false); else { if (time >= duration - 0.05) setTime(0); setPlaying(true); } };

  const startTapping = async () => {
    setVoiceMessage(''); setPlaying(false); reset();
    if (!canRecordVoice()) { setVoiceMessage(ui.voiceUnsupported); return; }
    try { recorder.current = await startVoiceRecording(); } catch { setVoiceMessage(ui.voiceBlocked); return; }
    setFaceClip(null);
    if (face.show) {
      try { liveFace.current = await startFaceRecording(); } catch { liveFace.current = null; setVoiceMessage(ui.faceBlocked); }
    }
    setVoice(null); setStepTimes(null); tapTimes.current = []; setTaps(0); setTime(0); setTapping(true);
  };
  const nextStep = () => { if (!recorder.current) return; tapTimes.current.push(recorder.current.elapsed()); setTaps(tapTimes.current.length); };
  const finishTapping = async () => {
    const active = recorder.current; if (!active) return;
    setTapping(false);
    try {
      const recorded = await active.stop(); recorder.current = null;
      const camera = liveFace.current; liveFace.current = null;
      if (camera) { const clip = await camera.stop(); if (clip) setFaceClip(clip); else setVoiceMessage(ui.faceFailed); }
      // Steps that were never tapped follow the last tap, a moment apart.
      const times = [...tapTimes.current]; while (times.length < stepCount) times.push((times[times.length - 1] ?? 0.6) + 1.5);
      setVoice(recorded); setStepTimes(times); setTime(0);
    } catch { recorder.current = null; setVoiceMessage(ui.voiceReadFailed); }
  };
  const cancelTapping = () => { recorder.current?.cancel(); recorder.current = null; liveFace.current?.cancel(); liveFace.current = null; setTapping(false); setTime(0); };
  const addVoiceFile = async (file: File) => {
    setVoiceMessage(''); setFaceClip(null); reset();
    try { const read = await readVoiceFile(file); setVoice(read); setStepTimes(null); setTime(0); } catch { setVoiceMessage(ui.voiceReadFailed); }
  };
  const removeVoice = () => { setVoice(null); setStepTimes(null); setFaceClip(null); setPlaying(false); reset(); };

  const needsSmooth = quality === 2160;
  const useSmooth = smooth.ok && (!voice || aac);
  const canMake = !!preview && !tapping && (needsSmooth ? smooth.ok && (!voice || aac) : useSmooth || (voice ? supportWithSound.ok : support.ok));
  const fileBase = (diagram.title || 'sequence-diagram').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'sequence-diagram';

  const renderAt = (target: HTMLCanvasElement) => {
    const renderer = makeRenderer(diagram, options, target.width, target.height, timeline);
    const ctx = target.getContext('2d')!;
    return { renderer, paint: (seconds: number) => renderer.paint(ctx, seconds) };
  };

  const makeVideo = async () => {
    setPlaying(false); setMessage(''); setResult(null); setProgress(0); setStarted(performance.now()); setWasSmooth(useSmooth); setRecording(true);
    const target = document.createElement('canvas'); target.width = full.width; target.height = full.height;
    const control = new AbortController(); abort.current = control;
    let lock: { release: () => Promise<void> } | null = null;
    try { lock = await (navigator as unknown as { wakeLock?: { request: (type: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* not allowed: carry on */ }
    try {
      const { renderer, paint: drawn } = renderAt(target);
      // With a camera clip, its frame for this moment goes in the bubble. Offline, each frame waits for the clip to reach it; in real time, the clip plays along.
      const clip = faceClip;
      const ctx2 = target.getContext('2d')!;
      let playedFace = false;
      const paint = clip ? (seconds: number): void | Promise<void> => {
        drawn(seconds);
        if (seconds > clip.seconds) return undefined;
        if (useSmooth) return seekFace(clip.video, seconds).then(() => drawBubble(ctx2, clip.video, target.width, target.height, face));
        if (!playedFace) { playedFace = true; clip.video.currentTime = 0; void clip.video.play().catch(() => undefined); }
        drawBubble(ctx2, clip.video, target.width, target.height, face);
        return undefined;
      } : drawn;
      if (useSmooth) {
        const sound = voice ? await encodeAac(await renderVoice(voice, renderer.duration)) : undefined;
        const done = await encodeOffline({ canvas: target, codec: smooth.codec, duration: renderer.duration, fps: 30, paint, onProgress: setProgress, signal: control.signal, audio: sound });
        if (done) setResult({ url: URL.createObjectURL(done.blob), name: `${fileBase}.mp4`, size: done.blob.size, extension: 'mp4', sound: !!sound });
        return;
      }
      const done = await recordCanvas({ canvas: target, duration: renderer.duration, fps: 30, paint: paint as (seconds: number) => void, onProgress: setProgress, signal: control.signal, music: voice ? { buffer: await paddedVoice(voice, renderer.duration), volume: 1 } : undefined });
      if (done) setResult({ url: URL.createObjectURL(done.blob), name: `${fileBase}.${done.support.extension}`, size: done.blob.size, extension: done.support.extension, sound: !!voice });
    } catch { setMessage(ui.failed); }
    finally { faceClip?.video.pause(); void lock?.release().catch(() => undefined); setRecording(false); abort.current = null; }
  };

  const savePicture = () => {
    const target = document.createElement('canvas'); target.width = full.width; target.height = full.height;
    renderAt(target).paint(duration);
    target.toBlob((blob) => { if (blob) setPicture({ url: URL.createObjectURL(blob), name: `${fileBase}.png` }); }, 'image/png');
  };

  const startAgain = () => { setSaved(DEFAULTS); reset(); setMessage(''); setTime(0); setPlaying(false); removeVoice(); setVoiceMessage(''); };
  const ratio = `${full.width} / ${full.height}`;
  const currentExample = (Object.keys(examples) as ExampleId[]).find((id) => examples[id].code === code) ?? '';
  const stepItems = diagram.items.filter(isStep);
  const nextItem = stepItems[taps];
  const busy = recording || tapping;
  const secs = (value: number) => value.toFixed(1);
  const voiceNote = !voice ? '' : validTimes ? ui.voiceTimed : stepTimes ? ui.voiceChanged : ui.voiceFitted;

  return (
    <MediaLayout
      panelFirst
      options={<>
        <MakerSection step={1} title={ui.text} summary={currentExample ? examples[currentExample].label : ui.summaryOwn} openAlways openOnDesktop rememberAs="sequence-1">
          <div className="space-y-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.starters}</p>
              <ChoiceButtons label={ui.starters} value={currentExample} onChange={(value) => { if (!busy) setCode(examples[value as ExampleId].code); }} options={(Object.keys(examples) as ExampleId[]).map((id) => ({ value: id, label: examples[id].label }))} /></div>
            <label className="block text-xs font-semibold text-slate-700">{ui.textLabel}
              <textarea value={code} rows={12} spellCheck={false} autoCapitalize="off" autoCorrect="off" disabled={tapping} onChange={(event) => setCode(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-sm font-normal leading-6 text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200" />
            </label>
            <p className="text-xs text-slate-500">{ui.textHint}</p>
            {diagram.issues.length > 0 && (
              <div role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900"><p className="font-semibold">{ui.errors}</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">{diagram.issues.map((problem, k) => <li key={`${problem.line}-${k}`}>{ui.line.replace('{n}', String(problem.line))}: {problem.message}</li>)}</ul></div>
            )}
            <details className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <summary className="cursor-pointer text-sm font-bold text-slate-800">{ui.syntax}</summary>
              <p className="mt-2 text-xs text-slate-500">{ui.syntaxHint}</p>
              <ul className="mt-2 space-y-3">
                {ui.syntaxItems.map((item) => (
                  <li key={item.title} className="rounded-lg border border-slate-200 bg-white p-3">
                    <p className="text-xs font-bold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{item.note}</p>
                    <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-100 p-2 font-mono text-xs text-slate-900">{item.code}</pre>
                    <button type="button" disabled={busy} onClick={() => setCode(`${code.replace(/\n+$/, '')}\n${item.code}`)} className="mt-2 min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40">{ui.add}</button>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </MakerSection>
        <MakerSection step={2} title={ui.look} summary={joinSummary(labelOf(ui.themes, options.theme), labelOf(ui.fonts, options.font), labelOf(ui.speeds, options.speed))} openOnDesktop rememberAs="sequence-2">
          <div className="space-y-4">
            <Toggle label={ui.arrows} checked={options.arrows} onChange={(value) => update({ arrows: value })} />
            <p className="-mt-2 text-xs text-slate-500">{ui.arrowsHint}</p>
            <Toggle label={ui.numbers} checked={options.numbers} onChange={(value) => update({ numbers: value })} />
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.theme}</p>
              <ChoiceButtons label={ui.theme} value={options.theme} onChange={(value) => update({ theme: value as ThemeId })} options={names(ui.themes)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.font}</p>
              <ChoiceButtons label={ui.font} value={options.font} onChange={(value) => update({ font: value as FontId })} options={names(ui.fonts)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.speed}</p>
              <ChoiceButtons label={ui.speed} value={options.speed} onChange={(value) => update({ speed: value as SpeedId })} options={names(ui.speeds)} /></div>
          </div>
        </MakerSection>
        <MakerSection step={3} title={ui.voice} summary={voice ? ui.voiceSummary.replace('{seconds}', secs(voice.seconds)) : ui.notAddedYet} openOnDesktop rememberAs="sequence-3">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">{ui.voiceHint}</p>
            {tapping ? (
              <div className="space-y-3 rounded-xl border border-orange-200 bg-orange-50 p-3" role="group" aria-label={ui.voiceTapTitle}>
                <p className="text-sm font-bold text-slate-900">{ui.voiceTapTitle}</p>
                <p className="text-xs text-slate-700" role="status">{taps === 0 ? ui.voiceReady : ui.voiceStep.replace('{done}', String(taps)).replace('{total}', String(stepCount))}</p>
                {nextItem && taps < stepCount && <p className="rounded-lg bg-white p-2 text-xs text-slate-800">{describe(nextItem)}</p>}
                <div className="flex flex-wrap gap-2">
                  {taps < stepCount
                    ? <button type="button" onClick={nextStep} className="min-h-14 flex-1 rounded-xl bg-orange-700 px-4 text-base font-bold text-white hover:bg-orange-800">{ui.voiceNext}</button>
                    : <button type="button" onClick={() => void finishTapping()} className="min-h-14 flex-1 rounded-xl bg-orange-700 px-4 text-base font-bold text-white hover:bg-orange-800">{ui.voiceFinish}</button>}
                  {taps < stepCount && taps > 0 && <button type="button" onClick={() => void finishTapping()} className="min-h-14 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">{ui.voiceFinish}</button>}
                  <button type="button" onClick={cancelTapping} className="min-h-14 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">{ui.voiceCancel}</button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
              {canRecordVoice() && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <Toggle label={ui.faceTitle} hint={ui.faceHint} checked={face.show} onChange={(value) => setSaved((current) => ({ ...current, face: { ...current.face, show: value } }))} />
                  {face.show && (
                    <div className="space-y-2">
                      <ChoiceButtons label={ui.faceCorner} value={face.corner} onChange={(value) => setSaved((current) => ({ ...current, face: { ...current.face, corner: value as BubbleOptions['corner'] } }))} options={names(ui.faceCorners)} />
                      <ChoiceButtons label={ui.faceSize} value={face.size} onChange={(value) => setSaved((current) => ({ ...current, face: { ...current.face, size: value as BubbleOptions['size'] } }))} options={names(ui.faceSizes)} />
                      <ChoiceButtons label={ui.faceShape} value={face.shape} onChange={(value) => setSaved((current) => ({ ...current, face: { ...current.face, shape: value as BubbleOptions['shape'] } }))} options={names(ui.faceShapes)} />
                      <Toggle label={ui.faceMirror} checked={face.mirror} onChange={(value) => setSaved((current) => ({ ...current, face: { ...current.face, mirror: value } }))} />
                    </div>
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void startTapping()} disabled={recording || !preview || stepCount === 0} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-40"><Mic className="h-4 w-4" aria-hidden="true" />{ui.voiceRecord}</button>
                <label className={`inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 ${recording ? 'pointer-events-none opacity-40' : ''}`}>{ui.voiceFile}
                  <input type="file" accept="audio/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; if (file) void addVoiceFile(file); }} /></label>
              </div>
              </div>
            )}
            {voiceMessage && <Note>{voiceMessage}</Note>}
            {voice && !tapping && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                {faceClip && <p className="text-xs text-slate-700">{ui.faceNote}</p>}
                <p className="text-xs text-slate-800">{voiceNote.replace('{name}', voice.name).replace('{seconds}', secs(voice.seconds))}</p>
                {!validTimes && <Toggle label={ui.voiceFit} checked={fit} onChange={setFit} />}
                {!aac && !supportWithSound.ok && <Note>{ui.voiceNoSound}</Note>}
                <button type="button" onClick={removeVoice} disabled={recording} className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40">{ui.voiceRemove}</button>
              </div>
            )}
          </div>
        </MakerSection>
        <MakerSection step={4} title={ui.shape} summary={joinSummary(labelOf(ui.shapes, shape), labelOf(ui.qualities, String(quality)))} openOnDesktop rememberAs="sequence-4">
          <div className="space-y-4">
            <ChoiceButtons label={ui.shape} value={shape} onChange={(value) => { setSaved({ ...saved, shape: value as Shape }); reset(); }} options={names(ui.shapes)} />
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.quality}</p>
              <ChoiceButtons label={ui.quality} value={String(quality)} onChange={(value) => { setSaved({ ...saved, quality: value === '2160' ? 2160 : value === '1080' ? 1080 : 720 }); reset(); }} options={names(ui.qualities).filter((item) => item.value !== '2160' || fourK || quality === 2160)} />
              {quality === 2160 && <p className="mt-1 text-xs text-slate-500">{ui.fourKHint}</p>}</div>
          </div>
        </MakerSection>
        <ToolNotes folded items={[ui.credit, ui.tip]} />
      </>}
      panel={(
        <MediaPanel>
            <div className="flex justify-center rounded-lg bg-slate-900 p-2">
              <canvas ref={canvas} width={previewW} height={previewH} style={fitBox(ratio, 46, 26)} className="rounded-lg" role="img" aria-label={diagram.title || ui.preview} />
            </div>
            {!preview && <p className="mt-2 text-xs text-slate-600">{ui.empty}</p>}
            <PreviewScrubber playing={playing} onToggle={togglePlay} disabled={busy || !preview} max={duration} value={Math.min(time, duration)} onSeek={(seconds) => { setPlaying(false); setTime(seconds); }} playLabel={ui.play} pauseLabel={ui.pause} label={ui.preview} />
            {preview && <p className="mt-1 text-xs text-slate-500">{ui.lengthNote.replace('{seconds}', secs(duration)).replace('{steps}', String(stepCount))}{preview.scrolls ? ` ${ui.scrollNote}` : ''}</p>}
            {!canMake && preview && !tapping && <Note>{ui.noRecord}</Note>}
            {recording && <><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round(progress * 100)}%` }} /></div><p className="text-xs text-slate-700">{wasSmooth ? ui.keepOpenSmooth.replace('{done}', String(Math.round(progress * 100))).replace('{left}', progress > 0.03 ? String(Math.max(1, Math.round(((performance.now() - started) / 1000) * (1 - progress) / progress))) : '…') : ui.keepOpen}</p></>}
            {recording
              ? <button type="button" onClick={() => abort.current?.abort()} className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">{ui.cancel}</button>
              : <MainActionButton onClick={() => void makeVideo()} disabled={!canMake}><Video className="h-5 w-5" aria-hidden="true" />{ui.make}</MainActionButton>}
            {message && <Note>{message}</Note>}
            {result && (
              <div className="space-y-3 rounded-xl border border-green-200 bg-green-50 p-3">
                <details className="rounded-lg border border-slate-200 bg-white p-2"><summary className="cursor-pointer text-xs font-semibold text-slate-700">Watch the saved video</summary><video src={result.url} controls playsInline className="mx-auto mt-2 max-h-[50vh] w-full max-w-md rounded-lg bg-black" style={{ aspectRatio: ratio }} /></details>
                <p className="text-xs text-slate-700">{result.extension === 'mp4' ? (wasSmooth ? ui.smoothNote : ui.mp4Note) : ui.webmNote}</p>
                <SaveResult href={result.url} name={result.name} label={ui.ready} saveLabel={ui.saveVideo} detail={formatBytes(result.size)} />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={savePicture} disabled={busy || !preview} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40"><ImageIcon className="h-4 w-4" aria-hidden="true" />{ui.makePicture}</button>
              {picture && <div className="w-full"><SaveResult href={picture.url} name={picture.name} label={ui.pictureReady} saveLabel={ui.savePicture} /></div>}
              <ConfirmButton label={ui.startAgain} confirmLabel={ui.startAgainConfirm} onConfirm={startAgain} disabled={busy} />
            </div>
        </MediaPanel>
      )}
    />
  );
};

export default SequenceVideoMaker;
