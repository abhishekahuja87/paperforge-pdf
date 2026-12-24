import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { joinSummary, labelOf } from '../../../lib/ui/summary';
import { Printer } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import { loadPhoto } from '../../../lib/poster/images';
import { loadPosterFonts } from '../../../lib/poster/fonts';
import { canvasesToPdf } from '../../../lib/pdf/pagesPdf';
import { selfCheck } from '../../../lib/qr/render';
import ui from '../../../locales/packs/reviewsign.ui.en.json';
import ex from '../../../locales/packs/reviewsign.examples.en.json';
import '../shops/posterFonts.css';
import { MAX_QUOTE } from '../../../lib/reviewsign/quoteCard';
import { SIZES, drawPage, drawSign, type BorderId, type LayoutId, type SignInput, type SizeId, type ThemeId } from '../../../lib/reviewsign/draw';
import type { IconImage } from '../../../lib/reviewsign/canvasKit';
import { PLATFORM_IDS, linkFor, type PlatformId } from '../../../lib/reviewsign/platforms';
import { buttonClass, inputClass } from '../../common/styles';

const STORAGE_KEY = 'mdu_review_sign_v2';
const SAMPLE_URL = 'https://example.com/review', MAX_QR = 4;
type StarterId = 'rv_silver' | 'rv_dark' | 'rv_cafe' | 'rv_white' | 'rv_fresh' | 'rv_hindi' | 'listening' | 'enjoyed' | 'how' | 'hindi' | 'follow' | 'zomato' | 'connect' | 'cafe' | 'salon' | 'clinic' | 'shop' | 'gym' | 'classes' | 'stay' | 'desk' | 'social' | 'strips2' | 'strips3' | 'strips_pay' | 'rows2' | 'rows3' | 'bigfollow' | 'bigreview';
const QUICK_IDS: StarterId[] = ['listening', 'enjoyed', 'how', 'hindi', 'follow', 'zomato', 'connect'];
/** Starters for one kind of business, each with two to four codes and its own captions. */
const BUSINESS_IDS: StarterId[] = ['cafe', 'salon', 'clinic', 'shop', 'gym', 'classes', 'stay', 'desk', 'social'];
/** Looks that copy a counter stand: colour strips, icon rows or one big code, with a ring round each code. */
const STAND_IDS: StarterId[] = ['strips2', 'strips3', 'strips_pay', 'rows2', 'rows3', 'bigfollow', 'bigreview'];
/** Customer review cards: one real review in large type with the rating and the number of reviews. */
const REVIEW_IDS: StarterId[] = ['rv_silver', 'rv_dark', 'rv_cafe', 'rv_white', 'rv_fresh', 'rv_hindi'];
const STARTER_IDS: StarterId[] = [...QUICK_IDS, ...REVIEW_IDS, ...BUSINESS_IDS, ...STAND_IDS];
type OutputId = 'pdf' | 'png';
interface Item { platform: PlatformId; link: string; caption: string }
interface Saved { theme: ThemeId; border: BorderId; layout: LayoutId; frame: boolean; script: boolean; stars: boolean; showRating: boolean; sampleFigures: boolean; headline: string; scanLabel: string; subline: string; tagline: string; business: string; address: string; items: Item[]; rating: string; count: string; reviewsWord: string; caps: boolean; size: SizeId; output: OutputId; quote: string; reviewer: string; ratingWord: string; ratingTitle: string }

const info = (id: PlatformId) => ex.platforms[id];
/** The star rating or follower count a platform shows by default, as sample figures the owner replaces. */
const figuresFor = (ids: PlatformId[]): Partial<Saved> => {
  const first = ids.length === 1 ? info(ids[0]!) : null;
  if (first?.figures === 'rating') return { showRating: true, sampleFigures: true, rating: '4.8', count: '250', reviewsWord: first.reviewsWord };
  if (first?.figures === 'count') return { showRating: true, sampleFigures: true, rating: '', count: '2500', reviewsWord: first.reviewsWord };
  return { showRating: false, sampleFigures: false };
};
const itemsFor = (ids: PlatformId[], current: Item[], captions: string[] = []): Item[] => ids.map((platform, i) => ({ platform, link: current[i]?.platform === platform ? current[i]!.link : '', caption: captions[i] ?? info(platform).caption }));
const fromStarter = (id: StarterId, current: Item[] = []): Partial<Saved> => {
  const s = ex[id], ids = s.platforms as PlatformId[];
  const more = s as { border?: string; size?: string; captions?: string[]; layout?: string; frame?: boolean; script?: boolean; stars?: boolean; ratingWord?: string; ratingTitle?: string; reviewsWord?: string };
  return { theme: s.theme as ThemeId, border: (more.border ?? 'auto') as BorderId, layout: (more.layout ?? 'classic') as LayoutId, frame: more.frame ?? false, script: more.script ?? false, stars: more.stars ?? false, headline: s.headline, scanLabel: s.scanLabel, subline: s.subline, tagline: s.tagline, caps: id !== 'hindi' && id !== 'rv_hindi', items: itemsFor(ids, current, more.captions), ...(more.size ? { size: more.size as SizeId } : {}), ...figuresFor(ids), ratingWord: more.ratingWord ?? 'Star', ratingTitle: more.ratingTitle ?? 'Customer rating', ...(more.reviewsWord ? { reviewsWord: more.reviewsWord } : {}) };
};
const DEFAULTS: Saved = { business: '', address: '', rating: '', count: '', reviewsWord: 'Reviews', size: 'tent', output: 'pdf', theme: 'darkgold', border: 'auto', layout: 'classic', frame: false, script: false, stars: false, headline: '', scanLabel: '', subline: '', tagline: '', caps: true, showRating: true, sampleFigures: true, quote: '', reviewer: '', ratingWord: 'Star', ratingTitle: 'Customer rating', items: [], ...fromStarter('listening') } as Saved;
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));

function load(): Saved {
  try { const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null; if (raw && typeof raw.headline === 'string' && Array.isArray(raw.items) && raw.items.length > 0) return { ...DEFAULTS, ...raw }; } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

/** A "scan me" sign for the counter or desk: reviews, follows, orders or any link, as one to four QR codes. Everything happens on your device. */
export const ReviewSignMaker: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const [logo, setLogo] = useState<SignInput['logo']>(null);
  const [icons, setIcons] = useState<IconImage[]>([]);
  const [message, setMessage] = useState('');
  const [check, setCheck] = useState('');
  const [busy, setBusy] = useState(false);
  const [fontTick, setFontTick] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const output = useResultFile();

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, items: saved.items.map((item) => (item.platform === 'upi' ? { ...item, link: '' } : item)) })); } catch { /* storage blocked */ } }, [saved]);
  useEffect(() => { let live = true; void loadPosterFonts().catch(() => undefined).then(() => { if (live) setFontTick((n) => n + 1); }); return () => { live = false; }; }, []);

  const payee = saved.business.trim();
  const resolved = saved.items.map((item) => ({ ...item, url: linkFor(item.platform, item.link, payee), empty: item.link.trim() === '' }));
  const upiOn = resolved.some((item) => item.platform === 'upi' && !item.empty), upiBlocked = upiOn && !payee;
  const anyFilled = resolved.some((item) => !item.empty), allGood = resolved.every((item) => !item.empty && item.url !== ''), usingSample = !anyFilled;
  const needsQuote = saved.layout === 'review' && saved.quote.trim() === '';
  const canMake = (usingSample || allGood) && !upiBlocked && !needsQuote;
  const many = saved.items.length > 1;
  const input: SignInput = useMemo(() => ({
    theme: saved.theme, border: saved.border, layout: saved.layout, frame: saved.frame, script: saved.script, stars: saved.stars, payNote: upiOn && payee ? ui.payNote.replace('{name}', payee) : '', showRating: saved.showRating, headline: saved.headline, scanLabel: saved.scanLabel, subline: saved.subline, tagline: saved.tagline,
    business: saved.business.trim() || (usingSample ? ex.sample.business : ''), address: saved.address.trim() || (usingSample && !saved.business.trim() ? ex.sample.address : saved.address),
    qrs: saved.items.map((item, i) => ({ url: linkFor(item.platform, item.link, payee) || SAMPLE_URL, caption: item.caption, platform: item.platform, icon: icons[i] ?? null })), rating: saved.rating, count: saved.count, reviewsWord: saved.reviewsWord, caps: saved.caps, logo, quote: saved.quote, reviewer: saved.reviewer, ratingWord: saved.ratingWord, ratingTitle: saved.ratingTitle,
  }), [saved, logo, icons, usingSample, upiOn, payee]);
  const previewSize: SizeId = saved.size === 'four' || saved.size === 'tent' ? 'a6' : saved.size;

  useEffect(() => { if (canvas.current) { const c = drawSign(input, previewSize, 420); const t = canvas.current; t.width = c.width; t.height = c.height; t.getContext('2d')!.drawImage(c, 0, 0); } }, [input, previewSize, fontTick]);

  const change = (patch: Partial<Saved>) => {
    output.clear(); setMessage(''); setCheck('');
    setSaved((s) => ({ ...s, ...patch, ...(('rating' in patch || 'count' in patch) && !('sampleFigures' in patch) ? { sampleFigures: false } : {}) }));
  };
  const field = (label: string, key: 'business' | 'address' | 'reviewer' | 'ratingWord' | 'ratingTitle' | 'headline' | 'scanLabel' | 'subline' | 'tagline' | 'rating' | 'count' | 'reviewsWord', placeholder = '', max = 90) => (
    <label className="block text-xs font-semibold text-slate-700">{label}
      <input type="text" value={saved[key]} maxLength={max} placeholder={placeholder} onChange={(e) => change({ [key]: e.target.value } as Partial<Saved>)} className={inputClass} /></label>
  );
  const activeStarter = STARTER_IDS.find((id) => { const s = ex[id] as Record<string, unknown>; return (['theme', 'headline', 'scanLabel', 'subline'] as const).every((k) => s[k] === saved[k]); }) ?? '';
  const sample = () => change({ business: ex.sample.business, address: ex.sample.address, ...figuresFor(saved.items.map((i) => i.platform)) });
  const setItem = (index: number, patch: Partial<Item>) => change({ items: saved.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
  const pickPlatform = (index: number, platform: PlatformId) => {
    setIcons((list) => list.map((icon, i) => (i === index ? null : icon)));
    const items = saved.items.map((item, i) => (i === index ? { ...item, platform, caption: info(platform).caption } : item));
    if (items.length === 1) { const p = info(platform); change({ items, headline: p.headline, scanLabel: p.scanLabel, subline: p.subline, ...figuresFor([platform]) }); } else change({ items });
  };
  const addItem = () => { const used = new Set(saved.items.map((i) => i.platform)), platform = PLATFORM_IDS.find((id) => !used.has(id)) ?? 'other'; change({ items: [...saved.items, { platform, link: '', caption: info(platform).caption }], ...figuresFor([]) }); };
  const removeItem = (index: number) => { setIcons((list) => list.filter((_, i) => i !== index)); const items = saved.items.filter((_, i) => i !== index); change({ items, ...(items.length === 1 ? figuresFor([items[0]!.platform]) : {}) }); };

  const pickIcon = async (index: number, file: File | undefined) => {
    if (!file) return; setMessage(''); output.clear();
    try { const image = await loadPhoto(file, 600); setIcons((list) => { const next = [...list]; while (next.length < saved.items.length) next.push(null); next[index] = image; return next; }); } catch { setMessage(ui.iconFailed); }
  };
  const applyStarter = (id: StarterId) => { setIcons([]); change(fromStarter(id, saved.items)); };
  const pickLogo = async (file: File | undefined) => {
    if (!file) return; setMessage(''); output.clear();
    try { setLogo(await loadPhoto(file)); } catch { setMessage(ui.logoFailed); }
  };
  const makeFile = async () => {
    setBusy(true); setMessage(''); setCheck(''); output.clear();
    try {
      const dims = SIZES[saved.size], pdfPt: [number, number] = [(dims.pageW / 25.4) * 72, (dims.pageH / 25.4) * 72];
      const paper = ui.sizes[saved.size];
      let blob: Blob | null;
      if (saved.output === 'pdf') blob = await canvasesToPdf(1, () => drawPage(input, saved.size, 300), pdfPt, 'Scan us sign', () => undefined, () => false, 0.92);
      else blob = await new Promise<Blob | null>((resolve) => drawPage(input, saved.size, 300).toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('empty');
      output.set(blob, generateFileName('review-sign', saved.output), { key: saved.output, detail: ui.readyDetail.replace('{size}', formatBytes(blob.size)).replace('{paper}', paper) });
      if (allGood) {
        const png = await new Promise<Blob | null>((resolve) => drawSign(input, 'a5', 1400).toBlob(resolve, 'image/png'));
        const verdicts = png ? await Promise.all(resolved.map((item) => selfCheck(png, item.url))) : [null];
        setCheck(verdicts.some((v) => v === null) ? ui.checkUnavailable : verdicts.every(Boolean) ? ui.check : ui.checkFailed);
      }
    } catch { setMessage(ui.failed); } finally { setBusy(false); }
  };
  const startAgain = () => { output.clear(); setMessage(''); setCheck(''); setLogo(null); setIcons([]); setSaved(DEFAULTS); };

  const codeSummary = saved.items.map((item) => info(item.platform).label).join(', ');
  const activeLabel = activeStarter ? ex[activeStarter as StarterId].label : ui.custom;
  const panel = (
    <ResultPanel title={ui.livePreview} status={ui.sizes[saved.size]}
      extras={(
        <div className="space-y-2.5">
          <MainActionButton onClick={() => void makeFile()} disabled={busy || !canMake}><Printer className="h-5 w-5" aria-hidden="true" />{busy ? ui.making : ui.make}</MainActionButton>
          {message && <Note>{message}</Note>}
          {output.result && <SaveResult href={output.result.url} name={output.result.name} label={ui.ready} saveLabel={output.result.key === 'png' ? ui.savePng : ui.savePdf} detail={output.result.detail} />}
          {check && <p className="text-xs font-semibold text-slate-700">{check}</p>}
          <div className="flex flex-wrap gap-2"><ConfirmButton label={ui.startAgain} confirmLabel={ui.startAgainConfirm} onConfirm={startAgain} disabled={busy} /></div>
        </div>
      )}>
      <div className="flex justify-center rounded-xl bg-slate-200 p-3"><canvas ref={canvas} role="img" aria-label={ui.previewLabel} className="h-auto max-h-[calc(100vh-24rem)] w-auto max-w-full rounded shadow" /></div>
      {saved.showRating && saved.sampleFigures && <Note>{ui.ratingSample}</Note>}
    </ResultPanel>
  );
  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title={ui.start} summary={activeLabel} openAlways openOnDesktop rememberAs="reviewsign-start">
          <div className="space-y-3">
        <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.starters}</p>
          <ChoiceButtons label={ui.starters} value={QUICK_IDS.includes(activeStarter as StarterId) ? activeStarter : ''} onChange={(v) => applyStarter(v as StarterId)} options={QUICK_IDS.map((id) => ({ value: id, label: ex[id].label }))} /></div>
        <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.reviewStarters}</p>
          <ChoiceButtons label={ui.reviewStarters} value={REVIEW_IDS.includes(activeStarter as StarterId) ? activeStarter : ''} onChange={(v) => applyStarter(v as StarterId)} options={REVIEW_IDS.map((id) => ({ value: id, label: ex[id].label }))} /></div>
        <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.businessStarters}</p>
          <ChoiceButtons label={ui.businessStarters} value={BUSINESS_IDS.includes(activeStarter as StarterId) ? activeStarter : ''} onChange={(v) => applyStarter(v as StarterId)} options={BUSINESS_IDS.map((id) => ({ value: id, label: ex[id].label }))} />
        </div>
        <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.standStarters}</p>
          <ChoiceButtons label={ui.standStarters} value={STAND_IDS.includes(activeStarter as StarterId) ? activeStarter : ''} onChange={(v) => applyStarter(v as StarterId)} options={STAND_IDS.map((id) => ({ value: id, label: ex[id].label }))} />
          <p className="mt-1 text-[11px] text-slate-500">{activeStarter ? ex[activeStarter as StarterId].hint : `${ui.startersHint} ${ui.reviewStartersHint} ${ui.businessStartersHint} ${ui.standStartersHint}`}</p></div>
          </div>
        </MakerSection>
        <MakerSection step={2} title={ui.details} summary={joinSummary(saved.business.trim(), logo ? ui.logo : '') || ui.notAddedYet} openAlways openOnDesktop rememberAs="reviewsign-details">
          <div className="space-y-3">
        {field(ui.business, 'business', ui.businessPlaceholder, 60)}
        {field(ui.address, 'address', ui.addressPlaceholder, 120)}
        {saved.layout === 'review' && (
          <div className="space-y-3 rounded-xl border border-slate-200 p-3">
            <label className="block text-xs font-semibold text-slate-700">{ui.quote}
              <textarea rows={5} value={saved.quote} maxLength={MAX_QUOTE} placeholder={ui.quotePlaceholder} onChange={(e) => change({ quote: e.target.value })} className={inputClass} /></label>
            {field(ui.reviewer, 'reviewer', ui.reviewerPlaceholder, 40)}
            <p className="text-[11px] text-slate-500">{ui.quoteHint.replace('{max}', String(MAX_QUOTE))}</p>
            {needsQuote && <p className="text-[11px] font-semibold text-red-700">{ui.quoteNeeded}</p>}
          </div>
        )}
        <div className="flex flex-wrap gap-2"><button type="button" onClick={sample} className={buttonClass}>{ui.useSample}</button></div>
            <div className="mt-3">
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.logo}</p>
              <div className="flex flex-wrap gap-2">
                <label className={`${buttonClass} cursor-pointer`}>{ui.logoChoose}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { void pickLogo(e.target.files?.[0]); e.target.value = ''; }} /></label>
                {logo && <button type="button" onClick={() => { output.clear(); setLogo(null); }} className={buttonClass}>{ui.logoRemove}</button>}</div>
              <p className="mt-1 text-[11px] text-slate-500">{ui.logoHint}</p></div>
            </div>
          </div>
        </MakerSection>
        <MakerSection step={3} title={ui.what} summary={joinSummary(labelOf(ui.layouts, saved.layout), codeSummary)} openOnDesktop rememberAs="reviewsign-codes">
          <div className="space-y-4">
        <p className="text-[11px] text-slate-500">{ui.whatHint}</p>
        <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.layout}</p><ChoiceButtons label={ui.layout} value={saved.layout} onChange={(v) => change({ layout: v as LayoutId })} options={names(ui.layouts)} /><p className="mt-1 text-[11px] text-slate-500">{ui.layoutHint}</p></div>
        {saved.items.map((item, index) => {
          const r = resolved[index]!, p = info(item.platform);
          return (
            <div key={index} className="space-y-2 rounded-xl border border-slate-200 p-3">
              {many && <p className="text-xs font-bold text-slate-800">{ui.qrN.replace('{n}', String(index + 1))}</p>}
              <label className="block text-xs font-semibold text-slate-700">{ui.platform}
                <select value={item.platform} onChange={(e) => pickPlatform(index, e.target.value as PlatformId)} className={inputClass}>{PLATFORM_IDS.map((id) => <option key={id} value={id}>{info(id).label}</option>)}</select></label>
              <label className="block text-xs font-semibold text-slate-700">{ui.link}
                <input type="text" value={item.link} maxLength={300} placeholder={p.placeholder} onChange={(e) => setItem(index, { link: e.target.value })} className={inputClass} /></label>
              <p className="text-[11px] text-slate-500">{p.hint}</p>
              {!r.empty && <p className={`text-[11px] font-semibold ${r.url ? 'text-green-800' : 'text-red-700'}`}>{r.url ? ui.linkOk : ui.linkBad}</p>}
              {many && <label className="block text-xs font-semibold text-slate-700">{ui.caption}
                <input type="text" value={item.caption} maxLength={40} onChange={(e) => setItem(index, { caption: e.target.value })} className={inputClass} /></label>}
              {saved.layout !== 'classic' && (
                <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.icon}</p>
                  <div className="flex flex-wrap gap-2">
                    <label className={`${buttonClass} cursor-pointer`}>{ui.iconChoose}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { void pickIcon(index, e.target.files?.[0]); e.target.value = ''; }} /></label>
                    {icons[index] && <button type="button" onClick={() => { output.clear(); setIcons((list) => list.map((icon, i) => (i === index ? null : icon))); }} className={buttonClass}>{ui.iconRemove}</button>}</div>
                  <p className="mt-1 text-[11px] text-slate-500">{ui.iconHint}</p></div>
              )}
              {many && <button type="button" onClick={() => removeItem(index)} className={buttonClass}>{ui.removeQr}</button>}
            </div>
          );
        })}
        {upiBlocked && <p className="text-[11px] font-semibold text-red-700">{ui.upiNeedsName}</p>}
        {usingSample && <p className="text-[11px] font-semibold text-slate-700">{ui.linkSample}</p>}
        {anyFilled && !allGood && many && <p className="text-[11px] font-semibold text-slate-700">{ui.linkSampleMany}</p>}
        {saved.items.length < MAX_QR && <button type="button" onClick={addItem} className={buttonClass}>{ui.addQr}</button>}
          </div>
        </MakerSection>
        <MakerSection step={4} title={ui.wording} summary={joinSummary(saved.headline.trim(), saved.showRating ? ui.showRating : '')} openOnDesktop rememberAs="reviewsign-wording">
          <div className="space-y-3">
            {field(ui.headline, 'headline', '', 60)}{field(ui.scanLabel, 'scanLabel', '', 40)}{field(ui.subline, 'subline', '', 50)}{field(ui.tagline, 'tagline', '', 50)}
            <Toggle label={ui.showRating} checked={saved.showRating} onChange={(v: boolean) => change({ showRating: v })} hint={ui.ratingHint} />
            {saved.showRating && saved.layout === 'review' && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{field(ui.ratingWord, 'ratingWord', '', 12)}{field(ui.ratingTitle, 'ratingTitle', '', 30)}</div>}
            {saved.showRating && <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{field(ui.rating, 'rating', ui.ratingPlaceholder, 4)}{field(ui.count, 'count', ui.countPlaceholder, 9)}{field(ui.reviewsWord, 'reviewsWord', '', 16)}</div>}
            {saved.showRating && <p className="-mt-2 text-[11px] text-slate-500">{ui.ratingHintFollow}</p>}
            <Toggle label={ui.caps} checked={saved.caps} onChange={(v: boolean) => change({ caps: v })} />
          </div>
        </MakerSection>
        <MakerSection step={5} title={ui.lookAndPaper} summary={joinSummary(labelOf(ui.themes, saved.theme), labelOf(ui.sizes, saved.size), labelOf(ui.outputs, saved.output))} openOnDesktop rememberAs="reviewsign-look">
          <div className="space-y-3">
            <Toggle label={ui.frame} checked={saved.frame} onChange={(v: boolean) => change({ frame: v })} hint={ui.frameHint} />
            <Toggle label={ui.script} checked={saved.script} onChange={(v: boolean) => change({ script: v })} />
            <Toggle label={ui.stars} checked={saved.stars} onChange={(v: boolean) => change({ stars: v })} />
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.theme}</p><ChoiceButtons label={ui.theme} value={saved.theme} onChange={(v) => change({ theme: v as ThemeId })} options={names(ui.themes)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.border}</p><ChoiceButtons label={ui.border} value={saved.border} onChange={(v) => change({ border: v as BorderId })} options={names(ui.borders)} /></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.size}</p><ChoiceButtons label={ui.size} value={saved.size} onChange={(v) => change({ size: v as SizeId })} options={names(ui.sizes)} /><p className="mt-1 text-[11px] text-slate-500">{ui.sizeHint}</p></div>
            <div><p className="mb-1 text-xs font-semibold text-slate-700">{ui.output}</p><ChoiceButtons label={ui.output} value={saved.output} onChange={(v) => change({ output: v as OutputId })} options={names(ui.outputs)} /></div>
          </div>
        </MakerSection>
        <ToolNotes folded items={[ui.notSaved, ui.policy]} />
      </>}
      panel={panel}
    />
  );
};

export default ReviewSignMaker;
