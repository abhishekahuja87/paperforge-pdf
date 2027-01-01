import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, FolderOpen, Image as ImageIcon, Monitor, Pause, Play, Save } from 'lucide-react';
import { openBoardFile, saveBoardFile, type BoardKind, type OpenedBoard } from '../../../lib/board/boardFile';
import { forFile, HANG, showPictures, showSeconds, showVideo, type Hang, type Show } from '../../../lib/board/show';
import { saveBlob } from '../../../lib/images/canvas';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { ArrowSteps } from '../../common/ArrowSteps';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { ChoiceButtons } from '../../common/FieldKit';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { MediaPanel, mediaSecond } from '../media/MediaLayout';
import { BoardCanvas } from './BoardCanvas';

/** How the TV hangs and how long the video is. */
export interface TvChoice { hang: Hang; minutes: number }
export const TV_START: TvChoice = { hang: 'wide', minutes: 15 };
export const readTv = (value: unknown): TvChoice => { const v = (typeof value === 'object' && value ? value : {}) as Partial<TvChoice>; return { hang: HANG.some((h) => h.value === v.hang) ? v.hang! : 'wide', minutes: [0, 5, 15, 30].includes(v.minutes as number) ? v.minutes! : 15 }; };
export const secondsText = (seconds: number): string => (seconds < 90 ? `${Math.round(seconds)} seconds` : `${Math.round(seconds / 6) / 10} minutes`);
export const tvSummary = (tv: TvChoice): string => HANG.find((h) => h.value === tv.hang)!.label;

/** The inside of the "On the TV" step. Every button that makes, saves or opens a file is in the panel. */
export const TvFields: React.FC<{ tv: TvChoice; onChange: (tv: TvChoice) => void }> = ({ tv, onChange }) => (
  <div className="space-y-4">
    <div><p className="mb-1.5 text-xs font-semibold text-slate-700">How does the TV hang?</p>
      <ChoiceButtons label="How the TV hangs" value={tv.hang} onChange={(hang) => onChange({ ...tv, hang: hang as Hang })} options={HANG} />
      {tv.hang !== 'wide' && <p className="mt-1.5 text-xs text-slate-500">{tv.hang === 'upright' ? 'The file is 1080 x 1920, for a TV that turns the picture itself.' : 'The file is turned on its side, so it stands straight on a TV that hangs on its side. Upside down? Choose the other way.'}</p>}
    </div>
    <ArrowSteps rows={[
      { label: 'Pen drive', steps: ['Video or Images', 'Copy it to the pen drive', 'Plug it into the TV', 'Source or USB on the remote', 'Open it', 'Repeat on'] },
      { label: 'Cable', steps: ['Join laptop and TV (HDMI)', 'Show on screen'] },
      { label: 'Other computer', steps: ['Save a copy', 'Send the ZIP', 'Open this page there', 'Open a copy', 'Show on screen'] },
    ]} />
    <p className="text-xs text-slate-500">A TV plays the video or the images. It cannot open the saved copy (.zip), which is for another computer.</p>
  </div>
);

const LENGTHS = [{ value: 0, label: 'One round' }, { value: 5, label: '5 min' }, { value: 15, label: '15 min' }, { value: 30, label: '30 min' }];
/** A button of the file rows: three of them fit side by side, on a phone too. */
const fileButton = mediaSecond.replace('px-4', 'px-2').replace('gap-2', 'gap-1.5') + ' max-sm:[&>svg]:hidden';
type FileKind = 'video' | 'pictures' | 'copy';

const arrow = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50';

interface Props {
  show: Show; index: number; onIndex: (index: number) => void;
  tv: TvChoice; onTv: (tv: TvChoice) => void;
  /** The start of the file name, such as the shop name. */
  name: string;
  /** What is missing before there is a board to show. */
  empty?: string;
  onShow: () => void;
  onClear: () => void;
  /** The board for a saved copy: what is kept, its videos, and how an opened one is taken over (false when it cannot be read). */
  copy: { kind: BoardKind; saved: unknown; videos?: () => Array<{ id: string; file: File }>; onOpen: (opened: OpenedBoard) => boolean };
  /** The number of things on the board, such as "9 items". */
  count: string;
}

/** The right-hand side of the menu and notice boards: the live preview, Show on screen, and the file for the pen drive. */
export const BoardPanel: React.FC<Props> = ({ show, index, onIndex, tv, onTv, name, empty, onShow, onClear, copy, count }) => {
  const [playing, setPlaying] = useState(false), [busy, setBusy] = useState(false), [progress, setProgress] = useState(0), [error, setError] = useState(''), [working, setWorking] = useState<FileKind>('video'), [said, setSaid] = useState(''), input = useRef<HTMLInputElement>(null);
  const [made, setMade] = useState<{ kind: FileKind; saved: unknown; url: string; name: string; detail: string; show: Show; tv: TvChoice; title: string; label: string; save: string } | null>(null);
  const stop = useRef<AbortController | null>(null), url = useRef('');
  useEffect(() => () => { stop.current?.abort(); if (url.current) URL.revokeObjectURL(url.current); }, []);
  const total = show.scenes.length, at = Math.min(index, Math.max(0, total - 1)), tall = tv.hang !== 'wide', outdated = !!made && (made.kind === 'copy' ? made.saved !== copy.saved : made.show !== show || made.tv.hang !== tv.hang || made.title !== name || (made.kind === 'video' && made.tv.minutes !== tv.minutes));
  // Videos in notices run while the preview plays, and stand still otherwise.
  useEffect(() => { show.scenes.forEach((scene, i) => { const video = scene.kind === 'notice' ? scene.video : undefined; if (!video || busy) return; if (playing && i === at) void video.play().catch(() => undefined); else video.pause(); }); }, [show, playing, at, busy]);
  const go = (by: number) => { setPlaying(false); onIndex((at + by + total) % total); };
  const make = async (kind: FileKind) => {
    setError(''); setSaid(''); setWorking(kind); setBusy(true); setProgress(0); setPlaying(false); const control = new AbortController(); stop.current = control;
    try {
      let file: { blob: Blob; name: string; label: string; save: string; detail: string };
      if (kind === 'copy') { const zip = await saveBoardFile(copy.kind, name, copy.saved, copy.videos?.()); file = { ...zip, label: 'Your copy is downloaded', save: 'Save again', detail: `${formatFileSize(zip.blob.size)}, for another computer` }; }
      else {
        const shape = tv.hang === 'upright' ? '1080 x 1920' : '1920 x 1080';
        if (kind === 'video') { const video = await showVideo(forFile(show), tv.hang, name, tv.minutes, setProgress, control.signal); if (!video) return; file = { ...video, label: 'Your TV video is downloaded', save: 'Save again', detail: `${secondsText(video.seconds)}, ${formatFileSize(video.blob.size)}, ${shape}${video.mp4 ? '' : '. This browser made a WebM file, which many TVs do not play. Use Chrome or Edge for MP4.'}` }; }
        else { const pictures = await showPictures(forFile(show), tv.hang, name, setProgress), many = pictures.count > 1, size = `${formatFileSize(pictures.blob.size)}, ${shape}`; file = { ...pictures, label: many ? `Your ${pictures.count} images are downloaded` : 'Your image is downloaded', save: 'Save again', detail: many ? `${formatFileSize(pictures.blob.size)}. Unzip, then copy to the drive.` : size }; }
      }
      if (url.current) URL.revokeObjectURL(url.current); url.current = URL.createObjectURL(file.blob);
      saveBlob(file.blob, file.name); // one tap is enough; the banner below offers the same file again
      setMade({ kind, saved: copy.saved, url: url.current, name: file.name, show, tv, title: name, label: file.label, save: file.save, detail: file.detail });
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'The file could not be made. Please try again.'); } finally { setBusy(false); }
  };
  const open = async (file: File) => {
    setError(''); setSaid('');
    try { if (!copy.onOpen(await openBoardFile(copy.kind, file))) throw new Error('The board in this file cannot be read.'); setMade(null); setSaid(`${file.name} is open. Tap Show on screen to start it.`); } catch (reason) { setError(reason instanceof Error ? reason.message : 'This file could not be opened.'); }
  };
  const ready = made && !outdated ? made.kind : '', fileLook = (kind: FileKind) => `${fileButton} ${ready === kind ? '!border-orange-700 !bg-orange-50 !text-orange-900' : ''}`;
  const canvas = (large: boolean) => <BoardCanvas show={show} index={at} playing={playing} onEnd={() => onIndex((at + 1) % total)} className="block rounded-lg shadow" style={tall ? { height: large ? 'calc(100vh - 6rem)' : made ? 'clamp(14rem, calc(100vh - 32rem), 30rem)' : 'min(52vh, 30rem)', aspectRatio: '9 / 16', marginInline: 'auto' } : { width: large ? 'min(100%, calc((100vh - 6rem) * 16 / 9))' : '100%', aspectRatio: '16 / 9', marginInline: 'auto' }} />;
  return (
    <MediaPanel error={error} large={total ? canvas(true) : undefined} largeTitle={name || 'Your board'}
      action={<>
        <MainActionButton onClick={onShow} disabled={!total || busy}><Monitor className="h-4 w-4" aria-hidden="true" />Show on screen</MainActionButton>
        {!busy && <div role="group" aria-label="Files for the TV">
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Download for the TV or a pen drive</p>
          <div className="grid grid-cols-3 gap-2">
            <div className={`col-span-2 flex min-h-10 overflow-hidden rounded-lg border focus-within:border-orange-700 ${ready === 'video' ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-300 bg-white text-slate-800'}`}>
              <button type="button" disabled={!total} onClick={() => void make('video')} className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-2 text-xs font-semibold hover:bg-slate-900/5 disabled:opacity-40 max-sm:[&>svg]:hidden"><Film className="h-4 w-4 shrink-0" aria-hidden="true" />Video MP4</button>
              <select aria-label="Length of the video" title="Length of the video" value={tv.minutes} onChange={(event) => onTv({ ...tv, minutes: Number(event.target.value) })} className="shrink-0 cursor-pointer border-l border-slate-300 bg-transparent px-2 text-xs font-semibold outline-none hover:bg-slate-900/5">{LENGTHS.map((length) => <option key={length.value} value={length.value}>{length.label}</option>)}</select>
            </div>
            <button type="button" disabled={!total} onClick={() => void make('pictures')} className={fileLook('pictures')}><ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />{total > 1 ? 'Images JPG' : 'Image JPG'}</button>
          </div>
        </div>}
        {busy && <div className="flex items-center gap-3"><div className="min-w-0 flex-1"><p role="status" className="mb-1 text-xs text-slate-600">{working === 'copy' ? 'Making the copy…' : `Making the ${working === 'video' ? 'video' : 'images'}… ${Math.round(progress * 100)}%`}</p><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-orange-700" style={{ width: `${progress * 100}%` }} /></div></div>{working === 'video' && <button type="button" onClick={() => stop.current?.abort()} className={mediaSecond}>Stop</button>}</div>}
      </>}
      extras={<>
        {made && !busy && <SaveResult href={made.url} name={made.name} label={made.label} saveLabel={made.save} outdated={outdated} detail={outdated ? undefined : made.detail} />}
        {said && <p role="status" className="text-xs font-semibold text-green-800">{said}</p>}
        <div className="grid grid-cols-3 gap-2 [&>button]:ml-0 [&>button]:w-full [&>button]:justify-center [&>button]:px-2 max-sm:[&_svg]:hidden">
          <button type="button" disabled={busy || !total} title="Save the whole board as a ZIP, to open it here or on another computer" onClick={() => void make('copy')} className={fileLook('copy')}><Save className="h-4 w-4 shrink-0" aria-hidden="true" />Save a copy</button>
          <button type="button" disabled={busy} title="Open a ZIP made with Save a copy" onClick={() => input.current?.click()} className={fileButton}><FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />Open a copy</button>
          <ClearSavedButton compact slim onClear={onClear} />
          <input ref={input} type="file" accept=".zip,application/zip" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { const file = event.target.files?.[0]; if (file) void open(file); event.target.value = ''; }} />
        </div>
      </>}>
      {total ? canvas(false) : <p className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-600">{empty}</p>}
      {total > 0 && <div className="flex items-center gap-2 text-xs text-slate-600">
        <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the preview' : 'Play the preview'} className={arrow}>{playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}</button>
        <span className="min-w-0 flex-1">{count}, {total} {total === 1 ? 'screen' : 'screens'}, {secondsText(showSeconds(show))} a round</span>
        {total > 1 && <><button type="button" aria-label="Previous screen" onClick={() => go(-1)} className={arrow}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button><span className="tabular-nums">{at + 1} / {total}</span><button type="button" aria-label="Next screen" onClick={() => go(1)} className={arrow}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button></>}
      </div>}
    </MediaPanel>
  );
};
