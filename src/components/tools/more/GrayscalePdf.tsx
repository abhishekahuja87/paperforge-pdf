import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { AdvancedOptions } from '../../common/AdvancedOptions';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
import { PdfFileBar } from '../../common/PdfFileBar';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult, StartOverButton } from '../../common/SaveResult';
import { useResultFile } from '../../../lib/useResultFile';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { formatFileSize } from '../../../lib/pdf/fileName';
import { generateFileName } from '../../../lib/pdf/naming';
import { safeRenderScale } from '../../../lib/pdf/renderScale';
import { toGray, type GrayMode } from '../../../lib/more/grayscale';
import { usePdfSource } from './usePdfSource';
import { PDFJS_ASSETS } from '../../../lib/pdf/pdfjsAssets';
import { MakerSection } from '../../common/MakerSection';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/pdfstarters.en.json';
import { MediaLayout, MediaPanel } from '../media/MediaLayout';
import { CanvasCopy } from '../../common/LargeView';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
const tick = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));
const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Turn a colour PDF into greys or pure black and white, for cheaper printing. Pages are redrawn as pictures, so the text can no longer be selected. */
export const GrayscalePdf: React.FC = () => {
  const saved = useResultFile();
  const pdf = usePdfSource(() => saved.clear());
  const [mode, setMode] = useState<GrayMode>('gray');
  const [quality, setQuality] = useState('150');
  const [cutoff, setCutoff] = useState('160');
  // Quick start: a starter sets the main choices and shows as chosen only while they still match it.
  const starters = STARTERS.grayscale;
  const pickStarter = (id: string) => { const st = starters.find((item) => item.id === id); if (!st) return; setMode(st.mode as GrayMode); setQuality(st.quality); };
  const activeStarter = starters.find((st) => st.mode === mode && st.quality === quality)?.id ?? '';
  const [previewReady, setPreviewReady] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);
  const firstPage = useRef<ImageData | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');

  const settingsKey = JSON.stringify([pdf.source?.name, pdf.source?.size, mode, quality, cutoff]);
  const outdated = saved.isOutdated(settingsKey);
  const startOver = () => { saved.clear(); pdf.clear(); };

  // A small picture of page 1, drawn once per file, so the person sees what the choice does before converting.
  useEffect(() => {
    firstPage.current = null; setPreviewReady(false);
    const source = pdf.source;
    if (!source) return undefined;
    let cancelled = false;
    const task = pdfjsLib.getDocument({ ...PDFJS_ASSETS, data: new Uint8Array(source.bytes.slice(0)) });
    void (async () => {
      try {
        const doc = await task.promise; const page = await doc.getPage(1);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 360 / base.width) });
        const canvas = document.createElement('canvas'); canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context || cancelled) return;
        context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        if (!cancelled) { firstPage.current = context.getImageData(0, 0, canvas.width, canvas.height); setPreviewReady(true); }
      } catch { /* the preview is a bonus; converting still works */ }
    })();
    return () => { cancelled = true; void task.destroy(); };
  }, [pdf.source]);
  useEffect(() => {
    const element = preview.current; const base = firstPage.current;
    if (!element || !base || !previewReady) return;
    element.width = base.width; element.height = base.height;
    const context = element.getContext('2d');
    if (!context) return;
    const copy = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
    toGray(copy.data, mode, Number(cutoff));
    context.putImageData(copy, 0, 0);
  }, [previewReady, mode, cutoff]);

  const run = async () => {
    if (!pdf.source) return;
    setBusy(true); pdf.setMessage('');
    const task = pdfjsLib.getDocument({ ...PDFJS_ASSETS, data: new Uint8Array(pdf.source.bytes.slice(0)) });
    try {
      const { PDFDocument } = await import('pdf-lib');
      const doc = await task.promise;
      const out = await PDFDocument.create();
      for (let number = 1; number <= doc.numPages; number += 1) {
        setProgress(`Page ${number} of ${doc.numPages}…`);
        const page = await doc.getPage(number);
        const scale = safeRenderScale(page, Number(quality) / 72);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width)); canvas.height = Math.max(1, Math.round(viewport.height));
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error('canvas');
        context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        toGray(pixels.data, mode, Number(cutoff));
        context.putImageData(pixels, 0, 0);
        const blob = await toBlob(canvas, mode === 'gray' ? 'image/jpeg' : 'image/png', 0.85);
        if (!blob) throw new Error('image');
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const image = mode === 'gray' ? await out.embedJpg(bytes) : await out.embedPng(bytes);
        const view = page.getViewport({ scale: 1 });
        out.addPage([view.width, view.height]).drawImage(image, { x: 0, y: 0, width: view.width, height: view.height });
        canvas.width = 0; canvas.height = 0;
        page.cleanup();
        if (number % 2 === 0) await tick();
      }
      const bytes = await out.save();
      const change = bytes.length < pdf.source.size ? `${formatFileSize(pdf.source.size)} to ${formatFileSize(bytes.length)}` : `${formatFileSize(bytes.length)}, larger than the original ${formatFileSize(pdf.source.size)} because the pages are pictures`;
      saved.set(pdfBlob(bytes), generateFileName('grayscale', 'pdf', { base: pdf.source.name, details: mode === 'gray' ? 'grey' : 'bw' }), { key: settingsKey, detail: `${doc.numPages} pages in ${mode === 'gray' ? 'greys' : 'black and white'}, ${change}` });
    } catch { pdf.setMessage('Could not convert this PDF. Try a lower quality, or close other tabs for a very large file.'); }
    finally { void task.destroy(); setBusy(false); setProgress(''); }
  };

  if (pdf.source) return (
    <>
      {pdf.dialog}
      <MediaLayout
        options={<>
          <PdfFileBar name={pdf.source.name} size={pdf.source.size} pages={pdf.source.pages} onChange={startOver} />
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop>
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Colour settings" summary={`${mode === 'gray' ? 'Shades of grey' : 'Black and white'} · ${quality} dpi`} openAlways openOnDesktop>
            <div className="space-y-3">
              <ChoiceButtons label="Convert to" value={mode} onChange={(value) => setMode(value as GrayMode)} options={[{ value: 'gray', label: 'Shades of grey' }, { value: 'blackwhite', label: 'Black and white only' }]} />
              <AdvancedOptions><div className="space-y-3">
              <ChoiceButtons label="Quality" value={quality} onChange={setQuality} options={[{ value: '100', label: 'Smaller file' }, { value: '150', label: 'Balanced' }, { value: '220', label: 'Sharper' }]} />
              {mode === 'blackwhite' && <ChoiceButtons label="Black and white cut-off" value={cutoff} onChange={setCutoff} options={[{ value: '120', label: 'Clean (drops grey)' }, { value: '160', label: 'Normal' }, { value: '200', label: 'Keeps faint marks' }]} />}
              </div></AdvancedOptions>
              <p className="text-xs text-slate-600">Each page is redrawn as a picture, so text can no longer be selected or searched. Keep your original if you need that. Black and white only suits text pages and drawings, not photos.</p>
            </div>
          </MakerSection>
        </>}
        panel={(
          <MediaPanel title="Live preview" large={previewReady ? <CanvasCopy source={preview} label="Page 1 after conversion" /> : undefined} largeTitle="Page 1 as it will look">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
              <p className="mb-1 text-xs font-semibold text-slate-700">Page 1 as it will look{!previewReady ? ' (loading…)' : ''}</p>
              <canvas ref={preview} role="img" aria-label="Preview of page 1 after conversion" className="mx-auto block max-h-80 w-auto max-w-full rounded border border-slate-200 bg-white" />
            </div>
          {pdf.source && (!saved.result || outdated) && <MainActionButton onClick={() => void run()} busy={busy} busyLabel={progress || 'Working...'}>Convert to {mode === 'gray' ? 'grey' : 'black and white'}</MainActionButton>}
          {saved.result && (
            <div className="space-y-3">
              <SaveResult href={saved.result.url} name={saved.result.name} label="Your PDF is ready" saveLabel="Save PDF" detail={saved.result.detail} outdated={outdated} />
              {!outdated && <StartOverButton onClick={startOver}>Convert another PDF</StartOverButton>}
            </div>
          )}
          {pdf.message && <Note>{pdf.message}</Note>}
          </MediaPanel>
        )}
      />
    </>
  );

  return (
    <section className="mx-auto min-w-0 space-y-4 rounded-[1.75rem] border border-stone-200 bg-[var(--theme-surface)] p-4 shadow-[0_24px_70px_-48px_var(--theme-card-shadow-color)] sm:p-6">
      {pdf.dialog}
      {!pdf.source && <UploadNote>Choose greys or black and white, then save a PDF that prints without colour.</UploadNote>}
      {!pdf.source && <FileDropZone accept=".pdf,application/pdf" readingPdf={pdf.reading} disabled={pdf.reading} onFiles={(files) => { void pdf.open(files); }} />}
      {pdf.message && <Note>{pdf.message}</Note>}
    </section>
  );
};

export default GrayscalePdf;
