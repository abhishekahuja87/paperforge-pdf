import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { ToolNotes } from '../../common/ToolNotes';
import { useShowPreviewOnArrival } from '../../../lib/ui/makerScroll';
import { DEFAULT_LINE_OPTIONS, makeLineArt, workingSize, type Detail, type LineOptions, type LineResult, type Raster } from '../../../lib/quick/lineArt';
import type { Item, Sheet } from '../../../lib/paper/geometry';
import { SheetsPanel } from './SheetsPanel';

const PAPER = { portrait: { width: 210, height: 297 }, landscape: { width: 297, height: 210 } };
const DETAILS: { value: string; label: string }[] = [{ value: '1', label: 'Very simple' }, { value: '2', label: 'Simple' }, { value: '3', label: 'Medium' }, { value: '4', label: 'Detailed' }, { value: '5', label: 'Very detailed' }];
const THICK: { value: string; label: string }[] = [{ value: '1', label: 'Thin' }, { value: '2', label: 'Medium' }, { value: '3', label: 'Thick' }];
const LOOKS: { value: string; label: string }[] = [{ value: 'outline', label: 'Outline to colour' }, { value: 'sketch', label: 'Pencil sketch to draw over' }];
const STARTERS: { id: string; label: string; hint: string; options: LineOptions }[] = [
  { id: 'toy', label: 'Toys, fruit and flowers', hint: 'A few big shapes with medium lines. Best for a single object on a plain background.', options: { ...DEFAULT_LINE_OPTIONS, detail: 2, thickness: 2 } },
  { id: 'little', label: 'Very simple, for toddlers', hint: 'The fewest, biggest shapes with thick lines, for the youngest children.', options: { ...DEFAULT_LINE_OPTIONS, detail: 1, thickness: 3 } },
  { id: 'older', label: 'More shapes, for older kids', hint: 'More shapes and thinner lines, for children who like detail.', options: { ...DEFAULT_LINE_OPTIONS, detail: 4, thickness: 1 } },
  { id: 'trace', label: 'People and pets: sketch to trace', hint: 'A soft pencil drawing in light grey. Best for faces and people, to draw over with a pen. Too fine to colour in.', options: { ...DEFAULT_LINE_OPTIONS, style: 'sketch', detail: 3, light: true, fade: true } },
];
const sameOptions = (a: LineOptions, b: LineOptions): boolean => (Object.keys(a) as (keyof LineOptions)[]).every((key) => a[key] === b[key]);

/** A simple apple drawn on the spot, so the page is never empty and the settings can be tried before a photo is chosen. */
function sampleRaster(): Source | null {
  const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 900;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  const table = c.createLinearGradient(0, 0, 0, 900); table.addColorStop(0, '#e8e2d8'); table.addColorStop(1, '#c9bfae');
  c.fillStyle = table; c.fillRect(0, 0, 900, 900);
  c.fillStyle = 'rgba(80,70,60,0.35)'; c.beginPath(); c.ellipse(450, 790, 250, 34, 0, 0, Math.PI * 2); c.fill();
  const body = c.createRadialGradient(370, 400, 30, 450, 500, 300); body.addColorStop(0, '#f05a4a'); body.addColorStop(1, '#a3140f');
  c.fillStyle = body; c.beginPath(); c.arc(450, 510, 270, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(370, 410, 50, 90, 0.5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#4a3220'; c.lineWidth = 22; c.lineCap = 'round'; c.beginPath(); c.moveTo(450, 260); c.lineTo(472, 170); c.stroke();
  c.fillStyle = '#3d9a48'; c.beginPath(); c.ellipse(565, 205, 112, 46, -0.45, 0, Math.PI * 2); c.fill();
  const data = c.getImageData(0, 0, 900, 900);
  return { raster: { data: data.data, width: 900, height: 900 }, name: 'Sample picture (an apple)', sample: true };
}

const ORIENT: { value: string; label: string }[] = [{ value: 'auto', label: 'Match the photo' }, { value: 'portrait', label: 'Upright' }, { value: 'landscape', label: 'Sideways' }];

interface Source { raster: Raster; name: string; sample?: boolean }

/** Reads the photo the way it was taken (turned upright) and scales it down to a size that is plenty for A4. */
async function readPhoto(file: File): Promise<Source> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const size = workingSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas'); canvas.width = size.width; canvas.height = size.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('canvas');
  context.fillStyle = '#ffffff'; context.fillRect(0, 0, size.width, size.height);
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close?.();
  const pixels = context.getImageData(0, 0, size.width, size.height);
  return { raster: { data: pixels.data, width: size.width, height: size.height }, name: file.name };
}

const toDataUrl = (result: LineResult): string => {
  const canvas = document.createElement('canvas'); canvas.width = result.width; canvas.height = result.height;
  const context = canvas.getContext('2d');
  if (!context) return '';
  context.putImageData(new ImageData(new Uint8ClampedArray(result.pixels), result.width, result.height), 0, 0);
  return canvas.toDataURL('image/png');
};

/** Turn a photo into a page of lines to colour in, or a pencil sketch to draw over. Made on your device; the photo is never saved or sent. */
const PhotoColouring: React.FC = () => {
  const [source, setSource] = useState<Source | null>(null);
  const triedSample = useRef(false);
  const [options, setOptions] = useState<LineOptions>(DEFAULT_LINE_OPTIONS);
  const [orientation, setOrientation] = useState('auto');
  const [title, setTitle] = useState('');
  const [nameLine, setNameLine] = useState(true);
  const [result, setResult] = useState<{ png: string; info: LineResult } | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const run = useRef(0);
  useShowPreviewOnArrival('photo-colouring-print');

  const patch = (change: Partial<LineOptions>) => setOptions((old) => ({ ...old, ...change }));
  const activeStarter = STARTERS.find((item) => sameOptions(item.options, options))?.id ?? '';

  // Start with a sample picture already drawn, so the first thing seen is a finished page to print.
  useEffect(() => {
    if (triedSample.current) return;
    triedSample.current = true;
    const sample = sampleRaster();
    if (sample) setSource((current) => current ?? sample);
  }, []);

  useEffect(() => {
    if (!source) { setResult(null); return undefined; }
    const mine = ++run.current;
    setWorking(true);
    // Wait a moment so dragging a setting does not redo the work on every step.
    const timer = window.setTimeout(() => {
      const info = makeLineArt(source.raster, options);
      if (mine !== run.current) return;
      setResult({ png: toDataUrl(info), info }); setWorking(false);
    }, 160);
    return () => window.clearTimeout(timer);
  }, [source, options]);

  const pick = useCallback(async (file: File) => {
    setMessage('');
    try { setSource(await readPhoto(file)); } catch { setMessage('That file could not be read as a picture. Try a JPG or PNG photo.'); }
  }, []);

  const sheets = useMemo((): Sheet[] => {
    if (!result) return [];
    const wide = orientation === 'auto' ? result.info.width > result.info.height * 1.12 : orientation === 'landscape';
    const { width, height } = wide ? PAPER.landscape : PAPER.portrait;
    const top = title.trim() ? 24 : 10;
    const bottom = nameLine ? 22 : 10;
    const box = { x: 10, y: top, w: width - 20, h: height - top - bottom };
    const scale = Math.min(box.w / result.info.width, box.h / result.info.height);
    const w = result.info.width * scale; const h = result.info.height * scale;
    const items: Item[] = [{ t: 'image', x: Math.round((box.x + (box.w - w) / 2) * 100) / 100, y: Math.round((box.y + (box.h - h) / 2) * 100) / 100, w: Math.round(w * 100) / 100, h: Math.round(h * 100) / 100, src: result.png }];
    if (title.trim()) items.push({ t: 'text', x: width / 2, y: 16, size: 22, text: title.trim().slice(0, 40), c: '#444444', anchor: 'middle', font: 'rounded' });
    if (nameLine) items.push({ t: 'text', x: 14, y: height - 10, size: 11, text: 'My name:', c: '#555555', font: 'rounded' }, { t: 'line', x1: 40, y1: height - 10.6, x2: width * 0.62, y2: height - 10.6, w: 0.3, c: '#9a9a9a' });
    return [{ width, height, area: { x: 0, y: 0, w: width, h: height }, fixed: items, pageNumber: null }];
  }, [result, orientation, title, nameLine]);

  const info = result?.info;
  const detailLabel = DETAILS.find((item) => item.value === String(options.detail))?.label ?? '';
  return (
    <section className="mx-auto min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:m-0 print:block">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={`${STARTERS.find((item) => item.id === activeStarter)?.label ?? 'Your own settings'} · ${source?.sample ? 'sample picture' : source?.name ?? 'No photo yet'}`} openAlways openOnDesktop rememberAs="photocolour-start">
            <div className="space-y-3">
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Pick a starting point</p>
                <ChoiceButtons label="Starting point" value={activeStarter} onChange={(id) => { const found = STARTERS.find((item) => item.id === id); if (found) setOptions(found.options); }} options={STARTERS.map((item) => ({ value: item.id, label: item.label }))} />
                <p className="text-[11px] text-slate-500">{STARTERS.find((item) => item.id === activeStarter)?.hint ?? 'You changed the settings below. Pick a starting point to go back to a ready-made one.'}</p></div>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800">
                <ImageIcon className="h-4 w-4" aria-hidden="true" />{source && !source.sample ? 'Change photo' : 'Choose your photo'}
                <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void pick(file); }} />
              </label>
              <p className="text-[11px] text-slate-500">{source?.sample ? 'You are looking at a sample picture. Choose your own photo and the page changes. ' : ''}Works best with a toy, a fruit, a pet, a flower or a person against a plain wall. A busy background makes odd shapes, so use a plain one. For photos of people, pick People and pets: sketch to trace, because faces turn into plain blobs as colouring shapes. The photo stays on your device.</p>
              {message && <p role="status" className="text-xs text-red-700">{message}</p>}
            </div>
          </MakerSection>
          <MakerSection step={2} title="Fine-tune the lines" summary={`${options.style === 'outline' ? 'Outline' : 'Sketch'} · ${detailLabel}`} openOnDesktop rememberAs="photocolour-look">
            <div className="space-y-3">
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Kind of page</p>
                <ChoiceButtons label="Kind of page" value={options.style} onChange={(value) => patch({ style: value as LineOptions['style'] })} options={LOOKS} />
                <p className="text-[11px] text-slate-500">{options.style === 'outline' ? 'Clean dark lines with big shapes, made for crayons and felt pens.' : 'Soft shading like a pencil drawing. Lovely to draw over or trace, but too fine to colour in.'}</p></div>
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">How much detail</p>
                <ChoiceButtons label="Detail" value={String(options.detail)} onChange={(value) => patch({ detail: Number(value) as Detail })} options={DETAILS} />
                <p className="text-[11px] text-slate-500">Younger children colour more easily with Very simple or Simple.</p></div>
              {options.style === 'outline' && <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Line thickness</p>
                <ChoiceButtons label="Line thickness" value={String(options.thickness)} onChange={(value) => patch({ thickness: Number(value) as LineOptions['thickness'] })} options={THICK} /></div>}
              <div className="grid gap-2 sm:grid-cols-2">
                {options.style === 'outline' && <Toggle label="Remove tiny scribbles" checked={options.clean} onChange={(clean) => patch({ clean })} hint="Leaves only shapes big enough to colour" />}
                <Toggle label="Fade the edges" checked={options.fade} onChange={(fade) => patch({ fade })} hint="Quiet a busy background" />
                <Toggle label="Light grey lines" checked={options.light} onChange={(light) => patch({ light })} hint="To trace over with a darker pen" />
              </div>
            </div>
          </MakerSection>
          <MakerSection step={3} title="The page" summary={title.trim() || 'No heading'} openOnDesktop rememberAs="photocolour-page">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Paper (A4)</p>
                <ChoiceButtons label="Paper direction" value={orientation} onChange={setOrientation} options={ORIENT} /></div>
              <label className="block text-xs font-semibold text-slate-700">Heading (optional)
                <input type="text" maxLength={40} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Colour me in!" className={fieldClass} />
              </label>
              <Toggle label="Line for the child's name" checked={nameLine} onChange={setNameLine} />
            </div>
          </MakerSection>
          <ToolNotes folded items={['Your photo is turned into lines inside your browser. It is not uploaded and not saved.']} />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <SheetsPanel sheets={sheets} printId="photo-colouring-print" feature="colouring-page" details={options.style} title="Colouring page" disabled={working} empty="Choose a photo to see your colouring page here." />
          {working && source && <p className="mt-2 px-1 text-[11px] text-slate-500" role="status">Drawing the lines…</p>}
          {info && !working && info.tooDetailed && options.style === 'outline' && (
            <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">This page has a lot of small shapes, which is hard for young children. Try Very simple, switch on Fade the edges, or choose a photo with a plainer background.</p>
          )}
          {info && !working && info.tooPlain && <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">Hardly any lines were found. Try More detail, or a photo with more contrast.</p>}
          {info && !working && !info.tooDetailed && options.style === 'outline' && <p className="mt-2 px-1 text-[11px] text-emerald-800" role="status">{info.regions} shapes to colour. That is a good number for a child.</p>}
        </div>
      </div>
    </section>
  );
};

export default PhotoColouring;
