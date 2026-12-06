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
import { CARD_H, CARD_W, drawCard, type CardData } from '../../../lib/cards/cardRender';
import { CARD_PERSONAS, CARD_TEMPLATES, DEFAULT_CARD_TEMPLATE, getCardTemplate, isCardTemplateId, templatesFor, type CardPersona } from '../../../lib/cards/cardTemplates';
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
  tagline: '', phone2: '', taxId: '',
};

/** An example for each kind of person, so the designs for them are shown with the details they would really have. Made-up names. */
const PERSONA_SAMPLES: Record<CardPersona, CardData> = {
  shop: { name: 'Ramesh Gupta', title: 'Proprietor', company: 'Gupta General Store', phone: '+91 98765 43210', phone2: '+91 99887 76655', email: 'guptastore@example.com', website: '', address: 'Shop 4, Main Market, Jaipur 302001', tagline: 'Groceries · Stationery · Home delivery', taxId: 'GSTIN 08ABCDE1234F1Z5' },
  business: { name: 'Neha Kapoor', title: 'Founder and Managing Director', company: 'Kapoor Textiles Pvt Ltd', phone: '+91 98200 11223', phone2: '', email: 'neha@kapoortextiles.example', website: 'www.kapoortextiles.example', address: 'Plot 18, Sector 7, Surat 395003', tagline: 'Export quality fabrics since 1998', taxId: '' },
  company: { name: 'Aarav Mehta', title: 'Senior Manager, Operations', company: 'Northwind Logistics', phone: '+91 98765 43210', phone2: '', email: 'aarav.mehta@northwind.example', website: 'www.northwind.example', address: 'Tower B, Andheri East, Mumbai 400069', tagline: '', taxId: '' },
  professional: { name: 'Dr. Sunita Rao', title: 'Consultant Physician, MBBS, MD', company: 'Rao Clinic', phone: '+91 98450 67890', phone2: '', email: 'appointments@raoclinic.example', website: '', address: '21 Park Road, Mysuru 570001', tagline: 'Mon to Sat, 10 am to 7 pm', taxId: 'Reg. No. KMC 45821' },
  creative: SAMPLE,
};
const sameDetails = (a: CardData, b: CardData) => (Object.keys(a) as (keyof CardData)[]).every((key) => a[key] === b[key]);

interface Saved { data: CardData; template: string; accent: string; qr: boolean; qrKind: 'contact' | 'website'; persona: CardPersona | 'all' }

function readSaved(): Saved {
  const base: Saved = { data: SAMPLE, template: DEFAULT_CARD_TEMPLATE, accent: getCardTemplate(DEFAULT_CARD_TEMPLATE).accent, qr: false, qrKind: 'contact', persona: 'all' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Saved>;
    return {
      data: { ...SAMPLE, ...(saved.data ?? {}) },
      template: isCardTemplateId(saved.template) ? saved.template : base.template,
      accent: typeof saved.accent === 'string' && /^#[0-9a-f]{6}$/i.test(saved.accent) ? saved.accent : base.accent,
      qr: saved.qr === true,
      qrKind: saved.qrKind === 'website' ? 'website' : 'contact',
      persona: CARD_PERSONAS.some((item) => item.id === saved.persona) ? (saved.persona as CardPersona) : 'all',
    };
  } catch { return base; }
}

/** The card drawn on a canvas: in the live preview and again, larger, in the full-screen view. */
const CardCanvas: React.FC<{ spec: ReturnType<typeof getCardTemplate>; data: CardData; accent: string; qr: ReturnType<typeof encodeQr> | null; fit?: string }> = ({ spec, data, accent, qr, fit }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    drawCard(ctx, spec, data, accent, qr);
  }, [spec, data, accent, qr]);
  return <canvas ref={ref} role="img" aria-label="Visiting card preview" className="mx-auto block h-auto rounded shadow-lg" style={{ width: fit ? `min(100%, calc(${fit} * ${(CARD_W / CARD_H).toFixed(4)}))` : '100%', aspectRatio: `${CARD_W} / ${CARD_H}` }} />;
};

const FIELDS: { key: keyof CardData; label: string; max: number; mode?: 'tel' | 'email' | 'url' }[] = [
  { key: 'name', label: 'Name', max: 40 },
  { key: 'title', label: 'Job title', max: 50 },
  { key: 'company', label: 'Company', max: 50 },
  { key: 'phone', label: 'Phone', max: 30, mode: 'tel' },
  { key: 'email', label: 'Email', max: 60, mode: 'email' },
  { key: 'website', label: 'Website', max: 60, mode: 'url' },
  { key: 'phone2', label: 'Second phone or WhatsApp (optional)', max: 30, mode: 'tel' },
  { key: 'tagline', label: 'What you do, in one line (optional)', max: 60 },
  { key: 'taxId', label: 'GSTIN or registration no. (optional)', max: 40 },
];

export const VisitingCardMaker: React.FC = () => {
  const initial = useMemo(readSaved, []);
  const [data, setData] = useState<CardData>(initial.data);
  const [template, setTemplate] = useState(initial.template);
  const [accent, setAccent] = useState(initial.accent);
  const [useQr, setUseQr] = useState(initial.qr);
  const [qrKind, setQrKind] = useState<'contact' | 'website'>(initial.qrKind);
  const [persona, setPersona] = useState<CardPersona | 'all'>(initial.persona);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const spec = getCardTemplate(template);
  const deferredData = useDeferredValue(data);
  const deferredAccent = useDeferredValue(accent);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, template, accent, qr: useQr, qrKind, persona } satisfies Saved)); } catch { /* storage unavailable */ }
  }, [data, template, accent, useQr, qrKind, persona]);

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

  /** Choosing who the card is for shows the designs that suit them. The example details change with it, but only while they are still an example. */
  const choosePersona = (next: CardPersona | 'all') => {
    setPersona(next);
    const examples = Object.values(PERSONA_SAMPLES);
    if (next !== 'all' && examples.some((example) => sameDetails(data, example))) setData(PERSONA_SAMPLES[next]);
    const best = templatesFor(next);
    if (best.length > 0 && (template === DEFAULT_CARD_TEMPLATE || !best.some((item) => item.id === template))) pick(best[0]!.id);
  };

  const pick = (id: string) => {
    setTemplate(id);
    setAccent(getCardTemplate(id).accent);
  };

  const render = useCallback((): Promise<Blob | null> => new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) { resolve(null); return; }
    drawCard(ctx, spec, data, accent, qr);
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  }), [spec, data, accent, qr]);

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
    setData(SAMPLE); setPersona('all'); setTemplate(DEFAULT_CARD_TEMPLATE); setAccent(getCardTemplate(DEFAULT_CARD_TEMPLATE).accent); setUseQr(false); setQrKind('contact'); setMessage('');
  };
  const designName = CARD_TEMPLATES.find((item) => item.id === template)?.name ?? '';

  return (
    <section className="mx-auto min-w-0">
      {/* Same layout as the printable makers: numbered sections on the left, the card preview sticky on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Your details" summary={[data.name, data.company].filter((value) => value.trim()).join(' · ') || 'Not filled in'} openAlways openOnDesktop rememberAs="vcard-details">
            <div className="grid gap-x-6 gap-y-3 md:grid-cols-2 xl:grid-cols-3">
              {FIELDS.map((field) => (
                <label key={field.key} className="block text-xs font-semibold text-slate-700">
                  {field.label}
                  <input className={fieldClass} value={data[field.key]} maxLength={field.max} inputMode={field.mode} onChange={setField(field.key)} />
                </label>
              ))}
              <label className="block text-xs font-semibold text-slate-700 md:col-span-2">
                Address
                <input className={fieldClass} value={data.address} maxLength={90} onChange={setField('address')} />
              </label>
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
          </MakerSection>

          <MakerSection step={2} title="Design" summary={designName} openOnDesktop rememberAs="vcard-design">
            <div className="mb-3">
              <p className="mb-1 text-xs font-semibold text-slate-700">Who is the card for?</p>
              <ChoiceButtons label="Who is the card for?" value={persona} onChange={(value) => choosePersona(value as CardPersona | 'all')} options={[{ value: 'all', label: 'Everyone' }, ...CARD_PERSONAS.map((item) => ({ value: item.id, label: item.label }))]} />
              <p className="mt-1 text-[11px] text-slate-500">{persona === 'all' ? 'Every design is shown. Choose who the card is for to see the best fit first.' : `${CARD_PERSONAS.find((item) => item.id === persona)?.hint}. The best fit is first.`}</p>
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {templatesFor(persona).map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => pick(item.id)} aria-pressed={item.id === template}
                    className={`w-full rounded-lg border p-1.5 text-left transition ${item.id === template ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                    <CardThumb spec={item} data={deferredData} accent={item.id === template ? deferredAccent : item.accent} />
                    <span className="mt-1 block text-xs font-bold text-slate-900">{item.name}</span>
                    <span className="block text-[11px] leading-tight text-slate-500">{item.blurb}</span>
                  </button>
                </li>
              ))}
            </ul>
            {spec.colour && (
              <label className="mt-3 flex items-center gap-3 text-xs font-semibold text-slate-700">
                Colour
                <ColorField value={accent} onChange={setAccent} label="Card colour" className="h-10 w-14" />
                <button type="button" onClick={() => setAccent(spec.accent)} className="text-xs font-semibold text-orange-700 underline">Reset colour</button>
              </label>
            )}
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
            fullView={<CardCanvas spec={spec} data={deferredData} accent={deferredAccent} qr={deferredQr} fit="calc(100vh - 4.5rem)" />}
            extras={<><ClearSavedButton compact onClear={startAgain} />{message && <p role="alert" className="w-full text-xs font-semibold text-red-700">{message}</p>}</>}
          >
            <CardCanvas spec={spec} data={deferredData} accent={deferredAccent} qr={deferredQr} />
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default VisitingCardMaker;
