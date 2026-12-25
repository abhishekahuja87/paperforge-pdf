import React, { useState } from 'react';
import { ImageDown, LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatBytes } from '../../lib/browserTools';
import { generateFileName } from '../../lib/pdf/naming';
import { processBrowserImage, type BrowserImageFormat } from '../../lib/media/imageProcessing';
import { MakerSection } from '../common/MakerSection';
import { StarterChoices, starterSummary } from '../common/StarterChoices';
import { ToolNotes } from '../common/ToolNotes';
import { ConfirmButton } from './shared/ConfirmButton';
import { MediaLayout, MediaPanel } from './media/MediaLayout';
import { panelMain } from './devtools/DevLayout';
import { PhotoFileList, PhotoResults, PhotoStart, PhotoThumb } from './photo/PhotoKit';
import STARTERS from '../../locales/packs/toolstarters.en.json';

interface CompressedImage {
  file: File;
  blob: Blob;
  width: number;
  height: number;
  format: BrowserImageFormat;
}

type CompressionFormat = 'keep' | 'image/jpeg' | 'image/webp' | 'image/png';
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ACCEPT = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';
const selectClass = 'mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm';

function chooseFormat(file: File, format: CompressionFormat): BrowserImageFormat {
  if (format !== 'keep') return format;
  return file.type === 'image/png' || file.type === 'image/webp' ? file.type : 'image/jpeg';
}

const extensionFor: Record<BrowserImageFormat, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const FORMAT_LABEL: Record<CompressionFormat, string> = { keep: 'Same format', 'image/jpeg': 'JPG', 'image/webp': 'WebP', 'image/png': 'PNG' };
const outputName = (result: CompressedImage) => generateFileName('compressed', extensionFor[result.format], { base: result.file.name });

export const ImageCompressor: React.FC = () => {
  const { t, i18n } = useTranslation('image');
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<CompressedImage[]>([]);
  const [quality, setQuality] = useState(75);
  const [maxDimension, setMaxDimension] = useState(0);
  const [format, setFormat] = useState<CompressionFormat>('keep');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const now = { format, quality: String(quality), max: String(maxDimension) };
  const active = STARTERS.imgcompress.find((item) => Object.entries(item.values).every(([key, v]) => now[key as keyof typeof now] === v))?.id ?? '';
  const pick = (id: string) => {
    const item = STARTERS.imgcompress.find((entry) => entry.id === id);
    if (!item) return;
    setFormat(item.values.format as CompressionFormat); setQuality(Number(item.values.quality)); setMaxDimension(Number(item.values.max)); setResults([]);
  };

  const addFiles = (selected: FileList | File[]) => {
    const added = Array.from(selected);
    const supported = added.filter((file) => IMAGE_TYPES.includes(file.type));
    const rejected = added.filter((file) => !IMAGE_TYPES.includes(file.type));
    setFiles((current) => [...current, ...supported]);
    setResults([]);
    setError(rejected.length ? `Unsupported file${rejected.length === 1 ? '' : 's'}: ${rejected.map((file) => file.name).join(', ')}. Choose PNG, JPG, or WebP images.` : '');
  };

  const compress = async () => {
    setIsProcessing(true);
    setError('');
    setResults([]);
    const processed: CompressedImage[] = [];
    const failures: string[] = [];
    try {
      for (const file of files) {
        try {
          const targetFormat = chooseFormat(file, format);
          const result = await processBrowserImage(file, {
            format: targetFormat,
            quality: quality / 100,
            ...(maxDimension > 0 ? { maxDimension } : {}),
          });
          processed.push({ file, ...result, format: targetFormat });
        } catch (reason) {
          failures.push(`${file.name}: ${reason instanceof Error ? reason.message : 'Compression failed.'}`);
        }
      }
      setResults(processed);
      if (failures.length) setError(failures.join(' '));
      if (processed.length > 0 && processed.every((result) => result.blob.size >= result.file.size)) {
        setError((current) => `${current ? `${current} ` : ''}The selected settings did not reduce any file size. Try a lower quality or smaller maximum dimension.`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => { setFiles([]); setResults([]); setError(''); pick('lighter'); };
  const change = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setResults([]); };

  if (files.length === 0) return <PhotoStart accept={ACCEPT} multiple onFiles={addFiles} disabled={isProcessing} error={error} />;

  const totalBefore = results.reduce((sum, item) => sum + item.file.size, 0);
  const totalAfter = results.reduce((sum, item) => sum + item.blob.size, 0);
  const first = results[0];
  return (
    <MediaLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.imgcompress, active)} openAlways openOnDesktop rememberAs="imgcompress-start">
          <StarterChoices starters={STARTERS.imgcompress} active={active} onPick={pick} />
        </MakerSection>
        <MakerSection step={2} title="Your images" summary={`${t('selected', { count: files.length })} · ${formatBytes(files.reduce((sum, file) => sum + file.size, 0))}`} openAlways openOnDesktop rememberAs="imgcompress-files">
          <PhotoFileList files={files} accept={ACCEPT} onAdd={addFiles} disabled={isProcessing} />
        </MakerSection>
        <MakerSection step={3} title="Format, quality and size" summary={`${FORMAT_LABEL[format]} · ${quality}% · ${maxDimension ? `up to ${maxDimension} px` : 'same size'}`} openOnDesktop rememberAs="imgcompress-settings">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Output format
              <select value={format} disabled={isProcessing} onChange={(event) => change(setFormat)(event.target.value as CompressionFormat)} className={selectClass}>
                <option value="keep">Keep format when possible</option>
                <option value="image/jpeg">JPG · smaller, no transparency</option>
                <option value="image/webp">WebP · efficient, supports transparency</option>
                <option value="image/png">PNG · lossless, may be larger</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Maximum width or height
              <select value={maxDimension} disabled={isProcessing} onChange={(event) => change(setMaxDimension)(Number(event.target.value))} className={selectClass}>
                <option value={0}>Keep original dimensions</option>
                <option value={2560}>Up to 2560 px · large images</option>
                <option value={1920}>Up to 1920 px · Full HD</option>
                <option value={1280}>Up to 1280 px · web</option>
                <option value={800}>Up to 800 px · small web images</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
              <span lang={i18n.language}>{t('quality', { quality })}</span>
              <input type="range" min="10" max="95" step="1" value={quality} disabled={isProcessing} onChange={(event) => change(setQuality)(Number(event.target.value))} className="mt-1.5 w-full accent-orange-700" />
              <span className="mt-1.5 block font-normal text-slate-500">Applies to JPG and WebP output.</span>
            </label>
          </div>
          {format === 'image/png' && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">PNG is lossless; changing the dimensions may reduce size, but PNG re-encoding can also make some images larger.</p>}
        </MakerSection>
        <ToolNotes folded items={[
          'Processing happens in this browser using canvas. Your photos are never uploaded, and the original files are not changed.',
          'Resizing and lossy formats (JPG, WebP) may reduce visual quality. Compare the result before you delete the original.',
          'How much smaller a file gets depends on the picture: busy photos shrink less than plain backgrounds.',
        ]} />
      </>}
      panel={(
        <MediaPanel
          title={results.length ? 'Your result' : 'Live preview'}
          status={results.length ? `${formatBytes(totalBefore)} → ${formatBytes(totalAfter)}` : `${files.length} ${files.length === 1 ? 'image' : 'images'}`}
          error={error || undefined}
          action={(
            <button type="button" onClick={() => void compress()} disabled={isProcessing} className={panelMain}>
              {isProcessing ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImageDown className="h-4 w-4" aria-hidden="true" />}
              <span lang={i18n.language}>{isProcessing ? t('compressing') : results.length ? 'Compress again' : t('compress', { count: files.length })}</span>
            </button>
          )}
          extras={<>
            {results.length > 0 && <PhotoResults downloadLabel={t('download')} items={results.map((result) => {
              const saved = result.file.size - result.blob.size;
              const percent = result.file.size ? (saved / result.file.size) * 100 : 0;
              return { name: outputName(result), blob: result.blob, detail: `${result.width} × ${result.height} · ${formatBytes(result.file.size)} → ${formatBytes(result.blob.size)}`, note: saved > 0 ? `${percent.toFixed(1)}% smaller` : `${formatBytes(Math.abs(saved))} larger; try lower quality or dimensions`, good: saved > 0 };
            })} />}
            <div className="flex justify-end"><ConfirmButton label="Start again" onConfirm={reset} disabled={isProcessing} /></div>
          </>}
        >
          <div className="flex min-h-48 items-center justify-center">
            <PhotoThumb file={first ? first.blob : files[0]!} alt={first ? 'The first compressed image' : 'The first chosen image'} className="max-h-56" />
          </div>
        </MediaPanel>
      )}
    />
  );
};
