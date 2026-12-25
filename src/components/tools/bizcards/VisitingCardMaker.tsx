import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ColorField } from '../../common/ColorPicker';
import { Download, FileText, LayoutGrid } from 'lucide-react';
import { Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerPreview, actionButton, iconButton } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { CARD_H, CARD_W, DEFAULT_STYLE, resolveSecond, SIZE_MAX, SIZE_MIN, drawCard, type CardData, type CardPart, type CardStyle, type SizeKey } from '../../../lib/cards/cardRender';
import { CARD_TEMPLATES, COLOUR_PAIRS, COLOURWAYS, SINGLE_COLOURS, DEFAULT_CARD_TEMPLATE, RETIRED_DESIGNS, getCardTemplate, isArtLayout, isCardTemplateId } from '../../../lib/cards/cardTemplates';
import { buildCardPdf, type CardPdfMode } from '../../../lib/cards/cardPdf';
import { encodeQr } from '../../../lib/qr/encoder';
import { contactPayload, urlPayload } from '../../../lib/qr/payloads';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { CardThumb } from './CardThumb';

const STORAGE_KEY = 'mdu-visiting-card-v1';

const SAMPLE: CardData = {
  name: 'Aarav Mehta',
  title: 'Product Designer',
  company: 'Brightside Studio',
  phone: '+91 98765 43210',
  email: 'aarav@brightside.example',
  website: 'www.brightside.example',
  address: '12 MG Road, Bengaluru 560001',
  tagline: 'Brand, web and packaging design',
  phone2: '',
  phoneKind: 'call',
  phone2Kind: 'call',
  taxId: '',
};

interface Saved { data: CardData; template: string; accent: string; qr: boolean; qrKind: 'contact' | 'website'; style: CardStyle }

const FONTS = ['own', 'serif', 'sans', 'humanist', 'mono'] as const;
const PAPERS = ['own', 'white', 'warm', 'dark'] as const;
const ICONS = ['own', 'none', 'dot', 'round', 'square', 'outline'] as const;
const hexColour = /^#[0-9a-f]{6}$/i;

/** A saved style, checked field by field so an old or edited entry can never break the card. */
function readStyle(raw: unknown, over: Partial<CardStyle> = {}): CardStyle {
  const saved = (raw && typeof raw === 'object' ? raw : {}) as Partial<CardStyle>;
  const sizes = { ...DEFAULT_STYLE.sizes };
  (Object.keys(sizes) as SizeKey[]).forEach((key) => { const value = Number(saved.sizes?.[key]); if (Number.isFinite(value)) sizes[key] = Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(value))); });
  const hidden: CardStyle['hidden'] = {};
  (Object.keys(saved.hidden ?? {}) as CardPart[]).forEach((part) => { if (saved.hidden?.[part] === true && PARTS.some((item) => item.key === part)) hidden[part] = true; });
  return {
    font: FONTS.includes(saved.font as typeof FONTS[number]) ? saved.font! : 'own',
    paper: PAPERS.includes(saved.paper as typeof PAPERS[number]) ? saved.paper! : 'own',
    fill: ['solid', 'gradient', 'metal', 'blend', 'glow'].includes(saved.fill as string) ? saved.fill! : 'own',
    caps: saved.caps === 'on' || saved.caps === 'off' ? saved.caps : 'own',
    rule: saved.rule === 'on' || saved.rule === 'off' ? saved.rule : 'own',
    nameWeight: saved.nameWeight === 'regular' ? 'regular' : 'bold',
    italicLine: saved.italicLine === true,
    margin: saved.margin === 'tight' || saved.margin === 'roomy' ? saved.margin : 'normal',
    icons: ICONS.includes(saved.icons as typeof ICONS[number]) ? saved.icons! : 'own',
    mirror: saved.mirror === true,
    art: saved.art !== false,
    second: typeof saved.second === 'string' && hexColour.test(saved.second) ? saved.second : 'own',
    page: typeof saved.page === 'string' && hexColour.test(saved.page) ? saved.page : 'own',
    sizes, hidden, ...over,
  };
}

const PHONE_KINDS = ['call', 'whatsapp', 'both'] as const;
/** The phone types of a saved card, checked so an old or edited entry falls back to a call number. */
const phoneKinds = (data: Partial<CardData> | undefined): Pick<CardData, 'phoneKind' | 'phone2Kind'> => ({
  phoneKind: PHONE_KINDS.includes(data?.phoneKind as typeof PHONE_KINDS[number]) ? data!.phoneKind! : 'call',
  phone2Kind: PHONE_KINDS.includes(data?.phone2Kind as typeof PHONE_KINDS[number]) ? data!.phone2Kind! : 'call',
});

function readSaved(): Saved {
  const base: Saved = { data: SAMPLE, template: DEFAULT_CARD_TEMPLATE, accent: getCardTemplate(DEFAULT_CARD_TEMPLATE).accent, qr: false, qrKind: 'contact', style: DEFAULT_STYLE };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Saved>;
    // A design that was removed opens as the one that replaced it, looking the same.
    const retired = typeof saved.template === 'string' ? RETIRED_DESIGNS[saved.template] : undefined;
    const template = retired ? retired.id : isCardTemplateId(saved.template) ? saved.template : base.template;
    const over: Partial<CardStyle> = retired ? { ...(retired.paper ? { paper: retired.paper } : {}), ...(retired.font ? { font: retired.font } : {}), ...(retired.fill ? { fill: retired.fill } : {}) } : {};
    return {
      data: { ...SAMPLE, tagline: '', phone2: '', taxId: '', ...(saved.data ?? {}), ...phoneKinds(saved.data) },
      template,
      accent: typeof saved.accent === 'string' && hexColour.test(saved.accent) ? saved.accent : getCardTemplate(template).accent,
      qr: saved.qr === true,
      qrKind: saved.qrKind === 'website' ? 'website' : 'contact',
      style: readStyle(saved.style, over),
    };
  } catch { return base; }
}

/** The card drawn on a canvas: in the live preview and again, larger, in the full-screen view. */
const CardCanvas: React.FC<{ spec: ReturnType<typeof getCardTemplate>; data: CardData; accent: string; qr: ReturnType<typeof encodeQr> | null; style: CardStyle; fit?: string }> = ({ spec, data, accent, qr, style, fit }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    drawCard(ctx, spec, data, accent, qr, style);
  }, [spec, data, accent, qr, style]);
  return <canvas ref={ref} role="img" aria-label="Visiting card preview" className="mx-auto block h-auto rounded shadow-lg" style={{ width: fit ? `min(100%, calc(${fit} * ${(CARD_W / CARD_H).toFixed(4)}))` : '100%', aspectRatio: `${CARD_W} / ${CARD_H}` }} />;
};

/** Every line of the card: what is typed, and whether it is shown. Switching a line off keeps what was typed. */
const PARTS: { key: CardPart & keyof CardData; label: string; max: number; mode?: 'tel' | 'email' | 'url'; wide?: boolean; placeholder?: string }[] = [
  { key: 'name', label: 'Name', max: 40 },
  { key: 'title', label: 'Job title', max: 50 },
  { key: 'company', label: 'Company or shop', max: 50 },
  { key: 'tagline', label: 'Line under the company or shop name', max: 60, wide: true, placeholder: 'Since 1998 · Wholesale and retail' },
  { key: 'phone', label: 'Phone', max: 30, mode: 'tel' },
  { key: 'phone2', label: 'Second phone or WhatsApp', max: 30, mode: 'tel' },
  { key: 'email', label: 'Email', max: 60, mode: 'email' },
  { key: 'website', label: 'Website', max: 60, mode: 'url' },
  { key: 'address', label: 'Address', max: 90, wide: true },
  { key: 'taxId', label: 'GSTIN or registration no.', max: 40 },
];

const FONT_NAMES: Record<Exclude<CardStyle['font'], 'own'>, string> = { serif: 'Serif', sans: 'Sans-serif', humanist: 'Rounded', mono: 'Typewriter' };
const PAPER_NAMES: Record<Exclude<CardStyle['paper'], 'own'>, string> = { white: 'White', warm: 'Warm', dark: 'Dark' };

const ICON_NAMES: Record<Exclude<CardStyle['icons'], 'own'>, string> = { none: 'None', dot: 'Dots', round: 'Round icons', square: 'Square icons', outline: 'Outline icons' };

const SIZES: { key: SizeKey; label: string }[] = [
  { key: 'name', label: 'Name' }, { key: 'title', label: 'Job title' }, { key: 'company', label: 'Company or shop' },
  { key: 'tagline', label: 'Line under the company or shop name' }, { key: 'contacts', label: 'Phone, email and address' }, { key: 'qr', label: 'QR code' },
];

export const VisitingCardMaker: React.FC = () => {
  const initial = useMemo(readSaved, []);
  const [data, setData] = useState<CardData>(initial.data);
  const [template, setTemplate] = useState(initial.template);
  const [accent, setAccent] = useState(initial.accent);
  const [useQr, setUseQr] = useState(initial.qr);
  const [qrKind, setQrKind] = useState<'contact' | 'website'>(initial.qrKind);
  const [style, setStyle] = useState<CardStyle>(initial.style);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const spec = getCardTemplate(template);
  const deferredData = useDeferredValue(data);
  const deferredAccent = useDeferredValue(accent);
  const deferredStyle = useDeferredValue(style);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, template, accent, qr: useQr, qrKind, style } satisfies Saved)); } catch { /* storage unavailable */ }
  }, [data, template, accent, useQr, qrKind, style]);

  const qr = useMemo(() => {
    if (!useQr) return null;
    try {
      const [first, ...rest] = data.name.trim().split(/\s+/);
      const text = qrKind === 'website' && data.website.trim()
        ? urlPayload(data.website.trim())
        : contactPayload({ first: first ?? '', last: rest.join(' '), org: data.company, title: data.title, phone: data.phone, email: data.email, website: data.website, address: data.address, note: '' });
      return encodeQr(text, 'M');
    } catch { return null; }
  }, [useQr, qrKind, data]);
  const deferredQr = useDeferredValue(qr);


  const setField = (key: keyof CardData) => (event: React.ChangeEvent<HTMLInputElement>) => setData((current) => ({ ...current, [key]: event.target.value }));

  const pick = (id: string) => {
    setTemplate(id);
    setAccent(getCardTemplate(id).accent);
    setStyle((current) => (current.second === 'own' && current.page === 'own' && current.fill === 'own' ? current : { ...current, second: 'own', page: 'own', fill: 'own' }));
  };

  const setPart = (key: CardPart, shown: boolean) => setStyle((current) => ({ ...current, hidden: { ...current.hidden, [key]: shown ? undefined : true } }));
  const setSize = (key: SizeKey, value: number) => setStyle((current) => ({ ...current, sizes: { ...current.sizes, [key]: value } }));
  const sizesChanged = (Object.keys(style.sizes) as SizeKey[]).some((key) => style.sizes[key] !== 100);

  const render = useCallback((): Promise<Blob | null> => new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) { resolve(null); return; }
    drawCard(ctx, spec, data, accent, qr, style);
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  }), [spec, data, accent, qr, style]);

  const fileBase = data.name.trim() || 'card';

  const downloadPng = async () => {
    setMessage('');
    const blob = await render();
    if (!blob) { setMessage('The picture could not be created.'); return; }
    saveBlob(blob, generateFileName('visiting-card', 'png', { base: fileBase, details: template }));
  };

  const downloadPdf = async (mode: CardPdfMode) => {
    setMessage('');
    setBusy(true);
    try {
      const blob = await render();
      if (!blob) throw new Error('render');
      const bytes = await buildCardPdf(new Uint8Array(await blob.arrayBuffer()), mode);
      saveBlob(pdfBlob(bytes), generateFileName(mode === 'sheet' ? 'visiting-cards-a4' : 'visiting-card', 'pdf', { base: fileBase, details: template }));
    } catch {
      setMessage('The PDF could not be created. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const startAgain = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
    setData(SAMPLE); setStyle(DEFAULT_STYLE); setTemplate(DEFAULT_CARD_TEMPLATE); setAccent(getCardTemplate(DEFAULT_CARD_TEMPLATE).accent); setUseQr(false); setQrKind('contact'); setMessage('');
  };
  const designName = CARD_TEMPLATES.find((item) => item.id === template)?.name ?? '';

  return (
    <section className="mx-auto min-w-0">
      {/* Same layout as the printable makers: numbered sections on the left, the card preview sticky on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Your details" summary={[data.name, data.company].filter((value) => value.trim()).join(' · ') || 'Not filled in'} openAlways openOnDesktop rememberAs="vcard-details">
            <div className="grid gap-x-6 gap-y-3 md:grid-cols-2 xl:grid-cols-3">
              {PARTS.map((field) => {
                const shown = !style.hidden[field.key];
                return (
                  <div key={field.key} className={field.wide ? 'md:col-span-2' : ''}>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                      <label htmlFor={`vc-${field.key}`}>{field.label}</label>
                      <label className="inline-flex items-center gap-1 font-normal text-slate-500">
                        <input type="checkbox" checked={shown} onChange={(event) => setPart(field.key, event.target.checked)} className="h-4 w-4 accent-orange-700" aria-label={`Show ${field.label} on the card`} />
                        Show
                      </label>
                    </div>
                    <input id={`vc-${field.key}`} className={`${fieldClass} ${shown ? '' : 'opacity-50'}`} value={data[field.key]} maxLength={field.max} inputMode={field.mode} placeholder={field.placeholder} onChange={setField(field.key)} />
                    {(field.key === 'phone' || field.key === 'phone2') && (
                      <select aria-label={`${field.label} is a`} className={`${fieldClass} mt-1`} value={data[field.key === 'phone' ? 'phoneKind' : 'phone2Kind']} onChange={(event) => setData((current) => ({ ...current, [field.key === 'phone' ? 'phoneKind' : 'phone2Kind']: event.target.value as CardData['phoneKind'] }))}>
                        <option value="call">A phone number</option>
                        <option value="whatsapp">A WhatsApp number</option>
                        <option value="both">Phone and WhatsApp</option>
                      </select>
                    )}
                  </div>
                );
              })}
              <div className="space-y-2">
                <Toggle label="Add a QR code" hint="Scanning it saves your contact or opens your website." checked={useQr} onChange={setUseQr} />
                {useQr && (
                  <label className="block text-xs font-semibold text-slate-700">
                    The QR code
                    <select className={fieldClass} value={qrKind} onChange={(event) => setQrKind(event.target.value === 'website' ? 'website' : 'contact')}>
                      <option value="contact">Saves my contact details</option>
                      <option value="website">Opens my website</option>
                    </select>
                  </label>
                )}
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">Untick Show to leave a line off the card without losing what you typed.</p>
          </MakerSection>

          <MakerSection step={2} title="Layout" summary={designName} openOnDesktop rememberAs="vcard-design">
            <div className="mb-3">
              <p className="mb-1 text-xs font-semibold text-slate-700">Whole colour look <span className="font-normal text-slate-500">(colours, paper and shine together, for any layout)</span></p>
              <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {[{ name: 'As the layout', accent: spec.accent, second: 'own', page: 'own', fill: 'own', swatch: spec.page }, ...COLOURWAYS.map((way) => ({ ...way, swatch: way.page }))].map((way) => {
                  const own = way.second === 'own';
                  const on = own ? style.second === 'own' && style.page === 'own' && style.fill === 'own' : accent.toLowerCase() === way.accent.toLowerCase() && String(style.second).toLowerCase() === way.second.toLowerCase() && String(style.page).toLowerCase() === way.page.toLowerCase() && style.fill === way.fill;
                  return (
                    <li key={way.name}>
                      <button type="button" aria-pressed={on} onClick={() => { setAccent(way.accent); setStyle((current) => ({ ...current, second: way.second, page: way.page, fill: way.fill } as CardStyle)); }}
                        className={`flex w-full items-center gap-2 rounded-lg border p-1.5 text-left text-[11px] font-semibold leading-tight ${on ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                        <span aria-hidden="true" className="flex h-7 w-10 shrink-0 overflow-hidden rounded border border-slate-300" style={{ background: way.swatch }}>{!own && <><span className="h-full w-1/3" style={{ background: way.accent }} /><span className="h-full w-1/3" style={{ background: way.second }} /></>}</span>
                        <span>{way.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {CARD_TEMPLATES.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => pick(item.id)} aria-pressed={item.id === template}
                    className={`w-full rounded-lg border p-1.5 text-left transition ${item.id === template ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                    <CardThumb spec={item} data={deferredData} accent={item.id === template ? deferredAccent : item.accent} style={deferredStyle} />
                    <span className="mt-1 block text-xs font-bold text-slate-900">{item.name}</span>
                    <span className="block text-[11px] leading-tight text-slate-500">{item.blurb}</span>
                  </button>
                </li>
              ))}
            </ul>
          </MakerSection>

          <MakerSection step={3} title="Look" summary={[style.font === 'own' ? '' : FONT_NAMES[style.font], style.paper === 'own' ? '' : PAPER_NAMES[style.paper]].filter(Boolean).join(' · ') || 'As the layout'} openOnDesktop rememberAs="vcard-look">
            <div className="space-y-3">
              {spec.palette ? (
                <div>
                  <p className="mb-1 text-xs font-semibold text-slate-700">Colours</p>
                  {([['Bold', 'bold'], ['Soft and light', 'light']] as const).map(([heading, group]) => {
                    const pairs = [...(group === 'bold' ? [{ name: 'Design colours', accent: spec.accent, second: resolveSecond(spec, spec.accent), page: undefined as string | undefined, fill: undefined as CardStyle['fill'] | undefined, own: true }] : []), ...COLOUR_PAIRS[spec.palette!].filter((pair) => (group === 'light' ? pair.light : !pair.light)).map((pair) => ({ ...pair, own: false }))];
                    return (
                      <div key={heading} className="mb-2">
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{heading}</p>
                        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                          {pairs.map((pair) => {
                            const wantPage = (pair.page ?? spec.page).toLowerCase();
                            const havePage = (style.page === 'own' ? spec.page : style.page).toLowerCase();
                            const on = accent.toLowerCase() === pair.accent.toLowerCase() && (style.second === 'own' ? resolveSecond(spec, accent) : style.second).toLowerCase() === pair.second.toLowerCase() && wantPage === havePage && style.fill === (pair.fill ?? 'own');
                            return (
                              <li key={pair.name}>
                                <button type="button" aria-pressed={on} onClick={() => { setAccent(pair.accent); setStyle((current) => ({ ...current, second: pair.own ? 'own' : pair.second, page: pair.page ?? 'own', fill: pair.fill ?? 'own' })); }}
                                  className={`flex w-full items-center gap-2 rounded-lg border p-1.5 text-left text-[11px] font-semibold leading-tight ${on ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                                  <span aria-hidden="true" className="flex h-7 w-10 shrink-0 overflow-hidden rounded border border-slate-300" style={{ background: pair.page ?? spec.page }}><span className="h-full w-1/3" style={{ background: pair.accent }} /><span className="h-full w-1/3" style={{ background: pair.second }} /></span>
                                  <span>{pair.name}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              ) : spec.colour && (
                <div>
                  <p className="mb-1 text-xs font-semibold text-slate-700">Colour</p>
                  <ul className="mb-2 flex flex-wrap gap-1.5">
                    {[{ name: 'Design colour', value: spec.accent }, ...SINGLE_COLOURS].map((swatch) => (
                      <li key={swatch.name}>
                        <button type="button" title={swatch.name} aria-label={swatch.name} aria-pressed={accent.toLowerCase() === swatch.value.toLowerCase()} onClick={() => setAccent(swatch.value)}
                          className={`h-8 w-8 rounded-full border-2 ${accent.toLowerCase() === swatch.value.toLowerCase() ? 'border-orange-500 ring-2 ring-orange-200' : 'border-slate-300'}`} style={{ background: swatch.value }} />
                      </li>
                    ))}
                  </ul>
                  <label className="flex items-center gap-3 text-xs font-semibold text-slate-700">
                    Any other colour
                    <ColorField value={accent} onChange={setAccent} label="Card colour" className="h-10 w-14" />
                  </label>
                </div>
              )}
              {isArtLayout(spec.layout) && (
                <>
                  <Toggle label="Shapes and lines" hint="Switch off for a plain card with the same text." checked={style.art} onChange={(value) => setStyle((current) => ({ ...current, art: value }))} />
                  <Toggle label="Swap left and right" hint="Flips the shapes and moves the text to the other side." checked={style.mirror} onChange={(value) => setStyle((current) => ({ ...current, mirror: value }))} />
                </>
              )}
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Icons beside phone, email, web and address</p>
                <ChoiceButtons label="Icons" value={style.icons} onChange={(value) => setStyle((current) => ({ ...current, icons: value as CardStyle['icons'] }))} options={[{ value: 'own', label: 'As the layout' }, ...Object.entries(ICON_NAMES).map(([value, label]) => ({ value, label }))]} /></div>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Font</p>
                <ChoiceButtons label="Font" value={style.font} onChange={(value) => setStyle((current) => ({ ...current, font: value as CardStyle['font'] }))} options={[{ value: 'own', label: 'As the layout' }, ...Object.entries(FONT_NAMES).map(([value, label]) => ({ value, label }))]} /></div>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Paper</p>
                <ChoiceButtons label="Paper" value={style.paper} onChange={(value) => setStyle((current) => ({ ...current, paper: value as CardStyle['paper'] }))} options={[{ value: 'own', label: 'As the layout' }, ...Object.entries(PAPER_NAMES).map(([value, label]) => ({ value, label }))]} /></div>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Coloured areas</p>
                <ChoiceButtons label="Coloured areas" value={style.fill} onChange={(value) => setStyle((current) => ({ ...current, fill: value as CardStyle['fill'] }))} options={[{ value: 'own', label: 'As the layout' }, { value: 'solid', label: 'One colour' }, { value: 'gradient', label: 'Gradient' }, { value: 'metal', label: 'Metallic' }, { value: 'blend', label: 'Two-colour blend' }, { value: 'glow', label: 'Glow' }]} /></div>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Margins</p>
                <ChoiceButtons label="Margins" value={style.margin} onChange={(value) => setStyle((current) => ({ ...current, margin: value as CardStyle['margin'] }))} options={[{ value: 'tight', label: 'Tight' }, { value: 'normal', label: 'Normal' }, { value: 'roomy', label: 'Roomy' }]} /></div>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Name weight</p>
                <ChoiceButtons label="Name weight" value={style.nameWeight} onChange={(value) => setStyle((current) => ({ ...current, nameWeight: value as CardStyle['nameWeight'] }))} options={[{ value: 'bold', label: 'Bold' }, { value: 'regular', label: 'Regular' }]} /></div>
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Short line under the name</p>
                <ChoiceButtons label="Short line under the name" value={style.rule} onChange={(value) => setStyle((current) => ({ ...current, rule: value as CardStyle['rule'] }))} options={[{ value: 'own', label: 'As the layout' }, { value: 'on', label: 'Show' }, { value: 'off', label: 'Hide' }]} /></div>
              <Toggle label="Line under the company or shop name in italics" checked={style.italicLine} onChange={(value) => setStyle((current) => ({ ...current, italicLine: value }))} />
              <div><p className="mb-1 text-xs font-semibold text-slate-700">Name</p>
                <ChoiceButtons label="Name" value={style.caps} onChange={(value) => setStyle((current) => ({ ...current, caps: value as CardStyle['caps'] }))} options={[{ value: 'own', label: 'As the layout' }, { value: 'on', label: 'CAPITALS' }, { value: 'off', label: 'Normal' }]} /></div>
            </div>
          </MakerSection>

          <MakerSection step={4} title="Sizes" summary={sizesChanged ? 'Changed' : 'As the layout'} rememberAs="vcard-sizes">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {SIZES.map((item) => (
                <label key={item.key} className="block text-xs font-semibold text-slate-700">
                  {item.label}: {style.sizes[item.key]}%
                  <input type="range" min={SIZE_MIN} max={SIZE_MAX} step={5} value={style.sizes[item.key]} onChange={(event) => setSize(item.key, Number(event.target.value))} className="w-full accent-orange-700" />
                </label>
              ))}
            </div>
            {sizesChanged && <button type="button" onClick={() => setStyle((current) => ({ ...current, sizes: DEFAULT_STYLE.sizes }))} className="mt-2 text-xs font-semibold text-orange-700 underline">Reset sizes</button>}
            <p className="mt-2 text-[11px] text-slate-500">Text shrinks to fit when it is too wide. The QR code size only matters when the QR code is on.</p>
          </MakerSection>

          <ToolNotes folded items={[
            'Everything starts filled in with an example; type your own details over it. Your details stay in this browser only, and Start again puts the example back.',
            'Size 3.5 × 2 inches (89 × 51 mm), 300 dpi. The A4 sheet has 10 cards with cutting marks; print it at 100% (actual size).',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size="89 × 51 mm card"
            actions={(
              <div className="space-y-2">
                <button type="button" disabled={busy} onClick={() => void downloadPdf('sheet')} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-3 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-60"><LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 text-center leading-tight">{busy ? 'Building...' : 'A4 sheet of 10 (PDF)'}</span></button>
                <div className="grid grid-cols-2 gap-2 min-[380px]:flex min-[380px]:flex-nowrap">
                  <button type="button" onClick={() => void downloadPng()} className={actionButton}><Download className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">PNG</span></button>
                  <button type="button" disabled={busy} onClick={() => void downloadPdf('single')} className={actionButton}><FileText className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">PDF</span></button>
                  <ShareFileButton iconOnly className={iconButton} getFile={async () => { const blob = await render(); return blob ? toFile(blob, generateFileName('visiting-card', 'png', { base: fileBase, details: template })) : null; }} />
                </div>
              </div>
            )}
            fullView={<CardCanvas spec={spec} data={deferredData} accent={deferredAccent} qr={deferredQr} style={deferredStyle} fit="calc(100vh - 4.5rem)" />}
            extras={<><ClearSavedButton compact onClear={startAgain} />{message && <p role="alert" className="w-full text-xs font-semibold text-red-700">{message}</p>}</>}
          >
            <CardCanvas spec={spec} data={deferredData} accent={deferredAccent} qr={deferredQr} style={deferredStyle} />
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default VisitingCardMaker;
