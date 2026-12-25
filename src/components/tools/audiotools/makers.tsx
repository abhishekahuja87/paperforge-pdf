import React, { useEffect, useRef, useState } from 'react';
import { Circle, Loader2, Pause, Play, Square } from 'lucide-react';
import { ChoiceButtons } from '../../common/FieldKit';
import { FileDropZone } from '../../common/FileDropZone';
import { MainActionButton } from '../../common/MainActionButton';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { SaveResult } from '../../common/SaveResult';
import { Slider, Toggle } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import { formatTime, type Channels } from '../../../lib/more/audio';
import { FORMATS } from '../../../lib/more/audioFormats';
import { binaural, loop, matchLoudness, metronome, mixUnder, noise, type NoiseKind } from '../../../lib/more/audioFx';
import { MediaLayout, MediaPanel } from '../media/MediaLayout';
import { SwapPlayer } from '../media/SwapPlayer';
import { OutputPicker, OutputQuickStart, RATE, defaultOutput, estimateOutput, isLossy, makeOutput, previewBlob, readSound, sampleTune, smallButton, type Output } from './kit';

type Made = { sound: Channels; rate: number };

/** "MP3 · 128 kbps · stereo · about 9 MB", the summary of the File type and size section. */
const outputLine = (output: Output, seconds: number): string => [FORMATS.find((item) => item.id === output.format)?.label ?? output.format, isLossy(output.format) ? `${output.kbps} kbps` : '', output.mono ? 'mono' : 'stereo', `about ${formatFileSize(estimateOutput(output, seconds))}`].filter(Boolean).join(' · ');

interface GeneratorProps {
  fileBase: string;
  /** The whole file. */
  make: () => Made;
  /** A short piece for the live preview (about 30 seconds), quick to make on every change. */
  preview: () => Made;
  keyOf: string;
  seconds: number;
  title: string;
  summary: string;
  children: React.ReactNode;
  label: string;
  notes: string[];
  onReset: () => void;
  isDefault: boolean;
}

/** Shared by the tools that make a sound from nothing: the settings on the left, a live looping preview, the file type and Save on the right. */
const Generator: React.FC<GeneratorProps> = ({ fileBase, make, preview, keyOf, seconds, title, summary, children, label, notes, onReset, isDefault }) => {
  const saved = useResultFile();
  const [output, setOutput] = useState<Output>(defaultOutput('mp3'));
  const [heard, setHeard] = useState<{ url: string; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const key = JSON.stringify([keyOf, output]);
  const outdated = saved.isOutdated(key);
  const makePreview = useRef(preview);
  useEffect(() => { makePreview.current = preview; });
  useEffect(() => () => { if (heard) URL.revokeObjectURL(heard.url); }, [heard]);

  // The preview follows every change, a moment after the last one, and keeps playing.
  useEffect(() => {
    const id = window.setTimeout(() => {
      try { const made = makePreview.current(); setHeard({ url: URL.createObjectURL(previewBlob(made.sound, made.rate, 30)), key: keyOf }); setMessage(''); } catch { setMessage('Could not make the sound.'); }
    }, 250);
    return () => window.clearTimeout(id);
  }, [keyOf]);
  const updating = !heard || heard.key !== keyOf;

  const save = () => {
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      void (async () => {
        try {
          const { sound, rate } = make();
          const made = await makeOutput(sound, rate, output);
          saved.set(bytesToBlob(made.bytes, made.mime), generateFileName(fileBase, made.extension), { key, detail: `${formatTime(sound[0]!.length / rate)} long, ${formatFileSize(made.bytes.length)}, ${made.label}` });
        } catch { setMessage('Could not make the file. Try a shorter time or another file type.'); } finally { setBusy(false); }
      })();
    }, 20);
  };
  return (
    <MediaLayout
      options={<>
        {/* Quick start: ready file settings. */}
        <OutputQuickStart step={1} formats={['mp3', 'm4a', 'opus', 'flac', 'wav']} base="mp3" value={output} onChange={setOutput} rememberAs={`${fileBase}-start`} />
        <MakerSection step={2} title={title} summary={summary} openAlways openOnDesktop rememberAs={`${fileBase}-settings`}>
          <div className="space-y-3">{children}</div>
        </MakerSection>
        <MakerSection step={3} title="File type and size" summary={outputLine(output, seconds)} openOnDesktop rememberAs={`${fileBase}-output`}>
          <OutputPicker bare formats={['mp3', 'm4a', 'opus', 'flac', 'wav']} value={output} onChange={setOutput} seconds={seconds} />
        </MakerSection>
        <ToolNotes folded items={['Everything is made in this browser. Nothing is uploaded.', ...notes]} />
      </>}
      panel={(
        <MediaPanel
          status={updating ? <span className="inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />Updating</span> : 'Plays on repeat'}
          error={message || undefined}
          action={<MainActionButton onClick={save} busy={busy} busyLabel="Making the file...">Make the file</MainActionButton>}
          extras={<>
            {saved.result && (
              <div className="space-y-2">
                <SaveResult href={saved.result.url} name={saved.result.name} label="Your audio is ready" saveLabel="Save" detail={saved.result.detail} outdated={outdated} />
                {!outdated && <audio controls src={saved.result.url} className="w-full" aria-label="The finished audio" />}
              </div>
            )}
            <ConfirmButton label="Start again" onConfirm={() => { saved.clear(); setOutput(defaultOutput('mp3')); onReset(); }} disabled={isDefault && !saved.result} />
          </>}
        >
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            {heard ? <SwapPlayer src={heard.url} label="Preview" loop /> : <div className="flex h-[54px] items-center justify-center text-xs text-slate-500">Making the preview…</div>}
            <p className="text-xs text-slate-500">{label}</p>
          </div>
          <p className="text-xs text-slate-600">The file will last {formatTime(seconds).replace(/\.\d$/, '')} and be about <span className="font-bold text-slate-900">{formatFileSize(estimateOutput(output, seconds))}</span>.</p>
        </MediaPanel>
      )}
    />
  );
};

const TIMES = [['1', '1 minute'], ['5', '5 minutes'], ['10', '10 minutes'], ['15', '15 minutes'], ['30', '30 minutes']];
const NOISE_NAMES: Record<NoiseKind, string> = { white: 'White (hiss)', pink: 'Pink (rain)', brown: 'Brown (deep)' };

export const WhiteNoiseGenerator: React.FC = () => {
  const [kind, setKind] = useState<NoiseKind>('brown');
  const [minutes, setMinutes] = useState('10');
  const m = Number(minutes);
  return (
    <Generator fileBase={`${kind}-noise`} keyOf={`${kind}-${minutes}`} seconds={m * 60} title="Sound and length" summary={`${NOISE_NAMES[kind]} · ${m} min`}
      label="Press play: the preview repeats, and switches at once when you pick another sound. The saved file lasts the time you chose."
      notes={['You can set your music player to repeat the file all night.']}
      isDefault={kind === 'brown' && minutes === '10'} onReset={() => { setKind('brown'); setMinutes('10'); }}
      preview={() => ({ sound: noise(kind, 30, 22050), rate: 22050 })}
      make={() => {
        const rate = 22050;
        const one = noise(kind, Math.min(m * 60, 60), rate);
        if (m <= 1) return { sound: one, rate };
        // A minute of noise repeated with a one-second blend, so the file is quick to make and has no click.
        const long = loop(one, rate, Math.ceil((m * 60 - 60) / 59) + 1, 1).map((channel) => channel.subarray(0, Math.round(m * 60 * rate)));
        return { sound: long, rate };
      }}>
      <ChoiceButtons label="Kind of noise" value={kind} onChange={(value) => setKind(value as NoiseKind)} options={(Object.keys(NOISE_NAMES) as NoiseKind[]).map((value) => ({ value, label: NOISE_NAMES[value] }))} />
      <p className="text-xs text-slate-600">{kind === 'white' ? 'Even across all pitches, like a fan or the static of a radio. Covers speech and traffic best.' : kind === 'pink' ? 'Softer than white, like steady rain or wind in leaves. Many people find it the easiest to sleep to.' : 'Deep and smooth, like a waterfall or a distant engine. The gentlest on the ears.'}</p>
      <ChoiceButtons label="How long" value={minutes} onChange={setMinutes} options={TIMES.map(([value, label]) => ({ value: value!, label: label! }))} />
    </Generator>
  );
};

const BEATS: Record<string, [number, number, string]> = {
  delta: [2, 150, 'Delta, 0.5 to 4 Hz. Slow waves, often used for deep sleep.'],
  theta: [6, 200, 'Theta, 4 to 8 Hz. Drowsy and dreamy, often used for meditation.'],
  alpha: [10, 220, 'Alpha, 8 to 13 Hz. Calm and relaxed, awake.'],
  beta: [18, 250, 'Beta, 13 to 30 Hz. Alert, often chosen for focus and study.'],
};
const GOALS: Record<string, string> = { delta: 'Sleep', theta: 'Meditate', alpha: 'Relax', beta: 'Focus' };
export const BinauralBeatsGenerator: React.FC = () => {
  const [band, setBand] = useState('alpha');
  const [beat, setBeat] = useState(10);
  const [carrier, setCarrier] = useState(220);
  const [minutes, setMinutes] = useState('10');
  const m = Number(minutes);
  return (
    <Generator fileBase="binaural-beats" keyOf={`${beat}-${carrier}-${minutes}`} seconds={m * 60} title="Beat and length" summary={`${GOALS[band] ? `${GOALS[band]} · ` : ''}${beat} Hz · ${m} min`}
      label="Use headphones. The two ears hear slightly different tones, so on speakers it sounds like a plain hum."
      notes={['Binaural beats are used for relaxation and focus. They are not a medicine and the research on their effects is mixed, so treat them as a relaxing sound.', 'Keep the volume low.']}
      isDefault={beat === 10 && carrier === 220 && minutes === '10'} onReset={() => { setBand('alpha'); setBeat(10); setCarrier(220); setMinutes('10'); }}
      preview={() => ({ sound: binaural(carrier, beat, 30, 11025), rate: 11025 })}
      make={() => ({ sound: binaural(carrier, beat, m * 60, 11025), rate: 11025 })}>
      <ChoiceButtons label="Goal" value={band} onChange={(value) => { setBand(value); const [b, c] = BEATS[value]!; setBeat(b); setCarrier(c); }}
        options={Object.keys(GOALS).map((value) => ({ value, label: GOALS[value]! }))} />
      {BEATS[band] && <p className="text-xs text-slate-600">{BEATS[band][2]}</p>}
      <Slider label="Beat (difference between the ears)" value={beat} min={1} max={40} step={0.5} unit="Hz" onChange={(value) => { setBeat(value); setBand(''); }} />
      <Slider label="Base tone" value={carrier} min={100} max={500} step={5} unit="Hz" onChange={(value) => { setCarrier(value); setBand(''); }} />
      <ChoiceButtons label="How long" value={minutes} onChange={setMinutes} options={TIMES.map(([value, label]) => ({ value: value!, label: label! }))} />
    </Generator>
  );
};

export const OnlineMetronome: React.FC = () => {
  const [bpm, setBpm] = useState(100);
  const [beats, setBeats] = useState('4');
  const [accent, setAccent] = useState(true);
  const [bars, setBars] = useState(8);
  const tempo = bpm < 60 ? 'Largo, very slow' : bpm < 76 ? 'Adagio, slow' : bpm < 108 ? 'Andante, walking pace' : bpm < 120 ? 'Moderato, moderate' : bpm < 168 ? 'Allegro, fast' : 'Presto, very fast';
  // Enough whole bars for about 30 seconds, so the preview loops on a bar line.
  const previewBars = Math.max(1, Math.floor(30 / ((60 / bpm) * Number(beats))));
  return (
    <Generator fileBase={`metronome-${bpm}bpm`} keyOf={`${bpm}-${beats}-${accent}-${bars}`} seconds={(60 / bpm) * Number(beats) * bars} title="Beat" summary={`${bpm} bpm · ${beats} beats a bar · ${bars} bars`}
      label="Press play: the click repeats, and changes speed as soon as you move the tempo."
      notes={['The saved file is the number of bars you chose; set your player to repeat it for a longer practice.']}
      isDefault={bpm === 100 && beats === '4' && accent && bars === 8} onReset={() => { setBpm(100); setBeats('4'); setAccent(true); setBars(8); }}
      preview={() => ({ sound: metronome(bpm, Number(beats), previewBars, accent, RATE), rate: RATE })}
      make={() => ({ sound: metronome(bpm, Number(beats), bars, accent, RATE), rate: RATE })}>
      <div className="text-center"><span className="text-4xl font-black text-slate-900">{bpm}</span> <span className="text-sm font-semibold text-slate-600">beats a minute</span><p className="text-xs text-slate-600">{tempo}</p></div>
      <Slider label="Tempo" value={bpm} min={30} max={240} step={1} unit="bpm" onChange={setBpm} />
      <div className="flex flex-wrap gap-2">
        {[-5, -1, 1, 5].map((step) => <button key={step} type="button" onClick={() => setBpm((value) => Math.max(30, Math.min(240, value + step)))} className={smallButton}>{step > 0 ? `+${step}` : step}</button>)}
      </div>
      <ChoiceButtons label="Beats in a bar" value={beats} onChange={setBeats} options={['2', '3', '4', '5', '6', '7'].map((value) => ({ value, label: value }))} />
      <Toggle label="Higher click on the first beat" checked={accent} onChange={setAccent} />
      <Slider label="Bars in the saved file" value={bars} min={1} max={120} step={1} unit="bars" onChange={setBars} />
    </Generator>
  );
};

/** Record with the microphone, with an optional music bed mixed under the voice. */
export const VoiceRecorder: React.FC = () => {
  const saved = useResultFile();
  const [state, setState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [voice, setVoice] = useState<Channels | null>(null);
  const [music, setMusic] = useState<{ name: string; channels: Channels } | null>(null);
  const [level, setLevel] = useState(0.15);
  const [tidy, setTidy] = useState(false);
  const [output, setOutput] = useState<Output>(defaultOutput('m4a'));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [heard, setHeard] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const parts = useRef<Blob[]>([]);
  const timer = useRef(0);
  const key = JSON.stringify([seconds, music?.name, level, tidy, output]);
  const outdated = saved.isOutdated(key);

  const stopTracks = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; window.clearInterval(timer.current); };
  useEffect(() => stopTracks, []);
  useEffect(() => () => { if (heard) URL.revokeObjectURL(heard); }, [heard]);

  const mix = (sound: Channels): Channels => {
    let result = sound;
    if (tidy) result = matchLoudness(result);
    return music ? mixUnder(result, music.channels, level, RATE) : result;
  };

  // The recording as it will be saved (loudness and music), remade a moment after each change. The first minute is enough to judge it.
  useEffect(() => {
    if (!voice) return undefined;
    const id = window.setTimeout(() => {
      try { const piece = voice.map((channel) => channel.subarray(0, 60 * RATE)); setHeard(URL.createObjectURL(previewBlob(mix(piece), RATE, 60))); } catch { setMessage('Could not play the recording.'); }
    }, 250);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice, tidy, music, level]);

  const begin = async () => {
    setMessage(''); saved.clear();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setMessage('This browser cannot record sound. Try Chrome, Edge, Firefox or Safari.'); return; }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch { setMessage('The microphone is blocked. Allow the microphone for this site in your browser settings, then try again.'); return; }
    parts.current = []; setVoice(null); setHeard(null); setSeconds(0);
    const rec = new MediaRecorder(stream.current);
    rec.ondataavailable = (event) => { if (event.data.size) parts.current.push(event.data); };
    rec.onstop = () => {
      const type = rec.mimeType || 'audio/webm'; const blob = new Blob(parts.current, { type });
      stopTracks(); setState('idle');
      void readSound(new File([blob], 'recording', { type })).then((read) => setVoice(read.channels)).catch(() => setMessage('The recording could not be read. Try again.'));
    };
    rec.start(1000); recorder.current = rec; setState('recording');
    timer.current = window.setInterval(() => setSeconds((value) => value + 1), 1000);
  };
  const pause = () => {
    const rec = recorder.current; if (!rec) return;
    if (state === 'recording') { rec.pause(); window.clearInterval(timer.current); setState('paused'); }
    else { rec.resume(); timer.current = window.setInterval(() => setSeconds((value) => value + 1), 1000); setState('recording'); }
  };
  const finish = () => { window.clearInterval(timer.current); recorder.current?.stop(); };

  const save = () => {
    if (!voice) return;
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      void (async () => {
        try {
          const sound = mix(voice); const made = await makeOutput(sound, RATE, output);
          saved.set(bytesToBlob(made.bytes, made.mime), generateFileName('recording', made.extension), { key, detail: `${formatTime(sound[0]!.length / RATE)} long, ${formatFileSize(made.bytes.length)}, ${made.label}` });
        } catch { setMessage('Could not make the file. Try another file type.'); } finally { setBusy(false); }
      })();
    }, 20);
  };
  const again = () => { saved.clear(); setVoice(null); setHeard(null); setSeconds(0); setMessage(''); setMusic(null); setTidy(false); setLevel(0.15); setOutput(defaultOutput('m4a')); };
  const addMusic = async (files: File[]) => {
    const file = files[0]; if (!file) return;
    try { const read = await readSound(file, 600); setMusic({ name: file.name, channels: read.channels }); } catch { setMessage(`Could not read ${file.name}. Use a normal audio file under 10 minutes.`); }
  };
  const useSampleMusic = () => setMusic({ name: 'sample-tune.wav', channels: sampleTune(RATE) });

  return (
    <MediaLayout
      panelFirst
      options={<>
        <MakerSection step={1} title="Polish it" summary={[tidy ? 'even loudness' : '', music ? `music: ${music.name}` : 'no music'].filter(Boolean).join(' · ')} openAlways rememberAs="recorder-polish">
          <div className="space-y-3">
            <Toggle label="Even out the loudness" checked={tidy} onChange={setTidy} hint="Brings a quiet recording to a comfortable level." />
            {!music ? (
              <>
                <p className="text-xs font-semibold text-slate-700">Music under your voice (optional)</p>
                <FileDropZone accept="audio/*,.mp3,.m4a,.wav,.ogg" onFiles={(files) => { void addMusic(files); }} onSample={useSampleMusic} sampleLabel="No music handy? Use a sample tune" />
              </>
            ) : (
              <div className="space-y-2">
                <p className="break-all text-xs text-slate-700">Music under your voice: <span className="font-bold text-slate-900">{music.name}</span></p>
                <Slider label="Music volume" value={level} min={0.02} max={0.6} step={0.01} unit="" onChange={setLevel} />
                <button type="button" className={smallButton} onClick={() => setMusic(null)}>Take the music out</button>
              </div>
            )}
            <p className="text-xs text-slate-600">The music repeats if it is shorter than the recording and fades out at the end.</p>
          </div>
        </MakerSection>
        <MakerSection step={2} title="File type and size" summary={outputLine(output, seconds)} openOnDesktop rememberAs="recorder-output">
          <OutputPicker bare formats={['mp3', 'm4a', 'opus', 'flac', 'wav']} value={output} onChange={setOutput} seconds={seconds} />
        </MakerSection>
        <ToolNotes folded items={['The recording stays in this browser. Nothing is uploaded.', 'The player plays the first minute as it will be saved, with the loudness and music you chose.', 'Leaving or refreshing the page loses a recording you have not saved.']} />
      </>}
      panel={(
        <MediaPanel
          title={state === 'idle' && voice ? 'Live preview' : 'Recorder'}
          status={state === 'recording' ? 'Recording' : state === 'paused' ? 'Paused' : voice ? formatTime(seconds).replace(/\.\d$/, '') : ''}
          error={message || undefined}
          action={voice && state === 'idle' ? <MainActionButton onClick={save} busy={busy} busyLabel="Making the file...">Save recording</MainActionButton> : undefined}
          extras={<>
            {saved.result && (
              <div className="space-y-2">
                <SaveResult href={saved.result.url} name={saved.result.name} label="Your recording is ready" saveLabel="Save" detail={saved.result.detail} outdated={outdated} />
              </div>
            )}
            <ConfirmButton label="Start again" onConfirm={again} disabled={!voice && state === 'idle' && !music} />
          </>}
        >
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
            <p className="text-4xl font-black tabular-nums text-slate-900" aria-live="off">{formatTime(seconds).replace(/\.\d$/, '')}</p>
            <p className="text-xs text-slate-600">{state === 'recording' ? 'Recording. Speak close to the microphone.' : state === 'paused' ? 'Paused.' : voice ? 'Recording finished. Listen, polish it, then save.' : 'Tap the red button, allow the microphone, and start talking.'}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {state === 'idle' && <button type="button" onClick={() => { void begin(); }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white hover:bg-red-700"><Circle className="h-4 w-4 fill-white" aria-hidden="true" />{voice ? 'Record again' : 'Start recording'}</button>}
              {state !== 'idle' && <button type="button" onClick={pause} className={smallButton}>{state === 'recording' ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}{state === 'recording' ? 'Pause' : 'Carry on'}</button>}
              {state !== 'idle' && <button type="button" onClick={finish} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-slate-900 px-6 text-sm font-bold text-white"><Square className="h-4 w-4 fill-white" aria-hidden="true" />Stop</button>}
            </div>
            {voice && state === 'idle' && heard && <SwapPlayer src={heard} label="Your recording as it will be saved" />}
          </div>
        </MediaPanel>
      )}
    />
  );
};
