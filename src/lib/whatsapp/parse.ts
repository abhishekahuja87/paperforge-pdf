/**
 * Reading a WhatsApp "Export chat" text file. It handles the Android style ("12/03/2024, 9:41 pm - Riya: Hello") and the iPhone style
 * ("[12/03/2024, 9:41:05 PM] Riya: Hello"), 12 and 24 hour clocks, day-first and month-first dates, messages that run over several lines,
 * system notes, photos and deleted messages. Everything happens on the device.
 */
export type MessageKind = 'text' | 'media' | 'deleted' | 'call' | 'system';
export type DateOrder = 'dmy' | 'mdy';

export interface ChatMessage {
  /** Local date as YYYY-MM-DD. */
  day: string;
  /** Place in the exported file, counted from 1. It never changes, whatever is left out later. */
  number: number;
  /** Minutes after midnight. */
  minutes: number;
  /** Seconds, when the export has them (iPhone exports do, Android exports do not). */
  seconds: number | null;
  /** True when WhatsApp marked the message as edited. */
  edited: boolean;
  /** Null for system notes such as "Messages are end-to-end encrypted". */
  sender: string | null;
  text: string;
  kind: MessageKind;
  /** For a photo or file message, the name of the file the export mentions. */
  file?: string;
}

export interface Chat {
  messages: ChatMessage[];
  /** People in the order they first wrote. */
  senders: string[];
  /** The date order that was used. */
  order: DateOrder;
  /** True when the dates could be read either way and nothing in the file settled it. */
  ambiguous: boolean;
  /** Messages left out because their date cannot exist. */
  unread: number;
}

interface Raw { a: number; b: number; c: number; hour: number; minute: number; second: number | null; mark: string; rest: string; lines: string[] }

const HEADER = /^[‎‏﻿]*\[?(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4}),?[\s ]+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?[\s ]*([ap]\.?\s?m\.?|[صم]|पूर्वाह्न|अपराह्न)?(?:\][\s ]*|[\s ]-[\s ]+)(.*)$/i;
const MEDIA_LINE = /^(?:<media omitted>|<attached:\s*(.+?)>|(.+?)\s*\(file attached\)|(?:image|video|audio|sticker|gif|document|contact card|photo)\s+omitted|null)$/i;
/** A call entry, such as "Missed voice call" or "Video call, 12 min". */
const CALL = /^(?:missed |silenced )?(?:group )?(?:voice|video) call(?:$|[.,·]| at )/i;
/** The same notes from a phone that is set to another language: a file name with a note in brackets after it, or "<some word: file name>". */
const MEDIA_ANY = /^(?:<[^<>:]{2,40}:\s*([^<>]+\.(?:jpe?g|png|webp|gif|heic|mp4|3gp|mov|mkv|avi|opus|ogg|mp3|m4a|aac|amr|wav|pdf|docx?|xlsx?|pptx?|txt|csv|zip|apk|vcf))>|([^<>]+?\.(?:jpe?g|png|webp|gif|heic|mp4|3gp|mov|mkv|avi|opus|ogg|mp3|m4a|aac|amr|wav|pdf|docx?|xlsx?|pptx?|txt|csv|zip|apk|vcf))\s*\([^()]{3,40}\))$/i;
/** "Media omitted" in Spanish, Portuguese, French, German, Italian, Dutch and Indonesian. */
const OMITTED = /^<(?:multimedia omitido|archivo omitido|m[ií]dia oculta|ficheiro n[aã]o revelado|m[eé]dias omis|medien ausgeschlossen|media omessi|media weggelaten|media tidak disertakan)>$/i;
const DELETED = /^(?:this message was deleted|you deleted this message|<this message was deleted>)\.?$/i;
/** iPhone exports write this note as if the other person had sent it. */
const ENCRYPTION_NOTE = /^messages (?:and calls |to this chat and calls |you send to this chat )?are (?:now )?(?:end-to-end encrypted|secured with end-to-end encryption)/i;
const EDITED = /\s*<this message was edited>\s*$/i;
const clean = (text: string) => text.replace(/[‎‏‪-‮]/g, '');

const pad = (n: number) => String(n).padStart(2, '0');

/** Reads the whole exported text. `order` forces the date order; leave it out to work it out from the dates. */
export function parseChat(text: string, order?: DateOrder): Chat {
  const raws: Raw[] = [];
  for (const line of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const match = HEADER.exec(line);
    if (match) {
      raws.push({ a: Number(match[1]), b: Number(match[2]), c: Number(match[3]), hour: Number(match[4]), minute: Number(match[5]), second: match[6] === undefined ? null : Number(match[6]), mark: (match[7] ?? '').toLowerCase().replace(/[.\s]/g, ''), rest: match[8] ?? '', lines: [] });
    } else if (raws.length > 0) raws[raws.length - 1]!.lines.push(line);
  }
  // Settle the date order: a first number above 12 can only be a day, a second number above 12 can only be a day too.
  const yearFirst = raws.length > 0 && raws.every((raw) => raw.a > 31);
  const dayFirstProof = raws.some((raw) => !yearFirst && raw.a > 12), monthFirstProof = raws.some((raw) => !yearFirst && raw.b > 12);
  const ambiguous = !order && !yearFirst && dayFirstProof === monthFirstProof;
  const used: DateOrder = order ?? (monthFirstProof && !dayFirstProof ? 'mdy' : 'dmy');

  const messages: ChatMessage[] = [];
  const senders: string[] = [];
  let number = 0, unread = 0;
  for (const raw of raws) {
    number += 1;
    let year: number, month: number, day: number;
    if (yearFirst) { year = raw.a; month = raw.b; day = raw.c; }
    else { year = raw.c; if (used === 'dmy') { day = raw.a; month = raw.b; } else { month = raw.a; day = raw.b; } }
    if (year < 100) year += 2000;
    if (month < 1 || month > 12 || day < 1 || day > 31) { unread += 1; continue; }
    let hour = raw.hour;
    if (/^(?:p|م|अप)/.test(raw.mark) && hour < 12) hour += 12;
    if (/^(?:a|ص|पू)/.test(raw.mark) && hour === 12) hour = 0;
    const body = clean([raw.rest, ...raw.lines].join('\n')).replace(/\n+$/, '');
    const split = /^([^:\n"]{1,60}?):[\s ]([\s\S]*)$/.exec(body);
    const note = !!split && ENCRYPTION_NOTE.test(split[2]!);
    const sender = split && !note ? split[1]!.trim() : null;
    const written = split ? split[2]! : body;
    const edited = EDITED.test(written);
    let content = written.replace(EDITED, '');
    let kind: MessageKind = CALL.test(content.trim()) && !content.includes('\n') ? 'call' : sender === null ? 'system' : 'text';
    let file: string | undefined;
    if (sender !== null) {
      const first = content.split('\n')[0]!.trim();
      const media = MEDIA_LINE.exec(first) ?? MEDIA_ANY.exec(first) ?? OMITTED.exec(first);
      if (media) { kind = 'media'; file = (media[1] ?? media[2])?.trim(); content = content.split('\n').slice(1).join('\n'); }
      else if (kind === 'text' && DELETED.test(content.trim())) kind = 'deleted';
      if (!senders.includes(sender)) senders.push(sender);
    }
    messages.push({ day: `${year}-${pad(month)}-${pad(day)}`, number, minutes: hour * 60 + raw.minute, seconds: raw.second, edited, sender, text: content, kind, file });
  }
  return { messages, senders, order: used, ambiguous, unread };
}

/** The name of a group, from the notes WhatsApp writes when a group is made or renamed. The last one wins. Null when the chat has none. */
export function groupName(chat: Chat): string | null {
  let name: string | null = null;
  for (const message of chat.messages) {
    if (message.kind !== 'system') continue;
    const found = /(?:created (?:the )?group|changed the (?:subject|group name)(?: from ["“].*["”])? to) ["“](.+?)["”]/i.exec(message.text);
    if (found) name = found[1]!.trim();
  }
  return name;
}

export type OnlyId = 'all' | 'links' | 'media';
const LINK = /\bhttps?:\/\/|\bwww\./i;

/** "price, rent, 52,000" is three words: a comma between two digits belongs to the number. */
export const splitWords = (text: string): string[] => text.split(/(?<!\d),|,(?!\d)/).map((word) => word.trim().toLowerCase()).filter(Boolean);

export interface Filter {
  from: string;
  to: string;
  /** People to leave out. */
  hidden: string[];
  /** One or more words with commas between them. A message with any of them is kept. */
  search: string;
  /** Keep every kind of message, only those with a link, or only photos and files. */
  only: OnlyId;
  calls: boolean;
  system: boolean;
  media: boolean;
  deleted: boolean;
}

/** The messages that pass the person's choices, in their original order. */
export function filterChat(chat: Chat, filter: Filter): ChatMessage[] {
  const words = splitWords(filter.search);
  return chat.messages.filter((message) => {
    if (filter.from && message.day < filter.from) return false;
    if (filter.to && message.day > filter.to) return false;
    if (filter.only === 'links' && !LINK.test(message.text)) return false;
    if (filter.only === 'media' && message.kind !== 'media') return false;
    if (message.sender && filter.hidden.includes(message.sender)) return false;
    if (message.kind === 'system') return filter.system && words.length === 0;
    if (message.kind === 'call' && !filter.calls) return false;
    if (message.kind === 'media' && !filter.media) return false;
    if (message.kind === 'deleted' && !filter.deleted) return false;
    if (words.length > 0) { const text = `${message.text} ${message.file ?? ''}`.toLowerCase(); if (!words.some((word) => text.includes(word))) return false; }
    return true;
  });
}

/** Hides the middle of anything that looks like a phone number, keeping the last three digits. */
export function maskNumbers(text: string): string {
  return text.replace(/\+?\d[\d\s\-()]{6,}\d/g, (found) => { const digits = found.replace(/\D/g, ''); return digits.length < 8 ? found : `${found.trim().startsWith('+') ? '+' : ''}•••••${digits.slice(-3)}`; });
}

/** Replaces every person's name with "Person 1", "Person 2" and so on, in the order they first wrote. */
export function nameHider(senders: string[], person: string): (text: string) => string {
  if (senders.length === 0) return (text) => text;
  const alias = new Map(senders.map((name, n) => [name, person.replace('{n}', String(n + 1))]));
  const names = [...senders].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const all = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${names.join('|')})(?![\\p{L}\\p{M}\\p{N}])`, 'gu');
  return (text) => text.replace(all, (found) => alias.get(found) ?? found);
}

/** The messages of each month or each year, for people who want a separate PDF of each. */
export function groupChat(messages: ChatMessage[], by: 'month' | 'year'): { id: string; messages: ChatMessage[] }[] {
  const groups = new Map<string, ChatMessage[]>();
  for (const message of messages) { const id = message.day.slice(0, by === 'month' ? 7 : 4); const list = groups.get(id); if (list) list.push(message); else groups.set(id, [message]); }
  return [...groups].map(([id, list]) => ({ id, messages: list })).sort((a, b) => a.id.localeCompare(b.id));
}

export interface Summary { total: number; days: number; first: string; last: string; busiest: { day: string; count: number } | null; people: { name: string; count: number }[] }

/** Totals for the summary page. System notes are not counted. */
export function summarise(messages: ChatMessage[]): Summary {
  const people = new Map<string, number>(), perDay = new Map<string, number>();
  let total = 0;
  for (const message of messages) {
    if (message.kind === 'system' || !message.sender) continue;
    total += 1; people.set(message.sender, (people.get(message.sender) ?? 0) + 1); perDay.set(message.day, (perDay.get(message.day) ?? 0) + 1);
  }
  let busiest: Summary['busiest'] = null;
  for (const [day, count] of perDay) if (!busiest || count > busiest.count) busiest = { day, count };
  const all = messages.map((message) => message.day).sort();
  return { total, days: perDay.size, first: all[0] ?? '', last: all[all.length - 1] ?? '', busiest, people: [...people].map(([name, count]) => ({ name, count })).sort((x, y) => y.count - x.count) };
}
