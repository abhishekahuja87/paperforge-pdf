import React, { useState } from 'react';
import { Image, LoaderCircle } from 'lucide-react';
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

interface ConvertedImage {
  file: File;
  blob: Blob;
  width: number;
  height: number;
  format: BrowserImageFormat;
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ACCEPT = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';
const FORMAT_EXTENSIONS: Record<BrowserImageFormat, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const FORMAT_LABEL: Record<BrowserImageFormat, string> = { 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WebP' };
const outputName = (result: ConvertedImage) => generateFileName('converted', FORMAT_EXTENSIONS[result.format], { base: result.file.name });

export const ImageConverter: React.FC = () => {
  const { t, i18n } = useTranslation('image');
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ConvertedImage[]>([]);
  const [format, setFormat] = useState<BrowserImageFormat>('image/webp');
  const [quality, setQuality] = useState(85);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const now = { format, quality: String(quality) };
  const active = STARTERS.imgconvert.find((item) => Object.entries(item.values).every(([key, v]) => now[key as keyof typeof now] === v))?.id ?? '';
  const pick = (id: string) => {
    const item = STARTERS.imgconvert.find((entry) => entry.id === id);
    if (!item) return;
    setFormat(item.values.format as BrowserImageFormat); setQuality(Number(item.values.quality)); setResults([]);
  };

  const addFiles = (selectedFiles: FileList | File[]) => {
    const accepted = Array.from(selectedFiles).filter((file) => ACCEPTED_TYPES.includes(file.type));
    const rejected = Array.from(selectedFiles).filter((file) => !ACCEPTED_TYPES.includes(file.type));
    setFiles((current) => [...current, ...accepted]);
    setResults([]);
    setError(rejected.length ? `Unsupported file${rejected.length === 1 ? '' : 's'}: ${rejected.map((file) => file.name).join(', ')}. Choose PNG, JPG, or WebP images.` : '');
  };

  const convert = async () => {
    if (!files.length) return;
    setIsProcessing(true);
    setError('');
    setResults([]);
    const converted: ConvertedImage[] = [];
    const failures: string[] = [];
    try {
      for (const file of files) {
        try {
          const result = await processBrowserImage(file, { format, quality: quality / 100 });
          converted.push({ file, ...result, format });
        } catch (reason) {
          failures.push(`${file.name}: ${reason instanceof Error ? reason.message : 'Conversion failed.'}`);
        }
      }
      setResults(converted);
      if (failures.length) setError(failures.join(' '));
      if (!converted.length && !failures.length) setError('No images were converted.');
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => { setFiles([]); setResults([]); setError(''); pick('webp'); };
  const hasLossyFormat = format !== 'image/png';

  if (files.length === 0) return <PhotoStart accept={ACCEPT} multiple onFiles={addFiles} disabled={isProcessing} error={error} />;

  const first = results[0];
  return (
    <MediaLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.imgconvert, active)} openAlways openOnDesktop rememberAs="imgconvert-start">
          <StarterChoices starters={STARTERS.imgconvert} active={active} onPick={pick} />
        </MakerSection>
        <MakerSection step={2} title="Your images" summary={`${t('selected', { count: files.length })} · ${formatBytes(files.reduce((sum, file) => sum + file.size, 0))}`} openAlways openOnDesktop rememberAs="imgconvert-files">
          <PhotoFileList files={files} accept={ACCEPT} onAdd={addFiles} disabled={isProcessing} />
        </MakerSection>
        <MakerSection step={3} title="Format and quality" summary={`${FORMAT_LABEL[format]}${hasLossyFormat ? ` · ${quality}%` : ''}`} openOnDesktop rememberAs="imgconvert-settings">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Convert to
              <select value={format} disabled={isProcessing} onChange={(event) => { setFormat(event.target.value as BrowserImageFormat); setResults([]); }} className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                <option value="image/png">PNG · lossless, supports transparency</option>
                <option value="image/jpeg">JPG · compact, no transparency</option>
                <option value="image/webp">WebP · compact, supports transparency</option>
              </select>
            </label>
            {hasLossyFormat ? (
              <label className="text-xs font-semibold text-slate-700">
                <span lang={i18n.language}>{t('quality', { quality })}</span>
                <input type="range" min="10" max="100" step="1" value={quality} disabled={isProcessing} onChange={(event) => { setQuality(Number(event.target.value)); setResults([]); }} className="mt-1.5 w-full accent-orange-700" />
                <span className="mt-1.5 block font-normal text-slate-500">Higher quality usually means a larger file.</span>
              </label>
            ) : (
              <p className="self-center text-xs leading-relaxed text-slate-500">PNG keeps image detail and transparency. Quality settings do not apply to PNG.</p>
            )}
          </div>
          {format === 'image/jpeg' && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">JPG does not support transparency. Transparent areas are filled with white.</p>}
        </MakerSection>
        <ToolNotes folded items={[
          'Images stay on your device. Conversion uses the browser\'s built-in image decoder and canvas encoder.',
          'Metadata such as the camera, date and location is not copied into the converted file.',
          'The original files are not changed.',
        ]} />
      </>}
      panel={(
        <MediaPanel
          title={results.length ? 'Your result' : 'Live preview'}
          status={`${files.length} ${files.length === 1 ? 'image' : 'images'} → ${FORMAT_LABEL[format]}`}
          error={error || undefined}
          action={(
            <button type="button" onClick={() => void convert()} disabled={isProcessing} className={panelMain}>
              {isProcessing ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Image className="h-4 w-4" aria-hidden="true" />}
              <span lang={i18n.language}>{isProcessing ? t('converting') : results.length ? 'Convert again' : t('convert', { count: files.length })}</span>
            </button>
          )}
          extras={<>
            {results.length > 0 && <PhotoResults downloadLabel={t('download')} items={results.map((result) => {
              const difference = result.blob.size - result.file.size;
              return { name: outputName(result), blob: result.blob, detail: `${result.width} × ${result.height} · ${formatBytes(result.file.size)} → ${formatBytes(result.blob.size)}`, note: difference <= 0 ? `${formatBytes(Math.abs(difference))} smaller` : `${formatBytes(difference)} larger` };
            })} />}
            <div className="flex justify-end"><ConfirmButton label="Start again" onConfirm={reset} disabled={isProcessing} /></div>
          </>}
        >
          <div className="flex min-h-48 items-center justify-center">
            <PhotoThumb file={first ? first.blob : files[0]!} alt={first ? 'The first converted image' : 'The first chosen image'} className="max-h-56" />
          </div>
        </MediaPanel>
      )}
    />
  );
};
