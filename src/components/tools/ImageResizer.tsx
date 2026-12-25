import React, { useEffect, useState } from 'react';
import { ColorField } from '../common/ColorPicker';
import { Download, LoaderCircle, Maximize2 } from 'lucide-react';
import { MakerSection } from '../common/MakerSection';
import { StarterChoices, starterSummary } from '../common/StarterChoices';
import { ToolNotes } from '../common/ToolNotes';
import { ConfirmButton } from './shared/ConfirmButton';
import { MediaLayout, MediaPanel, mediaSecond } from './media/MediaLayout';
import { panelMain } from './devtools/DevLayout';
import { PhotoFileList, PhotoStart, PhotoThumb } from './photo/PhotoKit';
import { formatBytes } from '../../lib/browserTools';
import { saveBlob } from '../../lib/images/canvas';
import { toFile } from '../../lib/share/shareFile';
import { ShareFileButton } from '../common/ShareFileButton';
import { generateFileName } from '../../lib/pdf/naming';
import { PHOTO_PRESETS, toPixels, type PhotoPreset, type SizeUnit } from '../../lib/media/photoPresets';
import { resizeImageToTarget, type ResizeFit, type ResizeToTargetResult } from '../../lib/media/resizeToTarget';

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_EXACT_SIDE = 8000;
const ACCEPT = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';

interface ResizedImage extends ResizeToTargetResult {
  file: File;
  previewUrl: string;
}

interface ImageResizerProps {
  /** Starting value for the size limit, in KB. */
  defaultMaxKb?: number;
  /** Id of a preset in photoPresets.ts to apply when the page opens. */
  defaultPreset?: string;
}

export const ImageResizer: React.FC<ImageResizerProps> = ({ defaultMaxKb = 100, defaultPreset }) => {
  const initial = PHOTO_PRESETS.find((item) => item.id === defaultPreset);
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ResizedImage[]>([]);
  const [maxKb, setMaxKb] = useState(String(initial?.maxKb ?? defaultMaxKb));
  const [minKb, setMinKb] = useState('');
  const minBytes = Math.max(0, Math.floor((Number(minKb) || 0) * 1024));
  const [useExact, setUseExact] = useState(Boolean(initial));
  const [unit, setUnit] = useState<SizeUnit>(initial?.unit ?? 'px');
  const [dpi, setDpi] = useState(String(initial?.dpi ?? 300));
  const [width, setWidth] = useState(String(initial?.width ?? 600));
  const [height, setHeight] = useState(String(initial?.height ?? 600));
  const [background, setBackground] = useState('#ffffff');
  const [, setActivePreset] = useState(initial?.id ?? '');
  const [fit, setFit] = useState<ResizeFit>('crop');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [enlarged, setEnlarged] = useState<number | null>(null);

  useEffect(() => () => results.forEach((result) => URL.revokeObjectURL(result.previewUrl)), [results]);

  const clearResults = () => { setResults([]); setEnlarged(null); };

  const addFiles = (selected: FileList | File[]) => {
    const added = Array.from(selected);
    const supported = added.filter((file) => IMAGE_TYPES.includes(file.type));
    const rejected = added.filter((file) => !IMAGE_TYPES.includes(file.type));
    setFiles((current) => [...current, ...supported]);
    clearResults();
    setError(rejected.length ? `Unsupported file${rejected.length === 1 ? '' : 's'}: ${rejected.map((file) => file.name).join(', ')}. Choose PNG, JPG, or WebP images.` : '');
  };

  const run = async () => {
    const kb = Number(maxKb);
    const dpiValue = Number(dpi);
    if (useExact && unit !== 'px' && !(dpiValue >= 50 && dpiValue <= 1200)) {
      setError('Enter a resolution between 50 and 1200 DPI.');
      return;
    }
    const exactWidth = toPixels(Number(width), unit, dpiValue);
    const exactHeight = toPixels(Number(height), unit, dpiValue);
    if (!Number.isFinite(kb) || kb < 5 || kb > 20000) {
      setError('Enter a size limit between 5 KB and 20000 KB.');
      return;
    }
    if (minBytes > 0 && minBytes >= Math.floor(kb * 1024)) {
      setError('The minimum size must be smaller than the maximum size.');
      return;
    }
    if (useExact && (![exactWidth, exactHeight].every((side) => side >= 16 && side <= MAX_EXACT_SIDE))) {
      setError(`Enter a width and height between 16 and ${MAX_EXACT_SIDE} pixels.`);
      return;
    }
    setIsProcessing(true);
    setError('');
    clearResults();
    const processed: ResizedImage[] = [];
    const failures: string[] = [];
    try {
      for (const file of files) {
        try {
          const result = await resizeImageToTarget(file, {
            maxBytes: Math.floor(kb * 1024),
            ...(minBytes > 0 ? { minBytes } : {}),
            background,
            ...(useExact ? { exact: { width: exactWidth, height: exactHeight, fit } } : {}),
          });
          processed.push({ ...result, file, previewUrl: URL.createObjectURL(result.blob) });
        } catch (reason) {
          failures.push(`${file.name}: ${reason instanceof Error ? reason.message : 'Resizing failed.'}`);
        }
      }
      setResults(processed);
      if (failures.length) setError(failures.join(' '));
    } finally {
      setIsProcessing(false);
    }
  };

  /** The size presets as Quick start choices, after "Any photo" (a size limit only), which is how the page opens. */
  const starters = [
    { id: 'any', label: `Any photo, under ${defaultMaxKb} KB`, hint: 'Keeps the shape and makes the file smaller than the limit. Change the limit in step 3.' },
    ...PHOTO_PRESETS.map((preset) => ({ id: preset.id, label: preset.label, hint: `${preset.label}, up to ${preset.maxKb} KB, cropped to fill. Forms differ and change, so always follow the size and KB limit written on yours.` })),
  ];
  const matches = (preset: PhotoPreset) => useExact && unit === preset.unit && width === String(preset.width) && height === String(preset.height) && maxKb === String(preset.maxKb) && fit === 'crop' && (preset.unit === 'px' || dpi === String(preset.dpi));
  const chosen = !useExact && maxKb === String(defaultMaxKb) && minKb === '' ? 'any' : PHOTO_PRESETS.find(matches)?.id ?? '';
  const pickStarter = (id: string) => {
    const preset = PHOTO_PRESETS.find((item) => item.id === id);
    if (preset) { applyPreset(preset); setMinKb(''); return; }
    setActivePreset(''); setUseExact(false); setMaxKb(String(defaultMaxKb)); setMinKb(''); clearResults();
  };

  const reset = () => {
    setFiles([]);
    clearResults();
    setError('');
    pickStarter(initial?.id ?? 'any');
  };

  const applyPreset = (preset: PhotoPreset) => {
    setActivePreset(preset.id);
    setUseExact(true);
    setUnit(preset.unit);
    setDpi(String(preset.dpi));
    setWidth(String(preset.width));
    setHeight(String(preset.height));
    setMaxKb(String(preset.maxKb));
    setFit('crop');
    clearResults();
  };
  const pixelsW = toPixels(Number(width), unit, Number(dpi));
  const pixelsH = toPixels(Number(height), unit, Number(dpi));

  const field = 'mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm';

  if (files.length === 0) return <PhotoStart accept={ACCEPT} multiple onFiles={addFiles} disabled={isProcessing} error={error} />;

  const first = results[enlarged ?? 0] ?? results[0];
  return (
    <MediaLayout
      options={<>
        <MakerSection step={1} title="Quick start: the size your form asks for" summary={starterSummary(starters, chosen)} openAlways openOnDesktop rememberAs="resize-start">
          <StarterChoices starters={starters} active={chosen} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={2} title="Your images" summary={`${files.length} image${files.length === 1 ? '' : 's'} · ${formatBytes(files.reduce((sum, file) => sum + file.size, 0))}`} openAlways openOnDesktop rememberAs="resize-files">
          <PhotoFileList files={files} accept={ACCEPT} onAdd={addFiles} disabled={isProcessing} />
        </MakerSection>
        <MakerSection step={3} title="File size limit" summary={`${minKb ? `${minKb} to ` : 'Up to '}${maxKb} KB`} openOnDesktop rememberAs="resize-limit">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
            Maximum file size (KB)
            <input type="number" inputMode="numeric" min={5} max={20000} value={maxKb} disabled={isProcessing} onChange={(event) => { setMaxKb(event.target.value); clearResults(); }} className={field} />
            <span className="mt-1 block font-normal text-slate-500">The output is a JPG at or under this size whenever that is possible.</span>
          </label>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
            At least (KB, optional)
            <input type="number" inputMode="numeric" min={0} max={20000} value={minKb} placeholder="No minimum" disabled={isProcessing} onChange={(event) => { setMinKb(event.target.value); clearResults(); }} className={field} />
            <span className="mt-1 block font-normal text-slate-500">For forms that say, for example, between 10 KB and 20 KB. A small or plain picture is saved at a higher quality, and if it is still too small, blank data is added inside the file to reach the minimum. The picture itself does not change.</span>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2" role="group" aria-label="Common file size limits">
            {[20, 30, 50, 100, 200].map((kb) => (
              <button key={kb} type="button" aria-pressed={maxKb === String(kb)} disabled={isProcessing} onClick={() => { setMaxKb(String(kb)); clearResults(); }} className={`min-h-10 rounded-lg border px-3 text-xs font-semibold ${maxKb === String(kb) ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                {kb} KB
              </button>
            ))}
          </div>
          </div>
        </MakerSection>
        <MakerSection step={4} title="Exact width and height" summary={useExact ? `${width} × ${height} ${unit}${Number.isFinite(pixelsW) && unit !== 'px' ? ` (${pixelsW} × ${pixelsH} px)` : ''}` : 'Keep the shape'} openOnDesktop rememberAs="resize-exact">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 sm:col-span-2">
            <input type="checkbox" checked={useExact} disabled={isProcessing} onChange={(event) => { setUseExact(event.target.checked); clearResults(); }} className="h-4 w-4 accent-orange-700" />
            Set an exact width and height
          </label>
          <label className="flex items-center gap-3 text-xs font-semibold text-slate-700 sm:col-span-2">
            Background colour (for transparent areas{useExact ? ' and white borders' : ''})
            <ColorField value={background} onChange={(hex) => { setBackground(hex); clearResults(); }} label="Background colour" className="h-10 w-12" disabled={isProcessing} />
          </label>
          {useExact && (
            <>
              <label className="text-xs font-semibold text-slate-700">
                Unit
                <select value={unit} disabled={isProcessing} onChange={(event) => { setUnit(event.target.value as SizeUnit); setActivePreset(''); clearResults(); }} className={field}>
                  <option value="px">Pixels (px)</option>
                  <option value="mm">Millimetres (mm)</option>
                  <option value="cm">Centimetres (cm)</option>
                  <option value="in">Inches (in)</option>
                </select>
              </label>
              {unit !== 'px' ? (
                <label className="text-xs font-semibold text-slate-700">
                  Resolution (DPI)
                  <input type="number" inputMode="numeric" min={50} max={1200} value={dpi} disabled={isProcessing} onChange={(event) => { setDpi(event.target.value); clearResults(); }} className={field} />
                  <span className="mt-1 block font-normal text-slate-500">300 DPI is common for printed photos</span>
                </label>
              ) : <div className="hidden sm:block" />}
              <label className="text-xs font-semibold text-slate-700">
                Width ({unit})
                <input type="number" inputMode="decimal" step="any" min={0} value={width} disabled={isProcessing} onChange={(event) => { setWidth(event.target.value); setActivePreset(''); clearResults(); }} className={field} />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Height ({unit})
                <input type="number" inputMode="decimal" step="any" min={0} value={height} disabled={isProcessing} onChange={(event) => { setHeight(event.target.value); setActivePreset(''); clearResults(); }} className={field} />
              </label>
              <p className="text-xs text-slate-600 sm:col-span-2" aria-live="polite">Output size: <strong>{Number.isFinite(pixelsW) && Number.isFinite(pixelsH) ? `${pixelsW} × ${pixelsH} px` : '—'}</strong></p>
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                If the shape is different
                <select value={fit} disabled={isProcessing} onChange={(event) => { setFit(event.target.value as ResizeFit); clearResults(); }} className={field}>
                  <option value="crop">Crop to fill the size (centered)</option>
                  <option value="contain">Fit inside with white borders</option>
                  <option value="stretch">Stretch to the size (may distort)</option>
                </select>
              </label>
            </>
          )}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            {useExact
              ? 'With an exact size, only the quality is lowered to reach the file-size limit. If the limit cannot be reached at that size, you will be told.'
              : 'Without an exact size, quality is lowered first and the picture is scaled down in small steps only if that is not enough. Proportions are kept.'}
          </p>
        </MakerSection>
        <ToolNotes folded items={[
          'Processing happens in this browser using canvas. Your photos are never uploaded, and the original files are not changed.',
          'The output is always a JPG. Transparent areas become the background colour in step 4 (white unless you change it).',
          'The size presets are commonly requested sizes. Forms differ and change, so always follow the size and KB limit written on yours.',
        ]} />
      </>}
      panel={(
        <MediaPanel
          title={results.length ? 'Your result' : 'Live preview'}
          status={`${files.length} image${files.length === 1 ? '' : 's'} · up to ${maxKb} KB`}
          error={error || undefined}
          action={(
            <button type="button" onClick={() => void run()} disabled={isProcessing} className={panelMain}>
              {isProcessing ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
              {isProcessing ? 'Resizing…' : results.length ? 'Resize again' : `Resize ${files.length} image${files.length === 1 ? '' : 's'}`}
            </button>
          )}
          extras={<>
            {results.length > 0 && (
              <div className="max-h-64 space-y-2 overflow-y-auto">
              {results.map((result, index) => {
                const outputName = generateFileName('resized', 'jpg', { base: result.file.name });
                return (
                  <div key={`${result.file.name}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <button type="button" onClick={() => setEnlarged(index)} aria-pressed={(enlarged ?? 0) === index} aria-label={`Show ${outputName} in the preview`} className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200">
                        <img src={result.previewUrl} alt="" className="h-14 w-14 rounded-lg border border-slate-200 bg-white object-contain" />
                      </button>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800">{outputName}</p>
                        <p className="mt-1 text-xs text-slate-500">{result.width} × {result.height} px · {formatBytes(result.file.size)} → {formatBytes(result.blob.size)} · quality {Math.round(result.quality * 100)}%</p>
                        <p className={`mt-1 text-xs font-semibold ${result.reachedTarget ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {result.reachedTarget ? (minBytes ? `Between ${minKb} and ${maxKb} KB` : `Under ${maxKb} KB`) : `Could not reach ${maxKb} KB. Raise the limit${useExact ? ' or use a smaller width and height' : ''}.`}
                        </p>
                        {result.padded && <p className="mt-1 text-xs text-slate-500">Blank data was added inside the file to reach {minKb} KB; the picture is unchanged.</p>}
                        <ul className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-600" aria-label="Checks against your settings">
                          <li>{result.reachedTarget ? '✓' : '✗'} Size {formatBytes(result.blob.size)} of {maxKb} KB</li>
                          {minBytes > 0 && <li>{result.blob.size >= minBytes ? '✓' : '✗'} At least {minKb} KB</li>}
                          {useExact && <li>{result.width === pixelsW && result.height === pixelsH ? '✓' : '✗'} Exactly {pixelsW} × {pixelsH} px</li>}
                          <li>✓ JPG</li>
                        </ul>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button type="button" onClick={() => saveBlob(result.blob, outputName)} className={mediaSecond}><Download className="h-4 w-4" aria-hidden="true" />Download</button>
                      <ShareFileButton iconOnly className={mediaSecond} getFile={() => toFile(result.blob, outputName)} />
                    </div>
                  </div>
                );
              })}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {results.length > 1 && <button type="button" onClick={() => results.forEach((item) => saveBlob(item.blob, generateFileName('resized', 'jpg', { base: item.file.name })))} className={mediaSecond}><Download className="h-4 w-4" aria-hidden="true" />Download all</button>}
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={reset} disabled={isProcessing} /></span>
            </div>
          </>}
        >
          <div className="flex min-h-48 items-center justify-center">
            <PhotoThumb file={first ? first.blob : files[0]!} alt={first ? 'The first resized image' : 'The first chosen image'} className="max-h-56" />
          </div>
        </MediaPanel>
      )}
    />
  );
};

export default ImageResizer;
