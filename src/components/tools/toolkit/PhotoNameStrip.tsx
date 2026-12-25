import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { CameraButton } from '../../common/CameraButton';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Slider } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, joinedIconButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { ConfirmButton } from '../shared/ConfirmButton';
import { PhotoStart } from '../photo/PhotoKit';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { canvasToBlob, loadBitmap, makeCanvas, saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';

const today = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };
const STRIPS = { white: { bg: '#ffffff', fg: '#111111' }, yellow: { bg: '#fde047', fg: '#111111' }, black: { bg: '#111111', fg: '#ffffff' } } as const;

/** Draws the photo with a strip of text under it (or over it) at the given size. */
function compose(bitmap: ImageBitmap, width: number, lines: string[], tone: keyof typeof STRIPS, share: number, place: 'bottom' | 'top'): HTMLCanvasElement {
  const photoH = Math.round((bitmap.height * width) / bitmap.width);
  const stripH = Math.round(photoH * share);
  const canvas = makeCanvas(width, photoH + stripH);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot edit the picture.');
  const top = place === 'top' ? stripH : 0;
  ctx.drawImage(bitmap, 0, top, width, photoH);
  const stripY = place === 'top' ? 0 : photoH;
  ctx.fillStyle = STRIPS[tone].bg;
  ctx.fillRect(0, stripY, width, stripH);
  ctx.fillStyle = STRIPS[tone].fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rows = lines.filter(Boolean);
  if (rows.length) {
    let size = Math.max(6, Math.floor(stripH / (rows.length * 1.35)));
    const font = (s: number) => `bold ${s}px Arial, Helvetica, sans-serif`;
    ctx.font = font(size);
    const widest = Math.max(...rows.map((row) => ctx.measureText(row).width));
    if (widest > width * 0.94) { size = Math.max(5, Math.floor(size * ((width * 0.94) / widest))); ctx.font = font(size); }
    const lineH = stripH / rows.length;
    rows.forEach((row, i) => ctx.fillText(row, width / 2, stripY + lineH * (i + 0.5)));
  }
  return canvas;
}

/** Shrinks quality, then size, until a JPEG is under the limit. Returns null if even a small picture is too big. */
async function jpegUnder(canvas: HTMLCanvasElement, maxKb: number): Promise<Blob> {
  let current = canvas;
  for (let round = 0; round < 8; round += 1) {
    for (const quality of [0.92, 0.85, 0.75, 0.65, 0.55, 0.45, 0.35]) {
      const blob = await canvasToBlob(current, 'image/jpeg', quality);
      if (blob.size <= maxKb * 1024) return blob;
    }
    const next = makeCanvas(current.width * 0.85, current.height * 0.85);
    next.getContext('2d')?.drawImage(current, 0, 0, next.width, next.height);
    current = next;
  }
  return canvasToBlob(current, 'image/jpeg', 0.3);
}

/** Add a name and date strip to a photo, the way some exam and application forms ask, then save it as a JPG under a size limit. */
export const PhotoNameStrip: React.FC = () => {
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [fileName, setFileName] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState(today());
  const [tone, setTone] = useState<keyof typeof STRIPS>('white');
  const [place, setPlace] = useState<'bottom' | 'top'>('bottom');
  const [share, setShare] = useState(18);
  const [width, setWidth] = useState('400');
  const [maxKb, setMaxKb] = useState('50');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const preview = useRef<HTMLCanvasElement>(null);

  const outWidth = Math.max(100, Math.min(3000, Math.floor(Number(width)) || 400));

  useEffect(() => {
    const el = preview.current;
    if (!el || !bitmap) return;
    const shown = compose(bitmap, Math.min(outWidth, 480), [name.trim(), date.trim()], tone, share / 100, place);
    el.width = shown.width; el.height = shown.height;
    el.getContext('2d')?.drawImage(shown, 0, 0);
  }, [bitmap, name, date, tone, share, place, outWidth]);

  const open = (file: File | undefined) => {
    if (!file) return;
    setMessage('');
    loadBitmap(file).then((b) => { setBitmap(b); setFileName(file.name); }).catch((e: unknown) => setMessage(e instanceof Error ? e.message : 'Could not open that photo.'));
  };

  /** Draws the photo with its name strip and returns the picture and its file name. Save and Share both use it. */
  const makePhoto = async (): Promise<{ blob: Blob; fileName: string } | null> => {
    if (!bitmap) return null;
    const canvas = compose(bitmap, outWidth, [name.trim(), date.trim()], tone, share / 100, place);
    const limit = Math.floor(Number(maxKb));
    const blob = limit >= 5 ? await jpegUnder(canvas, limit) : await canvasToBlob(canvas, 'image/jpeg', 0.92);
    return { blob, fileName: generateFileName('photo-with-name', 'jpg', { base: name || fileName }) };
  };

  const save = async () => {
    setBusy(true); setMessage('');
    try {
      const made = await makePhoto();
      if (!made) return;
      const blob = made.blob;
      saveBlob(blob, made.fileName);
      setMessage(`Saved ${formatBytes(blob.size)}.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save the photo.');
    } finally { setBusy(false); }
  };

  const now = { tone, place, share: String(share), width, maxKb };
  const active = STARTERS.namestrip.find((item) => Object.entries(item.values).every(([key, v]) => now[key as keyof typeof now] === v))?.id ?? '';
  const pick = (id: string) => {
    const item = STARTERS.namestrip.find((entry) => entry.id === id);
    if (item) { setTone(item.values.tone as keyof typeof STRIPS); setPlace(item.values.place as 'bottom' | 'top'); setShare(Number(item.values.share)); setWidth(item.values.width); setMaxKb(item.values.maxKb); }
  };
  const startAgain = () => { setBitmap(null); setFileName(''); setName(''); setDate(today()); setMessage(''); pick('exam'); };
  const buttonClass = 'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50';

  if (!bitmap) {
    return (
      <PhotoStart accept="image/*" onFiles={(files) => open(files[0])} error={message}>
        <div className="flex justify-center"><CameraButton onPhoto={open} className={buttonClass} /></div>
      </PhotoStart>
    );
  }

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.namestrip, active)} openAlways openOnDesktop rememberAs="namestrip-start">
            <StarterChoices starters={STARTERS.namestrip} active={active} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title="Name and date" summary={[name.trim() || 'Not added yet', date.trim()].filter(Boolean).join(' · ')} openAlways openOnDesktop rememberAs="namestrip-text">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">Name
                <input value={name} maxLength={40} onChange={(event) => setName(event.target.value)} placeholder="ASHA VERMA" className={fieldClass} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Date (as the form asks)
                <input value={date} maxLength={20} onChange={(event) => setDate(event.target.value)} className={fieldClass} />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className={buttonClass}>
                <ImagePlus className="h-4 w-4" aria-hidden="true" />Choose another photo
                <input type="file" accept="image/*" className="sr-only" onChange={(event) => { open(event.target.files?.[0]); event.target.value = ''; }} />
              </label>
              <CameraButton onPhoto={open} className={buttonClass} />
            </div>
          </MakerSection>
          <MakerSection step={3} title="Strip" summary={`${tone} · ${place === 'bottom' ? 'below' : 'above'} · ${share}%`} openOnDesktop rememberAs="namestrip-strip">
            <div className="space-y-3">
              <ChoiceButtons label="Strip colour" value={tone} onChange={(v) => setTone(v as keyof typeof STRIPS)} options={[{ value: 'white', label: 'White' }, { value: 'yellow', label: 'Yellow' }, { value: 'black', label: 'Black' }]} />
              <ChoiceButtons label="Strip position" value={place} onChange={(v) => setPlace(v as 'bottom' | 'top')} options={[{ value: 'bottom', label: 'Below the photo' }, { value: 'top', label: 'Above the photo' }]} />
              <Slider label="Strip height (share of the photo)" value={share} min={10} max={30} step={1} unit="%" onChange={setShare} />
            </div>
          </MakerSection>
          <MakerSection step={4} title="Size and file limit" summary={`${outWidth} px wide${Number(maxKb) >= 5 ? ` · under ${maxKb} KB` : ''}`} openOnDesktop rememberAs="namestrip-size">
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              <label className="text-xs font-semibold text-slate-700">Width in pixels
                <input type="number" inputMode="numeric" min={100} max={3000} value={width} onChange={(event) => setWidth(event.target.value)} className={fieldClass} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Keep under (KB, blank for none)
                <input type="number" inputMode="numeric" min={5} value={maxKb} onChange={(event) => setMaxKb(event.target.value)} className={fieldClass} />
              </label>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Forms differ on the strip size, colour, wording and date format, so follow your own form\'s instructions and check the result before you upload it.',
            'The JPG is made smaller in quality first, then in size, until it is under the limit.',
            'Your photo is processed in this browser and never uploaded.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${outWidth} px wide JPG`}
            actions={(
              <MakerActions
                onDownload={() => void save()}
                busy={busy}
                mainLabel="Download JPG"
                share={<ShareFileButton iconOnly className={joinedIconButton} getFile={async () => { const made = await makePhoto(); return made ? toFile(made.blob, made.fileName) : null; }} />}
              />
            )}
            extras={<span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>}
          >
            <div className="flex min-h-64 items-center justify-center">
              <canvas ref={preview} className="mx-auto block h-auto max-h-[calc(100vh-20rem)] w-auto max-w-full" aria-label="Preview of the photo with the name strip" />
            </div>
            {message && <p role="status" className="text-xs text-slate-700">{message}</p>}
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default PhotoNameStrip;
