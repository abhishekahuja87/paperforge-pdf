import React, { useEffect, useRef, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { ShareFileButton } from '../../common/ShareFileButton';
import { formatBytes } from '../../../lib/browserTools';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
import { MediaStartCard, mediaSecond } from '../media/MediaLayout';
import { samplePhotoFile } from '../../../lib/images/samplePhoto';

/**
 * The start screen of a photo tool: the big surface card with the drop box, "Try a sample photo" (a bundled picture,
 * so the tool can be seen working without one's own), any problem, and the in-browser note.
 */
export const PhotoStart: React.FC<{
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  error?: string;
  /** How many sample photos to add (a collage wants several). */
  samples?: number;
  children?: React.ReactNode;
}> = ({ accept, multiple = false, onFiles, disabled = false, error, samples = 1, children }) => {
  const [loading, setLoading] = useState(false);
  const trySample = async () => {
    setLoading(true);
    try { onFiles(await Promise.all(Array.from({ length: samples }, (_, i) => samplePhotoFile(i, `sample-photo-${i + 1}.jpg`)))); } finally { setLoading(false); }
  };
  return (
    <MediaStartCard>
      <FileDropZone accept={accept} multiple={multiple} disabled={disabled || loading} onFiles={onFiles} onSample={() => void trySample()} sampleLabel={samples > 1 ? 'No photos handy? Try sample photos' : 'No photo handy? Try a sample photo'} />
      {children}
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-800">{error}</p>}
      <UploadNote>Your photos are processed in this browser and never uploaded.</UploadNote>
    </MediaStartCard>
  );
};

/** A picture from a File or Blob, fitted inside the preview box on the white panel. */
export const PhotoThumb: React.FC<{ file: Blob | null; alt: string; className?: string }> = ({ file, alt, className = 'max-h-72' }) => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) { setUrl(''); return undefined; }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url ? <img src={url} alt={alt} className={`mx-auto block h-auto max-w-full rounded-lg object-contain ${className}`} /> : null;
};

/** One finished file in a photo tool's panel. */
export interface PhotoResultItem { name: string; blob: Blob; detail: string; note?: string; good?: boolean }

/** The finished files in the result panel: name, size change and a note, with Download and Share on each. */
export const PhotoResults: React.FC<{ items: PhotoResultItem[]; downloadLabel?: string }> = ({ items, downloadLabel = 'Download' }) => (
  <ul className="max-h-56 space-y-2 overflow-y-auto">
    {items.map((item, index) => (
      <li key={`${item.name}-${index}`} className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-800">{item.name}</p>
          <p className="mt-1 text-xs text-slate-600">{item.detail}</p>
          {item.note && <p className={`mt-1 text-xs font-semibold ${item.good === false ? 'text-amber-800' : 'text-emerald-800'}`}>{item.note}</p>}
        </div>
        <span className="flex shrink-0 gap-1.5">
          <button type="button" onClick={() => saveBlob(item.blob, item.name)} aria-label={`Save ${item.name}`} className={mediaSecond}><Download className="h-4 w-4" aria-hidden="true" />{downloadLabel}</button>
          <ShareFileButton iconOnly className={mediaSecond} getFile={async () => toFile(item.blob, item.name)} />
        </span>
      </li>
    ))}
  </ul>
);

/** The chosen files in step 2 of a batch photo tool, with "Add more". */
export const PhotoFileList: React.FC<{ files: File[]; accept: string; onAdd: (files: File[]) => void; disabled?: boolean }> = ({ files, accept, onAdd, disabled = false }) => {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
        {files.map((file, index) => <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
          <span className="min-w-0 truncate font-medium text-slate-700">{file.name}</span><span className="shrink-0 text-slate-500">{formatBytes(file.size)}</span>
        </li>)}
      </ul>
      <input ref={input} type="file" accept={accept} multiple className="sr-only" onChange={(event) => { const picked = [...(event.target.files ?? [])]; event.target.value = ''; if (picked.length) onAdd(picked); }} />
      <button type="button" disabled={disabled} onClick={() => input.current?.click()} className={`${mediaSecond} mt-3`}><Plus className="h-4 w-4" aria-hidden="true" />Add more images</button>
    </>
  );
};
