import React, { useEffect, useRef, useState } from 'react';
import { ColorField } from '../../common/ColorPicker';
import { ArrowDown, ArrowUp, Download, ImagePlus, Trash2 } from 'lucide-react';
import { CameraButton } from '../../common/CameraButton';
import { ChoiceButtons } from '../../common/FieldKit';
import { Slider } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, actionButton, joinedIconButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { ConfirmButton } from '../shared/ConfirmButton';
import { PhotoStart } from '../photo/PhotoKit';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { canvasToBlob, coverRect, loadBitmap, makeCanvas, saveBlob } from '../../../lib/images/canvas';
import { generateFileName } from '../../../lib/pdf/naming';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';

const CANVASES = [
  { id: 'square', label: 'Square post', w: 1080, h: 1080 },
  { id: 'story', label: 'Story (9:16)', w: 1080, h: 1920 },
  { id: 'a4p', label: 'A4 portrait', w: 1654, h: 2339 },
  { id: 'a4l', label: 'A4 landscape', w: 2339, h: 1654 },
];
const MAX = 9;
type Cell = { x: number; y: number; w: number; h: number };

/** Cells as fractions of the canvas. "grid" is rows by columns; "feature" gives the first picture half the space. */
function cells(n: number, layout: 'grid' | 'feature', ratio: number): Cell[] {
  if (layout === 'feature' && n >= 3) {
    const rest = n - 1;
    const out: Cell[] = [{ x: 0, y: 0, w: 0.6, h: 1 }];
    for (let i = 0; i < rest; i += 1) out.push({ x: 0.6, y: i / rest, w: 0.4, h: 1 / rest });
    return out;
  }
  const cols = Math.max(1, Math.round(Math.sqrt(n * ratio)));
  const rows = Math.ceil(n / cols);
  const out: Cell[] = [];
  for (let i = 0; i < n; i += 1) {
    const r = Math.floor(i / cols); const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    out.push({ x: (i - r * cols) / inRow, y: r / rows, w: 1 / inRow, h: 1 / rows });
  }
  return out;
}

/** Join two to nine photos into one picture for a post, a story or a print. */
export const PhotoCollageMaker: React.FC = () => {
  const [photos, setPhotos] = useState<ImageBitmap[]>([]);
  const [canvasId, setCanvasId] = useState('square');
  const [layout, setLayout] = useState<'grid' | 'feature'>('grid');
  const [gap, setGap] = useState(12);
  const [round, setRound] = useState(0);
  const [bg, setBg] = useState('#ffffff');
  const [message, setMessage] = useState('');
  const view = useRef<HTMLCanvasElement>(null);
  const size = CANVASES.find((c) => c.id === canvasId) ?? CANVASES[0]!;

  const draw = (): HTMLCanvasElement => {
    const out = makeCanvas(size.w, size.h);
    const ctx = out.getContext('2d');
    if (!ctx) return out;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, out.width, out.height);
    const g = gap;
    cells(photos.length, layout, size.w / size.h).forEach((cell, i) => {
      const bmp = photos[i]; if (!bmp) return;
      const x = cell.x * size.w + g / 2 + (cell.x === 0 ? g / 2 : 0); const y = cell.y * size.h + g / 2 + (cell.y === 0 ? g / 2 : 0);
      const w = cell.w * size.w - g - (cell.x === 0 ? g / 2 : 0) - (cell.x + cell.w >= 0.999 ? g / 2 : 0);
      const h = cell.h * size.h - g - (cell.y === 0 ? g / 2 : 0) - (cell.y + cell.h >= 0.999 ? g / 2 : 0);
      const r = coverRect(bmp.width, bmp.height, w, h);
      ctx.save(); ctx.beginPath();
      if (round > 0) ctx.roundRect(x, y, w, h, round); else ctx.rect(x, y, w, h);
      ctx.clip(); ctx.drawImage(bmp, r.sx, r.sy, r.sw, r.sh, x, y, w, h); ctx.restore();
    });
    return out;
  };

  useEffect(() => {
    const el = view.current; if (!el || photos.length === 0) return;
    const full = draw(); const scale = Math.min(1, 640 / full.width);
    el.width = Math.round(full.width * scale); el.height = Math.round(full.height * scale);
    el.getContext('2d')?.drawImage(full, 0, 0, el.width, el.height);
  }, [photos, canvasId, layout, gap, round, bg]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (i: number, by: number) => setPhotos((all) => { const next = [...all]; const [m] = next.splice(i, 1); next.splice(i + by, 0, m!); return next; });

  const addFiles = async (files: File[]) => {
    const added: ImageBitmap[] = [];
    for (const file of files.slice(0, MAX - photos.length)) { try { added.push(await loadBitmap(file)); } catch { setMessage('One file could not be read as a picture.'); } }
    if (files.length > MAX - photos.length) setMessage(`Up to ${MAX} photos.`);
    if (added.length) setPhotos((all) => [...all, ...added]);
  };

  const now = { canvas: canvasId, layout, gap: String(gap), round: String(round) };
  const active = STARTERS.collage.find((item) => Object.entries(item.values).every(([key, v]) => now[key as keyof typeof now] === v))?.id ?? '';
  const pick = (id: string) => {
    const item = STARTERS.collage.find((entry) => entry.id === id);
    if (item) { setCanvasId(item.values.canvas); setLayout(item.values.layout as 'grid' | 'feature'); setGap(Number(item.values.gap)); setRound(Number(item.values.round)); }
  };
  const startAgain = () => { setPhotos([]); setMessage(''); pick('post'); setBg('#ffffff'); };
  const buttonClass = 'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50';
  const iconClass = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40';
  const makeJpg = async () => canvasToBlob(draw(), 'image/jpeg', 0.92);

  if (photos.length === 0) {
    return (
      <PhotoStart accept="image/*" multiple samples={4} onFiles={(files) => void addFiles(files)} error={message}>
        <div className="flex justify-center"><CameraButton onPhoto={(file) => void addFiles([file])} className={buttonClass} /></div>
        <p className="text-center text-xs text-slate-500">Choose two to nine photos. You can add more, change the order and remove photos afterwards.</p>
      </PhotoStart>
    );
  }

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.collage, active)} openAlways openOnDesktop rememberAs="collage-start">
            <StarterChoices starters={STARTERS.collage} active={active} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title={`Photos (${photos.length} of ${MAX})`} summary={`${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`} openAlways openOnDesktop rememberAs="collage-photos">
            <ul className="grid gap-2 sm:grid-cols-2">
              {photos.map((_, i) => (
                <li key={i} className="flex min-h-10 items-center justify-between rounded-lg border border-slate-200 px-3 text-xs">
                  <span className="font-semibold text-slate-700">Photo {i + 1}{i === 0 && layout === 'feature' ? ' (big)' : ''}</span>
                  <span className="flex gap-1">
                    <button type="button" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)} className={iconClass}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" aria-label={`Move photo ${i + 1} later`} disabled={i === photos.length - 1} onClick={() => move(i, 1)} className={iconClass}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((all) => all.filter((__, k) => k !== i))} className={`${iconClass} text-red-800`}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className={buttonClass}>
                <ImagePlus className="h-4 w-4" aria-hidden="true" />Add photos
                <input type="file" accept="image/*" multiple disabled={photos.length >= MAX} className="sr-only" onChange={async (event) => { const files = Array.from(event.target.files ?? []); event.target.value = ''; await addFiles(files); }} />
              </label>
              <CameraButton onPhoto={(file) => void addFiles([file])} className={buttonClass} />
            </div>
            {photos.length < 2 && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Add at least one more photo to make a collage.</p>}
          </MakerSection>
          <MakerSection step={3} title="Look" summary={`${size.label} · ${layout === 'grid' ? 'even grid' : 'one big photo'} · ${gap} px gaps${round ? ` · ${round} px corners` : ''}`} openOnDesktop rememberAs="collage-look">
            <div className="space-y-3">
              <ChoiceButtons label="Size" value={canvasId} onChange={setCanvasId} options={CANVASES.map((c) => ({ value: c.id, label: c.label }))} />
              <ChoiceButtons label="Layout" value={layout} onChange={(v) => setLayout(v as 'grid' | 'feature')} options={[{ value: 'grid', label: 'Even grid' }, { value: 'feature', label: 'One big photo (3 or more)' }]} />
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <Slider label="Space between photos" value={gap} min={0} max={60} step={2} unit="px" onChange={setGap} />
                <Slider label="Rounded corners" value={round} min={0} max={80} step={4} unit="px" onChange={setRound} />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">Background<ColorField value={bg} onChange={setBg} label="Background" className="h-10 w-14" /></label>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Photos are cropped to fill their space; the centre of each photo is kept.',
            'Your photos are put together in this browser and never uploaded.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${size.label} · ${size.w} × ${size.h} px`}
            actions={(
              <MakerActions
                onDownload={async () => saveBlob(await makeJpg(), generateFileName('collage', 'jpg'))}
                disabled={photos.length < 2}
                mainLabel="Download JPG"
                share={<ShareFileButton iconOnly className={joinedIconButton} getFile={async () => (photos.length >= 2 ? toFile(await makeJpg(), generateFileName('collage', 'jpg')) : null)} />}
              />
            )}
            extras={<>
              <button type="button" disabled={photos.length < 2} onClick={async () => saveBlob(await canvasToBlob(draw(), 'image/png'), generateFileName('collage', 'png'))} className={actionButton}><Download className="h-4 w-4" aria-hidden="true" />PNG</button>
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>
            </>}
          >
            <div className="flex min-h-64 items-center justify-center">
              <canvas ref={view} className="mx-auto block h-auto max-h-[calc(100vh-20rem)] w-auto max-w-full rounded border border-slate-300" aria-label="Collage preview" />
            </div>
            {message && <p role="status" className="text-xs text-slate-700">{message}</p>}
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default PhotoCollageMaker;
