import React, { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult, StartOverButton } from '../../common/SaveResult';
import { card, heading } from '../../common/PanelKit';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import { formatTime, type Channels } from '../../../lib/more/audio';
import type { AudioFormat } from '../../../lib/more/audioFormats';
import { OutputPicker, RATE, defaultOutput, makeOutput, previewBlob, readSound, smallButton, type Output } from './kit';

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
  /** The settings controls shown between the file and the file type. */
  controls?: (settings: Settings, set: (patch: Settings) => void, info: { seconds: number }) => React.ReactNode;
  /** Turns the sound into the new sound. */
  run: (sound: Channels, rate: number, settings: Settings) => Channels;
  /** A bitrate chosen by the tool from the settings and the length (the compress tool). */
  kbps?: (settings: Settings, seconds: number, sourceKbps: number) => number;
  /** Replaces the quality choice with a note under the picker. */
  sizeNote?: (settings: Settings, seconds: number, sourceKbps: number) => string;
  /** The tool does not change how it sounds (only the file), so there is nothing to listen to first. */
  noSample?: boolean;
  actionLabel: string;
  /** The line under the result, from the settings. */
  summary?: (settings: Settings) => string;
}

const AUDIO_ACCEPT = 'audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus,.flac,.amr';
const VIDEO_ACCEPT = 'video/*,.mp4,.mov,.mkv,.webm,.3gp,.m4v,.avi';
const MAX_OUTPUT_SECONDS = 40 * 60;

/** The page for every "pick a file, change it, save it" audio tool. The tool supplies its settings and what it does to the sound. */
export const FileTool: React.FC<{ config: FileToolConfig }> = ({ config }) => {
  const saved = useResultFile();
  const [file, setFile] = useState<{ name: string; size: number; channels: Channels; seconds: number } | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState<Settings>(config.initial);
  const [output, setOutput] = useState<Output>(defaultOutput(config.defaultFormat ?? config.formats[0] ?? 'mp3'));
  const [sample, setSample] = useState<string | null>(null);
  const [original, setOriginal] = useState<string | null>(null);
  const sampleUrl = useRef<string | null>(null);

  const key = JSON.stringify([file?.name, settings, output]);
  const outdated = saved.isOutdated(key);
  const set = (patch: Settings) => { saved.clear(); setSample(null); setSettings((current) => ({ ...current, ...patch })); };
  const seconds = file?.seconds ?? 0;
  const sourceKbps = file ? Math.round((file.size * 8) / Math.max(1, file.seconds) / 1000) : 0;
  const kbps = config.kbps ? config.kbps(settings, seconds, sourceKbps) : output.kbps;
  const effective: Output = { ...output, kbps };

  useEffect(() => { sampleUrl.current = sample; return () => { if (sample) URL.revokeObjectURL(sample); }; }, [sample]);
  useEffect(() => () => { if (original) URL.revokeObjectURL(original); }, [original]);

  const open = async (files: File[]) => {
    const chosen = files[0];
    if (!chosen) return;
    setReading(true); setMessage(''); saved.clear(); setSample(null);
    try {
      if (chosen.size > 600 * 1024 * 1024) throw new Error('This file is over 600 MB, which is too big to open in a browser.');
      const read = await readSound(chosen, (config.maxMinutes ?? 30) * 60);
      setFile({ name: chosen.name, size: chosen.size, channels: read.channels, seconds: read.seconds });
      setOriginal(URL.createObjectURL(chosen));
    } catch (problem) {
      setMessage(problem instanceof Error && problem.message.includes('limit') ? problem.message : `Could not read ${chosen.name}. ${config.video ? 'Use a normal video such as MP4 or MOV that has sound.' : 'Use a normal audio file such as MP3, M4A, WAV, OGG or a voice note.'}`);
    } finally { setReading(false); }
  };

  const process = (sound: Channels): Channels => {
    const result = config.run(sound, RATE, settings);
    if (result[0]!.length / RATE > MAX_OUTPUT_SECONDS) throw new Error('The result would be longer than 40 minutes. Choose a smaller number.');
    return result;
  };

  const listen = () => {
    if (!file) return;
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      try {
        const start = file.seconds > 40 ? Math.round(file.seconds / 2 - 7) * RATE : 0;
        const piece = file.channels.map((channel) => channel.subarray(start, start + 15 * RATE));
        const heard = process(piece);
        setSample(URL.createObjectURL(previewBlob(heard, RATE, 20)));
      } catch (problem) { setMessage(problem instanceof Error ? problem.message : 'Could not make the sample.'); } finally { setBusy(false); }
    }, 20);
  };

  const make = () => {
    if (!file) return;
    setBusy(true); setMessage('');
    window.setTimeout(() => {
      void (async () => {
        try {
          const heard = process(file.channels);
          const made = await makeOutput(heard, RATE, effective);
          const detail = `${formatTime(heard[0]!.length / RATE)} long, ${formatFileSize(made.bytes.length)}, ${made.label}${config.summary ? `. ${config.summary(settings)}` : ''}`;
          saved.set(bytesToBlob(made.bytes, made.mime), generateFileName(config.fileBase, made.extension, { base: file.name }), { key, detail });
        } catch (problem) {
          setMessage(problem instanceof Error && problem.message.length < 120 ? problem.message : 'Could not make the file. Try a shorter file or another file type.');
        } finally { setBusy(false); }
      })();
    }, 20);
  };

  const startOver = () => { saved.clear(); setFile(null); setOriginal(null); setSample(null); setMessage(''); setSettings(config.initial); };

  return (
    <section className="mx-auto min-w-0 space-y-4">
      {!file && <UploadNote>{config.intro} Nothing is uploaded; it all happens on your device.</UploadNote>}
      {!file ? (
        <FileDropZone accept={config.video ? VIDEO_ACCEPT : AUDIO_ACCEPT} readingPdf={reading} disabled={reading} onFiles={(files) => { void open(files); }} />
      ) : (
        <div className={`${card} space-y-2`}>
          <p className="break-all text-xs text-slate-700"><span className="font-bold text-slate-900">{file.name}</span> ({formatTime(file.seconds)}, {formatFileSize(file.size)})</p>
          {original && !config.video && <audio controls src={original} className="w-full" aria-label="Your original audio" />}
          <button type="button" onClick={startOver} className={smallButton}>Choose another file</button>
        </div>
      )}
      {file && config.controls && <div className={`${card} space-y-3`}>{config.controls(settings, set, { seconds })}</div>}
      {file && !config.noSample && (
        <div className={`${card} space-y-2`}>
          <h2 className={heading}>Listen first</h2>
          <p className="text-xs text-slate-600">Hear about 15 seconds from the middle with your settings, before the whole file is made.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={listen} disabled={busy} className={smallButton}><Play className="h-4 w-4" aria-hidden="true" />{busy ? 'Working...' : 'Make a sample'}</button>
          </div>
          {sample && <audio controls src={sample} className="w-full" aria-label="Sample with your settings" />}
        </div>
      )}
      {file && <OutputPicker formats={config.formats} value={effective} onChange={(next) => { saved.clear(); setOutput(next); }} seconds={seconds} fixedKbps={Boolean(config.kbps)} lockFormat={config.lockFormat} />}
      {file && config.sizeNote && <Note>{config.sizeNote(settings, seconds, sourceKbps)}</Note>}
      {file && (!saved.result || outdated) && <MainActionButton onClick={make} busy={busy} busyLabel="Making the file...">{config.actionLabel}</MainActionButton>}
      {saved.result && (
        <div className="space-y-3">
          <SaveResult href={saved.result.url} name={saved.result.name} label="Your audio is ready" saveLabel="Save" detail={saved.result.detail} outdated={outdated} />
          {!outdated && <audio controls src={saved.result.url} className="w-full" />}
          {!outdated && <StartOverButton onClick={startOver}>Start with another file</StartOverButton>}
        </div>
      )}
      {message && <Note>{message}</Note>}
    </section>
  );
};
