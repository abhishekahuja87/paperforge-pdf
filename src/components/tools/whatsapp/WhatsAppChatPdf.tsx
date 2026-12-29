import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { PdfFileBar } from '../../common/PdfFileBar';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult } from '../../common/SaveResult';
import { ToolNotes } from '../../common/ToolNotes';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import ui from '../../../locales/packs/whatsappchat.ui.en.json';
import examples from '../../../locales/packs/whatsappchat.examples.en.json';
import { buildCover, buildFileList, buildSheets, fingerprint, type RecordInput } from '../../../lib/whatsapp/record';
import { toXlsx } from '../../../lib/pdftable/write';
import { saveBlob } from '../../../lib/images/canvas';
import { ArrowSteps } from '../../common/ArrowSteps';
import { StarterChoices } from '../../common/StarterChoices';
import { SamplePages } from './SamplePages';
import { ScrollPages } from './ScrollPages';
import { filterChat, parseChat, summarise, type DateOrder } from '../../../lib/whatsapp/parse';
import { buildPages, type Labels, type Look, type Photo, type PaperId, type SizeId, type StyleId } from '../../../lib/whatsapp/layout';
import { loadPhotos, makePdf, MAX_PHOTOS, PART_PAGES } from '../../../lib/whatsapp/make';
import { looksLikeZip, openZip, type ZipArchive } from '../../../lib/whatsapp/zip';
import { MakerSection } from '../../common/MakerSection';
import { joinSummary } from '../../../lib/ui/summary';
import { MediaLayout, MediaPanel, MediaStartCard, mediaSecond } from '../media/MediaLayout';
import { inputClass } from '../../common/styles';

const STORAGE_KEY = 'mdu_whatsapp_pdf_v2';
const MAX_PAGES = 6000;

type StarterId = 'original' | 'ink' | 'legal';
const STARTER_IDS: StarterId[] = ['original', 'ink', 'legal'];
/** What the person can change. Everything else (times, page numbers, notes, message numbers) comes with the chosen look. */
interface Saved { starter: StarterId; size: SizeId; paper: PaperId; photos: boolean; hideNumbers: boolean; summary: boolean }
const DEFAULTS: Saved = { starter: 'original', size: 'medium', paper: 'a4', photos: true, hideNumbers: false, summary: false };
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const buttonClass = 'min-h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40';

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null;
    if (raw && STARTER_IDS.includes(raw.starter as StarterId)) return { ...DEFAULTS, ...raw };
  } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

interface Source { name: string; text: string; zip: ZipArchive | null; size: number; hash: string | null }

const STARTERS = STARTER_IDS.map((id) => ({ id, label: examples[id].label, hint: examples[id].hint }));
const IMAGE = /\.(jpe?g|png|webp|gif)$/i;

/** Reads a chat from a text file or from a zip that holds one. */
async function readSource(file: File): Promise<Source> {
  if (await looksLikeZip(file)) {
    const zip = await openZip(file);
    const texts = zip.names.filter((name) => /\.txt$/i.test(name));
    const best = texts.find((name) => /chat/i.test(name)) ?? texts[0];
    const blob = best ? await zip.read(best) : null;
    if (!blob) throw new Error('zip');
    return { name: file.name, text: await blob.text(), zip, size: file.size, hash: await fingerprint(file) };
  }
  return { name: file.name, text: await file.text(), zip: null, size: file.size, hash: await fingerprint(file) };
}

const labels: Labels = ui.labels;

/** Turn a WhatsApp exported chat into a PDF, as chat bubbles or a plain transcript, with filters, photos from a zip and a summary page. Everything happens on your device. */
export const WhatsAppChatPdf: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const [source, setSource] = useState<Source | null>(null);
  const [orderChoice, setOrderChoice] = useState<DateOrder | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [hidden, setHidden] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [meChoice, setMeChoice] = useState<string | undefined>(undefined);
  const [titleText, setTitleText] = useState('');
  const [photos, setPhotos] = useState<Map<string, Photo>>(new Map());
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [page, setPage] = useState(0);
  const [jump, setJump] = useState<{ page: number } | null>(null);
  const [message, setMessage] = useState('');
  const [part, setPart] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const cancelled = useRef(false);
  const output = useResultFile();
  const deferredSearch = useDeferredValue(search);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ } }, [saved]);
  useEffect(() => () => { cancelled.current = true; }, []);

  const starter = examples[saved.starter];
  const chat = useMemo(() => (source ? parseChat(source.text, orderChoice ?? undefined) : null), [source, orderChoice]);
  const filter = useMemo(() => ({ from, to, hidden, search: deferredSearch, system: starter.system, media: starter.media, deleted: starter.deleted }), [from, to, hidden, deferredSearch, starter]);
  const filtered = useMemo(() => (chat ? filterChat(chat, filter) : []), [chat, filter]);
  const wantPhotos = !!source?.zip && saved.photos;

  useEffect(() => {
    if (!wantPhotos || !source?.zip) return undefined;
    let live = true;
    setLoadingPhotos(true);
    void loadPhotos(source.zip, filtered, photos).then((found) => { if (live) { setPhotos(found); setLoadingPhotos(false); } });
    return () => { live = false; };
    // photos is read only to skip pictures that are already loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantPhotos, source, filtered]);

  const senders = chat?.senders ?? [];
  const nameMatch = source ? /WhatsApp Chat (?:with|-) (.+?)(?:\.(?:txt|zip))?$/i.exec(source.name) : null;
  // In a chat of two, the file is named after the other person, so the remaining one is the person who exported it.
  const other = nameMatch?.[1]?.trim();
  const guess = senders.length === 2 && other && senders.includes(other) ? senders.find((name) => name !== other)! : senders[0] ?? null;
  const me = meChoice === undefined ? guess : meChoice || null;
  const autoTitle = nameMatch ? ui.titleWith.replace('{name}', nameMatch[1]!.trim()) : ui.defaultTitle;
  const title = titleText.trim() || autoTitle;
  const look: Look = useMemo(() => ({ style: starter.style as StyleId, size: saved.size, paper: saved.paper, times: starter.times, pageNumbers: true, hideNumbers: saved.hideNumbers, summary: saved.summary, numbers: starter.numbers, seconds: starter.seconds, cover: starter.cover, attachments: starter.attachments }), [starter, saved.size, saved.paper, saved.hideNumbers, saved.summary]);
  const record: RecordInput | null = useMemo(() => (chat && source && filtered.length > 0 ? { chat, messages: filtered, filter, hideNumbers: saved.hideNumbers, numbers: starter.numbers, file: source } : null), [chat, source, filtered, filter, saved.hideNumbers, starter]);
  const shownPhotos = useMemo(() => (wantPhotos ? photos : new Map<string, Photo>()), [wantPhotos, photos]);
  const built = useMemo(() => (record ? buildPages({ messages: filtered, summary: summarise(filtered), title, senders, me, look, labels, photos: shownPhotos, cover: look.cover ? buildCover(record) : null, files: look.attachments ? buildFileList(filtered, source?.zip ?? null, shownPhotos, saved.hideNumbers) : null, stopAt: MAX_PAGES }) : null), [record, filtered, title, senders, me, look, shownPhotos, source, saved.hideNumbers]);
  const pages = built?.pages.length ?? 0;
  const parts = Math.ceil(pages / PART_PAGES), partShown = Math.min(part, Math.max(0, parts - 1));
  const partFrom = partShown * PART_PAGES, partTo = Math.min(pages, partFrom + PART_PAGES);
  const photoCount = useMemo(() => (wantPhotos ? new Set(filtered.filter((item) => item.file && IMAGE.test(item.file)).map((item) => item.file)).size : 0), [wantPhotos, filtered]);
  const stale = () => { output.clear(); setMessage(''); };
  const change = (patch: Partial<Saved>) => { stale(); setSaved((current) => ({ ...current, ...patch })); };
  const resetChat = () => { setPhotos(new Map()); setPart(0); setHidden([]); setFrom(''); setTo(''); setSearch(''); setMeChoice(undefined); setTitleText(''); setOrderChoice(null); stale(); };

  const takeSource = (next: Source) => {
    const parsed = parseChat(next.text);
    resetChat();
    if (parsed.messages.length === 0) { setSource(null); setMessage(ui.noMessages); return; }
    setSource(next);
  };
  const addFile = async (file: File) => { setMessage(''); try { takeSource(await readSource(file)); } catch (error) { setMessage((error as Error).message === 'zip' ? ui.zipNoChat : ui.readFailed); } };
  const addSample = async () => { setMessage(''); const text = examples.sample.join('\n'), blob = new Blob([text]); takeSource({ name: ui.sampleName, text, zip: null, size: blob.size, hash: await fingerprint(blob) }); };
  const applyStarter = (id: StarterId) => { setJump({ page: 0 }); change({ starter: id, size: examples[id].size as SizeId }); };

  const tooLong = !!built?.tooLong;
  const key = JSON.stringify([filtered.length, filtered[0]?.day, look, title, me, shownPhotos.size, filter, partShown]);

  const makeFile = async () => {
    if (!built || tooLong) return;
    cancelled.current = false; setBusy(true); setDone(0); setMessage(''); output.clear();
    try {
      const blob = await makePdf(built, partFrom, partTo, 'standard', title, setDone, () => cancelled.current);
      if (blob) output.set(blob, generateFileName(parts > 1 ? `whatsapp-chat-part-${partShown + 1}` : 'whatsapp-chat', 'pdf'), { key, detail: `${partTo - partFrom} pages, ${formatBytes(blob.size)}` });
    } catch { setMessage(ui.failed); } finally { setBusy(false); }
  };

  const saveExcel = async () => {
    if (!record) return;
    setMessage('');
    try { saveBlob(await toXlsx(buildSheets(record)), generateFileName('whatsapp-chat', 'xlsx')); } catch { setMessage(ui.excelFailed); }
  };

  /** Change in the file bar: back to choosing a file. The look and paper stay as they are, as in the PDF tools. */
  const changeFile = () => { cancelled.current = true; setSource(null); resetChat(); setMessage(''); };
  const startAgain = () => { changeFile(); setSaved(DEFAULTS); };
  const outdated = output.isOutdated(key);
  const pageLine = ui.pageOf.replace('{n}', String(Math.min(page, Math.max(0, pages - 1)) + 1)).replace('{total}', tooLong ? `${MAX_PAGES}+` : String(pages));

  const peopleLine = senders.length === 1 ? ui.peopleOne : ui.peopleCount.replace('{n}', String(senders.length));
  if (!chat || !source) return (
    <MediaStartCard>
      <p className="text-xs text-slate-500">{ui.addHint}</p>
      <div className="flex flex-wrap gap-2">
        <label className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800 ${busy ? 'pointer-events-none opacity-40' : ''}`}><FileText className="h-4 w-4" aria-hidden="true" />{ui.addFile}
          <input type="file" accept=".txt,.zip,text/plain,application/zip" className="sr-only" onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; if (file) void addFile(file); }} /></label>
        <button type="button" onClick={() => void addSample()} disabled={busy} className={buttonClass}>{ui.useSample}</button>
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
        <p className="font-semibold text-slate-800">{ui.helpTitle}</p>
        <div className="mt-3"><ArrowSteps rows={ui.exportSteps} /></div>
        <p className="mt-3 text-slate-600">{ui.exportAfter}</p>
      </div>
      {message && !busy && <Note>{message}</Note>}
      <SamplePages />
    </MediaStartCard>
  );
  return (
    <MediaLayout
      options={<>
        <PdfFileBar name={source.name} size={source.size} onChange={changeFile} />
        {message && !busy && <Note>{message}</Note>}
        {chat.unread > 0 && <Note>{ui.unread.replace('{n}', String(chat.unread))}</Note>}
        {chat.ambiguous && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="mb-1.5 text-xs font-semibold text-slate-800">{ui.dateOrder}</p>
            <ChoiceButtons label={ui.dateOrder} value={orderChoice ?? chat.order} onChange={(value) => { stale(); setOrderChoice(value as DateOrder); }} options={names(ui.dateOrders)} />
            <p className="mt-1.5 text-xs text-slate-600">{ui.dateOrderHint}</p>
          </div>
        )}
        <MakerSection step={1} title={ui.start} summary={starter.label} openAlways openOnDesktop rememberAs="wa-1">
          <StarterChoices starters={STARTERS} active={saved.starter} onPick={(id) => applyStarter(id as StarterId)} />
        </MakerSection>
        <MakerSection step={2} title={ui.include} summary={joinSummary(from || to ? ui.summaryRange.replace('{from}', from || '…').replace('{to}', to || '…') : ui.summaryWhole, search.trim(), hidden.length > 0 && ui.summaryHidden.replace('{n}', String(hidden.length)))} openOnDesktop rememberAs="wa-2">
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-slate-700">{ui.from}
                <input type="date" value={from} onChange={(event) => { stale(); setFrom(event.target.value); }} className={inputClass} /></label>
              <label className="block text-xs font-semibold text-slate-700">{ui.to}
                <input type="date" value={to} onChange={(event) => { stale(); setTo(event.target.value); }} className={inputClass} /></label>
              <label className="block text-xs font-semibold text-slate-700">{ui.search}
                <input type="text" value={search} maxLength={60} placeholder={ui.searchPlaceholder} onChange={(event) => { stale(); setSearch(event.target.value); }} className={inputClass} /></label>
            </div>
            <p className="text-xs text-slate-500">{ui.includeHint.replace('{count}', chat.messages.length.toLocaleString('en-IN')).replace('{people}', peopleLine)}</p>
            {senders.length > 2 && (
              <div><p className="mb-1.5 text-xs font-semibold text-slate-700">{ui.people}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-2">{senders.slice(0, 20).map((name) => (
                  <Toggle key={name} label={name} checked={!hidden.includes(name)} onChange={(on) => { stale(); setHidden((current) => (on ? current.filter((item) => item !== name) : [...current, name])); }} />))}</div></div>
            )}
            {look.style === 'bubbles' && senders.length > 1 && (
              <div><p className="mb-1.5 text-xs font-semibold text-slate-700">{ui.me}</p>
                <ChoiceButtons label={ui.me} value={me ?? ''} onChange={(value) => { stale(); setMeChoice(value); }} options={[...senders.slice(0, 8).map((name) => ({ value: name, label: name })), { value: '', label: ui.meNone }]} /></div>
            )}
          </div>
        </MakerSection>
        <MakerSection step={3} title="More options (optional)" summary={joinSummary(ui.sizes[saved.size], ui.papers[saved.paper], saved.hideNumbers && ui.hideNumbers, saved.summary && ui.summary)} rememberAs="wa-3">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">{ui.titleLabel}
              <input type="text" value={titleText} maxLength={80} placeholder={autoTitle || ui.titlePlaceholder} onChange={(event) => { stale(); setTitleText(event.target.value); }} className={inputClass} /></label>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <div><p className="mb-1.5 text-xs font-semibold text-slate-700">{ui.textSize}</p>
                <ChoiceButtons label={ui.textSize} value={saved.size} onChange={(value) => change({ size: value as SizeId })} options={names(ui.sizes)} /></div>
              <div><p className="mb-1.5 text-xs font-semibold text-slate-700">{ui.paper}</p>
                <ChoiceButtons label={ui.paper} value={saved.paper} onChange={(value) => change({ paper: value as PaperId })} options={names(ui.papers)} /></div>
            </div>
            {source.zip && <Toggle label={ui.photos} hint={ui.photosHint.replace('{max}', String(MAX_PHOTOS))} checked={saved.photos} onChange={(value) => change({ photos: value })} />}
            <Toggle label={ui.hideNumbers} hint={ui.hideNumbersHint} checked={saved.hideNumbers} onChange={(value) => change({ hideNumbers: value })} />
            <Toggle label={ui.summary} hint={ui.summaryHint} checked={saved.summary} onChange={(value) => change({ summary: value })} />
          </div>
        </MakerSection>
        <ToolNotes folded items={[ui.notSaved, ui.selectable]} />
      </>}
      panel={(
        <MediaPanel status={built ? <span className="font-semibold tabular-nums">{pageLine}</span> : undefined} largeTitle={title}
          large={built ? <ScrollPages built={built} label={ui.preview} className="h-[calc(100dvh-5rem)]" jump={{ page }} /> : undefined}>
          {!built && <Note>{ui.noMatch}</Note>}
          {built && <ScrollPages built={built} label={ui.preview} className={parts > 1 ? 'h-[50vh]' : 'h-[58vh]'} jump={jump} onPage={setPage} />}
          {loadingPhotos && <p className="text-xs text-slate-600">{ui.loadingPhotos}</p>}
          {photoCount > MAX_PHOTOS && !loadingPhotos && <p className="text-xs text-slate-600">{ui.photosMore.replace('{n}', String(photoCount - shownPhotos.size))}</p>}
          {tooLong && <Note>{ui.tooLong.replace('{max}', String(MAX_PAGES))}</Note>}
          {parts > 1 && !tooLong && (
            <select aria-label={ui.part} title={ui.part} value={partShown} disabled={busy} onChange={(event) => { stale(); const next = Number(event.target.value); setPart(next); setJump({ page: next * PART_PAGES }); }} className={inputClass}>
              {Array.from({ length: parts }, (_, n) => <option key={n} value={n}>{ui.partName.replace('{n}', String(n + 1)).replace('{from}', String(n * PART_PAGES + 1)).replace('{to}', String(Math.min(pages, (n + 1) * PART_PAGES)))}</option>)}
            </select>
          )}
          {busy && <><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round((done / Math.max(1, partTo - partFrom)) * 100)}%` }} /></div><p className="text-xs text-slate-700">{ui.making.replace('{done}', String(done)).replace('{total}', String(partTo - partFrom))} {ui.keepOpen}</p></>}
          {busy && <button type="button" onClick={() => { cancelled.current = true; }} className={`${mediaSecond} w-full`}>{ui.cancel}</button>}
          {!busy && (!output.result || outdated) && <MainActionButton onClick={() => void makeFile()} disabled={!built || tooLong}>{ui.make}</MainActionButton>}
          {output.result && <SaveResult href={output.result.url} name={output.result.name} label={ui.ready} saveLabel={ui.savePdf} detail={output.result.detail} outdated={outdated} />}
          {!busy && (
            <div className="flex gap-2">
              <button type="button" onClick={() => void saveExcel()} disabled={!record} className={`${mediaSecond} flex-1`}>{ui.excel}</button>
              {output.result && !outdated && <button type="button" onClick={startAgain} className={`${mediaSecond} flex-1`}>{ui.another}</button>}
            </div>
          )}
        </MediaPanel>
      )}
    />
  );
};

export default WhatsAppChatPdf;
