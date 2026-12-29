/** The parts a record needs besides the messages: the cover page, the list of photos and files, and the Excel copy. */
import { baseName, type ZipArchive } from './zip';
import { formatDay, formatTime, type Cover, type FileList, type Photo } from './layout';
import { maskNumbers, type Chat, type ChatMessage, type Filter } from './parse';
import type { Sheet } from '../pdftable/grid';
import words from '../../locales/packs/whatsappchat.record.en.json';

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));

/** The largest file whose fingerprint is worked out, because the whole file has to be read into memory. */
export const MAX_HASH_BYTES = 500 * 1024 * 1024;

/** The SHA-256 fingerprint of a file, or null when it is too big or the browser cannot work it out. */
export async function fingerprint(file: Blob): Promise<string | null> {
  if (file.size > MAX_HASH_BYTES || !globalThis.crypto?.subtle) return null;
  try {
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}

export interface RecordInput {
  chat: Chat; messages: ChatMessage[]; filter: Filter; hideNumbers: boolean; numbers: boolean;
  file: { name: string; size: number; hash: string | null };
  /** Replaces names, when they are hidden. */
  hideNames?: ((text: string) => string) | null;
  /** Which month or year this PDF holds, when each has its own. */
  part?: string;
  /** Words marked in yellow. */
  marked?: string;
  /** True when the person added a page of their own. */
  ownPage?: boolean;
}

const span = (messages: ChatMessage[]) => {
  let first = messages[0], last = messages[0];
  for (const message of messages) { if (message.day < first!.day) first = message; if (message.day >= last!.day) last = message; }
  const at = (message?: ChatMessage) => (message ? `${formatDay(message.day, false)}, ${formatTime(message.minutes, message.seconds)}` : '');
  return fill(words.range, { from: at(first), to: at(last) });
};

/** What the choices left out, in plain words. */
function leftOut({ chat, filter, part }: RecordInput, show: (text: string) => string): string {
  const has = (kind: ChatMessage['kind']) => chat.messages.some((message) => message.kind === kind);
  const list = [
    part && fill(words.partOut, { part }),
    filter.only === 'links' && words.linksOnly,
    filter.only === 'media' && words.mediaOnly,
    filter.from && fill(words.before, { date: formatDay(filter.from, false) }),
    filter.to && fill(words.after, { date: formatDay(filter.to, false) }),
    filter.hidden.length > 0 && fill(words.peopleOut, { names: filter.hidden.map(show).join(', ') }),
    filter.search.trim() && fill(words.searchOut, { word: filter.search.trim() }),
    !filter.system && has('system') && words.systemOut,
    !filter.calls && has('call') && words.callsOut,
    !filter.media && has('media') && words.mediaOut,
    !filter.deleted && has('deleted') && words.deletedOut,
  ].filter((item): item is string => !!item);
  return list.length > 0 ? list.join('; ') : words.nothing;
}

export function buildCover(input: RecordInput): Cover {
  const { chat, messages, file, hideNumbers, hideNames } = input;
  const named = (text: string) => (hideNames ? hideNames(text) : text), show = (text: string) => (hideNumbers ? maskNumbers(named(text)) : named(text));
  const people = new Map<string, number>();
  for (const message of messages) if (message.sender) people.set(message.sender, (people.get(message.sender) ?? 0) + 1);
  const rows: [string, string][] = [
    [words.file, hideNames ? words.nameHidden : show(file.name)],
    [words.size, fill(words.bytes, { n: file.size.toLocaleString('en-IN') })],
    [words.hash, file.hash ?? words.noHash],
    [words.inFile, `${fill(words.count, { n: chat.messages.length + chat.unread })}. ${span(chat.messages)}`],
    [words.inPdf, `${fill(words.count, { n: messages.length })}. ${span(messages)}`],
    [words.leftOut, leftOut(input, show)],
    [words.people, [...people].map(([name, count]) => `${show(name)} (${count})`).join(', ')],
    [words.dates, chat.order === 'dmy' ? words.dmy : words.mdy],
    [words.made, new Date().toLocaleString(undefined, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })],
  ];
  if (chat.unread > 0) rows.splice(5, 0, [words.unread, fill(words.unreadText, { n: chat.unread })]);
  if (hideNumbers) rows.push([words.phones, words.phonesHidden]);
  if (hideNames) rows.push([words.names, words.namesHidden]);
  if (input.marked) rows.push([words.marked, input.marked]);
  if (input.ownPage) rows.push([words.ownPage, words.ownPageText]);
  return { heading: words.heading, rows, notes: [words.noteTimes, ...(input.numbers ? [words.noteNumbers] : []), words.noteProof] };
}

const status = (message: ChatMessage, inZip: Set<string>, photos: Map<string, Photo>) => {
  if (!message.file) return words.noName;
  if (photos.has(message.file)) return words.shown;
  return inZip.has(message.file) ? words.inZip : words.missing;
};

/** Every photo and file the chosen messages mention, or null when there are none. */
export function buildFileList(messages: ChatMessage[], zip: ZipArchive | null, photos: Map<string, Photo>, hideNumbers: boolean): FileList | null {
  const inZip = new Set((zip?.names ?? []).map(baseName));
  const rows = messages.filter((message) => message.kind === 'media').map((message) => [
    `#${message.number}`, `${formatDay(message.day, false)}, ${formatTime(message.minutes)}`,
    hideNumbers ? maskNumbers(message.sender ?? '') : message.sender ?? '', message.file ?? words.fileUnknown, status(message, inZip, photos),
  ]);
  return rows.length > 0 ? { heading: words.filesHeading, columns: words.fileColumns, rows } : null;
}

/** The chosen messages and the record details as two Excel sheets. */
export function buildSheets(input: RecordInput): Sheet[] {
  const show = (text: string) => (input.hideNumbers ? maskNumbers(text) : text);
  const two = (n: number) => String(n).padStart(2, '0');
  const rows = input.messages.map((message) => [
    message.number, message.day, `${two(Math.floor(message.minutes / 60))}:${two(message.minutes % 60)}${message.seconds === null ? '' : `:${two(message.seconds)}`}`,
    show(message.sender ?? ''), words.kinds[message.kind], message.kind === 'deleted' ? '' : show(message.text), message.file ?? '', message.edited ? words.yes : '',
  ]);
  return [
    { name: words.messagesSheet, rows: [words.sheetColumns, ...rows] },
    { name: words.detailsSheet, rows: [[words.heading, ''], ...buildCover(input).rows] },
  ];
}
