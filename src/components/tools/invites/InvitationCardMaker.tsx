import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, ImagePlus } from 'lucide-react';
import { fieldClass } from '../../common/FieldKit';
import { Slider, Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerPreview, actionButton, iconButton } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { loadPosterFonts } from '../../../lib/poster/fonts';
import { loadPhoto, type LoadedImage } from '../../../lib/poster/images';
import { BODY_FONTS, DESIGNS, HEAD_FONTS, PALETTES, SIZES, designOf, palOf, type SizeId } from '../../../lib/invites/data';
import { renderInvite, type InviteContent } from '../../../lib/invites/render';
import { isoFrom, longDate } from '../../../lib/docs/kit';
import T from '../../../locales/packs/invites.text.en.json';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { useSavedSettings } from '../../../lib/persist/useSavedSettings';
import { useRegion } from '../workbooks/shared';
import { InviteThumb } from './InviteThumb';
import '../shops/posterFonts.css';

const c = T.common;
type Occasion = (typeof T.occasions)[number];
type Shape = 'circle' | 'arch' | 'round';
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pick = 'min-h-10 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition';
const on = 'border-orange-400 bg-orange-50 text-orange-900 ring-1 ring-orange-200', off = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';

interface State {
  occasion: string; design: string; size: SizeId; heading: string; line: string; names: string; tagline: string; message: string; date: string; time: string; venue: string; address: string; footer: string;
  palette: string; headFont: string; bodyFont: string; scale: number; decorations: boolean; border: boolean; shape: Shape | ''; zoom: number; x: number; y: number;
}
const occasionOf = (id: string): Occasion => T.occasions.find((o) => o.id === id) ?? T.occasions[0]!;
const suggested = (occasion: string) => DESIGNS.filter((d) => d.occasions.includes(occasion));
const fromOccasion = (id: string, keep?: Partial<State>): State => {
  const o = occasionOf(id), first = suggested(id)[0] ?? DESIGNS[0]!;
  return { occasion: id, design: first.id, size: 'portrait', heading: o.heading, line: o.line, names: o.names, tagline: o.tagline, message: o.message, date: isoFrom(new Date(), 30), time: o.time, venue: o.venue, address: o.address, footer: o.footer, palette: '', headFont: '', bodyFont: '', scale: 1.1, decorations: true, border: true, shape: '', zoom: 1, x: 0, y: 0, ...keep };
};

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; rows?: number; max?: number; type?: string }> = ({ label, value, onChange, rows, max = 120, type = 'text' }) => (
  <label className="block text-xs font-semibold text-slate-700">{label}
    {rows ? <textarea value={value} rows={rows} maxLength={max} onChange={(e) => onChange(e.target.value)} className={`${fieldClass} py-2`} /> : <input type={type} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={fieldClass} />}
  </label>
);

/** The card drawn on a canvas, in the live preview and again in the full-screen view (fit = height to fit). */
const InviteCanvas: React.FC<{ size: { w: number; h: number }; content: InviteContent; options: Parameters<typeof renderInvite>[4]; fonts: string; label: string; fit?: string }> = ({ size, content, options, fonts, label, fit }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = size.w; canvas.height = size.h;
    renderInvite(ctx, size.w, size.h, content, options);
  }, [content, options, size, fonts]);
  const ratio = (size.w / size.h).toFixed(4);
  return <canvas ref={ref} role="img" aria-label={label} className="mx-auto block h-auto rounded shadow-lg" style={{ width: fit ? `min(100%, calc(${fit} * ${ratio}))` : `min(100%, calc((100vh - 19.5rem) * ${ratio}))`, aspectRatio: `${size.w} / ${size.h}` }} />;
};

/** Invitation card maker: choose an occasion and a design, type your words, add a photo, and download a picture or PDF. */
export const InvitationCardMaker: React.FC = () => {
  // Words and choices are kept in this browser (not the photo). The date always starts 30 days from today.
  const [s, setS, clearSaved] = useSavedSettings<State>('mdu_saved_invite_v1', () => fromOccasion('wedding'), ['date']);
  const [photo, setPhoto] = useState<LoadedImage | null>(null);
  const [fonts, setFonts] = useState('loading');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState(false);
  const [region] = useRegion();
  const picker = useRef<HTMLInputElement>(null);
  const set = <K extends keyof State>(k: K, v: State[K]) => { setS((x) => ({ ...x, [k]: v })); setNotice(false); };

  useEffect(() => { let alive = true; void loadPosterFonts().then(() => { if (alive) setFonts('ready'); }); return () => { alive = false; }; }, []);

  const design = designOf(s.design), size = SIZES[s.size];
  const pal = useMemo(() => (s.palette ? palOf(s.palette) : null), [s.palette]);
  const dateText = useMemo(() => {
    const iso = s.date, m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return '';
    const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay(), long = longDate(iso, region);
    return long ? `${WEEKDAYS[day]}, ${long}` : '';
  }, [s.date, region]);
  const content: InviteContent = useMemo(() => ({ heading: s.heading, line: s.line, names: s.names, tagline: s.tagline, message: s.message, date: dateText, time: s.time, venue: s.venue, address: s.address, footer: s.footer }), [s, dateText]);
  const shape: Shape = (s.shape || design.photo) as Shape;
  const photoArg = useMemo(() => (photo ? { source: photo.source, width: photo.width, height: photo.height, zoom: s.zoom, x: s.x, y: s.y } : null), [photo, s.zoom, s.x, s.y]);
  const deferred = useDeferredValue(content);
  const thumbPhoto = useMemo(() => (photoArg ? { ...photoArg } : null), [photoArg]);

  const options = useMemo(() => ({ design, pal: pal ?? palOf(design.pal), headFont: s.headFont || design.headFont, bodyFont: s.bodyFont || design.bodyFont, scale: s.scale, decorations: s.decorations, border: s.border, photo: photoArg, photoShape: shape }), [design, pal, s.headFont, s.bodyFont, s.scale, s.decorations, s.border, photoArg, shape]);

  const ordered = useMemo(() => { const good = suggested(s.occasion).map((d) => d.id); return [...DESIGNS].sort((a, b) => Number(good.includes(b.id)) - Number(good.includes(a.id))); }, [s.occasion]);
  const good = useMemo(() => new Set(suggested(s.occasion).map((d) => d.id)), [s.occasion]);

  const onPicked = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try { setPhoto(await loadPhoto(file)); setMessage(''); setS((x) => ({ ...x, zoom: 1, x: 0, y: 0 })); } catch { setMessage(c.readFail); }
  }, []);

  /** Draws the card and returns the file and its name. Save and Share both use it. */
  const build = async (kind: 'png' | 'jpg' | 'pdf'): Promise<{ blob: Blob; name: string }> => {
    await new Promise((r) => setTimeout(r, 20));
    const canvas = document.createElement('canvas'); canvas.width = size.w; canvas.height = size.h;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('canvas');
    renderInvite(ctx, size.w, size.h, content, options);
    const mime = kind === 'jpg' ? 'image/jpeg' : 'image/png';
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, mime, 0.92));
    if (!blob) throw new Error('blob');
    let out = blob;
    if (kind === 'pdf') {
      const { PDFDocument } = await import('pdf-lib');
      const doc = await PDFDocument.create(), img = await doc.embedPng(new Uint8Array(await blob.arrayBuffer()));
      const page = doc.addPage([(size.w * 72) / 150, (size.h * 72) / 150]); page.drawImage(img, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
      out = pdfBlob(await doc.save());
    }
    return { blob: out, name: generateFileName('invitation', kind, { base: s.names || 'card', details: `${design.id}-${s.size}` }) };
  };

  const make = async (kind: 'png' | 'jpg' | 'pdf') => {
    setBusy(kind); setMessage('');
    try {
      const { blob, name } = await build(kind);
      saveBlob(blob, name);
    } catch { setMessage(c.failed); }
    setBusy('');
  };

  const startAgain = () => { clearSaved(); setPhoto(null); setMessage(''); setNotice(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const chooseOccasion = (id: string) => { setS((x) => fromOccasion(id, { size: x.size, scale: x.scale })); setNotice(false); };

  const occasionLabel = occasionOf(s.occasion).label;
  const lookSummary = [s.palette ? s.palette.replace('-', ' ') : c.paletteDefault, s.headFont || design.headFont].filter(Boolean).join(' · ');

  return (
    <section className="mx-auto min-w-0">
      {/* Same layout as the printable makers: numbered sections on the left, the card preview sticky on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title={`${c.occasion} and ${c.size.toLowerCase()}`} summary={`${occasionLabel} · ${c.sizes[s.size][0]}`} openAlways openOnDesktop rememberAs="invite-occasion">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={c.occasion}>
                {T.occasions.map((o) => <button key={o.id} type="button" role="radio" aria-checked={s.occasion === o.id} onClick={() => chooseOccasion(o.id)} className={`${pick} ${s.occasion === o.id ? on : off}`}>{o.label}</button>)}
              </div>
              <p className="text-[11px] text-slate-500">{c.sampleNote}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={c.size}>
                {(Object.keys(SIZES) as SizeId[]).map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={s.size === id} onClick={() => set('size', id)} className={`${pick} text-left ${s.size === id ? on : off}`}>
                    <span className="block">{c.sizes[id][0]}</span><span className="block text-[11px] font-normal opacity-80">{c.sizes[id][1]}</span>
                  </button>
                ))}
              </div>
            </div>
          </MakerSection>

          <MakerSection step={2} title={c.design} summary={design.name} openOnDesktop rememberAs="invite-design">
            <p className="text-[11px] text-slate-500">{c.designHint}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4" role="radiogroup" aria-label={c.design}>
              {ordered.map((d) => (
                <button key={d.id} type="button" role="radio" aria-checked={s.design === d.id} onClick={() => set('design', d.id)} className={`rounded-lg border p-1.5 text-left transition ${s.design === d.id ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                  <InviteThumb design={d} size={size} content={deferred} pal={pal} photo={thumbPhoto} ready={fonts} />
                  <span className="mt-1 block text-xs font-bold text-slate-900">{d.name}{good.has(d.id) && <span className="ml-1 rounded bg-green-100 px-1 py-0.5 text-[10px] font-bold text-green-800">{c.suggested}</span>}</span>
                  <span className="block text-[11px] text-slate-500">{d.blurb}</span>
                </button>
              ))}
            </div>
          </MakerSection>

          <MakerSection step={3} title={c.details} summary={[s.names, dateText].filter(Boolean).join(' · ')} openOnDesktop rememberAs="invite-words">
            <p className="text-[11px] text-slate-500">{c.detailsHint}</p>
            <div className="mt-2 grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
              <Field label={c.heading} value={s.heading} max={40} onChange={(v) => set('heading', v)} />
              <Field label={c.line} value={s.line} max={70} onChange={(v) => set('line', v)} />
              <Field label={occasionOf(s.occasion).namesLabel} value={s.names} max={60} onChange={(v) => set('names', v)} />
              <Field label={c.tagline} value={s.tagline} max={70} onChange={(v) => set('tagline', v)} />
              <div className="md:col-span-2"><Field label={c.message} value={s.message} rows={3} max={260} onChange={(v) => set('message', v)} /></div>
              <Field label={c.date} value={s.date} type="date" onChange={(v) => set('date', v)} />
              <Field label={c.time} value={s.time} max={40} onChange={(v) => set('time', v)} />
              <Field label={c.venue} value={s.venue} max={60} onChange={(v) => set('venue', v)} />
              <Field label={c.address} value={s.address} max={90} onChange={(v) => set('address', v)} />
              <div className="md:col-span-2"><Field label={c.footer} value={s.footer} max={90} onChange={(v) => set('footer', v)} /></div>
            </div>
          </MakerSection>

          <MakerSection step={4} title={c.look} summary={lookSummary} openOnDesktop rememberAs="invite-look">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <p className="mb-1.5 text-xs font-semibold text-slate-700">{c.palette}</p>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={c.palette}>
                  <button type="button" role="radio" aria-checked={s.palette === ''} onClick={() => set('palette', '')} className={`${pick} ${s.palette === '' ? on : off}`}>{c.paletteDefault}</button>
                  {PALETTES.map((p) => (
                    <button key={p.id} type="button" role="radio" aria-checked={s.palette === p.id} aria-label={p.id.replace('-', ' ')} onClick={() => set('palette', p.id)} className={`flex h-10 w-14 overflow-hidden rounded-lg border-2 ${s.palette === p.id ? 'border-orange-600 ring-2 ring-orange-200' : 'border-slate-200'}`}>
                      <span className="w-1/2" style={{ background: `#${p.bg}` }} /><span className="w-1/4" style={{ background: `#${p.accent}` }} /><span className="w-1/4" style={{ background: `#${p.accent2}` }} />
                    </button>
                  ))}
                </div>
              </div>
              <label className="block text-xs font-semibold text-slate-700">{c.headFont}
                <select value={s.headFont || design.headFont} onChange={(e) => set('headFont', e.target.value)} className={fieldClass}>{HEAD_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}</select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">{c.bodyFont}
                <select value={s.bodyFont || design.bodyFont} onChange={(e) => set('bodyFont', e.target.value)} className={fieldClass}>{BODY_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}</select>
              </label>
              <div>
                <Slider label={c.textSize} value={s.scale} min={0.7} max={1.4} step={0.05} unit="x" onChange={(v) => set('scale', v)} />
                <p className="mt-1 text-[11px] text-slate-500">{c.textSizeHint}</p>
              </div>
              <div className="space-y-2">
                <Toggle label={c.decorations} checked={s.decorations} onChange={(v) => set('decorations', v)} />
                <Toggle label={c.border} checked={s.border} onChange={(v) => set('border', v)} />
              </div>
              {(s.headFont || s.bodyFont || s.palette) && <button type="button" onClick={() => setS((x) => ({ ...x, headFont: '', bodyFont: '', palette: '' }))} className="justify-self-start text-xs font-semibold text-orange-700 underline">{c.paletteDefault}</button>}
            </div>
          </MakerSection>

          <MakerSection step={5} title={c.photo} summary={photo ? c.changePhoto : c.addPhoto} openOnDesktop rememberAs="invite-photo">
            <p className="text-[11px] text-slate-500">{c.photoHint}</p>
            <input ref={picker} type="file" accept="image/*" className="hidden" onChange={(e) => void onPicked(e)} />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => picker.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"><ImagePlus className="h-4 w-4" aria-hidden="true" />{photo ? c.changePhoto : c.addPhoto}</button>
              {photo && <button type="button" onClick={() => setPhoto(null)} className="min-h-10 rounded-lg px-3 text-xs font-semibold text-red-700 underline">{c.removePhoto}</button>}
            </div>
            {photo && (
              <div className="mt-3 grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                <div className="flex flex-wrap gap-1.5 md:col-span-2" role="radiogroup" aria-label={c.photoShape}>
                  {(['circle', 'arch', 'round'] as const).map((sh) => <button key={sh} type="button" role="radio" aria-checked={shape === sh} onClick={() => set('shape', sh)} className={`${pick} ${shape === sh ? on : off}`}>{c.shapes[sh]}</button>)}
                </div>
                <Slider label={c.zoom} value={s.zoom} min={1} max={3} step={0.05} unit="x" onChange={(v) => set('zoom', v)} />
                <Slider label={c.left} value={s.x} min={-1} max={1} step={0.05} unit="" onChange={(v) => set('x', v)} />
                <Slider label={c.up} value={s.y} min={-1} max={1} step={0.05} unit="" onChange={(v) => set('y', v)} />
              </div>
            )}
          </MakerSection>

          <ToolNotes folded items={[
            c.note,
            `What you type and choose is kept in this browser only, so a refresh keeps it (the photo is not saved). ${c.startAgain} removes it.`,
            c.printNote,
            ...c.notes,
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={c.sizes[s.size][0]}
            actions={(
              <div className="space-y-2">
                <button type="button" disabled={busy !== ''} onClick={() => void make('png')} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-3 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-60"><Download className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 text-center leading-tight">{busy === 'png' ? c.working : c.download}</span></button>
                <div className="grid grid-cols-2 gap-2 min-[380px]:flex min-[380px]:flex-nowrap">
                  <button type="button" disabled={busy !== ''} onClick={() => void make('jpg')} className={actionButton}><Download className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{busy === 'jpg' ? c.working : 'JPG'}</span></button>
                  <button type="button" disabled={busy !== ''} onClick={() => void make('pdf')} className={actionButton}><FileText className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{busy === 'pdf' ? c.working : 'PDF'}</span></button>
                  <ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await build('png'); return toFile(blob, name); }} />
                </div>
              </div>
            )}
            fullView={<InviteCanvas size={size} content={deferred} options={options} fonts={fonts} label={c.preview} fit="calc(100vh - 4.5rem)" />}
            extras={<><ClearSavedButton compact onClear={startAgain} />{notice && <p role="status" className="w-full text-xs font-semibold text-slate-700">{c.startedAgain}</p>}{message && <p role="alert" className="w-full text-xs font-semibold text-red-700">{message}</p>}</>}
          >
            <InviteCanvas size={size} content={deferred} options={options} fonts={fonts} label={c.preview} />
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default InvitationCardMaker;
