import React, { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import type { DocImage } from '../../../lib/docx/model';
import { loadPhoto } from '../../../lib/docs/photo';
import T from '../../../locales/packs/worddocs.text.en.json';
import { buttonClass } from '../workbooks/shared';

const c = T.common;

/** A photo or logo box for the Word makers: a small picture, Add or Change, and Remove. The picture is cut to the frame and made smaller on this device. */
export const PhotoField: React.FC<{ label: string; hint?: string; ratio?: number; image?: DocImage; onChange: (img: DocImage | undefined) => void }> = ({ label, hint, ratio = 4 / 3, image, onChange }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(false);
    try { onChange(await loadPhoto(file, ratio)); } catch { setError(true); }
  };
  return (
    <div className="text-xs font-semibold text-slate-700">
      <p>{label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {image && <img src={image.url} alt="" className="h-16 rounded-md object-cover" style={{ aspectRatio: String(ratio) }} />}
        <input ref={ref} type="file" accept="image/*" className="sr-only" aria-label={label} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" onClick={() => ref.current?.click()} className={buttonClass}><ImagePlus className="h-4 w-4" aria-hidden="true" />{image ? c.photoChange : c.photoAdd}</button>
        {image && <button type="button" onClick={() => onChange(undefined)} className="text-xs font-semibold text-red-700 underline">{c.photoRemove}</button>}
      </div>
      <span className="mt-0.5 block text-[11px] font-normal text-slate-500">{hint ?? c.photoHint}</span>
      {error && <span role="alert" className="mt-1 block text-[11px] font-semibold text-red-700">{c.photoFailed}</span>}
    </div>
  );
};
