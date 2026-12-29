import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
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
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { SamplePages } from './SamplePages';
import { ScrollPages } from './ScrollPages';
import { sampleZip } from '../../../lib/whatsapp/sample';
import { filterChat, groupChat, groupName, maskNumbers, nameHider, parseChat, splitWords, summarise, type ChatMessage, type DateOrder, type OnlyId } from '../../../lib/whatsapp/parse';
import { buildPages, type Built, type Labels, type Look, type OwnPage, type Photo, type PaperId, type SizeId, type StyleId } from '../../../lib/whatsapp/layout';
import { loadPhotos, makePdf, MAX_PHOTOS, PART_PAGES, type SharpnessId } from '../../../lib/whatsapp/make';
import { looksLikeZip, openZip, type ZipArchive } from '../../../lib/whatsapp/zip';
import { forgetRemembered, PrivateFields } from '../../../lib/shareState';
import { MakerSection } from '../../common/MakerSection';
import { joinSummary, labelOf } from '../../../lib/ui/summary';
import { MediaLayout, MediaPanel, MediaStartCard, mediaSecond } from '../media/MediaLayout';
import { inputClass } from '../../common/styles';

const STORAGE_KEY = 'mdu_whatsapp_pdf_v4';
const MAX_PAGES = 6000;

type StarterId = 'original' | 'ink' | 'legal';
type FilesId = 'inline' | 'end' | 'names' | 'none';
type SplitId = 'one' | 'month' | 'year';
const STARTER_IDS: StarterId[] = ['original', 'ink', 'legal'];

/** Everything a look fills in. The look decides the style and stays chosen; the person can change the rest on top of it. */
interface Fields { style: StyleId; size: SizeId; files: FilesId; times: boolean; seconds: boolean; numbers: boolean; pageNumbers: boolean; deleted: boolean; calls: boolean; system: boolean; cover: boolean; summary: boolean; attachments: boolean }
interface Saved extends Fields { starter: StarterId; paper: PaperId; hideNumbers: boolean; hideNames: boolean; split: SplitId; sharpness: SharpnessId }
const fieldsOf = (id: StarterId): Fields => {
  const { style, size, files, times, seconds, numbers, pageNumbers, deleted, calls, system, cover, summary, attachments } = examples[id];
  return { style: style as StyleId, size: size as SizeId, files: files as FilesId, times, seconds, numbers, pageNumbers, deleted, calls, system, cover, summary, attachments };
};
const DEFAULTS: Saved = { ...fieldsOf('original'), starter: 'original', paper: 'a4', hideNumbers: false, hideNames: false, split: 'one', sharpness: 'standard' };
const FIELD_NAMES = Object.keys(fieldsOf('original')) as (keyof Fields)[];
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const subTitle = 'mb-1.5 text-xs font-semibold text-slate-700';

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null;
    if (raw && STARTER_IDS.includes(raw.starter!)) return { ...DEFAULTS, ...raw, style: fieldsOf(raw.starter!).style };
  } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

interface Own { on: boolean; heading: string; text: string; photo: Photo | null; atEnd: boolean }
const NO_PAGE: Own = { on: false, heading: '', text: '', photo: null, atEnd: false };

/** A picture for the person's own page, small enough to keep memory low. */
async function readPicture(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file), scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  return { source: canvas, width: canvas.width, height: canvas.height };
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
const WhatsAppChat: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const [source, setSource] = useState<Source | null>(null);
  const [orderChoice, setOrderChoice] = useState<DateOrder | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [hidden, setHidden] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [meChoice, setMeChoice] = useState<string | undefined>(undefined);
  const [wordMode, setWordMode] = useState<'only' | 'mark'>('only');
  const [only, setOnly] = useState<OnlyId>('all');
  /** Null while the title is the one found in the chat. */
  const [titleText, setTitleText] = useState<string | null>(null);
  const [own, setOwn] = useState<Own>(NO_PAGE);
  const [ownNote, setOwnNote] = useState('');
  const [photos, setPhotos] = useState<Map<string, Photo>>(new Map());
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [page, setPage] = useState(0);
  const [jump, setJump] = useState<{ page: number } | null>(null);
  const [message, setMessage] = useState('');
  const [part, setPart] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState({ file: 0, page: 0, total: 1 });
  const cancelled = useRef(false);
  const picture = useRef<HTMLInputElement>(null);
  const output = useResultFile();
  const deferredSearch = useDeferredValue(search), deferredTitle = useDeferredValue(titleText), deferredOwn = useDeferredValue(own);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ } }, [saved]);
  useEffect(() => () => { cancelled.current = true; }, []);
  // Everything the PDF and Excel need is fetched once the page is open, so the tool keeps working with the internet off.
  useEffect(() => { const timer = setTimeout(() => { void Promise.all([import('pdf-lib'), import('jszip'), import('../../../lib/whatsapp/textLayer')]).catch(() => undefined); }, 1500); return () => clearTimeout(timer); }, []);
  // Older versions kept their choices, and in one case a name from the chat, under these names.
  useEffect(() => { forgetRemembered('/whatsapp-chat-to-pdf'); try { ['mdu_whatsapp_pdf_v1', 'mdu_whatsapp_pdf_v2', 'mdu_whatsapp_pdf_v3'].forEach((name) => localStorage.removeItem(name)); } catch { /* storage blocked */ } }, []);

  const chat = useMemo(() => (source ? parseChat(source.text, orderChoice ?? undefined) : null), [source, orderChoice]);
  const marks = useMemo(() => (wordMode === 'mark' ? splitWords(deferredSearch) : []), [wordMode, deferredSearch]);
  const filter = useMemo(() => ({ from, to, hidden, search: wordMode === 'only' ? deferredSearch : '', only, system: saved.system, calls: saved.calls, media: saved.files !== 'none', deleted: saved.deleted }), [from, to, hidden, deferredSearch, wordMode, only, saved.system, saved.calls, saved.files, saved.deleted]);
  const filtered = useMemo(() => (chat ? filterChat(chat, filter) : []), [chat, filter]);
  const found = useMemo(() => (marks.length > 0 ? filterChat({ ...chat!, messages: filtered }, { ...filter, search: deferredSearch }).length : 0), [marks, chat, filtered, filter, deferredSearch]);
  /** One entry for each PDF: the whole chat, or each month or year. */
  const groups = useMemo(() => (saved.split === 'one' || filtered.length === 0 ? [{ id: '', messages: filtered }] : groupChat(filtered, saved.split)), [saved.split, filtered]);
  const many = groups.length > 1, groupShown = many ? Math.min(part, groups.length - 1) : 0;
  const current = groups[groupShown]!.messages;
  const wantPhotos = !!source?.zip && (saved.files === 'inline' || saved.files === 'end');

  useEffect(() => {
    if (!wantPhotos || !source?.zip) return undefined;
    let live = true;
    setLoadingPhotos(true);
    void loadPhotos(source.zip, current, photos).then((loaded) => { if (live) { setPhotos(loaded); setLoadingPhotos(false); } });
    return () => { live = false; setLoadingPhotos(false); };
    // photos is read only to skip pictures that are already loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantPhotos, source, current]);

  const senders = useMemo(() => chat?.senders ?? [], [chat]);
  const nameMatch = source ? /WhatsApp Chat (?:with|-) (.+?)(?: ?\(\d+\))?(?:\.(?:txt|zip))?$/i.exec(source.name) : null;
  // In a chat of two, the file is named after the other person, so the remaining one is the person who exported it.
  const other = nameMatch?.[1]?.trim();
  const guess = senders.length === 2 && other && senders.includes(other) ? senders.find((name) => name !== other)! : senders[0] ?? null;
  const me = meChoice === undefined ? guess : meChoice || null;
  const hideNames = useMemo(() => (saved.hideNames ? nameHider(senders, ui.person) : null), [saved.hideNames, senders]);
  // The name comes from the file, then from the group's own notes, then from the two people in the chat.
  const chatName = useMemo(() => other ?? (chat && groupName(chat)) ?? (senders.length === 2 ? senders.join(', ') : null), [other, chat, senders]);
  const autoTitle = chatName && !hideNames ? ui.titleWith.replace('{name}', saved.hideNumbers ? maskNumbers(chatName) : chatName) : ui.defaultTitle;
  const title = deferredTitle?.trim() || autoTitle;
  const ownPage: OwnPage | null = useMemo(() => (deferredOwn.on && (deferredOwn.heading.trim() || deferredOwn.text.trim() || deferredOwn.photo) ? { ...deferredOwn, footnote: saved.cover ? ui.ownFoot : undefined } : null), [deferredOwn, saved.cover]);
  const look: Look = useMemo(() => ({ style: saved.style, size: saved.size, paper: saved.paper, times: saved.times, seconds: saved.seconds, numbers: saved.numbers, pageNumbers: saved.pageNumbers, hideNumbers: saved.hideNumbers, summary: saved.summary, cover: saved.cover, attachments: saved.attachments, photosAtEnd: saved.files === 'end' }), [saved]);
  const groupLabel = (id: string) => (id.length === 7 ? new Date(Number(id.slice(0, 4)), Number(id.slice(5)) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : id);

  /** The messages with names replaced, when that is on. */
  const plainNames = (messages: ChatMessage[]): ChatMessage[] => (hideNames ? messages.map((item) => ({ ...item, sender: item.sender && hideNames(item.sender), text: hideNames(item.text) })) : messages);
  const recordOf = (messages: ChatMessage[], id: string): RecordInput => ({ chat: chat!, messages: plainNames(messages), filter, hideNumbers: saved.hideNumbers, numbers: saved.numbers, file: source!, hideNames, part: many && id ? groupLabel(id) : undefined, marked: marks.join(', '), ownPage: !!ownPage });
  const pagesOf = (messages: ChatMessage[], id: string, pictures: Map<string, Photo>): Built => {
    const record = recordOf(messages, id);
    return buildPages({
      messages: record.messages, summary: summarise(record.messages), title: many && id ? `${title}, ${groupLabel(id)}` : title, senders: hideNames ? senders.map(hideNames) : senders, me: me && hideNames ? hideNames(me) : me, look, labels, photos: pictures, marks, own: ownPage, stopAt: MAX_PAGES,
      cover: look.cover ? buildCover(record) : null, files: look.attachments ? buildFileList(record.messages, source!.zip, pictures, saved.hideNumbers) : null,
    });
  };
  const shownPhotos = useMemo(() => (wantPhotos ? photos : new Map<string, Photo>()), [wantPhotos, photos]);
  // Everything pagesOf reads is in the list below, so the pages are laid out again only when one of them changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const built = useMemo(() => (chat && source && current.length > 0 ? pagesOf(current, groups[groupShown]!.id, shownPhotos) : null), [chat, source, current, groups, groupShown, title, senders, me, look, marks, hideNames, shownPhotos, ownPage]);
  const pages = built?.pages.length ?? 0;
  const parts = many ? 1 : Math.ceil(pages / PART_PAGES), partShown = many ? 0 : Math.min(part, Math.max(0, parts - 1));
  const partFrom = partShown * PART_PAGES, partTo = Math.min(pages, partFrom + PART_PAGES);
  const photoCount = useMemo(() => (wantPhotos ? new Set(current.filter((item) => item.file && IMAGE.test(item.file)).map((item) => item.file)).size : 0), [wantPhotos, current]);
  const stale = () => { output.clear(); setMessage(''); };
  const change = (patch: Partial<Saved>) => { stale(); setSaved((current) => ({ ...current, ...patch })); };
  const resetChat = () => { setPhotos(new Map()); setPart(0); setHidden([]); setFrom(''); setTo(''); setSearch(''); setOnly('all'); setWordMode('only'); setMeChoice(undefined); setTitleText(null); setOwn(NO_PAGE); setOwnNote(''); setOrderChoice(null); stale(); };

  const takeSource = (next: Source) => {
    const parsed = parseChat(next.text);
    resetChat();
    if (parsed.messages.length === 0) { setSource(null); setMessage(ui.noMessages); return; }
    setSource(next);
  };
  const addFile = async (file: File) => { setMessage(''); try { takeSource(await readSource(file)); } catch (error) { setMessage((error as Error).message === 'zip' ? ui.zipNoChat : ui.readFailed); } };
  const addSample = async () => { setMessage(''); const text = examples.sample.join('\n'), blob = new Blob([text]); takeSource({ name: ui.sampleName, text, zip: sampleZip(), size: blob.size, hash: await fingerprint(blob) }); };
  const applyStarter = (id: StarterId) => { setJump({ page: 0 }); change({ starter: id, ...fieldsOf(id) }); };
  const base = fieldsOf(saved.starter), changed = FIELD_NAMES.filter((name) => base[name] !== saved[name]).length;
  const starters = STARTERS.map((item) => (changed === 0 ? item : { ...item, hint: `${item.hint} ${changed === 1 ? ui.changedOne : ui.changedMany.replace('{n}', String(changed))}` }));
  const changeOwn = (patch: Partial<Own>) => { stale(); setOwn((current) => ({ ...current, ...patch })); };
  const addPicture = async (file: File) => { setOwnNote(''); try { changeOwn({ photo: await readPicture(file) }); } catch { setOwnNote(ui.ownPictureFailed); } };
  const toggle = (name: keyof Saved & keyof typeof ui) => <Toggle key={name} label={ui[name] as string} checked={saved[name] as boolean} onChange={(on) => change({ [name]: on })} />;

  const tooLong = !!built?.tooLong;
  const key = JSON.stringify([filtered.length, filtered[0]?.day, look, title, me, shownPhotos.size, filter, marks, saved, partShown, ownPage && [ownPage.heading, ownPage.text, ownPage.atEnd, ownPage.photo?.width, ownPage.photo?.height]]);

  const makeFile = async () => {
    if (!built || tooLong) return;
    cancelled.current = false; setBusy(true); setDone({ file: 0, page: 0, total: partTo - partFrom }); setMessage(''); output.clear();
    try {
      if (!many) {
        const blob = await makePdf(built, partFrom, partTo, saved.sharpness, title, (page) => setDone({ file: 0, page, total: partTo - partFrom }), () => cancelled.current);
        if (blob) output.set(blob, generateFileName(parts > 1 ? `whatsapp-chat-part-${partShown + 1}` : 'whatsapp-chat', 'pdf'), { key, detail: `${partTo - partFrom} pages, ${formatBytes(blob.size)}` });
        return;
      }
      const { default: JSZip } = await import('jszip'), zip = new JSZip();
      let sheets = 0;
      for (const [file, group] of groups.entries()) {
        // Each PDF loads its own photos, so the photo limit counts for one PDF and memory stays low.
        const pictures = wantPhotos ? await loadPhotos(source!.zip!, group.messages, new Map()) : new Map<string, Photo>();
        const book = pagesOf(group.messages, group.id, pictures), total = book.pages.length;
        for (let first = 0; first < total; first += PART_PAGES) {
          const blob = await makePdf(book, first, Math.min(total, first + PART_PAGES), saved.sharpness, book.title, (page) => setDone({ file, page: first + page, total }), () => cancelled.current);
          if (!blob) return;
          zip.file(`whatsapp-chat-${group.id}${total > PART_PAGES ? `-part-${first / PART_PAGES + 1}` : ''}.pdf`, await blob.arrayBuffer());
        }
        sheets += total;
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      output.set(blob, generateFileName('whatsapp-chat', 'zip'), { key, detail: `${groups.length} PDFs, ${sheets} pages, ${formatBytes(blob.size)}` });
    } catch { setMessage(ui.failed); } finally { setBusy(false); }
  };

  const saveExcel = async () => {
    if (!chat || filtered.length === 0) return;
    setMessage('');
    try { saveBlob(await toXlsx(buildSheets(recordOf(filtered, ''))), generateFileName('whatsapp-chat', 'xlsx')); } catch { setMessage(ui.excelFailed); }
  };

  /** Change in the file bar: back to choosing a file. The look and paper stay as they are, as in the PDF tools. */
  const changeFile = () => { cancelled.current = true; setSource(null); resetChat(); setMessage(''); };
  const startAgain = () => { changeFile(); setSaved(DEFAULTS); };
  const outdated = output.isOutdated(key);
  const pageLine = ui.pageOf.replace('{n}', String(Math.min(page, Math.max(0, pages - 1)) + 1)).replace('{total}', tooLong ? `${MAX_PAGES}+` : String(pages));

  const peopleLine = senders.length === 1 ? ui.peopleOne : ui.peopleCount.replace('{n}', String(senders.length));
  if (!chat || !source) return (
    <MediaStartCard>
      <FileDropZone accept=".txt,.zip,text/plain,application/zip" formatsLabel={ui.formats} showSample={false} disabled={busy} onFiles={(files) => { if (files[0]) void addFile(files[0]); }} onSample={() => void addSample()} sampleLabel={ui.useSample} />
      {message && !busy && <Note>{message}</Note>}
      <UploadNote>{ui.uploadNote}</UploadNote>
      <ul className="grid gap-x-6 gap-y-2 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
        {ui.points.map(([title, text]) => <li key={title} className="flex items-start gap-2 text-xs text-stone-600"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" /><span><strong className="block text-stone-900">{title}</strong>{text}</span></li>)}
      </ul>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <h2 className="text-sm font-bold text-stone-900">{ui.helpTitle}</h2>
          <div className="mt-3"><ArrowSteps rows={ui.exportSteps} /></div>
          <ul className="mt-3 list-disc space-y-1 border-t border-stone-100 pl-4 pt-3 text-xs text-stone-600">{ui.helpNotes.map((note) => <li key={note}>{note}</li>)}</ul>
        </section>
        <section className="rounded-xl border border-stone-200 bg-white p-4"><SamplePages /></section>
      </div>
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
        <MakerSection step={1} title={ui.start} summary={joinSummary(starterSummary(STARTERS, saved.starter), changed > 0 && ui.summaryChanged.replace('{n}', String(changed)))} openAlways openOnDesktop rememberAs="wa-1">
          <StarterChoices starters={starters} active={saved.starter} onPick={(id) => applyStarter(id as StarterId)} />
        </MakerSection>
        <MakerSection step={2} title={ui.which} summary={joinSummary(from || to ? ui.summaryRange.replace('{from}', from || '…').replace('{to}', to || '…') : ui.summaryWhole, only !== 'all' && labelOf(ui.onlys, only), search.trim(), hidden.length > 0 && ui.summaryHidden.replace('{n}', String(hidden.length)))} openOnDesktop rememberAs="wa-2">
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-slate-700">{ui.from}
                <input type="date" value={from} onChange={(event) => { stale(); setFrom(event.target.value); }} className={inputClass} /></label>
              <label className="block text-xs font-semibold text-slate-700">{ui.to}
                <input type="date" value={to} onChange={(event) => { stale(); setTo(event.target.value); }} className={inputClass} /></label>
              <label className="block text-xs font-semibold text-slate-700">{ui.words}
                <input type="text" value={search} maxLength={200} placeholder={ui.wordsPlaceholder} title={ui.wordsHint} onChange={(event) => { stale(); setSearch(event.target.value); }} className={inputClass} /></label>
            </div>
            <p className="text-xs text-slate-500">{ui.whichHint.replace('{count}', chat.messages.length.toLocaleString('en-IN')).replace('{people}', peopleLine)} {ui.wordsHint}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {search.trim() !== '' && (
                <div><p className={subTitle}>{ui.wordMode}</p>
                  <ChoiceButtons label={ui.wordMode} value={wordMode} onChange={(value) => { stale(); setWordMode(value as 'only' | 'mark'); }} options={names(ui.wordModes)} />
                  {marks.length > 0 && <p className="mt-1.5 text-xs text-slate-500">{ui.found.replace('{n}', String(found))}</p>}</div>
              )}
              <div><p className={subTitle}>{ui.only}</p>
                <ChoiceButtons label={ui.only} value={only} onChange={(value) => { stale(); setOnly(value as OnlyId); }} options={names(ui.onlys)} /></div>
              {saved.style === 'bubbles' && senders.length > 1 && (
                <div><p className={subTitle}>{ui.me}</p>
                  <ChoiceButtons label={ui.me} value={me ?? ''} onChange={(value) => { stale(); setMeChoice(value); }} options={[...senders.slice(0, 8).map((name) => ({ value: name, label: name })), { value: '', label: ui.meNone }]} /></div>
              )}
            </div>
            {senders.length > 2 && (
              <div><p className={subTitle}>{ui.people}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-2">{senders.slice(0, 20).map((name) => (
                  <Toggle key={name} label={name} checked={!hidden.includes(name)} onChange={(on) => { stale(); setHidden((list) => (on ? list.filter((item) => item !== name) : [...list, name])); }} />))}</div></div>
            )}
          </div>
        </MakerSection>
        <MakerSection step={3} title={ui.show} summary={joinSummary(labelOf(ui.fileModes, saved.files), saved.times && ui.times, saved.numbers && ui.numbers, saved.hideNumbers && ui.hideNumbers, saved.hideNames && ui.hideNames)} openOnDesktop rememberAs="wa-3">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">{ui.showHint.replace('{look}', examples[saved.starter].label)}</p>
              <div><p className={subTitle}>{ui.files}</p>
                <ChoiceButtons label={ui.files} value={saved.files} onChange={(value) => change({ files: value as FilesId })} options={names(ui.fileModes)} />
                {!source.zip && <p className="mt-1.5 text-xs text-slate-500">{ui.filesHint.replace('{max}', String(MAX_PHOTOS))}</p>}</div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
              <div><p className={subTitle}>{ui.groupMessage}</p><div className="space-y-2">{toggle('times')}{toggle('seconds')}{toggle('numbers')}</div></div>
              <div><p className={subTitle}>{ui.groupAlso}</p><div className="space-y-2">{toggle('deleted')}{toggle('calls')}{toggle('system')}</div></div>
              <div><p className={subTitle}>{ui.groupPrivate}</p><div className="space-y-2">{toggle('hideNumbers')}{toggle('hideNames')}</div></div>
            </div>
            {(saved.hideNumbers || saved.hideNames) && <p className="text-xs text-slate-500">{ui.hideHint}</p>}
          </div>
        </MakerSection>
        <MakerSection step={4} title={ui.titlePages} summary={joinSummary(title, saved.cover && ui.cover, saved.summary && ui.summary, saved.attachments && ui.attachments, own.on && ui.summaryOwn)} openOnDesktop rememberAs="wa-5">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">{ui.titleLabel}
              <input type="text" value={titleText ?? autoTitle} maxLength={80} placeholder={ui.titlePlaceholder} onChange={(event) => { stale(); setTitleText(event.target.value); }} onBlur={() => { if (titleText !== null && titleText.trim() === '') setTitleText(null); }} className={inputClass} /></label>
            {titleText === null && chatName && !hideNames && <p className="text-xs text-slate-500">{ui.titleHint}</p>}
            <div><p className={subTitle}>{ui.groupPages}</p>
              <div className="flex flex-wrap gap-x-6 gap-y-2">{toggle('cover')}{toggle('summary')}{toggle('attachments')}<Toggle label={ui.own} checked={own.on} onChange={(on) => { setJump({ page: 0 }); changeOwn({ on }); }} /></div></div>
            {own.on && (
              <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                <label className="block text-xs font-semibold text-slate-700">{ui.ownHeading}
                  <input type="text" value={own.heading} maxLength={120} placeholder={ui.ownHeadingPlaceholder} onChange={(event) => changeOwn({ heading: event.target.value })} className={inputClass} /></label>
                <label className="block text-xs font-semibold text-slate-700">{ui.ownText}
                  <textarea value={own.text} rows={5} maxLength={8000} placeholder={ui.ownTextPlaceholder} onChange={(event) => changeOwn({ text: event.target.value })} className={`${inputClass} py-2`} /></label>
                <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                  <div><p className={subTitle}>{ui.ownPlace}</p>
                    <ChoiceButtons label={ui.ownPlace} value={own.atEnd ? 'last' : 'first'} onChange={(value) => changeOwn({ atEnd: value === 'last' })} options={names(ui.ownPlaces)} /></div>
                  <div className="flex flex-wrap gap-2">
                    <input ref={picture} type="file" accept="image/*" className="hidden" aria-label={ui.ownPicture} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void addPicture(file); }} />
                    <button type="button" onClick={() => picture.current?.click()} className={mediaSecond}>{own.photo ? ui.ownPictureChange : ui.ownPicture}</button>
                    {own.photo && <button type="button" onClick={() => changeOwn({ photo: null })} className={mediaSecond}>{ui.ownPictureRemove}</button>}
                  </div>
                </div>
                {ownNote && <Note>{ownNote}</Note>}
              </div>
            )}
          </div>
        </MakerSection>
        <MakerSection step={5} title={ui.pageFile} summary={joinSummary(labelOf(ui.splits, saved.split), labelOf(ui.sizes, saved.size), labelOf(ui.papers, saved.paper), labelOf(ui.qualities, saved.sharpness))} openOnDesktop rememberAs="wa-4">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <div><p className={subTitle}>{ui.split}</p>
                <ChoiceButtons label={ui.split} value={saved.split} onChange={(value) => { setPart(0); setJump({ page: 0 }); change({ split: value as SplitId }); }} options={names(ui.splits)} /></div>
              <div><p className={subTitle}>{ui.textSize}</p>
                <ChoiceButtons label={ui.textSize} value={saved.size} onChange={(value) => change({ size: value as SizeId })} options={names(ui.sizes)} /></div>
              <div><p className={subTitle}>{ui.paper}</p>
                <ChoiceButtons label={ui.paper} value={saved.paper} onChange={(value) => change({ paper: value as PaperId })} options={names(ui.papers)} /></div>
              <div><p className={subTitle}>{ui.quality}</p>
                <ChoiceButtons label={ui.quality} value={saved.sharpness} onChange={(value) => change({ sharpness: value as SharpnessId })} options={names(ui.qualities)} /></div>
            </div>
            {toggle('pageNumbers')}
          </div>
        </MakerSection>
        <ToolNotes folded items={[ui.notSaved, ui.selectable]} />
      </>}
      panel={(
        <MediaPanel status={built ? <span className="font-semibold tabular-nums">{pageLine}</span> : undefined} largeTitle={title}
          large={built ? <ScrollPages built={built} label={ui.preview} className="h-[calc(100dvh-5rem)]" jump={{ page }} /> : undefined}>
          {!built && <Note>{ui.noMatch}</Note>}
          {built && <ScrollPages built={built} label={ui.preview} className={parts > 1 || many ? 'h-[50vh]' : 'h-[58vh]'} jump={jump} onPage={setPage} />}
          {loadingPhotos && <p className="text-xs text-slate-600">{ui.loadingPhotos}</p>}
          {photoCount > MAX_PHOTOS && !loadingPhotos && <p className="text-xs text-slate-600">{ui.photosMore.replace('{n}', String(photoCount - shownPhotos.size))}</p>}
          {tooLong && <Note>{ui.tooLong.replace('{max}', String(MAX_PAGES))}</Note>}
          {many && (
            <select aria-label={ui.group} title={ui.group} value={groupShown} disabled={busy} onChange={(event) => { setPart(Number(event.target.value)); setJump({ page: 0 }); }} className={inputClass}>
              {groups.map((group, n) => <option key={group.id} value={n}>{ui.groupName.replace('{name}', groupLabel(group.id)).replace('{count}', String(group.messages.length))}</option>)}
            </select>
          )}
          {parts > 1 && !tooLong && (
            <select aria-label={ui.part} title={ui.part} value={partShown} disabled={busy} onChange={(event) => { stale(); const next = Number(event.target.value); setPart(next); setJump({ page: next * PART_PAGES }); }} className={inputClass}>
              {Array.from({ length: parts }, (_, n) => <option key={n} value={n}>{ui.partName.replace('{n}', String(n + 1)).replace('{from}', String(n * PART_PAGES + 1)).replace('{to}', String(Math.min(pages, (n + 1) * PART_PAGES)))}</option>)}
            </select>
          )}
          {busy && <><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round(((done.file + done.page / Math.max(1, done.total)) / groups.length) * 100)}%` }} /></div><p className="text-xs text-slate-700">{(many ? ui.makingMany.replace('{file}', String(done.file + 1)).replace('{files}', String(groups.length)) : ui.making).replace('{done}', String(done.page)).replace('{total}', String(done.total))} {ui.keepOpen}</p></>}
          {busy && <button type="button" onClick={() => { cancelled.current = true; }} className={`${mediaSecond} w-full`}>{ui.cancel}</button>}
          {!busy && (!output.result || outdated) && <MainActionButton onClick={() => void makeFile()} disabled={!built || tooLong}>{many ? ui.makeMany.replace('{n}', String(groups.length)) : ui.make}</MainActionButton>}
          {output.result && <SaveResult href={output.result.url} name={output.result.name} label={many ? ui.readyMany.replace('{n}', String(groups.length)) : ui.ready} saveLabel={many ? ui.saveZip : ui.savePdf} detail={output.result.detail} outdated={outdated} />}
          {!busy && (
            <div className="flex gap-2">
              <button type="button" onClick={() => void saveExcel()} disabled={filtered.length === 0} className={`${mediaSecond} flex-1`}>{ui.excel}</button>
              {output.result && !outdated && <button type="button" onClick={startAgain} className={`${mediaSecond} flex-1`}>{ui.another}</button>}
            </div>
          )}
        </MediaPanel>
      )}
    />
  );
};

/** The names in a chat are private, so none of these fields may be remembered or put in a link. */
export const WhatsAppChatPdf: React.FC = () => <PrivateFields><WhatsAppChat /></PrivateFields>;

export default WhatsAppChatPdf;
