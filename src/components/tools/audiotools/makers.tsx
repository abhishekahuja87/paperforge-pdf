import React, { useEffect, useRef, useState } from 'react';
import { Circle, Pause, Play, Square } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { FileDropZone } from '../../common/FileDropZone';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult, StartOverButton } from '../../common/SaveResult';
import { Slider, Toggle, card, heading } from '../../common/PanelKit';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import { formatTime, type Channels } from '../../../lib/more/audio';
import { binaural, loop, matchLoudness, metronome, mixUnder, noise, type NoiseKind } from '../../../lib/more/audioFx';
import { OutputPicker, RATE, defaultOutput, makeOutput, previewBlob, readSound, smallButton, type Output } from './kit';

/** Shared by the tools that make a sound from nothing: a preview that loops, then the file type and Save. */
const Generator: React.FC<{ fileBase: string; make: () => { sound: Channels; rate: number }; keyOf: string; seconds: number; children: React.ReactNode; label: string; loopPreview?: boolean }> = ({ fileBase, make, keyOf, seconds, children, label, loopPreview = true }) => {
  const saved = useResultFile();
  const [output, setOutput] = useState<Output>(defaultOutput('mp3'));
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const key = JSON.stringify([keyOf, output]);
  const outdated = saved.isOutdated(key);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => { saved.clear(); setPreview(null); }, [keyOf]);

  const hear = () => {
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      try { const made = make(); setPreview(URL.createObjectURL(previewBlob(made.sound, made.rate, 30))); } catch { setMessage('Could not make the sound.'); } finally { setBusy(false); }
    }, 20);
  };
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
    <section className="mx-auto min-w-0 space-y-4">
      <div className={`${card} space-y-3`}>{children}</div>
      <div className={`${card} space-y-2`}>
        <h2 className={heading}>Listen</h2>
        <button type="button" onClick={hear} disabled={busy} className={smallButton}><Play className="h-4 w-4" aria-hidden="true" />{busy ? 'Working...' : 'Play it'}</button>
        {preview && <audio controls loop={loopPreview} autoPlay src={preview} className="w-full" aria-label="Preview" />}
        <p className="text-xs text-slate-600">{label}</p>
      </div>
      <OutputPicker formats={['mp3', 'm4a', 'opus', 'flac', 'wav']} value={output} onChange={(next) => { saved.clear(); setOutput(next); }} seconds={seconds} />
      {(!saved.result || outdated) && <MainActionButton onClick={save} busy={busy} busyLabel="Making the file...">Make the file</MainActionButton>}
      {saved.result && (
        <div className="space-y-3">
          <SaveResult href={saved.result.url} name={saved.result.name} label="Your audio is ready" saveLabel="Save" detail={saved.result.detail} outdated={outdated} />
          {!outdated && <audio controls src={saved.result.url} className="w-full" />}
          {!outdated && <StartOverButton onClick={() => saved.clear()}>Make another</StartOverButton>}
        </div>
      )}
      {message && <Note>{message}</Note>}
    </section>
  );
};

const TIMES = [['1', '1 minute'], ['5', '5 minutes'], ['10', '10 minutes'], ['15', '15 minutes'], ['30', '30 minutes']];

export const WhiteNoiseGenerator: React.FC = () => {
  const [kind, setKind] = useState<NoiseKind>('brown');
  const [minutes, setMinutes] = useState('10');
  const m = Number(minutes);
  return (
    <Generator fileBase={`${kind}-noise`} keyOf={`${kind}-${minutes}`} seconds={m * 60} label="The preview plays 30 seconds on repeat. The saved file lasts the time you chose, and you can set your player to repeat it all night."
      make={() => {
        const rate = 22050;
        const one = noise(kind, Math.min(m * 60, 60), rate);
        if (m <= 1) return { sound: one, rate };
        // A minute of noise repeated with a one-second blend, so the file is quick to make and has no click.
        const long = loop(one, rate, Math.ceil((m * 60 - 60) / 59) + 1, 1).map((channel) => channel.subarray(0, Math.round(m * 60 * rate)));
        return { sound: long, rate };
      }}>
      <h2 className={heading}>Choose the sound</h2>
      <ChoiceButtons label="Kind of noise" value={kind} onChange={(value) => setKind(value as NoiseKind)} options={[{ value: 'white', label: 'White (hiss)' }, { value: 'pink', label: 'Pink (rain)' }, { value: 'brown', label: 'Brown (deep)' }]} />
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
export const BinauralBeatsGenerator: React.FC = () => {
  const [band, setBand] = useState('alpha');
  const [beat, setBeat] = useState(10);
  const [carrier, setCarrier] = useState(220);
  const [minutes, setMinutes] = useState('10');
  const m = Number(minutes);
  return (
    <Generator fileBase="binaural-beats" keyOf={`${beat}-${carrier}-${minutes}`} seconds={m * 60} label="Use headphones. The two ears hear slightly different tones, so each one on speakers sounds like a plain hum."
      make={() => ({ sound: binaural(carrier, beat, m * 60, 11025), rate: 11025 })}>
      <h2 className={heading}>Choose the beat</h2>
      <ChoiceButtons label="Goal" value={band} onChange={(value) => { setBand(value); const [b, c] = BEATS[value]!; setBeat(b); setCarrier(c); }}
        options={[{ value: 'delta', label: 'Sleep' }, { value: 'theta', label: 'Meditate' }, { value: 'alpha', label: 'Relax' }, { value: 'beta', label: 'Focus' }]} />
      <p className="text-xs text-slate-600">{BEATS[band]![2]}</p>
      <Slider label="Beat (difference between the ears)" value={beat} min={1} max={40} step={0.5} unit="Hz" onChange={(value) => { setBeat(value); setBand(''); }} />
      <Slider label="Base tone" value={carrier} min={100} max={500} step={5} unit="Hz" onChange={(value) => { setCarrier(value); setBand(''); }} />
      <ChoiceButtons label="How long" value={minutes} onChange={setMinutes} options={TIMES.map(([value, label]) => ({ value: value!, label: label! }))} />
      <p className="text-xs text-slate-600">Binaural beats are used for relaxation and focus. They are not a medicine and the research on their effects is mixed, so treat them as a relaxing sound. Keep the volume low.</p>
    </Generator>
  );
};

export const OnlineMetronome: React.FC = () => {
  const [bpm, setBpm] = useState(100);
  const [beats, setBeats] = useState('4');
  const [accent, setAccent] = useState(true);
  const [bars, setBars] = useState(8);
  const tempo = bpm < 60 ? 'Largo, very slow' : bpm < 76 ? 'Adagio, slow' : bpm < 108 ? 'Andante, walking pace' : bpm < 120 ? 'Moderato, moderate' : bpm < 168 ? 'Allegro, fast' : 'Presto, very fast';
  return (
    <Generator fileBase={`metronome-${bpm}bpm`} keyOf={`${bpm}-${beats}-${accent}-${bars}`} seconds={(60 / bpm) * Number(beats) * bars} label="The preview repeats forever. Change the tempo while it plays: tap Play it again to hear the new speed."
      make={() => ({ sound: metronome(bpm, Number(beats), bars, accent, RATE), rate: RATE })}>
      <h2 className={heading}>Set the beat</h2>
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
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const parts = useRef<Blob[]>([]);
  const timer = useRef(0);
  const key = JSON.stringify([seconds, music?.name, level, tidy, output]);
  const outdated = saved.isOutdated(key);

  const stopTracks = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; window.clearInterval(timer.current); };
  useEffect(() => stopTracks, []);

  const begin = async () => {
    setMessage(''); saved.clear();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setMessage('This browser cannot record sound. Try Chrome, Edge, Firefox or Safari.'); return; }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch { setMessage('The microphone is blocked. Allow the microphone for this site in your browser settings, then try again.'); return; }
    parts.current = []; setVoice(null); setSeconds(0);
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

  const mixed = (): Channels => {
    let sound = voice!;
    if (tidy) sound = matchLoudness(sound);
    return music ? mixUnder(sound, music.channels, level, RATE) : sound;
  };
  const save = () => {
    if (!voice) return;
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      void (async () => {
        try {
          const sound = mixed(); const made = await makeOutput(sound, RATE, output);
          saved.set(bytesToBlob(made.bytes, made.mime), generateFileName('recording', made.extension), { key, detail: `${formatTime(sound[0]!.length / RATE)} long, ${formatFileSize(made.bytes.length)}, ${made.label}` });
        } catch { setMessage('Could not make the file. Try another file type.'); } finally { setBusy(false); }
      })();
    }, 20);
  };
  const again = () => { saved.clear(); setVoice(null); setSeconds(0); setMessage(''); };
  const addMusic = async (files: File[]) => {
    const file = files[0]; if (!file) return;
    try { const read = await readSound(file, 600); saved.clear(); setMusic({ name: file.name, channels: read.channels }); } catch { setMessage(`Could not read ${file.name}. Use a normal audio file under 10 minutes.`); }
  };

  return (
    <section className="mx-auto min-w-0 space-y-4">
      <div className={`${card} space-y-3 text-center`}>
        <p className="text-4xl font-black tabular-nums text-slate-900" aria-live="off">{formatTime(seconds).replace(/\.\d$/, '')}</p>
        <p className="text-xs text-slate-600">{state === 'recording' ? 'Recording. Speak close to the microphone.' : state === 'paused' ? 'Paused.' : voice ? 'Recording finished. Listen, then choose how to save it.' : 'Tap the red button, allow the microphone, and start talking.'}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {state === 'idle' && <button type="button" onClick={() => { void begin(); }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white hover:bg-red-700"><Circle className="h-4 w-4 fill-white" aria-hidden="true" />{voice ? 'Record again' : 'Start recording'}</button>}
          {state !== 'idle' && <button type="button" onClick={pause} className={smallButton}>{state === 'recording' ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}{state === 'recording' ? 'Pause' : 'Carry on'}</button>}
          {state !== 'idle' && <button type="button" onClick={finish} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-slate-900 px-6 text-sm font-bold text-white"><Square className="h-4 w-4 fill-white" aria-hidden="true" />Stop</button>}
        </div>
      </div>
      {voice && (
        <>
          <div className={`${card} space-y-3`}>
            <h2 className={heading}>Polish it</h2>
            <Toggle label="Even out the loudness" checked={tidy} onChange={(value) => { saved.clear(); setTidy(value); }} hint="Brings a quiet recording to a comfortable level." />
            {!music ? <FileDropZone accept="audio/*,.mp3,.m4a,.wav,.ogg" onFiles={(files) => { void addMusic(files); }} /> : (
              <div className="space-y-2">
                <p className="break-all text-xs text-slate-700">Music under your voice: <span className="font-bold text-slate-900">{music.name}</span></p>
                <Slider label="Music volume" value={level} min={0.02} max={0.6} step={0.01} unit="" onChange={(value) => { saved.clear(); setLevel(value); }} />
                <button type="button" className={smallButton} onClick={() => { saved.clear(); setMusic(null); }}>Take the music out</button>
              </div>
            )}
            <p className="text-xs text-slate-600">Optional: add a music file to play softly under your voice. It repeats if it is shorter than the recording and fades out at the end.</p>
          </div>
          <OutputPicker formats={['mp3', 'm4a', 'opus', 'flac', 'wav']} value={output} onChange={(next) => { saved.clear(); setOutput(next); }} seconds={seconds} />
          {(!saved.result || outdated) && <MainActionButton onClick={save} busy={busy} busyLabel="Making the file...">Save recording</MainActionButton>}
          {saved.result && (
            <div className="space-y-3">
              <SaveResult href={saved.result.url} name={saved.result.name} label="Your recording is ready" saveLabel="Save" detail={saved.result.detail} outdated={outdated} />
              {!outdated && <audio controls src={saved.result.url} className="w-full" />}
              {!outdated && <StartOverButton onClick={again}>Record something new</StartOverButton>}
            </div>
          )}
        </>
      )}
      {message && <Note>{message}</Note>}
    </section>
  );
};
