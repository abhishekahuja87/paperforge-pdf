import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Files,
  Loader2,
  Trash2,
} from 'lucide-react';
import { mergePdfFiles } from '../../lib/pdf/merge';
import { getPdfPageCount, parsePageRanges } from '../../lib/pdf/split';
import { generatePdfFilename } from '../../lib/pdf/naming';
import { formatFileSize } from '../../lib/pdf/fileName';
import { SaveResult, StartOverButton } from '../common/SaveResult';
import { UploadNote } from '../common/UploadNote';
import { FileDropZone } from '../common/FileDropZone';
import { useTranslation } from 'react-i18next';
import { useProtectedPdf } from '../common/ProtectedPdfGate';
import { MakerSection } from '../common/MakerSection';
import { MediaLayout, MediaPanel } from './media/MediaLayout';

export const MergePdf: React.FC = () => {
  const { prepare, dialog: passwordDialog } = useProtectedPdf();
  const { t } = useTranslation('merge');
  const [files, setFiles] = useState<File[]>([]);
  // Page count and optional page selection for each file, keyed by the File object.
  const [pageCounts, setPageCounts] = useState<Map<File, number>>(new Map());
  const [ranges, setRanges] = useState<Map<File, string>>(new Map());
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState('');
  const [error, setError] = useState<{ key: 'invalid' | 'failed'; reason?: string } | null>(null);

  useEffect(() => {
    if (!downloadUrl) return;
    return () => URL.revokeObjectURL(downloadUrl);
  }, [downloadUrl]);

  const addPreparedFiles = (selectedFiles: File[]) => {
    const pdfFiles = selectedFiles.filter(
      (file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'),
    );
    const rejectedCount = selectedFiles.length - pdfFiles.length;

    if (pdfFiles.length > 0) {
      setFiles((currentFiles) => [...currentFiles, ...pdfFiles]);
      setDownloadUrl(null);
      setDownloadName('');
      for (const file of pdfFiles) {
        void file.arrayBuffer()
          .then((buffer) => getPdfPageCount(buffer))
          .then((count) => setPageCounts((current) => new Map(current).set(file, count)))
          .catch(() => undefined);
      }
    }

    setError(rejectedCount > 0 ? { key: 'invalid' } : null);
  };

  const removeFile = (index: number) => {
    setFiles((currentFiles) => currentFiles.filter((_, fileIndex) => fileIndex !== index));
    setDownloadUrl(null);
    setDownloadName('');
    setError(null);
  };

  const moveFile = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= files.length) return;

    const updatedFiles = [...files];
    const [movedFile] = updatedFiles.splice(index, 1);
    updatedFiles.splice(targetIndex, 0, movedFile);
    setFiles(updatedFiles);
    setDownloadUrl(null);
    setDownloadName('');
  };

  const sortByName = () => {
    setFiles((current) => [...current].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })));
    setDownloadUrl(null);
    setDownloadName('');
  };

  const setRange = (file: File, value: string) => {
    setRanges((current) => new Map(current).set(file, value));
    setDownloadUrl(null);
    setDownloadName('');
  };

  /** Pages a file will contribute: all of them, or the ones named in its range box. */
  const pagesFrom = (file: File): number | null => {
    const total = pageCounts.get(file);
    if (total === undefined) return null;
    const range = (ranges.get(file) ?? '').trim();
    return range ? parsePageRanges(range, total).length : total;
  };
  const totalPages = files.reduce((sum, file) => sum + (pagesFrom(file) ?? 0), 0);
  const allCounted = files.every((file) => pageCounts.has(file));

  const startOver = () => {
    setFiles([]);
    setPageCounts(new Map());
    setRanges(new Map());
    setDownloadUrl(null);
    setDownloadName('');
    setError(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) return;

    try {
      setIsProcessing(true);
      setError(null);

      const mergedBlob = await mergePdfFiles(files, files.map((file) => ranges.get(file) ?? ''));
      setDownloadUrl(URL.createObjectURL(mergedBlob));
      setDownloadName(generatePdfFilename('documents', 'merged', `${files.length}files`));
    } catch (mergeError) {
      const reason = mergeError instanceof Error ? mergeError.message : undefined;
      setError({ key: 'failed', reason });
    } finally {
      setIsProcessing(false);
    }
  };

  if (files.length > 0) return (
    <>
      {passwordDialog}
      <MediaLayout narrow
        options={<>
          <MakerSection step={1} title={t('order')} summary={files.length ? `${files.length} ${files.length === 1 ? 'file' : 'files'}` : 'No files yet'} openAlways openOnDesktop>
            <div className="space-y-2" aria-label={t('order')}>
              <FileDropZone
                accept=".pdf,application/pdf"
                multiple
                disabled={isProcessing}
                onFiles={(selected) => { void (async () => { const ready: File[] = []; for (const file of selected) { const prepared = await prepare(file); if (prepared) ready.push(prepared); } if (ready.length > 0) addPreparedFiles(ready); })(); }}
              />
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600" aria-live="polite">
                  {t('orderCount', { count: files.length })}
                </h3>
                <span className="text-xs text-stone-400">{t('firstPage')}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-stone-600">
                <span aria-live="polite">{allCounted ? t('totalPages', { count: totalPages, defaultValue: '{{count}} pages in the merged file' }) : ''}</span>
                {files.length > 1 && (
                  <button type="button" onClick={sortByName} className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-semibold text-stone-700 hover:bg-orange-50">{t('sortByName', { defaultValue: 'Sort A to Z' })}</button>
                )}
              </div>
              <ol className="space-y-2">
                {files.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-2.5 transition hover:border-orange-200 sm:gap-3 sm:px-3"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-xs font-bold tabular-nums text-orange-800">
                      {index + 1}
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-orange-700" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-stone-800" title={file.name}>{file.name}</span>
                        <span className="mt-0.5 block text-xs text-stone-400">
                          {pageCounts.has(file) ? `${pageCounts.get(file)} ${pageCounts.get(file) === 1 ? 'page' : 'pages'} • ` : ''}
                          {formatFileSize(file.size)}
                        </span>
                        <label className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-stone-500">
                          {t('pagesToUse', { defaultValue: 'Pages to use' })}
                          <input
                            type="text"
                            inputMode="numeric"
                            value={ranges.get(file) ?? ''}
                            onChange={(event) => setRange(file, event.target.value)}
                            placeholder={t('allPages', { defaultValue: 'all, or e.g. 1-3, 5' })}
                            className="w-full max-w-[10rem] rounded-lg border border-stone-200 px-2 py-1 text-xs text-stone-800 sm:w-32"
                          />
                          {(ranges.get(file) ?? '').trim() && pagesFrom(file) !== null && (
                            <span className={pagesFrom(file) === 0 ? 'font-semibold text-rose-700' : ''}>{pagesFrom(file) === 0 ? 'no pages match' : `${pagesFrom(file)} selected`}</span>
                          )}
                        </label>
                      </span>
                    </span>
                    <span className="-mt-1 flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveFile(index, 'up')}
                        disabled={index === 0 || isProcessing}
                        aria-label={t('moveFileUp', { file: file.name })}
                        title={t('moveUp')}
                        className="rounded-lg p-2 text-stone-500 transition hover:bg-orange-50 hover:text-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFile(index, 'down')}
                        disabled={index === files.length - 1 || isProcessing}
                        aria-label={t('moveFileDown', { file: file.name })}
                        title={t('moveDown')}
                        className="rounded-lg p-2 text-stone-500 transition hover:bg-orange-50 hover:text-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        disabled={isProcessing}
                        aria-label={t('removeFile', { file: file.name })}
                        title={t('remove')}
                        className="rounded-lg p-2 text-stone-400 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </MakerSection>
        </>}
        panel={(
          <MediaPanel title="Your result">
            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-800">
                {t(error.key)} {error.reason && <span lang="en">{error.reason}</span>}
              </p>
            )}
            {files.length > 0 && !downloadUrl && <button
              type="button"
              onClick={handleMerge}
              disabled={files.length < 2 || isProcessing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-orange-800 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500 disabled:shadow-none"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{t('merging')}</span>
                </>
              ) : (
                <>
                  <Files className="h-4 w-4" aria-hidden="true" />
                  <span>{files.length < 2 ? t('addMore') : t('action')}</span>
                </>
              )}
            </button>}
            {downloadUrl && <SaveResult href={downloadUrl} name={downloadName} label={t('ready')} saveLabel={t('save')} />}
            {downloadUrl && <StartOverButton onClick={startOver}>Merge other files</StartOverButton>}
          </MediaPanel>
        )}
      />
    </>
  );

  return (
    <>
      {passwordDialog}
      <section className="min-w-0 overflow-hidden rounded-[1.75rem] border border-stone-200 bg-[var(--theme-surface)] shadow-[0_24px_70px_-48px_var(--theme-card-shadow-color)]">
        <div className="space-y-4 p-4 sm:p-6">
          <FileDropZone
            accept=".pdf,application/pdf"
            multiple
            disabled={isProcessing}
            onFiles={(selected) => { void (async () => { const ready: File[] = []; for (const file of selected) { const prepared = await prepare(file); if (prepared) ready.push(prepared); } if (ready.length > 0) addPreparedFiles(ready); })(); }}
          />

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-800">
              {t(error.key)} {error.reason && <span lang="en">{error.reason}</span>}
            </p>
          )}

          <UploadNote>{t('empty')}</UploadNote>
        </div>
      </section>
    </>
  );
};

export default MergePdf;
