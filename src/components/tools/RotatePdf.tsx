import React, { useState, useEffect } from 'react';
import { PdfFileBar } from '../common/PdfFileBar';
import { SaveResult, StartOverButton } from '../common/SaveResult';
import { FileDropZone } from '../common/FileDropZone';
import { 
  
  RotateCw, 
  
  AlertCircle, 
  Sparkles,
  RefreshCw 
} from 'lucide-react';
import { getPdfPageCount } from '../../lib/pdf/split';
import { rotatePdf, type RotationAngle, type RotationScope } from '../../lib/pdf/rotate';
import { generatePdfFilename } from '../../lib/pdf/naming';
import { useTranslation } from 'react-i18next';
import { useProtectedPdf } from '../common/ProtectedPdfGate';
import { MakerSection } from '../common/MakerSection';
import { StarterChoices, starterSummary } from '../common/StarterChoices';
import STARTERS from '../../locales/packs/pdfstarters.en.json';
import { MediaLayout, MediaPanel } from './media/MediaLayout';

export const RotatePdf: React.FC = () => {
  const { prepare, dialog: passwordDialog } = useProtectedPdf();
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [angle, setAngle] = useState<RotationAngle>(90);
  const [scope, setScope] = useState<RotationScope>('all');
  // Quick start: a starter sets the main choices and shows as chosen only while they still match it.
  const starters = STARTERS.rotate;
  const pickStarter = (id: string) => { const st = starters.find((item) => item.id === id); if (!st) return; setAngle(st.angle as RotationAngle); setScope(st.scope as RotationScope); };
  const activeStarter = starters.find((st) => st.angle === angle && st.scope === scope)?.id ?? '';
  const [rangeInput, setRangeInput] = useState<string>('');

  const [status, setStatus] = useState<'idle' | 'loading' | 'processing' | 'done' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<'' | 'invalid' | 'readError' | 'rotateError'>('');
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  // Free the generated file when it is replaced or the page is left.
  useEffect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); }, [downloadUrl]);
  const [downloadName, setDownloadName] = useState<string>('');

  const [lastGeneratedKey, setLastGeneratedKey] = useState<string>('');

  const currentSettingsKey = JSON.stringify({
    fileName: file?.name,
    angle,
    scope,
    rangeInput: rangeInput.trim(),
  });

  const isOutOfSync = downloadUrl !== null && currentSettingsKey !== lastGeneratedKey;

  const handleFile = async (selectedFile: File) => {
    if (selectedFile.type !== 'application/pdf' && !selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setErrorMessage('invalid');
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
      setRangeInput(`1-${count}`);
      setStatus('idle');
    } catch {
      setErrorMessage('readError');
      setStatus('error');
    }
  };

  const handleRotate = async () => {
    if (!file) return;

    try {
      setStatus('processing');
      setErrorMessage('');

      const buffer = await file.arrayBuffer();
      const rotatedBytes = await rotatePdf({
        fileBuffer: buffer,
        angle,
        scope,
        rangeString: rangeInput,
      });

      const blob = new Blob([rotatedBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);

      const scopeDetail = scope === 'custom' 
        ? `pages-${rangeInput.replace(/\s+/g, '').replace(/,/g, '_')}` 
        : scope;
      const finalName = generatePdfFilename(file.name, 'rotated', `${angle}deg_${scopeDetail}`);

      setDownloadUrl(url);
      setDownloadName(finalName);
      setLastGeneratedKey(currentSettingsKey);
      setStatus('done');
    } catch {
      setErrorMessage('rotateError');
      setStatus('error');
    }
  };

  const handleReset = () => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFile(null);
    setPageCount(0);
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
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop>
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Rotation" summary={`${angle === 90 ? 'Right' : angle === 270 ? 'Left' : 'Half turn'} · ${scope === 'all' ? 'all pages' : scope === 'custom' ? 'some pages' : `${scope} pages`}`} openAlways openOnDesktop>
            <div className="space-y-5">
              {/* Rotation Angle Selection */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">{t('rotateControls.angle')}</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    { deg: 90 as RotationAngle, label: t('rotateControls.clockwise'), desc: t('rotateControls.right') },
                    { deg: 180 as RotationAngle, label: t('rotateControls.flip'), desc: t('rotateControls.upsideDown') },
                    { deg: 270 as RotationAngle, label: t('rotateControls.counterclockwise'), desc: t('rotateControls.left') },
                  ].map((item) => (
                    <button
                      key={item.deg}
                      type="button"
                      onClick={() => setAngle(item.deg)}
                      className={`min-w-0 break-words p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        angle === item.deg
                          ? 'border-indigo-600 bg-indigo-50/60 text-indigo-950 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5 text-indigo-600" />
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scope Selection */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">{t('rotateControls.scope')}</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'all' as RotationScope, label: t('rotateControls.all') },
                    { id: 'odd' as RotationScope, label: t('rotateControls.odd') },
                    { id: 'even' as RotationScope, label: t('rotateControls.even') },
                    { id: 'custom' as RotationScope, label: t('rotateControls.custom') },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setScope(item.id)}
                      className={`p-2 rounded-lg border text-center transition cursor-pointer text-xs ${
                        scope === item.id
                          ? 'border-indigo-600 bg-indigo-50/60 text-indigo-950 font-semibold ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Range Input (shown when scope === 'custom') */}
              {scope === 'custom' && (
                <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="block text-xs font-semibold text-slate-700" htmlFor="RotatePdf-211">
                    {t('rotateControls.range')}
                  </label>
                  <input id="RotatePdf-211"
                    type="text"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    placeholder={t('rotateControls.placeholder', { count: pageCount })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 bg-white"
                  />
                  <p className="text-xs text-slate-500">
                    {t('rotateControls.rangeHint', { count: pageCount })}
                  </p>
                </div>
              )}
            </div>
          </MakerSection>
        </>}
        panel={(
          <MediaPanel title="Your result">
            {/* Error Message */}
            {errorMessage && (
              <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{t(`rotateControls.${errorMessage}`)}</span>
              </div>
            )}



            {/* Action Buttons */}
            <div className="pt-2 flex flex-col gap-3">
              {(!downloadUrl || isOutOfSync) && (
                <button
                  onClick={handleRotate}
                  disabled={status === 'processing'}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500 disabled:shadow-none bg-orange-700 hover:bg-orange-800 text-white"
                >
                  {status === 'processing' ? (
                    <Sparkles className="w-4 h-4 animate-spin" />
                  ) : isOutOfSync ? (
                    <RefreshCw className="w-4 h-4" />
                  ) : (
                    <RotateCw className="w-4 h-4" />
                  )}
                  <span>
                    {status === 'processing'
                      ? t('rotateControls.rotating')
                      : isOutOfSync
                      ? t('rotateControls.rerotate')
                      : t('rotateControls.rotate')}
                  </span>
                </button>
              )}
              {downloadUrl && <SaveResult href={downloadUrl} name={downloadName || 'rotated_document.pdf'} label="Your rotated PDF is ready" saveLabel="Save PDF" outdated={isOutOfSync} />}
              {downloadUrl && !isOutOfSync && <StartOverButton onClick={handleReset}>Rotate another PDF</StartOverButton>}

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
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-800">{t(`rotateControls.${errorMessage}`)}</p>
      )}

    </div>
  );
};