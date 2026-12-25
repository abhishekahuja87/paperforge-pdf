import React, { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
import { MainActionButton } from '../../common/MainActionButton';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { SaveResult } from '../../common/SaveResult';
import { ConfirmButton } from '../shared/ConfirmButton';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import { encodeWav, formatTime, type Channels } from '../../../lib/more/audio';
import { FORMATS, type AudioFormat } from '../../../lib/more/audioFormats';
import { MediaFileBar, MediaLayout, MediaPanel, MediaStartCard } from '../media/MediaLayout';
import { SwapPlayer } from '../media/SwapPlayer';
import { OutputPicker, OutputQuickStart, RATE, defaultOutput, estimateOutput, isLossy, makeOutput, previewBlob, readSound, sampleTune, type Output } from './kit';

export type Settings = Record<string, number | boolean | string>;

export interface FileToolConfig {
  /** Start of the saved file name, for example "faster". */
  fileBase: string;
  intro: string;
  /** Accept video files too. */
  video?: boolean;
  /** Longest input in minutes (slow effects stay shorter). */
  maxMinutes?: number;
  initial: Settings;
  formats: AudioFormat[];
  defaultFormat?: AudioFormat;
  lockFormat?: boolean;
  /** The heading of the settings section, for example "Speed". */
  controlsTitle?: string;
  /** The settings controls, in the first numbered section. */
  controls?: (settings: Settings, set: (patch: Settings) => void, info: { seconds: number }) => React.ReactNode;
  /** Turns the sound into the new sound. */
  run: (sound: Channels, rate: number, settings: Settings) => Channels;
  /** Lighter settings for the live sample (the looper repeats only as often as the sample needs). */
  previewSettings?: (settings: Settings, pieceSeconds: number) => Settings;
  /** A bitrate chosen by the tool from the settings and the length (the compress tool). */
  kbps?: (settings: Settings, seconds: number, sourceKbps: number) => number;
  /** Replaces the quality choice with a note under the picker. */
  sizeNote?: (settings: Settings, seconds: number, sourceKbps: number) => string;
  /** The tool does not change how it sounds (only the file), so there is nothing to listen to first. */
  noSample?: boolean;
  actionLabel: string;
  /** The line under the result, and the summary of the settings section, from the settings. */
  summary?: (settings: Settings) => string;
}

const AUDIO_ACCEPT = 'audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus,.flac,.amr';
const VIDEO_ACCEPT = 'video/*,.mp4,.mov,.mkv,.webm,.3gp,.m4v,.avi';
const MAX_OUTPUT_SECONDS = 40 * 60;
/** How much of the file the live sample uses. */
const PIECE_SECONDS = 15;

interface Loaded { name: string; size: number; channels: Channels; seconds: number }

/** The page for every "pick a file, change it, save it" audio tool. The tool supplies its settings and what it does to the sound. */
export const FileTool: React.FC<{ config: FileToolConfig }> = ({ config }) => {
  const saved = useResultFile();
  const [file, setFile] = useState<Loaded | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState<Settings>(config.initial);
  const [output, setOutput] = useState<Output>(defaultOutput(config.defaultFormat ?? config.formats[0] ?? 'mp3'));
  const [sample, setSample] = useState<{ url: string; key: string } | null>(null);
  const [sampleProblem, setSampleProblem] = useState('');
  const [original, setOriginal] = useState<string | null>(null);
  const [hear, setHear] = useState<'after' | 'before'>('after');

  const settingsKey = JSON.stringify(settings);
  const key = JSON.stringify([file?.name, file?.size, settings, output]);
  const outdated = saved.isOutdated(key);
  const set = (patch: Settings) => setSettings((current) => ({ ...current, ...patch }));
  const seconds = file?.seconds ?? 0;
  const sourceKbps = file ? Math.round((file.size * 8) / Math.max(1, file.seconds) / 1000) : 0;
  const kbps = config.kbps ? config.kbps(settings, seconds, sourceKbps) : output.kbps;
  const effective: Output = { ...output, kbps };
  const formatLabel = FORMATS.find((item) => item.id === effective.format)?.label ?? effective.format.toUpperCase();
  const live = Boolean(file) && !config.noSample;

  // The part of the file the live sample is made from: about 15 seconds from the middle of a long file, or the start of a short one.
  const piece = useMemo(() => {
    if (!file) return null;
    const start = file.seconds > 40 ? Math.round(file.seconds / 2 - 7) * RATE : 0;
    return file.channels.map((channel) => channel.subarray(start, start + PIECE_SECONDS * RATE));
  }, [file]);
  const before = useMemo(() => (piece && !config.noSample ? URL.createObjectURL(previewBlob(piece, RATE, PIECE_SECONDS)) : null), [piece, config.noSample]);
  useEffect(() => () => { if (before) URL.revokeObjectURL(before); }, [before]);
  useEffect(() => () => { if (sample) URL.revokeObjectURL(sample.url); }, [sample]);
  useEffect(() => () => { if (original) URL.revokeObjectURL(original); }, [original]);

  // The live sample follows every change of the settings, a moment after the last one.
  useEffect(() => {
    if (!piece || config.noSample) return undefined;
    const id = window.setTimeout(() => {
      try {
        const chosen = JSON.parse(settingsKey) as Settings;
        const used = config.previewSettings ? config.previewSettings(chosen, piece[0]!.length / RATE) : chosen;
        const heard = config.run(piece, RATE, used);
        setSample({ url: URL.createObjectURL(previewBlob(heard, RATE, 20)), key: settingsKey });
        setSampleProblem('');
      } catch (problem) {
        setSampleProblem(problem instanceof Error ? problem.message : 'Could not make the sample.');
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [piece, settingsKey, config]);
  const sampling = live && (!sample || sample.key !== settingsKey) && !sampleProblem;

  const load = (loaded: Loaded, url: string) => {
    saved.clear(); setSample(null); setSampleProblem(''); setHear('after');
    setFile(loaded);
    setOriginal(url);
  };

  const open = async (files: File[]) => {
    const chosen = files[0];
    if (!chosen) return;
    setReading(true); setMessage('');
    try {
      if (chosen.size > 600 * 1024 * 1024) throw new Error('This file is over 600 MB, which is too big to open in a browser.');
      const read = await readSound(chosen, (config.maxMinutes ?? 30) * 60);
      load({ name: chosen.name, size: chosen.size, channels: read.channels, seconds: read.seconds }, URL.createObjectURL(chosen));
    } catch (problem) {
      setMessage(problem instanceof Error && problem.message.includes('limit') ? problem.message : `Could not read ${chosen.name}. ${config.video ? 'Use a normal video such as MP4 or MOV that has sound.' : 'Use a normal audio file such as MP3, M4A, WAV, OGG or a voice note.'}`);
    } finally { setReading(false); }
  };

  const openSample = () => {
    const channels = sampleTune(RATE);
    const bytes = encodeWav(channels, RATE);
    load({ name: 'sample-tune.wav', size: bytes.length, channels, seconds: channels[0]!.length / RATE }, URL.createObjectURL(bytesToBlob(bytes, 'audio/wav')));
  };

  const make = () => {
    if (!file) return;
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      void (async () => {
        try {
          const heard = config.run(file.channels, RATE, settings);
          if (heard[0]!.length / RATE > MAX_OUTPUT_SECONDS) throw new Error('The result would be longer than 40 minutes. Choose a smaller number.');
          const made = await makeOutput(heard, RATE, effective);
          const detail = `${formatTime(heard[0]!.length / RATE)} long, ${formatFileSize(made.bytes.length)}, ${made.label}${config.summary ? `. ${config.summary(settings)}` : ''}`;
          saved.set(bytesToBlob(made.bytes, made.mime), generateFileName(config.fileBase, made.extension, { base: file.name }), { key, detail });
        } catch (problem) {
          setMessage(problem instanceof Error && problem.message.length < 120 ? problem.message : 'Could not make the file. Try a shorter file or another file type.');
        } finally { setBusy(false); }
      })();
    }, 20);
  };

  const startOver = () => { saved.clear(); setFile(null); setOriginal(null); setSample(null); setSampleProblem(''); setMessage(''); setSettings(config.initial); setOutput(defaultOutput(config.defaultFormat ?? config.formats[0] ?? 'mp3')); };

  if (!file) {
    return (
      <MediaStartCard>
        <FileDropZone accept={config.video ? VIDEO_ACCEPT : AUDIO_ACCEPT} readingPdf={reading} disabled={reading} onFiles={(files) => { void open(files); }}
          onSample={config.video ? undefined : openSample} sampleLabel="No file handy? Try a sample tune" />
        {message && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-800">{message}</p>}
        <UploadNote>{config.intro} Nothing is uploaded; it all happens on your device.</UploadNote>
      </MediaStartCard>
    );
  }

  let step = 0;
  const outputSummary = [formatLabel, isLossy(effective.format) ? `${kbps} kbps` : '', effective.mono ? 'mono' : 'stereo', `about ${formatFileSize(estimateOutput(effective, seconds))}`].filter(Boolean).join(' · ');
  const notes = [
    'Everything happens in this browser. Your file is not uploaded.',
    live ? `The live sample is about ${PIECE_SECONDS} seconds ${seconds > 40 ? 'from the middle of the file' : 'from the start'}, so you can hear your settings at once. Save makes the whole file.` : '',
    `Files up to ${config.maxMinutes ?? 30} minutes long can be opened here; longer ones may be too big for a phone's memory.`,
  ];

  return (
    <MediaLayout
      options={<>
        <MediaFileBar name={file.name} facts={[formatTime(file.seconds), formatFileSize(file.size)]} video={config.video} onChange={startOver} />
        {/* Quick start: ready file settings. */}
        <OutputQuickStart step={++step} formats={config.formats} base={config.defaultFormat ?? config.formats[0] ?? 'mp3'} lockFormat={config.lockFormat} value={output} onChange={setOutput} rememberAs={`${config.fileBase}-start`} />
        {config.controls && (
          <MakerSection step={++step} title={config.controlsTitle ?? 'Settings'} summary={config.summary?.(settings)} openAlways openOnDesktop rememberAs={`${config.fileBase}-settings`}>
            <div className="space-y-3">{config.controls(settings, set, { seconds })}</div>
          </MakerSection>
        )}
        <MakerSection step={++step} title="File type and size" summary={outputSummary} openAlways={!config.controls} openOnDesktop rememberAs={`${config.fileBase}-output`}>
          <div className="space-y-3">
            <OutputPicker bare formats={config.formats} value={effective} onChange={setOutput} seconds={seconds} fixedKbps={Boolean(config.kbps)} lockFormat={config.lockFormat} />
            {config.sizeNote && <Note>{config.sizeNote(settings, seconds, sourceKbps)}</Note>}
          </div>
        </MakerSection>
        <ToolNotes folded items={notes} />
      </>}
      panel={(
        <MediaPanel
          title={live ? 'Live preview' : 'Your file'}
          status={live ? (sampling ? <span className="inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />Updating the sample</span> : `${PIECE_SECONDS}-second sample`) : formatTime(file.seconds)}
          error={sampleProblem || message || undefined}
          action={<MainActionButton onClick={make} busy={busy} busyLabel="Making the file...">{config.actionLabel}</MainActionButton>}
          extras={<>
            {saved.result && (
              <div className="space-y-2">
                <SaveResult href={saved.result.url} name={saved.result.name} label="Your audio is ready" saveLabel="Save" detail={saved.result.detail} outdated={outdated} />
                {!outdated && <audio controls src={saved.result.url} className="w-full" aria-label="The finished audio" />}
              </div>
            )}
            <ConfirmButton label="Start again" onConfirm={startOver} />
          </>}
        >
          {live ? (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <ChoiceButtons label="Listen to" value={hear} onChange={(value) => setHear(value as 'after' | 'before')} options={[{ value: 'after', label: 'With your settings' }, { value: 'before', label: 'Original' }]} />
              {hear === 'after'
                ? (sample ? <SwapPlayer src={sample.url} label="Sample with your settings" /> : <div className="flex h-[54px] items-center justify-center text-xs text-slate-500">Making the sample…</div>)
                : (before && <SwapPlayer src={before} label="The same part of the original" />)}
              <p className="text-xs text-slate-500">Change a setting and the sample updates while it plays. Switch to Original to compare.</p>
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              {original && (config.video
                ? <video controls playsInline src={original} className="max-h-64 w-full rounded-lg bg-black" aria-label="Your video" />
                : <audio controls src={original} className="w-full" aria-label="Your original audio" />)}
            </div>
          )}
          <p className="text-xs text-slate-600">You will get {formatLabel}{isLossy(effective.format) ? ` at ${kbps} kbps` : ''}, about <span className="font-bold text-slate-900">{formatFileSize(estimateOutput(effective, seconds))}</span>.</p>
        </MediaPanel>
      )}
    />
  );
};
