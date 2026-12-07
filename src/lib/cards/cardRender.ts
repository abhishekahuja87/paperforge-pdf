import { FONT_STACKS, readableOn, readableOnGradient, shade, tint, type ResumeFont } from '../careers/resumeTemplates';
import type { QrCode } from '../qr/encoder';
import { PAPER_COLOURS, isArtLayout, type CardFill, type CardFillChoice, type CardPaper, type CardTemplateSpec, type Marker } from './cardTemplates';
import { mixHex, paintArt, type Align3, type Bg, type Zone } from './cardArt';

/** Card size in pixels: 3.5 x 2 inches at 300 dpi. */
export const CARD_W = 1050;
export const CARD_H = 600;
const PAD = 64;
const QR_BASE = 150;

export type PhoneKind = 'call' | 'whatsapp' | 'both';

export interface CardData {
  name: string;
  title: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  /** What the business does, in one line (optional). */
  tagline: string;
  /** A second phone or WhatsApp number (optional). */
  phone2: string;
  /** What the first and second numbers are: a call number, a WhatsApp number or both. */
  phoneKind: PhoneKind;
  phone2Kind: PhoneKind;
  /** GSTIN, licence or registration number, typed with its label (optional). */
  taxId: string;
}

/** Every line of text on a card that can be switched off without losing what was typed. */
export type CardPart = 'name' | 'title' | 'company' | 'tagline' | 'phone' | 'phone2' | 'email' | 'website' | 'address' | 'taxId';
export type SizeKey = 'name' | 'title' | 'company' | 'tagline' | 'contacts' | 'qr';

/** The choices made on top of a design: they never change the design itself. */
export interface CardStyle {
  font: 'own' | ResumeFont;
  paper: CardPaper;
  fill: 'own' | CardFillChoice;
  caps: 'own' | 'on' | 'off';
  /** The short colour line under the name block. */
  rule: 'own' | 'on' | 'off';
  nameWeight: 'bold' | 'regular';
  /** The line under the company or shop name in italics. */
  italicLine: boolean;
  margin: 'tight' | 'normal' | 'roomy';
  /** What stands in front of each phone, email, web and address line. */
  icons: 'own' | Marker;
  /** Left and right swapped, for the designs with shapes. */
  mirror: boolean;
  /** The shapes and lines of the designs that have them. */
  art: boolean;
  /** The second colour of the designs with shapes: 'own' or a hex colour. */
  second: string;
  /** A paper colour chosen with a colour pair: 'own' or a hex colour. */
  page: string;
  /** Size of each part in percent of the design's own size. */
  sizes: Record<SizeKey, number>;
  hidden: Partial<Record<CardPart, boolean>>;
}
export const SIZE_MIN = 60;
export const SIZE_MAX = 150;
export const DEFAULT_STYLE: CardStyle = { font: 'own', paper: 'own', fill: 'own', caps: 'own', rule: 'own', nameWeight: 'bold', italicLine: false, margin: 'normal', icons: 'own', mirror: false, art: true, second: 'own', page: 'own', sizes: { name: 100, title: 100, company: 100, tagline: 100, contacts: 100, qr: 100 }, hidden: {} };

type Ctx = CanvasRenderingContext2D;
type Align = 'left' | 'center';

const setFont = (ctx: Ctx, weight: number | string, size: number, family: string, italic = false) => { ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`; };

interface LineOptions { align: CanvasTextAlign; color: string; weight: number | string; size: number; family: string; maxW: number; tracking?: number; italic?: boolean }

/** Draws one line of text, shrinking the font until it fits the width. Spaced capitals are drawn letter by letter. */
function line(ctx: Ctx, text: string, x: number, y: number, o: LineOptions) {
  if (!text) return;
  let size = o.size;
  const spacing = (px: number) => (o.tracking ? o.tracking * (px / o.size) : 0);
  const width = (px: number) => { setFont(ctx, o.weight, px, o.family, o.italic); const chars = Array.from(text); return o.tracking ? chars.reduce((sum, ch) => sum + ctx.measureText(ch).width + spacing(px), -spacing(px)) : ctx.measureText(text).width; };
  while (size > 14 && width(size) > o.maxW) size -= 2;
  setFont(ctx, o.weight, size, o.family, o.italic);
  ctx.fillStyle = o.color;
  if (!o.tracking) { ctx.textAlign = o.align; ctx.fillText(text, x, y); return; }
  ctx.textAlign = 'left';
  let at = o.align === 'center' ? x - width(size) / 2 : o.align === 'right' ? x - width(size) : x;
  for (const ch of Array.from(text)) { ctx.fillText(ch, at, y); at += ctx.measureText(ch).width + spacing(size); }
}

/**
 * Like `line`, but a name with spaces that is too wide for the space goes on a second line before it is shrunk, so a bigger size
 * keeps showing as a bigger size. Returns the baseline of the last line drawn.
 */
function lineWrapped(ctx: Ctx, text: string, x: number, y: number, o: LineOptions): number {
  if (!text) return y;
  const words = text.split(/\s+/);
  const wide = (value: string) => { setFont(ctx, o.weight, o.size, o.family, o.italic); const chars = Array.from(value); return o.tracking ? chars.reduce((sum, ch) => sum + ctx.measureText(ch).width + o.tracking!, -o.tracking) : ctx.measureText(value).width; };
  if (words.length < 2 || wide(text) <= o.maxW) { line(ctx, text, x, y, o); return y; }
  const cut = Math.ceil(words.length / 2);
  const second = y + o.size * 1.12;
  line(ctx, words.slice(0, cut).join(' '), x, y, o);
  line(ctx, words.slice(cut).join(' '), x, second, o);
  return second;
}

/** The fill style for an area: the accent, or a gradient, metallic, blend or glow of it. */
function fillStyleFor(ctx: Ctx, fill: CardFill, accent: string, second: string, x: number, y: number, w: number, h: number): string | CanvasGradient {
  if (fill === 'solid') return accent;
  if (fill === 'r') {
    const glow = ctx.createRadialGradient(x + w * 0.35, y + h * 0.35, 0, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.75);
    glow.addColorStop(0, shade(accent, 0.3)); glow.addColorStop(1, shade(accent, -0.5));
    return glow;
  }
  const gradient = fill === 'h' ? ctx.createLinearGradient(x, y, x + w, y) : fill === 'v' ? ctx.createLinearGradient(x, y, x, y + h) : ctx.createLinearGradient(x, y, x + w, y + h);
  if (fill === 'm') {
    [[0, -0.32], [0.28, 0.38], [0.5, 0], [0.74, 0.3], [1, -0.42]].forEach(([at, by]) => gradient.addColorStop(at!, by === 0 ? accent : shade(accent, by!)));
  } else if (fill === 'g') {
    gradient.addColorStop(0, accent); gradient.addColorStop(1, second);
  } else {
    gradient.addColorStop(0, shade(accent, 0.22)); gradient.addColorStop(1, shade(accent, -0.38));
  }
  return gradient;
}

/** Sets the context fill to the colour or gradient for an area. */
function paintFill(ctx: Ctx, fill: CardFill, accent: string, second: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = fillStyleFor(ctx, fill, accent, second, x, y, w, h);
}

const onFill = (fill: CardFill, accent: string, second: string) => (fill === 'solid' ? readableOn(accent) : fill === 'g' ? readableOnGradient(accent, second) : fill === 'm' ? readableOnGradient(shade(accent, 0.38), shade(accent, -0.42)) : fill === 'r' ? readableOnGradient(shade(accent, 0.3), shade(accent, -0.5)) : readableOnGradient(shade(accent, 0.22), shade(accent, -0.38)));
const PHONE_JOIN = '   •   ';
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]?.toUpperCase() ?? '').join('') || '·';
const phonesOf = (d: CardData) => [d.phone, d.phone2].map((item) => item.trim()).filter(Boolean).join(PHONE_JOIN);

type Kind = 'phone' | 'whatsapp' | 'email' | 'web' | 'address' | 'id';
interface ContactPart { text: string; kinds: Kind[] }
export interface ContactRow { kinds: Kind[]; text: string; parts?: ContactPart[] }
const kindsOf = (kind: PhoneKind | undefined): Kind[] => (kind === 'whatsapp' ? ['whatsapp'] : kind === 'both' ? ['phone', 'whatsapp'] : ['phone']);
/** "Phone", "WhatsApp" or "Phone / WhatsApp", for the layout that labels each detail. */
const phoneLabel = (d: CardData): string => {
  const all = new Set<Kind>([...(d.phone.trim() ? kindsOf(d.phoneKind) : []), ...(d.phone2.trim() ? kindsOf(d.phone2Kind) : [])]);
  return all.has('phone') && all.has('whatsapp') ? 'Phone / WhatsApp' : all.has('whatsapp') ? 'WhatsApp' : 'Phone';
};
export const contactRows = (d: CardData): ContactRow[] => {
  const parts: ContactPart[] = [{ text: d.phone.trim(), kinds: kindsOf(d.phoneKind) }, { text: d.phone2.trim(), kinds: kindsOf(d.phone2Kind) }].filter((part) => part.text);
  const rows: ContactRow[] = [];
  if (parts.length) rows.push({ kinds: Array.from(new Set(parts.flatMap((part) => part.kinds))), text: parts.map((part) => part.text).join(PHONE_JOIN), parts });
  ([['email', d.email], ['web', d.website], ['address', d.address], ['id', d.taxId]] as [Kind, string][]).forEach(([kind, text]) => { if (text.trim()) rows.push({ kinds: [kind], text: text.trim() }); });
  return rows;
};
export const cardContactLines = (d: CardData) => contactRows(d).map((row) => row.text);

interface ListOptions { x: number; bottom: number; mid?: number; span?: number; align: Align3; ink: string; marker: Marker; markFill: string; markInk: string; dot: string; family: string; maxW: number; size: number; top?: number }

/**
 * Contact lines stacked upwards from `bottom` (or centred on `mid`), each with the chosen marker. The gap shrinks, down to a limit, so
 * the stack does not run into what is above it. A line that is too wide for the space (a long address) goes on two lines.
 */
function contactList(ctx: Ctx, rawRows: ContactRow[], o: ListOptions) {
  setFont(ctx, 400, o.size, o.family);
  const icons = o.marker === 'round' || o.marker === 'square' || o.marker === 'outline';
  const slots = Math.max(1, ...rawRows.map((row) => row.kinds.length));
  const leadFor = (size: number) => (o.marker === 'none' ? 0 : icons ? (size * 1.44 + 6) * slots - 6 + 14 : 28);
  const avail = o.maxW - leadFor(o.size);
  // Two phone numbers share a line while they fit; when they do not, each gets its own line instead of shrinking both.
  const rows = rawRows.flatMap((row) => (row.parts && row.parts.length > 1 && ctx.measureText(row.text).width > avail ? row.parts.map((part) => ({ kinds: part.kinds, text: part.text })) : [row]));
  const items = rows.map((row) => {
    const words = row.text.split(/\s+/);
    if (ctx.measureText(row.text).width <= avail * 1.2 || words.length < 2) return { kinds: row.kinds, lines: [row.text] };
    let best = 1;
    let bestGap = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const gap = Math.abs(ctx.measureText(words.slice(0, i).join(' ')).width - ctx.measureText(words.slice(i).join(' ')).width);
      if (gap < bestGap) { bestGap = gap; best = i; }
    }
    return { kinds: row.kinds, lines: [words.slice(0, best).join(' '), words.slice(best).join(' ')] };
  });
  // One size for every line, so the list looks even: the largest size at which the widest line still fits.
  let px = o.size;
  setFont(ctx, 400, px, o.family);
  while (px > 14 && items.some((item) => item.lines.some((text) => ctx.measureText(text).width > o.maxW - leadFor(px)))) { px -= 1; setFont(ctx, 400, px, o.family); }
  const tall = items.reduce((sum, item) => sum + item.lines.length - 1, 0);
  const space = o.top !== undefined && o.top >= 0 ? o.bottom - o.top - o.size * 0.8 : o.span !== undefined ? o.span : -1;
  // When the space above is too small for the lines even at their closest, the size comes down a little more.
  while (space >= 0 && px > 14 && (items.length - 1) * px * (icons ? 1.3 : 1.12) + tall * px * 1.18 > space) px -= 1;
  const r = px * 0.72;
  const lead = leadFor(px);
  const lh = px * 1.18;
  const extra = tall * lh;
  const natural = icons ? Math.max(r * 2 + 12, 40 * (px / 24)) : (items.length > 4 ? 34 : 40) * (px / 24);
  let gap = natural;
  const room = o.top !== undefined && o.top >= 0 ? o.bottom - o.top - px * 0.8 : o.span !== undefined ? o.span : -1;
  if (room >= 0 && items.length > 1) gap = Math.max(natural * 0.58, Math.min(natural, (room - extra) / (items.length - 1)));
  gap = Math.max(gap, px * (icons ? 1.3 : 1.12));
  const bottom = o.mid !== undefined ? o.mid + ((items.length - 1) * gap + extra) / 2 + px * 0.3 : o.bottom;
  let last = bottom;
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!;
    const first = last - (item.lines.length - 1) * lh;
    const widest = Math.max(...item.lines.map((text) => ctx.measureText(text).width));
    const total = lead + widest;
    const start = o.align === 'center' ? o.x - total / 2 : o.align === 'right' ? o.x - total : o.x;
    const cy = first - px * 0.33 + ((item.lines.length - 1) * lh) / 2;
    const atRight = o.align === 'right';
    if (o.marker === 'dot') {
      ctx.fillStyle = o.dot; ctx.beginPath(); ctx.arc(atRight ? start + total - 6 : start + 6, cy, Math.max(3, px * 0.2), 0, Math.PI * 2); ctx.fill();
    } else if (icons) {
      item.kinds.forEach((kind, n) => icon(ctx, kind, atRight ? start + total - r - n * (r * 2 + 6) : start + r + n * (r * 2 + 6), cy, r, o.marker === 'round' ? 'circle' : o.marker === 'square' ? 'square' : 'outline', o.markFill, o.markInk));
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = o.ink;
    setFont(ctx, 400, px, o.family);
    item.lines.forEach((text, n) => ctx.fillText(text, atRight ? start : start + lead, first + n * lh));
    last = first - gap;
  }
}

/** Splits the contact lines into two columns, the first one longer when there is an odd one. */
function twoColumns(ctx: Ctx, rows: ContactRow[], left: number, right: number, bottom: number, o: Omit<ListOptions, 'x' | 'bottom' | 'maxW' | 'align'>, pad: number) {
  const half = Math.ceil(rows.length / 2);
  contactList(ctx, rows.slice(0, half), { ...o, x: left, bottom, align: 'left', maxW: right - left - 20 });
  contactList(ctx, rows.slice(half), { ...o, x: right, bottom, align: 'left', maxW: CARD_W - pad - right });
}

/** A value on up to two lines inside a width, with a small label above it. */
function labelled(ctx: Ctx, label: string, value: string, x: number, y: number, width: number, o: { label: string; ink: string; family: string; size: number }): void {
  setFont(ctx, 700, 17, o.family);
  ctx.textAlign = 'left';
  ctx.fillStyle = o.label;
  ctx.fillText(label.toUpperCase(), x, y);
  setFont(ctx, 400, o.size, o.family);
  const rows: string[] = [];
  let current = '';
  if (value.includes(PHONE_JOIN)) rows.push(...value.split(PHONE_JOIN).slice(0, -1));
  for (const word of (value.includes(PHONE_JOIN) ? value.split(PHONE_JOIN).slice(-1)[0]! : value).split(/\s+/)) {
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > width && rows.length < 1) { rows.push(current); current = word; } else current = next;
  }
  rows.push(current);
  let size = o.size;
  while (size > 15 && rows.some((row) => ctx.measureText(row).width > width)) { size -= 1; setFont(ctx, 400, size, o.family); }
  ctx.fillStyle = o.ink;
  rows.forEach((row, index) => ctx.fillText(row, x, y + size * 1.3 + index * size * 1.2));
}

/** A small icon in a circle, a rounded square or an outline: phone, email, web, address or number. */
function icon(ctx: Ctx, kind: Kind, cx: number, cy: number, r: number, shape: 'circle' | 'square' | 'outline', fill: string, ink: string): void {
  const glyph = shape === 'outline' ? fill : ink;
  ctx.fillStyle = fill; ctx.strokeStyle = fill;
  ctx.beginPath();
  if (shape === 'square') ctx.roundRect(cx - r, cy - r, r * 2, r * 2, r * 0.28); else ctx.arc(cx, cy, shape === 'outline' ? r - 1.5 : r, 0, Math.PI * 2);
  if (shape === 'outline') { ctx.lineWidth = Math.max(2, r / 8); ctx.stroke(); } else ctx.fill();
  ctx.strokeStyle = glyph; ctx.fillStyle = glyph; ctx.lineWidth = Math.max(1.6, r / 9); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const u = r / 18;
  ctx.beginPath();
  if (kind === 'phone') { ctx.roundRect(cx - 5.5 * u, cy - 9 * u, 11 * u, 18 * u, 2.5 * u); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy + 6 * u, 1.2 * u, 0, Math.PI * 2); ctx.fill(); }
  else if (kind === 'whatsapp') { ctx.arc(cx, cy - 0.5 * u, 8 * u, 0, Math.PI * 2); ctx.moveTo(cx - 6 * u, cy + 5 * u); ctx.lineTo(cx - 9.5 * u, cy + 10 * u); ctx.lineTo(cx - 3 * u, cy + 7.4 * u); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - 3.2 * u, cy - 3.4 * u); ctx.quadraticCurveTo(cx - 3.2 * u, cy + 2.2 * u, cx + 3.4 * u, cy + 3.4 * u); ctx.stroke(); }
  else if (kind === 'email') { ctx.rect(cx - 9 * u, cy - 6 * u, 18 * u, 12 * u); ctx.moveTo(cx - 9 * u, cy - 6 * u); ctx.lineTo(cx, cy + 1 * u); ctx.lineTo(cx + 9 * u, cy - 6 * u); ctx.stroke(); }
  else if (kind === 'web') { ctx.arc(cx, cy, 8.5 * u, 0, Math.PI * 2); ctx.moveTo(cx - 8.5 * u, cy); ctx.lineTo(cx + 8.5 * u, cy); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, cy, 3.6 * u, 8.5 * u, 0, 0, Math.PI * 2); ctx.stroke(); }
  else if (kind === 'address') { ctx.arc(cx, cy - 3 * u, 6 * u, Math.PI * 0.85, Math.PI * 0.15); ctx.lineTo(cx, cy + 9 * u); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy - 3 * u, 2 * u, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.rect(cx - 8 * u, cy - 6 * u, 16 * u, 12 * u); ctx.moveTo(cx - 4 * u, cy - 1 * u); ctx.lineTo(cx + 4 * u, cy - 1 * u); ctx.moveTo(cx - 4 * u, cy + 3 * u); ctx.lineTo(cx + 2 * u, cy + 3 * u); ctx.stroke(); }
}

function drawQr(ctx: Ctx, qr: QrCode, x: number, y: number, size: number) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 10);
  ctx.fill();
  const inner = size - 20;
  const cell = inner / qr.size;
  ctx.fillStyle = '#000000';
  for (let row = 0; row < qr.size; row += 1) {
    for (let col = 0; col < qr.size; col += 1) {
      if (!qr.modules[row][col]) continue;
      const x0 = Math.round(x + 10 + col * cell);
      const y0 = Math.round(y + 10 + row * cell);
      ctx.fillRect(x0, y0, Math.round(x + 10 + (col + 1) * cell) - x0, Math.round(y + 10 + (row + 1) * cell) - y0);
    }
  }
}

/** The second colour a design starts with, for the picker. */
export const resolveSecond = (spec: CardTemplateSpec, accent: string): string => (spec.second === 'tint' ? mixHex(accent, '#ffffff', 0.55) : spec.second === 'dark' || !spec.second ? shade(accent, -0.38) : spec.second);

/** The design with the user's font, paper, fill and capitals applied. */
export function resolveDesign(spec: CardTemplateSpec, style: CardStyle): CardTemplateSpec {
  const gradientOf: Partial<Record<CardTemplateSpec['layout'], CardFill>> = { 'top-band': 'h', shop: 'h' };
  const fill: CardFill = style.fill === 'own' ? spec.fill : style.fill === 'solid' ? 'solid' : style.fill === 'metal' ? 'm' : style.fill === 'blend' ? 'g' : style.fill === 'glow' ? 'r' : (gradientOf[spec.layout] ?? (isArtLayout(spec.layout) ? 'd' : spec.fill));
  return {
    ...spec,
    font: style.font === 'own' ? spec.font : style.font,
    page: style.paper !== 'own' ? PAPER_COLOURS[style.paper] : style.page !== 'own' ? style.page : spec.page,
    fill,
    caps: style.caps === 'own' ? spec.caps : style.caps === 'on',
  };
}

/** The details with every switched-off line emptied, so no layout has to know about it. */
export function visibleDetails(data: CardData, hidden: CardStyle['hidden']): CardData {
  const next = { ...data };
  (Object.keys(hidden) as CardPart[]).forEach((part) => { if (hidden[part]) next[part] = ''; });
  return next;
}

/** Paints a whole card at 1050 x 600 from the top left corner of the context. */
export function drawCard(ctx: Ctx, design: CardTemplateSpec, details: CardData, accent: string, qr: QrCode | null, style: CardStyle = DEFAULT_STYLE): void {
  const spec = resolveDesign(design, style);
  const data = visibleDetails(details, style.hidden);
  const k = (key: SizeKey) => (style.sizes[key] ?? 100) / 100;
  const family = FONT_STACKS[spec.font];
  const W = CARD_W;
  const H = CARD_H;
  const qs = Math.round(QR_BASE * k('qr'));
  const accentColour = spec.colour ? accent : spec.accent;
  const nameText = spec.caps ? data.name.trim().toUpperCase() : data.name.trim();
  const name = data.name.trim();
  const title = data.title.trim();
  const company = data.company.trim().toUpperCase();
  const tagline = data.tagline.trim();
  const contactSize = 24 * k('contacts');
  const pad = Math.round(PAD * ({ tight: 0.75, normal: 1, roomy: 1.25 })[style.margin]);
  const showRule = style.rule === 'own' ? !!spec.rule : style.rule === 'on';
  const nameWeight = style.nameWeight === 'regular' ? 400 : 700;
  const italic = style.italicLine;
  const marker: Marker = style.icons === 'own' ? (spec.marker ?? 'dot') : style.icons;
  const secondColour = style.second !== 'own' ? style.second : resolveSecond(spec, accentColour);
  /** The colour a marker is drawn in on a background: the accent, or the readable colour when the background is the accent. */
  const accentOn = (bg: string) => (bg === accentColour ? tint(readableOn(bg), 0.92) : readableOn(bg) === readableOn(accentColour) ? shade(accentColour, readableOn(bg) === '#111111' ? -0.5 : 0.55) : accentColour);
  const markerColours = (bg: string) => { const fill = bg === accentColour ? readableOn(accentColour) : accentOn(bg); return { markFill: fill, markInk: bg === accentColour ? accentColour : readableOn(fill) }; };

  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = spec.page;
  ctx.fillRect(0, 0, W, H);

  const pageInk = readableOn(spec.page);
  // An accent that is too close to the paper (yellow on white, navy on black) is pushed away from it when it is used as text.
  const accentText = pageInk === readableOn(accentColour) ? shade(accentColour, pageInk === '#111111' ? -0.5 : 0.55) : accentColour;
  let ink = pageInk;
  let titleColour = accentText;
  let dot = accentText;
  let x = pad;
  let align: Align = 'left';
  let nameBase = 170;
  let rightEdge = W - pad;
  let qrAt = { x: W - pad - qs, y: H - pad - qs };
  let ruleColour = accentColour;
  let contactsBottom = H - pad;
  let companyColour = ink;
  /** The layout drew its own name block and contacts. */
  let own = false;
  let contactLines = contactRows(data);
  let blockBottom = 0;

  /** Name, title, company and tagline, one under the other, each below the one before. Lines that are empty take no room. Returns the last baseline. */
  const flow = (fx: number, fy: number, fAlign: CanvasTextAlign, maxW: number, colours: { name: string; title: string; company: string; tag: string }, o: { nameSize?: number; skipCompany?: boolean; wrap?: boolean } = {}): number => {
    let y = fy;
    const nameSize = (o.nameSize ?? spec.nameSize ?? 66) * k('name');
    const titleSize = (spec.titleCaps ? 25 : 30) * k('title');
    const companySize = 26 * k('company');
    const tagSize = 24 * k('tagline');
    const words = nameText.split(/\s+/).filter(Boolean);
    if (o.wrap && words.length > 1 && (setFont(ctx, nameWeight, nameSize, family), ctx.measureText(nameText).width + (spec.tracking ?? 0) * nameText.length > maxW)) {
      // A name too wide for the space goes on two lines instead of shrinking.
      const cut = Math.ceil(words.length / 2);
      line(ctx, words.slice(0, cut).join(' '), fx, y, { align: fAlign, color: colours.name, weight: nameWeight, size: nameSize, family, maxW, tracking: spec.tracking });
      y += nameSize * 0.98;
      line(ctx, words.slice(cut).join(' '), fx, y, { align: fAlign, color: colours.name, weight: nameWeight, size: nameSize, family, maxW, tracking: spec.tracking });
    } else line(ctx, nameText, fx, y, { align: fAlign, color: colours.name, weight: nameWeight, size: nameSize, family, maxW, tracking: spec.tracking });
    if (title) { y += titleSize + 18; line(ctx, spec.titleCaps ? title.toUpperCase() : title, fx, y, { align: fAlign, color: colours.title, weight: 400, size: titleSize, family, maxW, tracking: spec.titleCaps ? 3 : 0 }); }
    if (company && !o.skipCompany) { y += companySize + 20; y = lineWrapped(ctx, company, fx, y, { align: fAlign, color: colours.company, weight: 700, size: companySize, family, maxW }); }
    if (tagline && !o.skipCompany) { y += tagSize + 12; line(ctx, tagline, fx, y, { align: fAlign, color: tint(ink, 0.72), weight: 400, size: tagSize, family, maxW, italic }); }
    return y;
  };

  switch (spec.layout) {
    case 'plain':
    case 'center': {
      if (spec.layout === 'center') { align = 'center'; x = W / 2; nameBase = 190; }
      if (spec.bar) { ctx.fillStyle = accentColour; ctx.fillRect(0, 0, 18, H); x = pad + 28; }
      if (spec.frame) { ctx.strokeStyle = tint(accentColour, 0.7); ctx.lineWidth = 2; ctx.strokeRect(22, 22, W - 44, H - 44); }
      break;
    }
    case 'top-band': {
      const bandInk = onFill(spec.fill, accentColour, secondColour);
      paintFill(ctx, spec.fill, accentColour, secondColour, 0, 0, W, 250);
      ctx.fillRect(0, 0, W, 250);
      line(ctx, nameText, x, 130, { align, color: bandInk, weight: nameWeight, size: 64 * k('name'), family, maxW: W - pad * 2, tracking: spec.tracking });
      line(ctx, title, x, 130 + 30 * k('title') + 24, { align, color: tint(bandInk, 0.88), weight: 400, size: 30 * k('title'), family, maxW: W - pad * 2 });
      let y = 326;
      if (company) line(ctx, company, x, y, { align, color: accentText, weight: 700, size: 28 * k('company'), family, maxW: W - pad * 2 - (qr ? qs + 40 : 0) });
      if (tagline) { y += 24 * k('tagline') + 12; line(ctx, tagline, x, y, { align, color: tint(ink, 0.72), weight: 400, size: 24 * k('tagline'), family, maxW: W - pad * 2 - (qr ? qs + 40 : 0), italic }); }
      if (showRule) { ctx.fillStyle = ruleColour; ctx.fillRect(x, y + 20, 90, 4); y += 24; }
      blockBottom = y;
      own = true;
      break;
    }
    case 'stack': {
      // A very large name on two lines, then the rest in small spaced capitals.
      own = true;
      if (spec.bar) { ctx.fillStyle = accentColour; ctx.fillRect(0, 0, 22, H); }
      x = pad + 30;
      const room = W - x - pad - (qr ? qs + 30 : 0);
      const words = nameText.split(/\s+/).filter(Boolean);
      const last = words.length > 1 ? words.pop()! : '';
      const first = words.join(' ');
      const big = 84 * k('name');
      let y = 120 + big * 0.55;
      if (first) line(ctx, first, x, y, { align: 'left', color: ink, weight: style.nameWeight === 'regular' ? 400 : 800, size: big, family, maxW: room });
      if (last) { y += big * 0.92; line(ctx, last, x, y, { align: 'left', color: accentText, weight: style.nameWeight === 'regular' ? 400 : 800, size: big, family, maxW: room }); }
      const titleSize = 25 * k('title');
      if (title) { y += titleSize + 26; line(ctx, title.toUpperCase(), x, y, { align: 'left', color: ink, weight: 400, size: titleSize, family, maxW: room, tracking: 4 }); }
      if (company) { y += 26 * k('company') + 14; line(ctx, company, x, y, { align: 'left', color: accentText, weight: 700, size: 26 * k('company'), family, maxW: room }); }
      if (tagline) { y += 24 * k('tagline') + 10; line(ctx, tagline, x, y, { align: 'left', color: tint(ink, 0.72), weight: 400, size: 24 * k('tagline'), family, maxW: room, italic }); }
      blockBottom = y;
      rightEdge = W - pad;
      break;
    }
    case 'icons': {
      // Name block on the left, then each way of reaching you with its own round icon.
      own = true;
      ctx.fillStyle = tint(accentColour, 0.1);
      ctx.beginPath(); ctx.arc(W - 70, 40, 240, 0, Math.PI * 2); ctx.fill();
      const room = W - pad * 2 - (qr ? qs + 30 : 0);
      blockBottom = flow(x, 130, 'left', room, { name: ink, title: titleColour, company: companyColour, tag: ink });
      contactList(ctx, contactRows(data), { x, bottom: H - pad + 4, align: 'left', ink, marker: style.icons === 'own' ? 'round' : style.icons, ...markerColours(spec.page), dot, family, maxW: room, size: contactSize + 2, top: blockBottom + 16 });
      contactsBottom = -1;
      qrAt = { x: W - pad - qs, y: H - pad - qs };
      break;
    }
    case 'shop': {
      // The shop's name is the big line on a colour band; the owner, contacts and address follow.
      own = true;
      const bandInk = onFill(spec.fill, accentColour, secondColour);
      paintFill(ctx, spec.fill, accentColour, secondColour, 0, 0, W, 232);
      ctx.fillRect(0, 0, W, 232);
      line(ctx, data.company.trim() || name, W / 2, tagline ? 118 : 138, { align: 'center', color: bandInk, weight: 800, size: 72 * k('company'), family, maxW: W - pad * 2 });
      line(ctx, tagline, W / 2, 184, { align: 'center', color: tint(bandInk, 0.9), weight: 400, size: 29 * k('tagline'), family, maxW: W - pad * 2, italic });
      const room = W - pad * 2 - (qr ? qs + 40 : 0);
      line(ctx, nameText, x, 312, { align: 'left', color: ink, weight: nameWeight, size: 46 * k('name'), family, maxW: room, tracking: spec.tracking });
      line(ctx, title, x, 312 + 28 * k('title') + 12, { align: 'left', color: titleColour, weight: 400, size: 28 * k('title'), family, maxW: room });
      ctx.fillStyle = accentColour;
      ctx.fillRect(0, H - 62, W, 62);
      line(ctx, data.address.trim(), W / 2, H - 22, { align: 'center', color: bandInk, weight: 400, size: 25 * k('contacts'), family, maxW: W - pad * 2 });
      contactLines = contactRows(data).filter((row) => !row.kinds.includes('address'));
      contactsBottom = H - 62 - 26;
      blockBottom = 312 + 28 * k('title') + 12;
      qrAt = { x: W - pad - qs, y: 262 };
      rightEdge = W - pad;
      break;
    }
    case 'sign': {
      // Framed like a shop sign: the name in spaced capitals, a divider, then everything centred, the phone number largest.
      own = true;
      ctx.strokeStyle = accentColour; ctx.lineWidth = 6; ctx.strokeRect(22, 22, W - 44, H - 44);
      ctx.lineWidth = 2; ctx.strokeRect(38, 38, W - 76, H - 76);
      const room = W - 190 - (qr ? qs - 40 : 0);
      const mid = W / 2;
      line(ctx, (data.company.trim() || name).toUpperCase(), mid, 128, { align: 'center', color: ink, weight: 700, size: 58 * k('company'), family, maxW: room, tracking: spec.tracking });
      ctx.fillStyle = accentColour; ctx.fillRect(mid - 150, 158, 128, 2); ctx.fillRect(mid + 22, 158, 128, 2);
      ctx.beginPath(); ctx.moveTo(mid, 148); ctx.lineTo(mid + 10, 159); ctx.lineTo(mid, 170); ctx.lineTo(mid - 10, 159); ctx.closePath(); ctx.fill();
      let y = 158;
      if (tagline) { y = 212; line(ctx, tagline, mid, y, { align: 'center', color: tint(ink, 0.75), weight: 400, size: 28 * k('tagline'), family, maxW: room, italic: true }); }
      y = Math.max(y + 56, 270);
      if (name && data.company.trim()) { line(ctx, nameText, mid, y, { align: 'center', color: ink, weight: nameWeight, size: 38 * k('name'), family, maxW: room }); y += 36 * k('title') + 8; }
      if (title) { line(ctx, title, mid, y, { align: 'center', color: accentText, weight: 400, size: 26 * k('title'), family, maxW: room }); y += 26 * k('contacts') + 30; }
      const phones = phonesOf(data);
      if (phones) { line(ctx, phones, mid, y, { align: 'center', color: ink, weight: 700, size: 34 * k('contacts'), family, maxW: room }); y += 34 * k('contacts') + 14; }
      [data.email, data.website].map((item) => item.trim()).filter(Boolean).forEach((text) => { line(ctx, text, mid, y, { align: 'center', color: ink, weight: 400, size: contactSize, family, maxW: room }); y += contactSize + 12; });
      const foot = [data.address.trim(), data.taxId.trim()].filter(Boolean);
      foot.forEach((text, index) => line(ctx, text, mid, H - 66 - (foot.length - 1 - index) * (contactSize + 10), { align: 'center', color: tint(ink, 0.85), weight: 400, size: contactSize, family, maxW: room }));
      contactsBottom = -1;
      qrAt = { x: W - 62 - qs, y: H - 62 - qs };
      break;
    }
    case 'corp': {
      // The company on top, a hairline, the person, then the details in two columns.
      own = true;
      ctx.fillStyle = accentColour;
      ctx.fillRect(0, 0, W, 14);
      const room = W - pad * 2 - (qr ? qs + 40 : 0);
      line(ctx, company, x, 84, { align: 'left', color: accentText, weight: 700, size: 27 * k('company'), family, maxW: room });
      const under = tagline ? 84 + 24 * k('tagline') + 10 : 84;
      line(ctx, tagline, x, under, { align: 'left', color: tint(ink, 0.72), weight: 400, size: 24 * k('tagline'), family, maxW: room, italic });
      ctx.fillStyle = tint(ink, 0.16);
      ctx.fillRect(pad, under + 24, W - pad * 2, 2);
      blockBottom = flow(x, 226, 'left', room, { name: ink, title: titleColour, company: companyColour, tag: ink }, { nameSize: 62, skipCompany: true });
      qrAt = { x: W - pad - qs, y: 150 };
      twoColumns(ctx, contactRows(data), pad, 540, H - pad, { ink, marker, ...markerColours(spec.page), dot, family, size: contactSize, top: blockBottom + 20 }, pad);
      contactsBottom = -1;
      break;
    }
    case 'monogram': {
      // A square mark with the company's initials, the company beside it, then the person and the details.
      own = true;
      const box = 124;
      ctx.strokeStyle = accentColour;
      ctx.lineWidth = 4;
      ctx.strokeRect(pad, 56, box, box);
      line(ctx, initials(data.company.trim() || name), pad + box / 2, 56 + box / 2 + 20, { align: 'center', color: accentColour, weight: 700, size: 58, family, maxW: box - 24 });
      const room = W - pad * 2 - box - 36 - (qr ? qs + 30 : 0);
      line(ctx, company || nameText, pad + box + 36, 116, { align: 'left', color: ink, weight: 700, size: 34 * k('company'), family, maxW: room });
      line(ctx, tagline, pad + box + 36, 116 + 24 * k('tagline') + 22, { align: 'left', color: tint(ink, 0.72), weight: 400, size: 25 * k('tagline'), family, maxW: room, italic });
      ctx.fillStyle = accentColour;
      ctx.fillRect(pad, 222, W - pad * 2, 2);
      line(ctx, nameText, x, 316, { align: 'left', color: ink, weight: nameWeight, size: 60 * k('name'), family, maxW: W - pad * 2, tracking: spec.tracking });
      line(ctx, title, x, 316 + 29 * k('title') + 17, { align: 'left', color: accentText, weight: 400, size: 29 * k('title'), family, maxW: W - pad * 2 });
      blockBottom = 316 + 29 * k('title') + 17;
      qrAt = { x: W - pad - qs, y: 38 };
      twoColumns(ctx, contactRows(data), pad, 540, H - pad, { ink, marker, ...markerColours(spec.page), dot, family, size: contactSize, top: blockBottom + 20 }, pad);
      contactsBottom = -1;
      break;
    }
    case 'split': {
      // The person on the left; the details, each with a label, in a tinted panel on the right.
      own = true;
      const panel = 600;
      ctx.fillStyle = shade(accentColour, 0.9);
      ctx.fillRect(panel, 0, W - panel, H);
      ctx.fillStyle = accentColour;
      ctx.fillRect(panel, 0, 8, H);
      const room = panel - pad - 44;
      line(ctx, company, x, 96, { align: 'left', color: accentText, weight: 700, size: 25 * k('company'), family, maxW: room });
      line(ctx, tagline, x, 96 + 24 * k('tagline') + 10, { align: 'left', color: tint(ink, 0.72), weight: 400, size: 24 * k('tagline'), family, maxW: room, italic });
      blockBottom = flow(x, 224, 'left', room, { name: ink, title: titleColour, company: companyColour, tag: ink }, { nameSize: 58, skipCompany: true });
      const rows = ([[phoneLabel(data), phonesOf(data)], ['Email', data.email], ['Web', data.website], ['Address', data.address], ['Reg.', data.taxId]] as [string, string][]).map(([label, value]) => [label, value.trim()] as [string, string]).filter(([, value]) => value);
      const gapY = Math.min(92, 440 / Math.max(1, rows.length));
      rows.forEach(([label, value], index) => labelled(ctx, label, value, panel + 44, 84 + index * gapY, W - panel - 44 - pad + 12, { label: accentText, ink: '#111111', family, size: contactSize - 1 }));
      qrAt = { x: pad, y: H - pad - qs };
      contactsBottom = -1;
      break;
    }
    default: {
      // Designs with shapes: the painter draws the shapes and says where each block of text goes.
      if (!isArtLayout(spec.layout)) break;
      own = true;
      const mirror = style.mirror;
      const showArt = style.art;
      const area = (bg: Bg) => (showArt ? bg : 'page');
      const colour = (bg: Bg) => (bg === 'page' ? spec.page : bg === 'accent' ? accentColour : bg === 'second' ? secondColour : mixHex(spec.page, accentColour, 0.5));
      const X = (v: number) => (mirror ? W - v : v);
      const A = (a: Align3): Align3 => (mirror ? (a === 'left' ? 'right' : a === 'right' ? 'left' : a) : a);
      const gradient = (c: Ctx, x0: number, y0: number, w: number, h: number): string | CanvasGradient => fillStyleFor(c, spec.fill, accentColour, secondColour, x0, y0, w, h);
      const zone: Zone = paintArt(spec.layout, {
        ctx, W, H, page: spec.page, accent: accentColour, second: secondColour, pad,
        paint: (draw) => { if (!showArt) return; ctx.save(); if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); } draw(ctx); ctx.restore(); },
        fillA: (c, x0, y0, w, h) => { c.fillStyle = gradient(c, x0, y0, w, h); },
        strokeA: (c, x0, y0, w, h) => { c.strokeStyle = gradient(c, x0, y0, w, h); },
      });
      const brandText = company || (zone.name ? '' : name.toUpperCase());
      if (zone.mark) {
        const m = zone.mark;
        const cx = X(m.cx);
        ctx.save();
        ctx.beginPath();
        if (m.shape === 'circle') ctx.arc(cx, m.cy, m.r, 0, Math.PI * 2);
        else if (m.shape === 'square') ctx.roundRect(cx - m.r, m.cy - m.r, m.r * 2, m.r * 2, 8);
        else if (m.shape === 'diamond') { ctx.moveTo(cx, m.cy - m.r * 1.2); ctx.lineTo(cx + m.r * 1.2, m.cy); ctx.lineTo(cx, m.cy + m.r * 1.2); ctx.lineTo(cx - m.r * 1.2, m.cy); ctx.closePath(); }
        else for (let i = 0; i < 6; i += 1) { const ang = Math.PI / 6 + (i * Math.PI) / 3; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(ang) * m.r * 1.12, m.cy + Math.sin(ang) * m.r * 1.12); }
        if (m.shape === 'hex') ctx.closePath();
        if (m.fill) { ctx.fillStyle = colour(m.fill); ctx.fill(); }
        if (m.stroke) { ctx.strokeStyle = colour(m.stroke); ctx.lineWidth = 4; ctx.stroke(); }
        const inkOn = m.fill ? readableOn(colour(m.fill)) : accentOn(colour(area(m.on)));
        line(ctx, initials(data.company.trim() || name), cx, m.cy + m.r * 0.32, { align: 'center', color: inkOn, weight: 700, size: m.r * 0.95, family, maxW: m.r * 1.5 });
        ctx.restore();
      }
      if (zone.brand && (brandText || tagline)) {
        const b = zone.brand;
        const bg = colour(area(b.bg));
        const bInk = readableOn(bg);
        const size = (b.size ?? 28) * k('company');
        const spaced = b.tracking ?? 0;
        let y = b.y;
        if (brandText) y = lineWrapped(ctx, brandText, X(b.x), y, { align: A(b.align), color: b.accent ? accentOn(bg) : bInk, weight: 700, size, family, maxW: b.w, tracking: spaced });
        if (tagline) { y += (brandText ? 24 * k('tagline') + 8 : 0) - 0; line(ctx, tagline, X(b.x), y, { align: A(b.align), color: tint(bInk, 0.78), weight: 400, size: 22 * k('tagline'), family, maxW: b.w, italic }); }
      }
      if (zone.name) {
        const n = zone.name;
        const bg = colour(area(n.bg));
        const nInk = readableOn(bg);
        let y = flow(X(n.x), n.y, A(n.align), n.w, { name: n.accent ? accentOn(bg) : nInk, title: n.accent ? tint(nInk, 0.82) : accentOn(bg), company: nInk, tag: nInk }, { nameSize: n.size, skipCompany: !!zone.brand, wrap: n.wrap });
        if (showRule && n.rule) { ctx.fillStyle = accentOn(bg); ctx.fillRect(A(n.align) === 'center' ? X(n.x) - 45 : A(n.align) === 'right' ? X(n.x) - 90 : X(n.x), y + 22, 90, 4); y += 34; }
        blockBottom = y;
      }
      const ct = zone.contacts;
      const cBg = colour(area(ct.bg));
      const iconFill = ct.icon ? colour(area(ct.icon.fill)) : markerColours(cBg).markFill;
      const iconInk = ct.icon ? colour(area(ct.icon.ink)) : markerColours(cBg).markInk;
      const rows = contactRows(data);
      const opts = { ink: readableOn(cBg), marker, markFill: iconFill, markInk: iconInk, dot: accentOn(cBg), family, size: contactSize };
      const bottom = qr && ct.bottomQr !== undefined ? ct.bottomQr : ct.bottom;
      if (ct.cols === 2) {
        const half = Math.ceil(rows.length / 2);
        contactList(ctx, rows.slice(0, half), { ...opts, x: X(ct.x), bottom, align: A('left'), maxW: ct.w, top: blockBottom + 16 });
        contactList(ctx, rows.slice(half), { ...opts, x: X(ct.x2 ?? ct.x), bottom, align: A('right'), maxW: ct.w, top: blockBottom + 16 });
      } else contactList(ctx, rows, { ...opts, x: X(ct.x), bottom, mid: ct.mid, span: ct.span, align: A(ct.align), maxW: ct.w, top: ct.top ?? (ct.below ? blockBottom + 16 : undefined) });
      qrAt = { x: X(zone.qr.cx) - qs / 2, y: zone.qr.cy - qs / 2 };
      contactsBottom = -1;
      break;
    }
  }

  const textW = Math.max(220, rightEdge - (align === 'center' ? pad : x) - (qr && spec.layout === 'center' ? 0 : 0));
  const bodyW = align === 'center' ? (qr ? 560 : 820) : textW;

  // Name block for the layouts that do not draw it themselves.
  if (!own) {
    const maxW = align === 'center' ? 820 : textW;
    let y = flow(x, nameBase, align, maxW, { name: ink, title: titleColour, company: companyColour, tag: ink });
    if (showRule) { ctx.fillStyle = ruleColour; ctx.fillRect(align === 'center' ? x - 45 : x, y + 36, 90, 4); y += 40; }
    blockBottom = y;
  }

  // Contact lines, stacked up from the bottom, leaving room for the code.
  if (contactsBottom >= 0) {
    const qrLeft = qr && spec.layout !== 'center' ? qrAt.x - 30 : rightEdge;
    const width = align === 'center' ? bodyW : Math.max(200, qrLeft - x);
    contactList(ctx, contactLines, { x, bottom: contactsBottom, align, ink, marker, ...markerColours(spec.page), dot, family, maxW: width, size: contactSize, top: blockBottom + 16 });
  }

  if (qr) drawQr(ctx, qr, qrAt.x, qrAt.y, qs);
  ctx.restore();
}
