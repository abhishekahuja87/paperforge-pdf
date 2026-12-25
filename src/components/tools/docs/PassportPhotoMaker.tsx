import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, ImagePlus } from 'lucide-react';
import { CameraButton } from '../../common/CameraButton';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Slider, Toggle } from '../../common/PanelKit';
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
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';

const DPI = 300;
const MM = DPI / 25.4;
const SIZES = [
  { id: '35x45', label: '35 × 45 mm', w: 35, h: 45 },
  { id: '2x2', label: '2 × 2 inch', w: 50.8, h: 50.8 },
  { id: '30x40', label: '30 × 40 mm', w: 30, h: 40 },
  { id: '25x35', label: '25 × 35 mm (stamp)', w: 25, h: 35 },
  { id: 'custom', label: 'My own size', w: 35, h: 45 },
];
const PAPERS = [
  { id: '4x6', label: '4 × 6 inch photo paper', w: 101.6, h: 152.4 },
  { id: '5x7', label: '5 × 7 inch photo paper', w: 127, h: 177.8 },
  { id: 'a4', label: 'A4 sheet', w: 210, h: 297 },
];

/** Crop one photo to a passport size and repeat it to fill a sheet you can print. */
export const PassportPhotoMaker: React.FC = () => {
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [sizeId, setSizeId] = useState('35x45');
  const [custom, setCustom] = useState({ w: '35', h: '45' });
  const [paperId, setPaperId] = useState('4x6');
  const [zoom, setZoom] = useState(1);
  const [ox, setOx] = useState(0);
  const [oy, setOy] = useState(0);
  const [fill, setFill] = useState(true);
  const [copies, setCopies] = useState(6);
  const [cutLines, setCutLines] = useState(true);
  const [guide, setGuide] = useState(true);
  const [message, setMessage] = useState('');
  const frame = useRef<HTMLCanvasElement>(null);
  const sheetView = useRef<HTMLCanvasElement>(null);

  const base = SIZES.find((s) => s.id === sizeId) ?? SIZES[0]!;
  const w = sizeId === 'custom' ? Math.min(120, Math.max(15, Number(custom.w) || 35)) : base.w;
  const h = sizeId === 'custom' ? Math.min(150, Math.max(15, Number(custom.h) || 45)) : base.h;
  const paper = PAPERS.find((p) => p.id === paperId) ?? PAPERS[0]!;
  const gap = 2; const margin = 4;

  const layout = useMemo(() => {
    const fits = (pw: number, ph: number) => ({ pw, ph, cols: Math.max(0, Math.floor((pw - 2 * margin + gap) / (w + gap))), rows: Math.max(0, Math.floor((ph - 2 * margin + gap) / (h + gap))) });
    const a = fits(paper.w, paper.h); const b = fits(paper.h, paper.w);
    return a.cols * a.rows >= b.cols * b.rows ? a : b;
  }, [paper, w, h]);
  const capacity = layout.cols * layout.rows;
  const count = fill ? capacity : Math.min(capacity, copies);

  const photo = (): HTMLCanvasElement | null => {
    if (!bitmap) return null;
    const out = makeCanvas(w * MM, h * MM);
    const r = coverRect(bitmap.width, bitmap.height, out.width, out.height, zoom, ox, oy);
    out.getContext('2d')?.drawImage(bitmap, r.sx, r.sy, r.sw, r.sh, 0, 0, out.width, out.height);
    return out;
  };

  const sheet = (): HTMLCanvasElement | null => {
    const one = photo();
    if (!one || capacity === 0) return null;
    const out = makeCanvas(layout.pw * MM, layout.ph * MM);
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, out.width, out.height);
    const gridW = layout.cols * w + (layout.cols - 1) * gap; const gridH = layout.rows * h + (layout.rows - 1) * gap;
    const x0 = (layout.pw - gridW) / 2; const y0 = (layout.ph - gridH) / 2;
    for (let i = 0; i < count; i += 1) {
      const x = (x0 + (i % layout.cols) * (w + gap)) * MM; const y = (y0 + Math.floor(i / layout.cols) * (h + gap)) * MM;
      ctx.drawImage(one, x, y);
      if (cutLines) { ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 2; ctx.strokeRect(x, y, one.width, one.height); }
    }
    return out;
  };

  useEffect(() => {
    const el = frame.current; const one = photo();
    if (el && one) { el.width = one.width / 2; el.height = one.height / 2; el.getContext('2d')?.drawImage(one, 0, 0, el.width, el.height); }
    const sv = sheetView.current; const full = sheet();
    if (sv && full) { sv.width = full.width / 3; sv.height = full.height / 3; sv.getContext('2d')?.drawImage(full, 0, 0, sv.width, sv.height); }
  }, [bitmap, w, h, zoom, ox, oy, paperId, count, cutLines, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  const makePng = async (): Promise<Blob | null> => { const s = sheet(); return s ? canvasToBlob(s, 'image/png') : null; };
  const savePng = async () => { const blob = await makePng(); if (blob) saveBlob(blob, generateFileName('passport-photo-sheet', 'png')); };
  const makePdf = async (): Promise<Blob | null> => {
    const s = sheet(); if (!s) return null;
    const { PDFDocument } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    const jpg = await doc.embedJpg(new Uint8Array(await (await canvasToBlob(s, 'image/jpeg', 0.95)).arrayBuffer()));
    const pg = doc.addPage([(layout.pw * 72) / 25.4, (layout.ph * 72) / 25.4]);
    pg.drawImage(jpg, { x: 0, y: 0, width: pg.getWidth(), height: pg.getHeight() });
    return pdfBlob(await doc.save());
  };
  const savePdf = async () => {
    try {
      const blob = await makePdf();
      if (blob) saveBlob(blob, generateFileName('passport-photo-sheet', 'pdf'));
    } catch { setMessage('Could not build the PDF.'); }
  };

  const openPhoto = (file: File) => {
    loadBitmap(file).then((b) => { setBitmap(b); setZoom(1); setOx(0); setOy(0); setMessage(''); }).catch((e: unknown) => setMessage(e instanceof Error ? e.message : 'Could not open that photo.'));
  };

  const active = STARTERS.passport.find((item) => item.values.size === sizeId && item.values.paper === paperId)?.id ?? '';
  const pick = (id: string) => { const item = STARTERS.passport.find((entry) => entry.id === id); if (item) { setSizeId(item.values.size); setPaperId(item.values.paper); } };
  const startAgain = () => { setBitmap(null); setMessage(''); pick('india'); setFill(true); setCopies(6); setCutLines(true); setGuide(true); setZoom(1); setOx(0); setOy(0); };
  const cameraClass = 'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50';

  if (!bitmap) {
    return (
      <PhotoStart accept="image/*" onFiles={(files) => { if (files[0]) openPhoto(files[0]); }} error={message}>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <CameraButton onPhoto={openPhoto} className={cameraClass} />
        </div>
        <p className="text-xs text-slate-500">Use a plain, evenly lit background and a straight-on face. This tool crops and lays out; it does not change the background.</p>
      </PhotoStart>
    );
  }

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.passport, active)} openAlways openOnDesktop rememberAs="passport-start">
            <StarterChoices starters={STARTERS.passport} active={active} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title="Your photo and crop" summary={`Zoom ${zoom.toFixed(2)}x${guide ? ' · face guide on' : ''}`} openAlways openOnDesktop rememberAs="passport-crop">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <div className="relative mx-auto w-48 overflow-hidden rounded-lg border border-slate-300">
                <canvas ref={frame} className="block h-auto w-full" aria-label="Cropped photo preview" />
                {guide && <div aria-hidden="true" className="pointer-events-none absolute inset-0"><div className="absolute left-1/2 top-[12%] h-[62%] w-[52%] -translate-x-1/2 rounded-[50%] border-2 border-dashed border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.35)]" /></div>}
              </div>
              <div className="space-y-3">
                <Slider label="Zoom" value={zoom} min={1} max={3} step={0.05} unit="x" onChange={setZoom} />
                <Slider label="Move left or right" value={ox} min={-1} max={1} step={0.02} unit="" onChange={setOx} />
                <Slider label="Move up or down" value={oy} min={-1} max={1} step={0.02} unit="" onChange={setOy} />
                <Toggle label="Show the face guide" checked={guide} onChange={setGuide} hint="Only on this preview, never printed." />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className={cameraClass}>
                <ImagePlus className="h-4 w-4" aria-hidden="true" />Choose another photo
                <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) openPhoto(file); }} />
              </label>
              <CameraButton onPhoto={openPhoto} className={cameraClass} />
            </div>
          </MakerSection>
          <MakerSection step={3} title="Photo size" summary={sizeId === 'custom' ? `${w} × ${h} mm` : base.label} openOnDesktop rememberAs="passport-size">
            <ChoiceButtons label="Photo size" value={sizeId} onChange={setSizeId} options={SIZES.map((s) => ({ value: s.id, label: s.label }))} />
            {sizeId === 'custom' && (
              <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:max-w-sm">
                <label className="text-xs font-semibold text-slate-700">Width (mm)<input inputMode="decimal" value={custom.w} onChange={(e) => setCustom({ ...custom, w: e.target.value })} className={fieldClass} /></label>
                <label className="text-xs font-semibold text-slate-700">Height (mm)<input inputMode="decimal" value={custom.h} onChange={(e) => setCustom({ ...custom, h: e.target.value })} className={fieldClass} /></label>
              </div>
            )}
          </MakerSection>
          <MakerSection step={4} title="Sheet" summary={`${paper.label} · ${count} ${count === 1 ? 'photo' : 'photos'}${cutLines ? ' · cut lines' : ''}`} openOnDesktop rememberAs="passport-sheet">
            <div className="space-y-3">
              <ChoiceButtons label="Paper" value={paperId} onChange={setPaperId} options={PAPERS.map((p) => ({ value: p.id, label: p.label }))} />
              <Toggle label="Fill the whole sheet" checked={fill} onChange={setFill} hint={`${capacity} photos fit on this paper.`} />
              {!fill && capacity > 0 && <Slider label="Copies" value={Math.min(copies, capacity)} min={1} max={capacity} step={1} unit="" onChange={setCopies} />}
              <Toggle label="Thin cut lines" checked={cutLines} onChange={setCutLines} />
              {capacity === 0 && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">That size does not fit this paper. Choose bigger paper or a smaller size.</p>}
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Print at 100% (actual size), not "fit to page", or the photos will come out the wrong size.',
            'Check the exact size, background and face position your form or office asks for; rules differ.',
            'Photos are laid out at 300 dpi. This tool crops and lays out; it does not change the background.',
            'Your photo is processed in this browser and never uploaded.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${paper.label} · ${count} photos`}
            actions={(
              <MakerActions
                onDownload={() => void savePdf()}
                disabled={capacity === 0}
                share={<ShareFileButton iconOnly className={joinedIconButton} getFile={async () => { const blob = await makePdf(); return blob ? toFile(blob, generateFileName('passport-photo-sheet', 'pdf')) : null; }} />}
              />
            )}
            extras={<>
              <button type="button" disabled={capacity === 0} onClick={() => void savePng()} className={actionButton}><Download className="h-4 w-4" aria-hidden="true" />Picture (PNG)</button>
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>
            </>}
          >
            <div className="flex min-h-64 items-center justify-center">
              {capacity > 0
                ? <canvas ref={sheetView} className="mx-auto block h-auto max-h-[calc(100vh-20rem)] w-auto max-w-full rounded border border-slate-300 bg-white" aria-label="Sheet preview" />
                : <p className="text-center text-xs text-slate-500">That size does not fit this paper.</p>}
            </div>
            {message && <p role="status" className="text-xs text-red-700">{message}</p>}
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default PassportPhotoMaker;
