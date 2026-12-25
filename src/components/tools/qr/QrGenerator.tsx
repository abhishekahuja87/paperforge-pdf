import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ColorField } from '../../common/ColorPicker';
import { Link } from 'react-router-dom';
import { generateFileName } from '../../../lib/pdf/naming';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { Download, ShieldCheck, AlertTriangle } from 'lucide-react';
import { SelectField } from '../../common/CalcKit';
import { ChoiceButtons, CopyButton, fieldClass } from '../../common/FieldKit';
import { Slider, Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, actionButton, joinedIconButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { encodeQr, maxBytes, type EccLevel, type QrCode } from '../../../lib/qr/encoder';
import {
  contactPayload, contrastRatio, defaultContact, defaultEmail, defaultEvent, defaultGeo, defaultSms, defaultWhatsApp, defaultWifi, emailPayload, eventPayload, geoPayload,
  phonePayload, smsPayload, urlPayload, whatsappPayload, wifiPayload, type QrKind,
} from '../../../lib/qr/payloads';
import { MAX_LOGO, defaultStyle, qrPng, qrSvg, selfCheck, type QrStyle } from '../../../lib/qr/render';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { printAs } from '../../../lib/pdf/printName';

/** What the preview shows before anything is typed, so the page never opens blank. Downloads stay off until it is your own. */
const SAMPLE: Record<QrKind, string> = {
  url: 'https://example.com/menu', text: 'Table 4', whatsapp: 'https://wa.me/919876543210', wifi: 'WIFI:T:WPA;S:Cafe Guest;P:welcome123;;',
  contact: 'BEGIN:VCARD\nVERSION:3.0\nFN:Asha Verma\nTEL:+919876543210\nEND:VCARD', email: 'mailto:hello@example.com', phone: 'tel:+919876543210',
  sms: 'SMSTO:+919876543210:Hello', geo: 'geo:18.5204,73.8567', event: 'BEGIN:VEVENT\nSUMMARY:Open day\nEND:VEVENT',
};
const ECC_LABEL: Record<EccLevel, string> = { L: 'Low', M: 'Medium', Q: 'Quartile', H: 'High' };

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; multiline?: boolean }> = ({ label, value, onChange, type = 'text', placeholder, multiline }) => (
  <label className="block text-xs font-semibold text-slate-700">{label}
    {multiline
      ? <textarea value={value} placeholder={placeholder} rows={3} onChange={(e) => onChange(e.target.value)} className={fieldClass} />
      : <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={fieldClass} />}
  </label>
);

export const QrGenerator: React.FC<{ initialKind?: QrKind }> = ({ initialKind = 'url' }) => {
  const [kind, setKind] = useState<QrKind>(initialKind);
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [wa, setWa] = useState(defaultWhatsApp);
  const [wifi, setWifi] = useState(defaultWifi);
  const [contact, setContact] = useState(defaultContact);
  const [mail, setMail] = useState(defaultEmail);
  const [phone, setPhone] = useState('');
  const [sms, setSms] = useState(defaultSms);
  const [geo, setGeo] = useState(defaultGeo);
  const [event, setEvent] = useState(defaultEvent);
  const [ecc, setEcc] = useState<EccLevel>('M');
  const [style, setStyle] = useState<QrStyle>(defaultStyle);
  const [logoHref, setLogoHref] = useState('');
  const [size, setSize] = useState(1024);
  const [copies, setCopies] = useState(6);
  const [caption, setCaption] = useState('');
  const [verified, setVerified] = useState<boolean | null | 'pending'>('pending');
  const [message, setMessage] = useState('');
  const logoImage = useRef<HTMLImageElement | null>(null);

  const own = useMemo(() => {
    switch (kind) {
      case 'url': return urlPayload(link);
      case 'text': return text;
      case 'whatsapp': return whatsappPayload(wa);
      case 'wifi': return wifiPayload(wifi);
      case 'contact': return contactPayload(contact);
      case 'email': return emailPayload(mail);
      case 'phone': return phonePayload(phone);
      case 'sms': return smsPayload(sms);
      case 'geo': return geoPayload(geo);
      default: return eventPayload(event);
    }
  }, [kind, text, link, wa, wifi, contact, mail, phone, sms, geo, event]);
  const isSample = !own;
  const payload = own || SAMPLE[kind];
  useEffect(() => { if (!isSample) setMessage(''); }, [isSample]);

  const hasLogo = style.logo > 0 && logoHref !== '';
  const effective: QrStyle = { ...style, logo: hasLogo ? style.logo : 0 };
  const level: EccLevel = hasLogo ? 'H' : ecc;

  const { qr, error } = useMemo((): { qr: QrCode | null; error: string } => {
    if (!payload) return { qr: null, error: '' };
    try { return { qr: encodeQr(payload, level, !hasLogo && ecc === 'L' ? false : true), error: '' }; } catch {
      return { qr: null, error: `That is too much for one QR code (about ${maxBytes(level)} bytes at this error correction level). Shorten it, or lower the error correction.` };
    }
  }, [payload, level, hasLogo, ecc]);

  const svg = useMemo(() => (qr ? qrSvg(qr, effective, logoHref) : ''), [qr, effective, logoHref]);
  const contrast = contrastRatio(style.fg, style.bg);
  const inverted = style.fg.toLowerCase() !== style.bg.toLowerCase() && contrastRatio(style.fg, '#000000') > contrastRatio(style.bg, '#000000');

  useEffect(() => {
    if (!qr) { setVerified('pending'); return undefined; }
    let live = true;
    setVerified('pending');
    const timer = window.setTimeout(() => {
      qrPng(qr, effective, 512, logoImage.current).then((blob) => selfCheck(blob, payload)).then((ok) => { if (live) setVerified(ok); }).catch(() => { if (live) setVerified(null); });
    }, 350);
    return () => { live = false; window.clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qr, svg]);

  const onLogo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMessage('Choose an image file for the logo.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const href = String(reader.result);
      const img = new Image();
      img.onload = () => { logoImage.current = img; setLogoHref(href); setStyle((s) => ({ ...s, logo: s.logo > 0 ? s.logo : 0.2 })); setMessage(''); };
      img.src = href;
    };
    reader.readAsDataURL(file);
  };

  const saveSvg = () => qr && !isSample && saveBlob(new Blob([svg], { type: 'image/svg+xml' }), generateFileName('qr-code', 'svg'));
  const savePng = async () => {
    if (!qr || isSample) return;
    try { saveBlob(await qrPng(qr, effective, size, logoImage.current), generateFileName('qr-code', 'png')); setMessage(''); } catch { setMessage('Could not make the PNG. Try a smaller size.'); }
  };

  const set = <K extends keyof QrStyle>(key: K, value: QrStyle[K]) => setStyle((s) => ({ ...s, [key]: value }));

  const kindLabel = STARTERS.qr.find((item) => item.id === kind)?.label ?? '';
  const download = (
    <MakerActions
      onDownload={() => void savePng()}
      disabled={!qr || isSample}
      mainLabel={`Download PNG`}
      onPrint={() => { if (qr && !isSample) printAs('qr-code', { details: kind }); else setMessage('Fill in step 2 first, so the sheet prints your own code.'); }}
      share={<ShareFileButton iconOnly className={joinedIconButton} getFile={async () => (qr && !isSample ? toFile(await qrPng(qr, effective, size, logoImage.current), generateFileName('qr-code', 'png')) : null)} />}
    />
  );

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:hidden">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start: what should the code open?" summary={starterSummary(STARTERS.qr, kind)} openAlways openOnDesktop rememberAs="qr-kind">
            <StarterChoices starters={STARTERS.qr} active={kind} onPick={(id) => setKind(id as QrKind)} />
          </MakerSection>
          <MakerSection step={2} title={`${kindLabel} details`} summary={own ? (own.length > 48 ? `${own.slice(0, 48)}…` : own).replace(/\n/g, ' ') : 'Not added yet'} openAlways openOnDesktop rememberAs="qr-details">
        <div className="space-y-3">
          {kind === 'url' && <Field label="Web address" value={link} onChange={setLink} type="url" placeholder="example.com/menu" />}
          {kind === 'text' && <Field label="Text" value={text} onChange={setText} multiline placeholder="Any text, a note, a code or a serial number" />}
          {kind === 'whatsapp' && (<>
            <Field label="WhatsApp number, with country code" value={wa.number} onChange={(number) => setWa({ ...wa, number })} type="tel" placeholder="+91 98765 43210" />
            <Field label="First message (optional)" value={wa.message} onChange={(message_) => setWa({ ...wa, message: message_ })} multiline placeholder="Hi, I saw your poster and would like to know more" />
          </>)}
          {kind === 'wifi' && (<>
            <Field label="Network name (SSID)" value={wifi.ssid} onChange={(ssid) => setWifi({ ...wifi, ssid })} />
            <SelectField label="Security" value={wifi.security} onChange={(security) => setWifi({ ...wifi, security: security as typeof wifi.security })} options={[{ value: 'WPA', label: 'WPA / WPA2 / WPA3' }, { value: 'WEP', label: 'WEP (old)' }, { value: 'nopass', label: 'Open, no password' }]} />
            {wifi.security !== 'nopass' && <Field label="Password" value={wifi.password} onChange={(password) => setWifi({ ...wifi, password })} />}
            <Toggle label="Hidden network" checked={wifi.hidden} onChange={(hidden) => setWifi({ ...wifi, hidden })} />
          </>)}
          {kind === 'contact' && (<>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name" value={contact.first} onChange={(first) => setContact({ ...contact, first })} />
              <Field label="Last name" value={contact.last} onChange={(last) => setContact({ ...contact, last })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Company" value={contact.org} onChange={(org) => setContact({ ...contact, org })} />
              <Field label="Job title" value={contact.title} onChange={(title) => setContact({ ...contact, title })} />
            </div>
            <Field label="Phone" value={contact.phone} onChange={(v) => setContact({ ...contact, phone: v })} type="tel" />
            <Field label="Email" value={contact.email} onChange={(v) => setContact({ ...contact, email: v })} type="email" />
            <Field label="Website" value={contact.website} onChange={(v) => setContact({ ...contact, website: v })} />
            <Field label="Address" value={contact.address} onChange={(v) => setContact({ ...contact, address: v })} />
            <Field label="Note" value={contact.note} onChange={(v) => setContact({ ...contact, note: v })} />
          </>)}
          {kind === 'email' && (<>
            <Field label="To" value={mail.to} onChange={(to) => setMail({ ...mail, to })} type="email" />
            <Field label="Subject" value={mail.subject} onChange={(subject) => setMail({ ...mail, subject })} />
            <Field label="Message" value={mail.body} onChange={(body) => setMail({ ...mail, body })} multiline />
          </>)}
          {kind === 'phone' && <Field label="Phone number, with country code" value={phone} onChange={setPhone} type="tel" placeholder="+1 555 010 0000" />}
          {kind === 'sms' && (<>
            <Field label="Phone number, with country code" value={sms.number} onChange={(number) => setSms({ ...sms, number })} type="tel" />
            <Field label="Message" value={sms.message} onChange={(message_) => setSms({ ...sms, message: message_ })} multiline />
          </>)}
          {kind === 'geo' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude" value={geo.lat} onChange={(lat) => setGeo({ ...geo, lat })} placeholder="48.8584" />
              <Field label="Longitude" value={geo.lng} onChange={(lng) => setGeo({ ...geo, lng })} placeholder="2.2945" />
            </div>
          )}
          {kind === 'event' && (<>
            <Field label="Title" value={event.title} onChange={(title) => setEvent({ ...event, title })} />
            <Toggle label="All-day event" checked={event.allDay} onChange={(allDay) => setEvent({ ...event, allDay, start: '', end: '' })} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts" value={event.start} onChange={(start) => setEvent({ ...event, start })} type={event.allDay ? 'date' : 'datetime-local'} />
              <Field label="Ends" value={event.end} onChange={(end) => setEvent({ ...event, end })} type={event.allDay ? 'date' : 'datetime-local'} />
            </div>
            <Field label="Place" value={event.location} onChange={(location) => setEvent({ ...event, location })} />
            <Field label="Details" value={event.description} onChange={(description) => setEvent({ ...event, description })} multiline />
          </>)}
        </div>
          </MakerSection>
          <MakerSection step={3} title="Colours and shape" summary={`${style.fg} on ${style.bg}${style.rounded ? ' · round dots' : ''}`} openOnDesktop rememberAs="qr-look">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                <label className="block text-xs font-semibold text-slate-700">Code colour<ColorField value={style.fg} onChange={(hex) => set('fg', hex)} label="Code colour" className="mt-1.5 block h-10 w-full" /></label>
                <label className="block text-xs font-semibold text-slate-700">Background<ColorField value={style.bg} onChange={(hex) => set('bg', hex)} label="Background" className="mt-1.5 block h-10 w-full" /></label>
              </div>
              {contrast < 4 && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Low contrast ({contrast.toFixed(1)}:1). Many phones will struggle to read this. Use a darker code on a lighter background.</p>}
              {inverted && contrast >= 4 && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Light code on a dark background is an inverted code. Some older scanners cannot read it. Test with more than one phone.</p>}
              <Toggle label="Round dots" checked={style.rounded} onChange={(v) => set('rounded', v)} hint="Softer look. Keep contrast high." />
              <ChoiceButtons label="PNG size" value={String(size)} onChange={(v) => setSize(Number(v))} options={[512, 1024, 2048, 4096].map((n) => ({ value: String(n), label: `${n} px` }))} />
            </div>
          </MakerSection>
          <MakerSection step={4} title="Logo and reliability (optional)" summary={`${hasLogo ? 'Logo · ' : ''}${ECC_LABEL[hasLogo ? 'H' : ecc]} error correction · ${style.quiet} module border`} rememberAs="qr-reliability">
            <div className="space-y-3">
              <SelectField label="Error correction" value={hasLogo ? 'H' : ecc} onChange={(v) => setEcc(v as EccLevel)} options={[{ value: 'L', label: 'Low (7%): smallest code' }, { value: 'M', label: 'Medium (15%): good default' }, { value: 'Q', label: 'Quartile (25%): for print wear' }, { value: 'H', label: 'High (30%): for logos and rough surfaces' }]} />
              <Slider label="Blank border" value={style.quiet} min={2} max={8} step={1} unit="modules" onChange={(v) => set('quiet', v)} />
              {style.quiet < 4 && <p className="text-xs text-amber-700">The standard asks for at least 4 modules of blank border. Smaller borders can fail on some scanners.</p>}
              <div>
                <label className="block text-xs font-semibold text-slate-700">Logo in the centre
                  <input type="file" accept="image/*" onChange={(e) => onLogo(e.target.files?.[0])} className="mt-1.5 block w-full text-xs" />
                </label>
                {hasLogo && (<div className="mt-3 space-y-3">
                  <Slider label="Logo size" value={Math.round(style.logo * 100)} min={10} max={Math.round(MAX_LOGO * 100)} step={1} unit="% of width" onChange={(v) => set('logo', v / 100)} />
                  <p className="text-xs text-slate-500">Error correction is set to High so the code still reads with the middle covered.</p>
                  <button type="button" onClick={() => { setLogoHref(''); logoImage.current = null; }} className={actionButton}>Remove logo</button>
                </div>)}
              </div>
            </div>
          </MakerSection>
          <MakerSection step={5} title="Print a sheet of copies (optional)" summary={`${copies} ${copies === 1 ? 'copy' : 'copies'}${caption ? ` · "${caption}"` : ''}`} rememberAs="qr-sheet">
            <p className="mb-3 text-xs text-slate-500">Table cards, shelf labels or stickers: Print in the preview prints the same code this many times on one page, each with a caption.</p>
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <Field label="Caption under each code" value={caption} onChange={setCaption} placeholder="Scan to join the Wi-Fi" />
              <Slider label="Copies" value={copies} min={1} max={24} step={1} unit="" onChange={setCopies} />
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'The code does not expire or depend on this website: it holds your content itself.',
            'Always scan a printed test with more than one phone before you print many.',
            'Everything is made in this browser. Nothing you type is uploaded or saved.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={qr ? `${qr.size} × ${qr.size} modules` : 'QR code'}
            actions={download}
            extras={<>
              <button type="button" disabled={!qr || isSample} onClick={saveSvg} className={actionButton}><Download className="h-4 w-4" aria-hidden="true" />SVG</button>
              <CopyButton text={own} label="Copy content" disabled={!own} />
              <PrintCreditToggle />
            </>}
          >
            <div className="relative flex min-h-64 items-center justify-center p-2">
              {svg ? <div className={`w-full max-w-xs [&>svg]:h-auto [&>svg]:w-full ${isSample ? 'opacity-40' : ''}`} role="img" aria-label={isSample ? 'Sample QR code' : 'Your QR code'} dangerouslySetInnerHTML={{ __html: svg }} />
                : <p className="text-center text-sm text-slate-500">{error}</p>}
              {isSample && svg && <span className="absolute rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow">Sample: fill in step 2</span>}
            </div>
            {qr && !isSample && (
              <p className="flex items-start gap-2 text-xs text-slate-600">
                {verified === true && <><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /><span>Checked: this browser read the finished code back correctly.</span></>}
                {verified === false && <><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" /><span>This browser could not read the code back. Raise the contrast or error correction, shrink the logo, or shorten the content.</span></>}
                {(verified === null || verified === 'pending') && <span>Version {qr.version}, {qr.size}×{qr.size} modules.</span>}
              </p>
            )}
            {kind === 'wifi' && <p className="text-xs text-slate-500">Want a sign for a table or wall? <Link to="/wifi-password-sign-printable" className="font-semibold text-orange-800 underline">Print a Wi-Fi sign</Link> with the code, name and password.</p>}
            {message && <p role="alert" className="text-xs font-semibold text-red-700">{message}</p>}
          </MakerPreview>
        </div>
      </div>

      {qr && (
        <div className="hidden print:grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(55mm, 1fr))', gap: '8mm' }}>
          {Array.from({ length: copies }, (_, i) => (
            <figure key={i} className="m-0 break-inside-avoid text-center" style={{ breakInside: 'avoid' }}>
              <div style={{ width: '50mm', margin: '0 auto' }} dangerouslySetInnerHTML={{ __html: svg }} />
              {caption && <figcaption style={{ fontSize: '10pt', marginTop: '2mm' }}>{caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </section>
  );
};
