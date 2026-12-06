import { FONT_STACKS, readableOn, readableOnGradient, shade, tint, type ResumeFont } from '../careers/resumeTemplates';
import type { QrCode } from '../qr/encoder';
import { PAPER_COLOURS, type CardFill, type CardPaper, type CardTemplateSpec } from './cardTemplates';

/** Card size in pixels: 3.5 x 2 inches at 300 dpi. */
export const CARD_W = 1050;
export const CARD_H = 600;
const PAD = 64;
const QR_BASE = 150;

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
  fill: 'own' | 'solid' | 'gradient';
  caps: 'own' | 'on' | 'off';
  /** The short colour line under the name block. */
  rule: 'own' | 'on' | 'off';
  nameWeight: 'bold' | 'regular';
  /** The line under the company or shop name in italics. */
  italicLine: boolean;
  margin: 'tight' | 'normal' | 'roomy';
  /** Size of each part in percent of the design's own size. */
  sizes: Record<SizeKey, number>;
  hidden: Partial<Record<CardPart, boolean>>;
}
export const SIZE_MIN = 60;
export const SIZE_MAX = 150;
export const DEFAULT_STYLE: CardStyle = { font: 'own', paper: 'own', fill: 'own', caps: 'own', rule: 'own', nameWeight: 'bold', italicLine: false, margin: 'normal', sizes: { name: 100, title: 100, company: 100, tagline: 100, contacts: 100, qr: 100 }, hidden: {} };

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

/** Sets the context fill to the colour or gradient for an area. */
function paintFill(ctx: Ctx, fill: CardFill, accent: string, x: number, y: number, w: number, h: number): void {
  if (fill === 'solid') { ctx.fillStyle = accent; return; }
  const light = shade(accent, 0.22);
  const dark = shade(accent, -0.38);
  const gradient = fill === 'h' ? ctx.createLinearGradient(x, y, x + w, y) : fill === 'v' ? ctx.createLinearGradient(x, y, x, y + h) : ctx.createLinearGradient(x, y, x + w, y + h);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  ctx.fillStyle = gradient;
}

const onFill = (fill: CardFill, accent: string) => (fill === 'solid' ? readableOn(accent) : readableOnGradient(shade(accent, 0.22), shade(accent, -0.38)));
const PHONE_JOIN = '   •   ';
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]?.toUpperCase() ?? '').join('') || '·';
const phonesOf = (d: CardData) => [d.phone, d.phone2].map((item) => item.trim()).filter(Boolean).join(PHONE_JOIN);

export const cardContactLines = (d: CardData) => [phonesOf(d), d.email, d.website, d.address, d.taxId].map((item) => item.trim()).filter(Boolean);

/** Contact lines stacked upwards from `bottom`. The gap shrinks, down to a limit, so the stack does not run into what is above it. */
function stackedContacts(ctx: Ctx, rawLines: string[], x: number, bottom: number, align: Align, color: string, dot: string, family: string, maxW: number, size: number, topLimit = -1) {
  // Two phone numbers share a line while they fit; when they do not, each gets its own line instead of shrinking both.
  setFont(ctx, 400, size, family);
  const lines = rawLines.flatMap((text) => (text.includes(PHONE_JOIN) && ctx.measureText(text).width > maxW - 28 ? text.split(PHONE_JOIN) : [text]));
  let gap = (lines.length > 4 ? 34 : 40) * (size / 24);
  if (topLimit >= 0 && lines.length > 1) gap = Math.max(gap * 0.72, Math.min(gap, (bottom - topLimit - size * 0.8) / (lines.length - 1)));
  lines.forEach((text, index) => {
    const y = bottom - (lines.length - 1 - index) * gap;
    let px = size;
    setFont(ctx, 400, px, family);
    while (px > 14 && ctx.measureText(text).width > maxW - 28) { px -= 1; setFont(ctx, 400, px, family); }
    const width = ctx.measureText(text).width + 28;
    const start = align === 'center' ? x - width / 2 : x;
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(start + 6, y - px * 0.33, Math.max(3, px * 0.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.fillText(text, start + 28, y);
  });
}

/** Splits the contact lines into two columns, the first one longer when there is an odd one. */
function twoColumns(ctx: Ctx, lines: string[], left: number, right: number, bottom: number, color: string, dot: string, family: string, size: number, topLimit: number, pad: number) {
  const half = Math.ceil(lines.length / 2);
  stackedContacts(ctx, lines.slice(0, half), left, bottom, 'left', color, dot, family, right - left - 20, size, topLimit);
  stackedContacts(ctx, lines.slice(half), right, bottom, 'left', color, dot, family, CARD_W - pad - right, size, topLimit);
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

/** A small round icon: phone, email, web, address or number. */
function icon(ctx: Ctx, kind: 'phone' | 'email' | 'web' | 'address' | 'id', cx: number, cy: number, r: number, fill: string, ink: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = Math.max(1.6, r / 9); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const u = r / 18;
  ctx.beginPath();
  if (kind === 'phone') { ctx.roundRect(cx - 5.5 * u, cy - 9 * u, 11 * u, 18 * u, 2.5 * u); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy + 6 * u, 1.2 * u, 0, Math.PI * 2); ctx.fill(); }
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

/** The design with the user's font, paper, fill and capitals applied. */
export function resolveDesign(spec: CardTemplateSpec, style: CardStyle): CardTemplateSpec {
  const gradientOf: Partial<Record<CardTemplateSpec['layout'], CardFill>> = { 'top-band': 'h', 'left-panel': 'v', full: 'd', stripe: 'v', shop: 'h' };
  const fill: CardFill = style.fill === 'own' ? spec.fill : style.fill === 'solid' ? 'solid' : (gradientOf[spec.layout] ?? spec.fill);
  return {
    ...spec,
    font: style.font === 'own' ? spec.font : style.font,
    page: style.paper === 'own' ? spec.page : PAPER_COLOURS[style.paper],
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
  const lines = cardContactLines(data);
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
  let contactLines = lines;
  let blockBottom = 0;

  /** Name, title, company and tagline, one under the other, each below the one before. Lines that are empty take no room. Returns the last baseline. */
  const flow = (fx: number, fy: number, fAlign: CanvasTextAlign, maxW: number, colours: { name: string; title: string; company: string; tag: string }, o: { nameSize?: number; skipCompany?: boolean } = {}): number => {
    let y = fy;
    const nameSize = (o.nameSize ?? spec.nameSize ?? 66) * k('name');
    const titleSize = (spec.titleCaps ? 25 : 30) * k('title');
    const companySize = 26 * k('company');
    const tagSize = 24 * k('tagline');
    line(ctx, nameText, fx, y, { align: fAlign, color: colours.name, weight: nameWeight, size: nameSize, family, maxW, tracking: spec.tracking });
    if (title) { y += titleSize + 18; line(ctx, spec.titleCaps ? title.toUpperCase() : title, fx, y, { align: fAlign, color: colours.title, weight: 400, size: titleSize, family, maxW, tracking: spec.titleCaps ? 3 : 0 }); }
    if (company && !o.skipCompany) { y += companySize + 20; line(ctx, company, fx, y, { align: fAlign, color: colours.company, weight: 700, size: companySize, family, maxW }); }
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
      const bandInk = onFill(spec.fill, accentColour);
      paintFill(ctx, spec.fill, accentColour, 0, 0, W, 250);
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
    case 'left-panel': {
      const panelInk = onFill(spec.fill, accentColour);
      paintFill(ctx, spec.fill, accentColour, 0, 0, 340, H);
      ctx.fillRect(0, 0, 340, H);
      ctx.fillStyle = tint(panelInk, 0.16);
      ctx.beginPath();
      ctx.arc(170, 230, 92, 0, Math.PI * 2);
      ctx.fill();
      line(ctx, initials(name), 170, 258, { align: 'center', color: panelInk, weight: 700, size: 72, family, maxW: 150 });
      line(ctx, company, 170, 410, { align: 'center', color: panelInk, weight: 700, size: 26 * k('company'), family, maxW: 280 });
      line(ctx, tagline, 170, 448, { align: 'center', color: tint(panelInk, 0.88), weight: 400, size: 21 * k('tagline'), family, maxW: 280, italic });
      x = 340 + 56;
      nameBase = 150;
      break;
    }
    case 'full': {
      paintFill(ctx, spec.fill, accentColour, 0, 0, W, H);
      ctx.fillRect(0, 0, W, H);
      ink = onFill(spec.fill, accentColour);
      ctx.fillStyle = tint(ink, 0.09);
      ctx.beginPath();
      ctx.arc(W - 40, -20, 280, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W - 200, H + 60, 150, 0, Math.PI * 2);
      ctx.fill();
      titleColour = tint(ink, 0.9);
      dot = ink;
      ruleColour = ink;
      companyColour = ink;
      break;
    }
    case 'bottom-band': {
      const bandInk = onFill(spec.fill, accentColour);
      ctx.fillStyle = accentColour;
      ctx.fillRect(0, H - 130, W, 130);
      const strip = [phonesOf(data), data.email, data.website].map((item) => item.trim()).filter(Boolean);
      if (strip.length) line(ctx, strip.join('     •     '), W / 2, H - 52, { align: 'center', color: bandInk, weight: 400, size: 26 * k('contacts'), family, maxW: W - pad * 2 });
      line(ctx, [data.address.trim(), data.taxId.trim()].filter(Boolean).join('     •     '), pad, H - 130 - 40, { align: 'left', color: ink, weight: 400, size: contactSize, family, maxW: W - pad * 2 });
      qrAt = { x: W - pad - qs, y: pad - 8 };
      contactsBottom = -1;
      break;
    }
    case 'corner': {
      ctx.fillStyle = accentColour;
      ctx.beginPath();
      ctx.moveTo(W - 400, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, 320);
      ctx.closePath();
      ctx.fill();
      rightEdge = 760;
      break;
    }
    case 'stripe': {
      paintFill(ctx, spec.fill, accentColour, W - 120, 0, 120, H);
      ctx.fillRect(W - 120, 0, 120, H);
      rightEdge = W - 120 - 48;
      qrAt = { x: W - 120 - 40 - qs, y: H - pad - qs };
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
      const rows: ['phone' | 'email' | 'web' | 'address' | 'id', string][] = [['phone', phonesOf(data)], ['email', data.email.trim()], ['web', data.website.trim()], ['address', data.address.trim()], ['id', data.taxId.trim()]];
      const shown = rows.filter(([, text]) => text);
      const r = 17 * Math.max(0.8, k('contacts'));
      let gap = (shown.length > 4 ? 46 : 54) * Math.max(0.8, k('contacts'));
      const bottom = H - pad + 4;
      if (shown.length > 1) gap = Math.max(gap * 0.75, Math.min(gap, (bottom - blockBottom - 30 - r) / (shown.length - 1)));
      const textRoom = room - r * 2 - 22;
      shown.forEach(([kind, text], index) => {
        const y = bottom - (shown.length - 1 - index) * gap;
        icon(ctx, kind, x + r, y - contactSize * 0.32, r, accentColour, readableOn(accentColour));
        line(ctx, text, x + r * 2 + 18, y, { align: 'left', color: ink, weight: 400, size: contactSize + 2, family, maxW: textRoom });
      });
      contactsBottom = -1;
      qrAt = { x: W - pad - qs, y: H - pad - qs };
      break;
    }
    case 'shop': {
      // The shop's name is the big line on a colour band; the owner, contacts and address follow.
      own = true;
      const bandInk = onFill(spec.fill, accentColour);
      paintFill(ctx, spec.fill, accentColour, 0, 0, W, 232);
      ctx.fillRect(0, 0, W, 232);
      line(ctx, data.company.trim() || name, W / 2, tagline ? 118 : 138, { align: 'center', color: bandInk, weight: 800, size: 72 * k('company'), family, maxW: W - pad * 2 });
      line(ctx, tagline, W / 2, 184, { align: 'center', color: tint(bandInk, 0.9), weight: 400, size: 29 * k('tagline'), family, maxW: W - pad * 2, italic });
      const room = W - pad * 2 - (qr ? qs + 40 : 0);
      line(ctx, nameText, x, 312, { align: 'left', color: ink, weight: nameWeight, size: 46 * k('name'), family, maxW: room, tracking: spec.tracking });
      line(ctx, title, x, 312 + 28 * k('title') + 12, { align: 'left', color: titleColour, weight: 400, size: 28 * k('title'), family, maxW: room });
      ctx.fillStyle = accentColour;
      ctx.fillRect(0, H - 62, W, 62);
      line(ctx, data.address.trim(), W / 2, H - 22, { align: 'center', color: bandInk, weight: 400, size: 25 * k('contacts'), family, maxW: W - pad * 2 });
      contactLines = [phonesOf(data), data.email, data.website, data.taxId].map((item) => item.trim()).filter(Boolean);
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
      twoColumns(ctx, lines, pad, 540, H - pad, ink, dot, family, contactSize, blockBottom + 20, pad);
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
      twoColumns(ctx, lines, pad, 540, H - pad, ink, dot, family, contactSize, blockBottom + 20, pad);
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
      const rows = ([['Phone', phonesOf(data)], ['Email', data.email], ['Web', data.website], ['Address', data.address], ['Reg.', data.taxId]] as [string, string][]).map(([label, value]) => [label, value.trim()] as [string, string]).filter(([, value]) => value);
      const gapY = Math.min(92, 440 / Math.max(1, rows.length));
      rows.forEach(([label, value], index) => labelled(ctx, label, value, panel + 44, 84 + index * gapY, W - panel - 44 - pad + 12, { label: accentText, ink: '#111111', family, size: contactSize - 1 }));
      qrAt = { x: pad, y: H - pad - qs };
      contactsBottom = -1;
      break;
    }
  }

  companyColour = spec.layout === 'full' ? ink : companyColour;
  const textW = Math.max(220, rightEdge - (align === 'center' ? pad : x) - (qr && spec.layout === 'center' ? 0 : 0));
  const bodyW = align === 'center' ? (qr ? 560 : 820) : textW;

  // Name block for the layouts that do not draw it themselves.
  if (!own) {
    const maxW = align === 'center' ? 820 : textW;
    if (spec.layout === 'left-panel') {
      let y = flow(x, nameBase, align, maxW, { name: ink, title: titleColour, company: companyColour, tag: ink }, { skipCompany: true });
      if (showRule) { ctx.fillStyle = ruleColour; ctx.fillRect(x, y + 28, 90, 4); y += 32; }
      blockBottom = y;
    } else {
      let y = flow(x, nameBase, align, maxW, { name: ink, title: titleColour, company: companyColour, tag: ink });
      if (showRule) { ctx.fillStyle = ruleColour; ctx.fillRect(align === 'center' ? x - 45 : x, y + 36, 90, 4); y += 40; }
      blockBottom = y;
    }
  }

  // Contact lines, stacked up from the bottom, leaving room for the code.
  if (contactsBottom >= 0) {
    const qrLeft = qr && spec.layout !== 'center' ? qrAt.x - 30 : rightEdge;
    const width = align === 'center' ? bodyW : Math.max(200, qrLeft - x);
    stackedContacts(ctx, contactLines, x, contactsBottom, align, ink, dot, family, width, contactSize, blockBottom + 16);
  }

  if (qr) drawQr(ctx, qr, qrAt.x, qrAt.y, qs);
  ctx.restore();
}
