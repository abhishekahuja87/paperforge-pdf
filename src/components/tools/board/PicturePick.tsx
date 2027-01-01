import { useId, useRef, useState } from 'react';
import { Crop, ImagePlus, X } from 'lucide-react';
import { ART, ART_GROUPS, artById, artUrl, pictureUrl, type ArtGroup } from '../../../lib/board/art';
import { isPhoto } from '../../../lib/board/photo';
import { fieldClass } from '../../common/FieldKit';
import { usePhotoEditor } from './PhotoEditor';

/** The button that shows the chosen picture of an item, and the tray below the row with our drawings and "your own photo". */
export function usePicturePick(value: string, onChange: (value: string) => void, groups: ArtGroup[], name: string, { auto, big = false }: { /** The picture in use while nothing is chosen here. */ auto?: string; big?: boolean } = {}) {
  const [open, setOpen] = useState(false), [find, setFind] = useState(''), input = useRef<HTMLInputElement>(null), id = useId();
  const shownValue = value || auto || '', url = shownValue === 'none' ? '' : pictureUrl(shownValue), photo = usePhotoEditor(value || auto || '', onChange, name);
  const choose = async (file: File | undefined) => {
    if (!file) return; if (await photo.choose(file)) setOpen(false);
    if (input.current) input.current.value = '';
  };
  const wanted = find.trim().toLowerCase(), fits = (group: ArtGroup) => ART.filter((art) => art.group === group && (!wanted || `${art.label} ${art.id} ${ART_GROUPS.find((g) => g.id === group)!.label}`.toLowerCase().includes(wanted))), shown = groups.map((group) => ({ group: ART_GROUPS.find((g) => g.id === group)!, arts: open ? fits(group) : [] })).filter((row) => row.arts.length);
  const button = (
    <button type="button" aria-expanded={open} aria-controls={id} aria-label={`Picture for ${name}: ${value.startsWith('art:') ? artById(value.slice(4))?.label ?? 'drawing' : value ? 'your own' : 'none'}`} title="Choose a picture" onClick={() => setOpen(!open)} className={`flex ${big ? 'h-16 w-16' : 'h-10 w-10'} shrink-0 items-center justify-center overflow-hidden rounded-lg border ${open ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
      {url ? <img src={url} alt="" className={`h-full w-full ${shownValue.startsWith('art:') ? 'object-contain p-1' : 'object-cover'}`} /> : value && value !== 'none' ? <span className="text-lg">{value}</span> : <ImagePlus className="h-4 w-4 text-slate-500" aria-hidden="true" />}
    </button>
  );
  const tray = <>{photo.editor}{open && (
    <div id={id} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => input.current?.click()} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"><ImagePlus className="h-4 w-4" aria-hidden="true" />Your own photo</button>
        {isPhoto(shownValue) && <button type="button" onClick={photo.adjust} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"><Crop className="h-4 w-4" aria-hidden="true" />Crop and adjust</button>}
        {value && <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"><X className="h-4 w-4" aria-hidden="true" />No picture</button>}
        <button type="button" onClick={() => setOpen(false)} className="ml-auto inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100">Close</button>
      </div>
      {photo.error && <p role="alert" className="text-xs font-semibold text-red-700">{photo.error}</p>}
      <input type="search" value={find} maxLength={30} aria-label="Find a drawing" placeholder={`Find one of ${ART.length} drawings: shoe, bus, star, number`} onChange={(event) => setFind(event.target.value)} className={`${fieldClass} !mt-0`} />
      {!shown.length && <p role="status" className="text-xs text-slate-600">No drawing for “{find}”. Try another word or use your own photo.</p>}
      <div className="max-h-80 space-y-3 overflow-y-auto">{shown.map(({ group, arts }) => (
        <div key={group.id}>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">{group.label}</p>
          <div className="flex flex-wrap gap-1.5">
            {arts.map((art) => <button key={art.id} type="button" title={art.label} aria-label={art.label} aria-pressed={value === `art:${art.id}`} onClick={() => { onChange(`art:${art.id}`); setOpen(false); }} className={`h-10 w-10 rounded-lg border p-1 ${value === `art:${art.id}` ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}><img src={artUrl(art.id, 64)} alt="" loading="lazy" className="h-full w-full" /></button>)}
          </div>
        </div>
      ))}</div>
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => void choose(event.target.files?.[0])} />
    </div>
  )}</>;
  return { button, tray };
}
