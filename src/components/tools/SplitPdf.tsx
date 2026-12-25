import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PdfFileBar } from '../common/PdfFileBar';
import { SaveResult, StartOverButton } from '../common/SaveResult';
import { FileDropZone } from '../common/FileDropZone';
import { AlertCircle, Scissors, RefreshCw, Sparkles } from 'lucide-react';
import { getPdfPageCount, parsePageRanges, extractPages } from '../../lib/pdf/split';
import { generatePdfFilename } from '../../lib/pdf/naming';
import { useProtectedPdf } from '../common/ProtectedPdfGate';
import { MakerSection } from '../common/MakerSection';
import { MediaLayout, MediaPanel } from './media/MediaLayout';

/** "1, 3, 5, ..." (start 1) or "2, 4, 6, ..." (start 2) as a page list. */
const oddEven = (pageCount: number, start: 1 | 2): string => {
  const pages: number[] = [];
  for (let page = start; page <= pageCount; page += 2) pages.push(page);
  return pages.join(', ');
};

export const SplitPdf: React.FC = () => {
  const { prepare, dialog: passwordDialog } = useProtectedPdf();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [rangeInput, setRangeInput] = useState<string>('');
  const selectedCount = parsePageRanges(rangeInput, pageCount).length;
  const [status, setStatus] = useState<'idle' | 'loading' | 'processing' | 'done' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  // Free the generated file when it is replaced or the page is left.
  useEffect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); }, [downloadUrl]);
  const [downloadName, setDownloadName] = useState<string>('');

  // Dirty state tracking
  const [lastGeneratedKey, setLastGeneratedKey] = useState<string>('');

  const currentSettingsKey = JSON.stringify({
    fileName: file?.name,
    rangeInput: rangeInput.trim(),
  });

  const isOutOfSync = downloadUrl !== null && currentSettingsKey !== lastGeneratedKey;

  const handleFile = async (selectedFile: File) => {
    if (selectedFile.type !== 'application/pdf' && !selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setErrorMessage('Please select a valid PDF file.');
      setStatus('error');
      return;
    }

    try {
      setStatus('loading');
      setErrorMessage('');
      const buffer = await selectedFile.arrayBuffer();
      const count = await getPdfPageCount(buffer);

      setFile(selectedFile);
      setPageCount(count);
      setRangeInput(`1-${Math.min(count, 3)}`);
      setStatus('idle');
    } catch {
      setErrorMessage('Failed to read PDF. The document might be password protected or corrupted.');
      setStatus('error');
    }
  };

  const handleSplit = async () => {
    if (!file) return;

    const indices = parsePageRanges(rangeInput, pageCount);
    if (indices.length === 0) {
      setErrorMessage(`Please enter a valid page range between 1 and ${pageCount}.`);
      setStatus('error');
      return;
    }

    try {
      setStatus('processing');
      setErrorMessage('');

      const buffer = await file.arrayBuffer();
      const outputBytes = await extractPages(buffer, indices);
      const blob = new Blob([outputBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);

      const cleanRange = rangeInput.replace(/\s+/g, '').replace(/,/g, '_');
      const finalName = generatePdfFilename(file.name, 'split', `pages-${cleanRange}`);

      setDownloadUrl(url);
      setDownloadName(finalName);
      setLastGeneratedKey(currentSettingsKey);
      setStatus('done');
    } catch {
      setErrorMessage('An error occurred during extraction. Check if pages are within range.');
      setStatus('error');
    }
  };

  const handleReset = () => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFile(null);
    setPageCount(0);
    setRangeInput('');
    setDownloadUrl(null);
    setDownloadName('');
    setStatus('idle');
    setErrorMessage('');
    setLastGeneratedKey('');
  };

  if (file) return (
    <>
      {passwordDialog}
      <MediaLayout narrow
        options={<>
          <PdfFileBar name={file.name} size={file.size} pages={pageCount} onChange={handleReset} />
          <MakerSection step={1} title="Pages to extract" summary={rangeInput.trim() ? `Pages ${rangeInput.trim()}` : 'No pages chosen yet'} openAlways openOnDesktop>
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700" htmlFor="SplitPdf-137">
                  Pages to Extract
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input id="SplitPdf-137"
                    type="text"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    placeholder={`e.g. 1-3, 5, 8-${pageCount}`}
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setRangeInput(`1-${pageCount}`)}
                    className="px-3 py-2 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer"
                  >
                    All Pages
                  </button>
                  <button type="button" onClick={() => setRangeInput(oddEven(pageCount, 1))} className="px-3 py-2 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer">Odd pages</button>
                  <button type="button" onClick={() => setRangeInput(oddEven(pageCount, 2))} className="px-3 py-2 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer">Even pages</button>
                </div>
                {rangeInput.trim() && (
                  <p role="status" className={`text-xs ${selectedCount === 0 ? 'font-semibold text-rose-700' : 'text-slate-600'}`}>
                    {selectedCount === 0 ? `No pages match. Use numbers from 1 to ${pageCount}.` : `${selectedCount} of ${pageCount} pages selected, in page order. Each page is used once even if listed twice.`}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  Enter individual pages (e.g. <code className="text-slate-700 font-mono">1, 4, 7</code>) or ranges (e.g. <code className="text-slate-700 font-mono">2-5</code>). Max: {pageCount}.
                </p>
                <p className="text-xs text-slate-500">
                  Want many smaller files instead of one? <Link to="/smart-split-pdf" className="font-semibold text-indigo-700 underline">Smart Split PDF</Link> cuts a PDF every few pages, at blank pages, at bookmarks or by file size, and gives you all the parts together.
                </p>
              </div>
            </div>
          </MakerSection>
        </>}
        panel={(
          <MediaPanel title="Your result">
            {errorMessage && (
              <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}



            <div className="pt-2 flex flex-col gap-3">
              {(!downloadUrl || isOutOfSync) && (
                <button
                  onClick={handleSplit}
                  disabled={status === 'processing'}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500 disabled:shadow-none bg-orange-700 hover:bg-orange-800 text-white"
                >
                  {status === 'processing' ? (
                    <Sparkles className="w-4 h-4 animate-spin" />
                  ) : isOutOfSync ? (
                    <RefreshCw className="w-4 h-4" />
                  ) : (
                    <Scissors className="w-4 h-4" />
                  )}
                  <span>
                    {status === 'processing'
                      ? 'Extracting Pages...'
                      : isOutOfSync
                      ? 'Re-Extract with New Range'
                      : 'Extract Pages'}
                  </span>
                </button>
              )}
              {downloadUrl && <SaveResult href={downloadUrl} name={downloadName || 'split_document.pdf'} label="Your extracted PDF is ready" saveLabel="Save PDF" outdated={isOutOfSync} />}
              {downloadUrl && !isOutOfSync && <StartOverButton onClick={handleReset}>Extract from another PDF</StartOverButton>}

            </div>
          </MediaPanel>
        )}
      />
    </>
  );

  return (
    <div className="min-w-0 rounded-[1.75rem] border border-stone-200 bg-[var(--theme-surface)] p-4 shadow-[0_24px_70px_-48px_var(--theme-card-shadow-color)] sm:p-6 space-y-4">
      {passwordDialog}
      {!file && (
        <FileDropZone
          accept=".pdf,application/pdf"
          disabled={status === 'loading'}
          readingPdf={status === 'loading'}
          onFiles={(files) => { void prepare(files[0]).then((prepared) => { if (prepared) void handleFile(prepared); }); }}
        />
      )}
      {!file && errorMessage && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-800">{errorMessage}</p>
      )}

    </div>
  );
};