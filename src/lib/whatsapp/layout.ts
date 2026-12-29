/**
 * Laying a chat out on pages and drawing them. Pages are drawn on a canvas, so Hindi, other scripts and emoji come out exactly as the device shows them.
 * Sizes are in "units" where a page is always 1000 units wide, so the same layout is used for the preview and for the full size pages.
 */
import { maskNumbers, type ChatMessage, type Summary } from './parse';

export type StyleId = 'bubbles' | 'plain';
export type SizeId = 'small' | 'medium' | 'large';
export type PaperId = 'a4' | 'letter';

export interface Look { style: StyleId; size: SizeId; paper: PaperId; times: boolean; pageNumbers: boolean; hideNumbers: boolean; summary: boolean;
  /** Each message's number in the export. */
  numbers: boolean;
  /** Show seconds when the export has them. */
  seconds: boolean;
  /** A first page that says which file this is, its fingerprint and what was left out. */
  cover: boolean;
  /** A list of every photo and file at the end. */
  attachments: boolean;
  /** Photos on their own pages at the end, with a note in the chat, instead of inside the chat. */
  photosAtEnd: boolean;
}
export interface Photo { source: CanvasImageSource; width: number; height: number }

/** What a photo or file note stands for. */
export type NoteKind = 'photo' | 'video' | 'voice' | 'document';
const kindOf = (file: string): NoteKind => (/\.(jpe?g|png|webp|gif|heic)$/i.test(file) ? 'photo' : /\.(mp4|3gp|mov|mkv|avi)$/i.test(file) ? 'video' : /\.(opus|ogg|mp3|m4a|aac|amr|wav)$/i.test(file) ? 'voice' : 'document');

/** A page the person writes themselves, before or after the chat. */
export interface OwnPage { heading: string; text: string; photo: Photo | null; atEnd: boolean; /** A small line that says the page is not from the chat, for records. */ footnote?: string }

export interface Labels {
  photoAtEnd: string; photosHeading: string; photoCaption: string;
  media: string; mediaWithName: string; noteKinds: Record<NoteKind, string>; deleted: string; page: string;
  summaryTitle: string; messages: string; days: string; busiest: string; people: string; range: string; edited: string; continued: string;
}

/** The words on the cover page. */
export interface Cover { heading: string; rows: [string, string][]; notes: string[] }
/** The list of photos and files at the end. Each row has as many cells as there are columns. */
export interface FileList { heading: string; columns: string[]; rows: string[][] }

type Op =
  | { t: 'text'; x: number; y: number; text: string; size: number; weight: number; color: string }
  | { t: 'rule'; y: number }
  | { t: 'photo'; x: number; y: number; w: number; h: number; photo: Photo }
  | { t: 'date'; y: number; h: number; text: string }
  | { t: 'system'; y: number; h: number; lines: string[] }
  | { t: 'bubble'; y: number; h: number; right: boolean; w: number; name: string; color: string; lines: string[]; time: string; photo: Photo | null; photoW: number; photoH: number; italic: boolean; last: boolean; mine: boolean; notes: number; noteKind: NoteKind }
  | { t: 'plain'; y: number; h: number; number: string; time: string; name: string; color: string; nameW: number; lines: string[]; italic: boolean; first: boolean; notes: number; noteW: number; noteKind: NoteKind };

export interface Page { ops: Op[]; summary: boolean; heading: boolean; /** Always white, whatever the look. */ white?: boolean }
export interface Built { tooLong: boolean; pages: Page[]; width: number; height: number; title: string; look: Look; labels: Labels; summary: Summary; rangeText: string;
  /** Words to mark in yellow, in lower case. */
  marks: string[] }

export const PAGE_WIDTH = 1000;
export const RATIO: Record<PaperId, number> = { a4: 297 / 210, letter: 11 / 8.5 };
const FONT = '"Segoe UI", system-ui, -apple-system, "Noto Sans", "Noto Sans Devanagari", "Nirmala UI", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const BASE: Record<SizeId, number> = { small: 16, medium: 19, large: 23 };
const COLORS = ['#c2410c', '#7e22ce', '#be185d', '#0f766e', '#a16207', '#4d7c0f', '#b91c1c', '#6d28d9'];
const MARGIN = 56, TOP = 64, BOTTOM = 70;

const font = (size: number, weight = 400, italic = false) => `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`;
const pad2 = (n: number) => String(n).padStart(2, '0');

export function formatTime(minutes: number, seconds: number | null = null): string {
  const h = Math.floor(minutes / 60) % 24, m = minutes % 60;
  return `${h % 12 || 12}:${pad2(m)}${seconds === null ? '' : `:${pad2(seconds)}`} ${h < 12 ? 'am' : 'pm'}`;
}
export function formatDay(day: string, long = true): string {
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return day;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' });
}

let measuring: CanvasRenderingContext2D | null = null;
const measurer = () => { if (!measuring) measuring = document.createElement('canvas').getContext('2d')!; return measuring; };

const pieces = (text: string): string[] => {
  const Seg = (Intl as unknown as { Segmenter?: new (locale?: string, options?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? [...new Seg(undefined, { granularity: 'grapheme' }).segment(text)].map((part) => part.segment) : Array.from(text);
};

/** Breaks text into lines no wider than `width`. The first line may start `offset` units in. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, offset = 0): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (paragraph.trim() === '') { out.push(''); continue; }
    let line = '';
    const limit = () => (out.length === 0 ? width - offset : width);
    for (const word of paragraph.split(' ')) {
      const attempt = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(attempt).width <= limit()) { line = attempt; continue; }
      if (line !== '') { out.push(line); line = ''; }
      if (ctx.measureText(word).width <= limit()) { line = word; continue; }
      for (const part of pieces(word)) {
        if (line !== '' && ctx.measureText(line + part).width > limit()) { out.push(line); line = ''; }
        line += part;
      }
    }
    out.push(line);
  }
  return out;
}

export interface BuildInput {
  messages: ChatMessage[];
  summary: Summary;
  title: string;
  senders: string[];
  /** The person whose messages sit on the right in the bubble style. */
  me: string | null;
  look: Look;
  labels: Labels;
  photos: Map<string, Photo>;
  cover: Cover | null;
  files: FileList | null;
  own?: OwnPage | null;
  /** Words to mark in yellow, in lower case. */
  marks?: string[];
  /** Stop laying out once this many pages are needed, so a huge chat does not freeze the page. */
  stopAt: number;
}

/** Works out which message goes on which page. */
export function buildPages(input: BuildInput): Built {
  const { messages, look, labels, photos } = input;
  const ctx = measurer();
  const B = BASE[look.size];
  const width = PAGE_WIDTH, height = Math.round(PAGE_WIDTH * RATIO[look.paper]);
  const bottom = height - BOTTOM;
  const lineH = Math.round(B * 1.38);
  const show = (name: string) => (look.hideNumbers ? maskNumbers(name) : name);
  const body = (text: string) => (look.hideNumbers ? maskNumbers(text) : text);
  const group = input.senders.length > 2;
  const colorOf = (name: string) => COLORS[Math.max(0, input.senders.indexOf(name)) % COLORS.length]!;
  const rangeText = input.summary.first ? labels.range.replace('{from}', formatDay(input.summary.first, false)).replace('{to}', formatDay(input.summary.last, false)) : '';

  const pages: Page[] = [];
  let page: Page = { ops: [], summary: false, heading: false };
  let y = TOP;
  const fresh = () => { page = { ops: [], summary: false, heading: false }; pages.push(page); y = TOP; };
  if (input.own && !input.own.atEnd) addOwn(ctx, pages, input.own, width, bottom);
  if (input.cover) addCover(ctx, pages, input.cover, input.title, width, bottom);
  if (look.summary) pages.push({ ops: [], summary: true, heading: false });
  fresh();
  // The cover and the summary already carry the title.
  if (!input.cover && !look.summary) { page.heading = true; y = TOP + 110; }

  const maxBubble = Math.round((width - MARGIN * 2) * 0.74);
  const padX = Math.round(B * 0.75), padY = Math.round(B * 0.5);
  const nameH = Math.round(B * 1.2), timeH = Math.round(B * 1.1);
  const numberW = numberWidth(look, B), timeW = timeWidth(look, B);
  let previous: ChatMessage | null = null;
  const album: { photo: Photo; caption: string }[] = [], albumPlace = new Map<string, number>();

  let tooLong = false;
  for (const message of messages) {
    if (pages.length > input.stopAt) { tooLong = true; break; }
    if (!previous || previous.day !== message.day) {
      if (y + lineH * 5 > bottom) fresh();
      ctx.font = font(B * 0.95, 600);
      const h = Math.round(B * 2.2);
      page.ops.push({ t: 'date', y: y + Math.round(B * 0.6), h, text: formatDay(message.day) });
      y += h + Math.round(B * 1.1);
    }
    const sameRun = previous && previous.day === message.day && previous.sender === message.sender && previous.kind !== 'system';
    const gap = sameRun ? Math.round(B * 0.35) : Math.round(B * 0.8);

    if (message.kind === 'system' || message.sender === null) {
      ctx.font = font(B * 0.82, 400, true);
      const lines = wrap(ctx, body(message.text), width - MARGIN * 2 - 80);
      const h = lines.length * Math.round(B * 1.2) + Math.round(B * 0.8);
      if (y + h + gap > bottom) fresh();
      page.ops.push({ t: 'system', y: y + gap, h, lines });
      y += h + gap; previous = message; continue;
    }

    const name = show(message.sender ?? '');
    const mine = look.style === 'bubbles' && input.me !== null && message.sender === input.me;
    const color = colorOf(message.sender ?? '');
    const showName = look.style === 'plain' || (group && !mine);
    let text = message.kind === 'deleted' ? labels.deleted : body(message.text), note = '';
    const noteKind: NoteKind = message.file ? kindOf(message.file) : 'document';
    const italic = message.kind === 'deleted';
    const picture = message.kind === 'media' && message.file ? photos.get(message.file) ?? null : null;
    const photo = look.photosAtEnd ? null : picture;
    if (message.kind === 'media') {
      let place = picture && look.photosAtEnd ? albumPlace.get(message.file!) : undefined;
      if (picture && look.photosAtEnd && place === undefined) {
        place = album.length + 1; albumPlace.set(message.file!, place);
        album.push({ photo: picture, caption: labels.photoCaption.replace('{n}', String(place)).replace('{name}', name).replace('{when}', `${formatDay(message.day, false)}, ${formatTime(message.minutes)}`) });
      }
      note = photo ? '' : place !== undefined ? labels.photoAtEnd.replace('{n}', String(place)) : message.file ? labels.mediaWithName.replace('{kind}', labels.noteKinds[noteKind]).replace('{name}', body(message.file)) : labels.media;
    }
    const clock = look.times ? formatTime(message.minutes, look.seconds ? message.seconds : null) : '';
    const number = look.numbers ? `#${message.number}` : '';
    const plain = look.style === 'plain';
    if (message.edited && plain) text = `${text} (${labels.edited})`;
    const time = plain ? clock : [number, message.edited ? labels.edited : '', clock].filter(Boolean).join('  ·  ');

    // The note for a photo or file that is not on the page gets its own box with a small picture, so nobody reads it as a message.
    const icon = noteIcon(B), noteSize = look.style === 'plain' ? B * 0.95 : B;
    if (look.style === 'bubbles') {
      const inner = maxBubble - padX * 2;
      ctx.font = font(noteSize, 700);
      const noteLines = note ? wrap(ctx, note, inner - icon - B * 0.6) : [];
      const noteWidest = noteLines.reduce((max, line) => Math.max(max, ctx.measureText(line).width + icon + B * 0.6), 0);
      ctx.font = font(B);
      const written = text === '' ? [] : wrap(ctx, text, inner), lines = [...noteLines, ...written];
      const widest = written.reduce((max, line) => Math.max(max, ctx.measureText(line).width), noteWidest);
      ctx.font = font(B * 0.85, 700);
      const nameWidth = showName ? ctx.measureText(name).width : 0;
      ctx.font = font(B * 0.7);
      const timeWidth = time ? ctx.measureText(time).width + 4 : 0;
      let photoW = 0, photoH = 0;
      if (photo) { photoW = Math.min(inner, 420); photoH = Math.round(photoW * photo.height / photo.width); if (photoH > 520) { photoH = 520; photoW = Math.round(photoH * photo.width / photo.height); } }
      const contentW = Math.max(widest, nameWidth, timeWidth + 8, photoW);
      const w = Math.min(maxBubble, Math.ceil(contentW) + padX * 2);
      let remaining = lines.slice(); let first = true, notes = noteLines.length;
      for (;;) {
        const top = (first && showName ? nameH : 0) + (first && photo ? photoH + Math.round(B * 0.3) : 0);
        const need = padY * 2 + top + remaining.length * lineH + (time ? timeH : 0);
        const g = first ? gap : 0;
        if (y + g + need <= bottom) {
          page.ops.push({ t: 'bubble', y: y + g, h: need, right: mine, w, name: first && showName ? name : '', color, lines: remaining, time, photo: first ? photo : null, photoW, photoH, italic, last: true, mine, notes, noteKind });
          y += g + need; break;
        }
        const avail = bottom - y - g - padY * 2 - top;
        const fit = Math.floor(avail / lineH);
        if ((fit < 2 || (photo && first && avail < 0)) && y > TOP + 4) { fresh(); continue; }
        if (remaining.length === 0) { fresh(); continue; }
        const take = Math.max(1, Math.min(fit, remaining.length));
        const chunk = remaining.splice(0, take);
        const h = padY * 2 + top + chunk.length * lineH;
        page.ops.push({ t: 'bubble', y: y + g, h, right: mine, w: maxBubble, name: first && showName ? name : '', color, lines: chunk, time: '', photo: first ? photo : null, photoW, photoH, italic, last: false, mine, notes: Math.min(notes, chunk.length), noteKind });
        notes = Math.max(0, notes - chunk.length);
        fresh(); first = false;
      }
    } else {
      ctx.font = font(B * 0.95, 700);
      let shown = name;
      const textLeft = MARGIN + numberW + timeW;
      const roomW = width - MARGIN - textLeft;
      while (shown.length > 1 && ctx.measureText(`${shown}: `).width > roomW * 0.5) shown = `${shown.slice(0, -2)}…`;
      const nameW = Math.ceil(ctx.measureText(`${shown}: `).width);
      ctx.font = font(noteSize, 700);
      const noteLines = note ? wrap(ctx, note, roomW - nameW - icon - B * 0.6) : [];
      const noteW = noteLines.reduce((max, line) => Math.max(max, ctx.measureText(line).width + icon + B * 0.6), 0);
      ctx.font = font(B * 0.95, 400, italic);
      const caption = photo && message.file ? [message.file, text].filter(Boolean).join('\n') : text;
      const lines = note ? [...noteLines, ...(caption === '' ? [] : wrap(ctx, caption, roomW))] : wrap(ctx, caption === '' ? ' ' : caption, roomW, nameW);
      const remaining = lines.slice(); let first = true, notes = noteLines.length;
      const plainGap = sameRun ? Math.round(B * 0.2) : Math.round(B * 0.55);
      for (;;) {
        const need = remaining.length * lineH;
        const g = first ? plainGap : 0;
        if (y + g + need <= bottom) { page.ops.push({ t: 'plain', y: y + g, h: need, number, time, name: first ? shown : '', color, nameW, lines: remaining, italic, first, notes, noteW, noteKind }); y += g + need; break; }
        const fit = Math.floor((bottom - y - g) / lineH);
        if (fit < 2 && y > TOP + 4) { fresh(); continue; }
        const chunk = remaining.splice(0, Math.max(1, Math.min(fit, remaining.length)));
        page.ops.push({ t: 'plain', y: y + g, h: chunk.length * lineH, number, time, name: first ? shown : '', color, nameW, lines: chunk, italic, first, notes: Math.min(notes, chunk.length), noteW, noteKind });
        notes = Math.max(0, notes - chunk.length);
        fresh(); first = false;
      }
      if (photo) {
        let w = Math.min(roomW, 400), h = Math.round(w * photo.height / photo.width);
        if (h > 420) { h = 420; w = Math.round(h * photo.width / photo.height); }
        const space = Math.round(B * 0.4);
        if (y + h + space > bottom) fresh();
        page.ops.push({ t: 'photo', x: textLeft, y: y + space, w, h, photo });
        y += h + space;
      }
    }
    previous = message;
  }
  // A last page with nothing on it (a message ended exactly at the bottom) is dropped.
  if (pages.length > 1 && pages[pages.length - 1]!.ops.length === 0 && !pages[pages.length - 1]!.summary) pages.pop();
  if (album.length > 0 && !tooLong) addAlbum(ctx, pages, album, labels, width, bottom);
  if (input.files && !tooLong) addFileList(ctx, pages, input.files, labels.continued, width, bottom);
  if (input.own?.atEnd && !tooLong) addOwn(ctx, pages, input.own, width, bottom);
  return { tooLong, pages, width, height, title: input.title, look, labels, summary: input.summary, rangeText, marks: input.marks ?? [] };
}

const numberWidth = (look: Look, B: number) => (look.numbers ? Math.round(B * 3.4) : 0);
const timeWidth = (look: Look, B: number) => (look.times ? Math.round(B * (look.seconds ? 5.4 : 4.9)) : 0);
const noteIcon = (B: number) => Math.round(B * 1.7);
const INK = '#111827', SOFT = '#4b5563';

/** The person's own page: a heading, their text and one picture. Long text runs on to more pages. */
function addOwn(ctx: CanvasRenderingContext2D, pages: Page[], own: OwnPage, width: number, bottom: number): void {
  let page: Page, y = 0;
  const start = () => { page = { ops: [], summary: false, heading: false, white: true }; pages.push(page); y = TOP + 40; if (own.footnote) page.ops.push({ t: 'text', x: MARGIN, y: bottom + 22, text: fit(ctx, own.footnote, width - MARGIN * 2), size: 14, weight: 400, color: SOFT }); };
  ctx.font = font(14); start();
  const lines = (text: string, size: number, weight: number, step: number) => {
    ctx.font = font(size, weight);
    for (const line of wrap(ctx, text, width - MARGIN * 2)) { if (y > bottom - 10) { ctx.font = font(14); start(); ctx.font = font(size, weight); } if (line) page!.ops.push({ t: 'text', x: MARGIN, y, text: line, size, weight, color: INK }); y += step; }
  };
  if (own.heading.trim()) { lines(own.heading.trim(), 34, 700, 46); y += 12; }
  if (own.text.trim()) lines(own.text.replace(/\s+$/, ''), 20, 400, 30);
  if (own.photo) {
    const scale = Math.min((width - MARGIN * 2) / own.photo.width, 620 / own.photo.height, 1.5), w = own.photo.width * scale, h = own.photo.height * scale;
    if (y + h > bottom) { ctx.font = font(14); start(); }
    page!.ops.push({ t: 'photo', x: MARGIN, y, w, h, photo: own.photo }); y += h;
  }
}

/** The box behind a photo or file note, with a small drawing of what it is. */
function paintNote(ctx: CanvasRenderingContext2D, kind: NoteKind, x: number, y: number, w: number, h: number, B: number): void {
  ctx.fillStyle = '#e8edf3'; round(ctx, x, y, w, h, 6); ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#64748b'; ctx.stroke();
  const s = B * 0.95, left = x + B * 0.35, top = y + (Math.min(h, B * 1.38) - s) / 2;
  ctx.fillStyle = '#334155'; ctx.strokeStyle = '#334155'; ctx.lineWidth = Math.max(1.3, B * 0.09);
  ctx.beginPath();
  if (kind === 'photo') { ctx.rect(left, top + s * 0.1, s, s * 0.8); ctx.moveTo(left, top + s * 0.8); ctx.lineTo(left + s * 0.35, top + s * 0.45); ctx.lineTo(left + s * 0.6, top + s * 0.7); ctx.lineTo(left + s * 0.75, top + s * 0.55); ctx.lineTo(left + s, top + s * 0.8); ctx.stroke(); }
  else if (kind === 'video') { ctx.moveTo(left + s * 0.15, top); ctx.lineTo(left + s, top + s / 2); ctx.lineTo(left + s * 0.15, top + s); ctx.closePath(); ctx.fill(); }
  else if (kind === 'voice') { [0.35, 0.9, 0.55, 1, 0.4].forEach((tall, n) => { ctx.moveTo(left + s * (0.1 + n * 0.2), top + s * (0.5 - tall / 2)); ctx.lineTo(left + s * (0.1 + n * 0.2), top + s * (0.5 + tall / 2)); }); ctx.stroke(); }
  else { ctx.moveTo(left + s * 0.15, top); ctx.lineTo(left + s * 0.6, top); ctx.lineTo(left + s * 0.85, top + s * 0.28); ctx.lineTo(left + s * 0.85, top + s); ctx.lineTo(left + s * 0.15, top + s); ctx.closePath(); ctx.moveTo(left + s * 0.32, top + s * 0.55); ctx.lineTo(left + s * 0.68, top + s * 0.55); ctx.moveTo(left + s * 0.32, top + s * 0.76); ctx.lineTo(left + s * 0.68, top + s * 0.76); ctx.stroke(); }
}

/** The cover page: what file this is, its fingerprint, and what was kept or left out. */
function addCover(ctx: CanvasRenderingContext2D, pages: Page[], cover: Cover, title: string, width: number, bottom: number): void {
  let page: Page = { ops: [], summary: false, heading: false }; pages.push(page);
  const labelW = 250, valueX = MARGIN + labelW, valueW = width - MARGIN - valueX;
  let y = 130;
  const room = (need: number) => { if (y + need > bottom) { page = { ops: [], summary: false, heading: false }; pages.push(page); y = TOP + 30; } };
  ctx.font = font(38, 700);
  wrap(ctx, title, width - MARGIN * 2).slice(0, 3).forEach((text) => { page.ops.push({ t: 'text', x: MARGIN, y, text, size: 38, weight: 700, color: INK }); y += 48; });
  page.ops.push({ t: 'text', x: MARGIN, y, text: cover.heading, size: 20, weight: 400, color: SOFT }); y += 34;
  for (const [label, value] of cover.rows) {
    ctx.font = font(18); const lines = wrap(ctx, value, valueW);
    lines.forEach((text, n) => {
      room(30);
      if (n === 0) { page.ops.push({ t: 'rule', y }); y += 30; page.ops.push({ t: 'text', x: MARGIN, y, text: label, size: 18, weight: 600, color: INK }); }
      page.ops.push({ t: 'text', x: valueX, y, text, size: 18, weight: 400, color: INK });
      y += n === lines.length - 1 ? 16 : 26;
    });
  }
  page.ops.push({ t: 'rule', y }); y += 44;
  for (const note of cover.notes) {
    ctx.font = font(17);
    for (const text of wrap(ctx, note, width - MARGIN * 2)) { room(26); page.ops.push({ t: 'text', x: MARGIN, y, text, size: 17, weight: 400, color: SOFT }); y += 25; }
    y += 10;
  }
}

/** The photos on their own pages, two in a row, each with its number, sender and time. */
function addAlbum(ctx: CanvasRenderingContext2D, pages: Page[], album: { photo: Photo; caption: string }[], labels: Labels, width: number, bottom: number): void {
  const gap = 28, cell = (width - MARGIN * 2 - gap) / 2, tallest = 440;
  let page: Page, y = 0;
  const start = (first: boolean) => {
    page = { ops: [], summary: false, heading: false }; pages.push(page); y = TOP + 34;
    page.ops.push({ t: 'text', x: MARGIN, y, text: first ? labels.photosHeading : `${labels.photosHeading} (${labels.continued})`, size: 28, weight: 700, color: INK }); y += 28;
  };
  start(true);
  for (let n = 0; n < album.length; n += 2) {
    const row = album.slice(n, n + 2).map(({ photo, caption }) => { const scale = Math.min(cell / photo.width, tallest / photo.height); return { photo, caption, w: photo.width * scale, h: photo.height * scale }; });
    const h = Math.max(...row.map((item) => item.h));
    if (y + h + 50 > bottom) start(false);
    ctx.font = font(16);
    row.forEach((item, m) => { const x = MARGIN + m * (cell + gap); page!.ops.push({ t: 'photo', x, y, w: item.w, h: item.h, photo: item.photo }, { t: 'text', x, y: y + h + 24, text: fit(ctx, item.caption, cell), size: 16, weight: 400, color: SOFT }); });
    y += h + 54;
  }
}

/** The list of photos and files, as a table over as many pages as it needs. */
function addFileList(ctx: CanvasRenderingContext2D, pages: Page[], list: FileList, continued: string, width: number, bottom: number): void {
  const starts = [0, 80, 290, 460, 720].map((x) => MARGIN + x), size = 16, lineH = 23;
  let page: Page, y = 0;
  const start = (heading: string) => {
    page = { ops: [], summary: false, heading: false }; pages.push(page); y = TOP + 34;
    page.ops.push({ t: 'text', x: MARGIN, y, text: heading, size: 28, weight: 700, color: INK }); y += 48;
    list.columns.forEach((text, n) => page.ops.push({ t: 'text', x: starts[n]!, y, text, size, weight: 700, color: INK })); y += 14;
  };
  start(list.heading);
  for (const row of list.rows) {
    ctx.font = font(size);
    const cells = row.map((text, n) => wrap(ctx, text, (starts[n + 1] ?? width - MARGIN) - starts[n]! - 14));
    const lines = Math.max(...cells.map((cell) => cell.length));
    if (y + lines * lineH + 14 > bottom) start(`${list.heading} (${continued})`);
    page!.ops.push({ t: 'rule', y });
    cells.forEach((cell, n) => cell.forEach((text, m) => page!.ops.push({ t: 'text', x: starts[n]!, y: y + 21 + m * lineH, text, size, weight: 400, color: INK })));
    y += lines * lineH + 10;
  }
}

const round = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + w, y, x + w, y + h, radius); ctx.arcTo(x + w, y + h, x, y + h, radius); ctx.arcTo(x, y + h, x, y, radius); ctx.arcTo(x, y, x + w, y, radius); ctx.closePath();
};

/** Draws one page. The canvas must already be scaled so a page is 1000 units wide. */
export function paintPage(ctx: CanvasRenderingContext2D, built: Built, index: number): void {
  const { look, labels } = built;
  const B = BASE[look.size], page = built.pages[index]!;
  const bubbles = look.style === 'bubbles';
  const lineH = Math.round(B * 1.38);
  const sheet = page.white || page.ops.length > 0 && page.ops.every((op) => op.t === 'text' || op.t === 'rule' || op.t === 'photo') && page.ops.some((op) => op.t === 'text');
  ctx.fillStyle = bubbles && !sheet ? '#efeae2' : '#ffffff'; ctx.fillRect(0, 0, built.width, built.height);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const ink = '#111827', soft = '#6b7280';

  if (page.summary) { paintSummary(ctx, built, B); }
  if (page.heading) {
    ctx.fillStyle = ink; ctx.font = font(34, 700); ctx.fillText(fit(ctx, built.title, built.width - MARGIN * 2), MARGIN, TOP + 34);
    ctx.fillStyle = soft; ctx.font = font(17); ctx.fillText(`${built.rangeText}  ·  ${built.summary.total} ${labels.messages}`, MARGIN, TOP + 68);
  }
  for (const op of page.ops) {
    if (op.t === 'text') { ctx.font = font(op.size, op.weight); ctx.fillStyle = op.color; ctx.fillText(op.text, op.x, op.y); }
    else if (op.t === 'rule') { ctx.fillStyle = '#d1d5db'; ctx.fillRect(MARGIN, op.y, built.width - MARGIN * 2, 1.5); }
    else if (op.t === 'photo') ctx.drawImage(op.photo.source, op.x, op.y, op.w, op.h);
    else if (op.t === 'date') {
      ctx.font = font(B * 0.95, 600);
      if (bubbles) {
        const w = ctx.measureText(op.text).width + 40;
        ctx.fillStyle = '#ffffff'; round(ctx, (built.width - w) / 2, op.y, w, op.h, op.h / 2); ctx.fill();
        ctx.fillStyle = '#54656f'; ctx.textAlign = 'center'; ctx.fillText(op.text, built.width / 2, op.y + op.h * 0.67); ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = ink; ctx.fillText(op.text, MARGIN, op.y + op.h * 0.62);
        ctx.fillStyle = '#d1d5db'; ctx.fillRect(MARGIN, op.y + op.h * 0.8, built.width - MARGIN * 2, 1.5);
      }
    } else if (op.t === 'system') {
      ctx.font = font(B * 0.82, 400, true);
      const widest = Math.max(...op.lines.map((line) => ctx.measureText(line).width));
      if (bubbles) { ctx.fillStyle = '#fff5c4'; round(ctx, (built.width - widest) / 2 - 18, op.y, widest + 36, op.h, 12); ctx.fill(); }
      ctx.fillStyle = bubbles ? '#54656f' : soft; ctx.textAlign = 'center';
      op.lines.forEach((line, n) => ctx.fillText(line, built.width / 2, op.y + Math.round(B * 0.4) + Math.round(B * 1.2) * (n + 0.85)));
      ctx.textAlign = 'left';
    } else if (op.t === 'bubble') {
      const padX = Math.round(B * 0.75), padY = Math.round(B * 0.5), nameH = Math.round(B * 1.2), timeH = Math.round(B * 1.1);
      const x = op.right ? built.width - MARGIN - op.w : MARGIN;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.12)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
      ctx.fillStyle = op.mine ? '#d9fdd3' : '#ffffff'; round(ctx, x, op.y, op.w, op.h, 14); ctx.fill(); ctx.restore();
      let cursor = op.y + padY;
      if (op.name) { ctx.font = font(B * 0.85, 700); ctx.fillStyle = op.color; ctx.fillText(op.name, x + padX, cursor + nameH * 0.78); cursor += nameH; }
      if (op.photo) { ctx.save(); round(ctx, x + padX, cursor, op.photoW, op.photoH, 8); ctx.clip(); ctx.drawImage(op.photo.source, x + padX, cursor, op.photoW, op.photoH); ctx.restore(); cursor += op.photoH + Math.round(B * 0.3); }
      ctx.font = font(B, 400, op.italic); ctx.fillStyle = op.italic ? soft : ink;
      if (op.notes > 0) paintNote(ctx, op.noteKind, x + padX, cursor, op.w - padX * 2, lineH * op.notes, B);
      op.lines.forEach((line, n) => { const note = n < op.notes; ctx.font = font(B, note ? 700 : 400, op.italic); ctx.fillStyle = op.italic ? soft : ink; write(ctx, built.marks, line, x + padX + (note ? noteIcon(B) : 0), cursor + lineH * (n + 0.74), B, note ? undefined : x + op.w - padX); });
      if (op.time) { ctx.font = font(B * 0.7); ctx.fillStyle = soft; ctx.textAlign = 'right'; ctx.fillText(op.time, x + op.w - padX, op.y + op.h - padY - timeH * 0.18); ctx.textAlign = 'left'; }
    } else {
      const numberW = numberWidth(look, B), left = MARGIN + numberW + timeWidth(look, B);
      ctx.font = font(B * 0.75); ctx.fillStyle = soft;
      if (op.number && op.first) ctx.fillText(op.number, MARGIN, op.y + lineH * 0.72);
      if (op.time) { ctx.fillText(op.time, MARGIN + numberW, op.y + lineH * 0.72); }
      if (op.name) { ctx.font = font(B * 0.95, 700); ctx.fillStyle = ink; ctx.fillText(`${op.name}: `, left, op.y + lineH * 0.74); }
      ctx.font = font(B * 0.95, 400, op.italic); ctx.fillStyle = op.italic ? soft : ink;
      if (op.notes > 0) paintNote(ctx, op.noteKind, left + op.nameW, op.y + 1, op.noteW, lineH * op.notes - 2, B);
      op.lines.forEach((line, n) => { const note = n < op.notes; ctx.font = font(B * 0.95, note ? 700 : 400, op.italic); ctx.fillStyle = op.italic ? soft : ink; write(ctx, built.marks, line, left + (note ? op.nameW + noteIcon(B) : n === 0 && op.name ? op.nameW : 0), op.y + lineH * (n + 0.74), B * 0.95); });
    }
  }
  if (look.pageNumbers) {
    ctx.font = font(14); ctx.fillStyle = soft;
    ctx.fillText(fit(ctx, built.title, built.width * 0.55), MARGIN, built.height - 30);
    ctx.textAlign = 'right'; ctx.fillText(labels.page.replace('{n}', String(index + 1)).replace('{total}', String(built.pages.length)), built.width - MARGIN, built.height - 30); ctx.textAlign = 'left';
  }
}

/** True for a line in Arabic, Urdu, Hebrew and other scripts written from right to left. */
const RIGHT_TO_LEFT = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;

/** Writes one line, with the marked words on yellow. A line written from right to left starts at the `right` edge when there is one. */
function write(ctx: CanvasRenderingContext2D, marks: string[], line: string, x: number, y: number, size: number, right?: number): void {
  const rtl = RIGHT_TO_LEFT.test(line), end = right ?? x + (rtl ? ctx.measureText(line).width : 0);
  if (marks.length > 0) {
    const lower = line.toLowerCase(), ink = ctx.fillStyle;
    ctx.fillStyle = '#ffff66';
    for (const word of marks) for (let at = lower.indexOf(word); at >= 0; at = lower.indexOf(word, at + word.length)) {
      const from = ctx.measureText(line.slice(0, at)).width;
      const to = ctx.measureText(line.slice(0, at + word.length)).width;
      ctx.fillRect((rtl ? end - to : x + from) - 1, y - size * 0.86, to - from + 2, size * 1.14);
    }
    ctx.fillStyle = ink;
  }
  if (!rtl) { ctx.fillText(line, x, y); return; }
  ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillText(line, end, y); ctx.direction = 'ltr'; ctx.textAlign = 'left';
}

/** Shortens text with "…" so it is no wider than `width`. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > width) out = out.slice(0, -1);
  return `${out}…`;
}

function paintSummary(ctx: CanvasRenderingContext2D, built: Built, B: number): void {
  const { summary, labels } = built;
  const W = built.width;
  ctx.fillStyle = '#111827'; ctx.font = font(40, 700); ctx.fillText(fit(ctx, built.title, W - MARGIN * 2), MARGIN, 150);
  ctx.fillStyle = '#6b7280'; ctx.font = font(20); ctx.fillText(labels.summaryTitle, MARGIN, 190);
  ctx.fillText(built.rangeText, MARGIN, 220);
  const boxes: [string, string][] = [[String(summary.total), labels.messages], [String(summary.days), labels.days], [summary.busiest ? formatDay(summary.busiest.day, false) : '-', summary.busiest ? labels.busiest.replace('{n}', String(summary.busiest.count)) : labels.busiest.replace('{n}', '0')]];
  const gap = 18, bw = (W - MARGIN * 2 - gap * 2) / 3;
  boxes.forEach(([big, small], n) => {
    const x = MARGIN + n * (bw + gap);
    ctx.fillStyle = built.look.style === 'bubbles' ? '#ffffff' : '#f3f4f6'; round(ctx, x, 270, bw, 120, 16); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = font(n === 2 ? 26 : 38, 700); ctx.fillText(fit(ctx, big, bw - 36), x + 18, 332);
    ctx.fillStyle = '#6b7280'; ctx.font = font(16); ctx.fillText(fit(ctx, small, bw - 36), x + 18, 366);
  });
  ctx.fillStyle = '#111827'; ctx.font = font(24, 700); ctx.fillText(labels.people, MARGIN, 460);
  const top = summary.people.slice(0, 8), most = Math.max(1, ...top.map((person) => person.count));
  top.forEach((person, n) => {
    const y = 500 + n * 84;
    ctx.fillStyle = '#111827'; ctx.font = font(19, 600); ctx.fillText(fit(ctx, built.look.hideNumbers ? maskNumbers(person.name) : person.name, W - MARGIN * 2 - 140), MARGIN, y + 20);
    ctx.fillStyle = '#6b7280'; ctx.textAlign = 'right'; ctx.font = font(18); ctx.fillText(String(person.count), W - MARGIN, y + 20); ctx.textAlign = 'left';
    ctx.fillStyle = '#e5e7eb'; round(ctx, MARGIN, y + 34, W - MARGIN * 2, 16, 8); ctx.fill();
    ctx.fillStyle = COLORS[n % COLORS.length]!; round(ctx, MARGIN, y + 34, Math.max(16, (W - MARGIN * 2) * person.count / most), 16, 8); ctx.fill();
  });
  void B;
}
