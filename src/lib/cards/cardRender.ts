import { FONT_STACKS, readableOn, readableOnGradient, shade, tint } from '../careers/resumeTemplates';
import type { QrCode } from '../qr/encoder';
import type { CardFill, CardTemplateSpec } from './cardTemplates';

/** Card size in pixels: 3.5 x 2 inches at 300 dpi. */
export const CARD_W = 1050;
export const CARD_H = 600;
const PAD = 64;
const QR_SIZE = 150;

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

type Ctx = CanvasRenderingContext2D;

const setFont = (ctx: Ctx, weight: number | string, size: number, family: string) => { ctx.font = `${weight} ${size}px ${family}`; };

/** Draws one line of text, shrinking the font until it fits the width. */
function line(ctx: Ctx, text: string, x: number, y: number, o: { align: CanvasTextAlign; color: string; weight: number | string; size: number; family: string; maxW: number }) {
  if (!text) return;
  let size = o.size;
  setFont(ctx, o.weight, size, o.family);
  while (size > 16 && ctx.measureText(text).width > o.maxW) { size -= 2; setFont(ctx, o.weight, size, o.family); }
  ctx.textAlign = o.align;
  ctx.fillStyle = o.color;
  ctx.fillText(text, x, y);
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

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]?.toUpperCase() ?? '').join('') || '·';

const phonesOf = (d: CardData) => [d.phone, d.phone2].map((item) => item.trim()).filter(Boolean).join('   •   ');

export const cardContactLines = (d: CardData) => [phonesOf(d), d.email, d.website, d.address, d.taxId].map((item) => item.trim()).filter(Boolean);

function stackedContacts(ctx: Ctx, lines: string[], x: number, bottom: number, align: 'left' | 'center', color: string, dot: string, family: string, maxW: number) {
  const gap = lines.length > 4 ? 34 : 40;
  lines.forEach((text, index) => {
    const y = bottom - (lines.length - 1 - index) * gap;
    setFont(ctx, 400, 24, family);
    let size = 24;
    while (size > 14 && ctx.measureText(text).width > maxW - 28) { size -= 1; setFont(ctx, 400, size, family); }
    const width = ctx.measureText(text).width + 28;
    const start = align === 'center' ? x - width / 2 : x;
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(start + 6, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.fillText(text, start + 28, y);
  });
}

/** Splits the contact lines into two columns, the first one longer when there is an odd one. */
function twoColumns(ctx: Ctx, lines: string[], left: number, right: number, bottom: number, color: string, dot: string, family: string) {
  const half = Math.ceil(lines.length / 2);
  stackedContacts(ctx, lines.slice(0, half), left, bottom, 'left', color, dot, family, right - left - 20);
  stackedContacts(ctx, lines.slice(half), right, bottom, 'left', color, dot, family, CARD_W - PAD - right);
}

/** A value on up to two lines inside a width, with a small label above it. */
function labelled(ctx: Ctx, label: string, value: string, x: number, y: number, width: number, o: { label: string; ink: string; family: string }): number {
  setFont(ctx, 700, 17, o.family);
  ctx.textAlign = 'left';
  ctx.fillStyle = o.label;
  ctx.fillText(label.toUpperCase(), x, y);
  setFont(ctx, 400, 23, o.family);
  const words = value.split(/\s+/);
  const rows: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > width && rows.length < 1) { rows.push(current); current = word; } else current = next;
  }
  rows.push(current);
  let size = 23;
  while (size > 15 && rows.some((row) => ctx.measureText(row).width > width)) { size -= 1; setFont(ctx, 400, size, o.family); }
  ctx.fillStyle = o.ink;
  rows.forEach((row, index) => ctx.fillText(row, x, y + 30 + index * 28));
  return rows.length;
}

function drawQr(ctx: Ctx, qr: QrCode, x: number, y: number) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(x, y, QR_SIZE, QR_SIZE, 10);
  ctx.fill();
  const inner = QR_SIZE - 20;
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

/** Paints a whole card at 1050 x 600 from the top left corner of the context. */
export function drawCard(ctx: Ctx, spec: CardTemplateSpec, data: CardData, accent: string, qr: QrCode | null): void {
  const family = FONT_STACKS[spec.font];
  const W = CARD_W;
  const H = CARD_H;
  const accentColour = spec.colour ? accent : spec.accent;
  const lines = cardContactLines(data);
  const name = data.name.trim();
  const title = data.title.trim();
  const company = data.company.trim().toUpperCase();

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
  let x = PAD;
  let align: 'left' | 'center' = 'left';
  let nameBase = 170;
  let rightEdge = W - PAD;
  let qrAt = { x: W - PAD - QR_SIZE, y: H - PAD - QR_SIZE };
  let ruleColour = accentColour;
  let contactsBottom = H - PAD;
  let companyColour = ink;
  let own = false;
  let contactLines = lines;
  const tagline = data.tagline.trim();

  switch (spec.layout) {
    case 'plain':
    case 'center': {
      if (spec.layout === 'center') { align = 'center'; x = W / 2; nameBase = 190; }
      if (spec.bar) { ctx.fillStyle = accentColour; ctx.fillRect(0, 0, 18, H); x = PAD + 28; }
      break;
    }
    case 'top-band': {
      const bandInk = onFill(spec.fill, accentColour);
      paintFill(ctx, spec.fill, accentColour, 0, 0, W, 250);
      ctx.fillRect(0, 0, W, 250);
      line(ctx, name, x, 130, { align, color: bandInk, weight: 700, size: 64, family, maxW: W - PAD * 2 });
      line(ctx, title, x, 184, { align, color: tint(bandInk, 0.88), weight: 400, size: 30, family, maxW: W - PAD * 2 });
      line(ctx, company, x, 326, { align, color: accentColour === '#111111' ? ink : accentColour, weight: 700, size: 28, family, maxW: W - PAD * 2 - (qr ? 190 : 0) });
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
      line(ctx, company, 170, 410, { align: 'center', color: panelInk, weight: 700, size: 26, family, maxW: 280 });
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
      const strip = [data.phone, data.email, data.website].map((item) => item.trim()).filter(Boolean);
      if (strip.length) line(ctx, strip.join('     •     '), W / 2, H - 52, { align: 'center', color: bandInk, weight: 400, size: 26, family, maxW: W - PAD * 2 });
      line(ctx, [data.address.trim(), data.taxId.trim()].filter(Boolean).join('     •     '), PAD, H - 130 - 40, { align: 'left', color: ink, weight: 400, size: 24, family, maxW: W - PAD * 2 });
      qrAt = { x: W - PAD - QR_SIZE, y: PAD - 8 };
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
      qrAt = { x: W - 120 - 40 - QR_SIZE, y: H - PAD - QR_SIZE };
      break;
    }
    case 'shop': {
      // The shop's name is the big line on a colour band; the owner, contacts and address follow.
      own = true;
      const bandInk = onFill(spec.fill, accentColour);
      paintFill(ctx, spec.fill, accentColour, 0, 0, W, 232);
      ctx.fillRect(0, 0, W, 232);
      line(ctx, data.company.trim() || name, W / 2, tagline ? 118 : 138, { align: 'center', color: bandInk, weight: 800, size: 72, family, maxW: W - PAD * 2 });
      line(ctx, tagline, W / 2, 184, { align: 'center', color: tint(bandInk, 0.9), weight: 400, size: 29, family, maxW: W - PAD * 2 });
      line(ctx, name, x, 312, { align: 'left', color: ink, weight: 700, size: 46, family, maxW: W - PAD * 2 - (qr ? 190 : 0) });
      line(ctx, title, x, 352, { align: 'left', color: titleColour, weight: 400, size: 28, family, maxW: W - PAD * 2 - (qr ? 190 : 0) });
      ctx.fillStyle = accentColour;
      ctx.fillRect(0, H - 62, W, 62);
      line(ctx, data.address.trim(), W / 2, H - 22, { align: 'center', color: bandInk, weight: 400, size: 25, family, maxW: W - PAD * 2 });
      contactLines = [phonesOf(data), data.email, data.website, data.taxId].map((item) => item.trim()).filter(Boolean);
      contactsBottom = H - 62 - 26;
      qrAt = { x: W - PAD - QR_SIZE, y: 262 };
      rightEdge = W - PAD;
      break;
    }
    case 'corp': {
      // The company on top, a hairline, the person, then the details in two columns.
      own = true;
      ctx.fillStyle = accentColour;
      ctx.fillRect(0, 0, W, 14);
      const room = W - PAD * 2 - (qr ? 190 : 0);
      line(ctx, company, x, 92, { align: 'left', color: accentText, weight: 700, size: 27, family, maxW: room });
      ctx.fillStyle = tint(ink, 0.16);
      ctx.fillRect(PAD, 116, W - PAD * 2, 2);
      line(ctx, name, x, 226, { align: 'left', color: ink, weight: 700, size: 62, family, maxW: room });
      line(ctx, title, x, 274, { align: 'left', color: titleColour, weight: 400, size: 30, family, maxW: room });
      line(ctx, tagline, x, 318, { align: 'left', color: tint(ink, 0.7), weight: 400, size: 24, family, maxW: room });
      qrAt = { x: W - PAD - QR_SIZE, y: 150 };
      twoColumns(ctx, lines, PAD, 540, H - PAD, ink, dot, family);
      contactsBottom = -1;
      break;
    }
    case 'monogram': {
      // A square mark with the company's initials, the company beside it, then the person and the details.
      own = true;
      const box = 124;
      ctx.strokeStyle = accentColour;
      ctx.lineWidth = 4;
      ctx.strokeRect(PAD, 56, box, box);
      line(ctx, initials(data.company.trim() || name), PAD + box / 2, 56 + box / 2 + 20, { align: 'center', color: accentColour, weight: 700, size: 58, family, maxW: box - 24 });
      const room = W - PAD * 2 - box - 36 - (qr ? 190 : 0);
      line(ctx, company || name.toUpperCase(), PAD + box + 36, 116, { align: 'left', color: ink, weight: 700, size: 34, family, maxW: room });
      line(ctx, tagline, PAD + box + 36, 160, { align: 'left', color: tint(ink, 0.72), weight: 400, size: 25, family, maxW: room });
      ctx.fillStyle = accentColour;
      ctx.fillRect(PAD, 222, W - PAD * 2, 2);
      line(ctx, name, x, 316, { align: 'left', color: ink, weight: 700, size: 60, family, maxW: W - PAD * 2 });
      line(ctx, title, x, 362, { align: 'left', color: accentText, weight: 400, size: 29, family, maxW: W - PAD * 2 });
      qrAt = { x: W - PAD - QR_SIZE, y: 38 };
      twoColumns(ctx, lines, PAD, 540, H - PAD, ink, dot, family);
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
      const room = panel - PAD - 44;
      line(ctx, company, x, 96, { align: 'left', color: accentText, weight: 700, size: 25, family, maxW: room });
      line(ctx, name, x, 224, { align: 'left', color: ink, weight: 700, size: 58, family, maxW: room });
      line(ctx, title, x, 274, { align: 'left', color: titleColour, weight: 400, size: 29, family, maxW: room });
      line(ctx, tagline, x, 318, { align: 'left', color: tint(ink, 0.7), weight: 400, size: 24, family, maxW: room });
      const rows: [string, string][] = ([['Phone', phonesOf(data)], ['Email', data.email], ['Web', data.website], ['Address', data.address], ['Reg.', data.taxId]] as [string, string][]).map(([label, value]) => [label, value.trim()] as [string, string]).filter(([, value]) => value);
      const gapY = Math.min(92, 440 / Math.max(1, rows.length));
      rows.forEach(([label, value], index) => labelled(ctx, label, value, panel + 44, 84 + index * gapY, W - panel - 44 - PAD + 12, { label: accentText, ink: '#111111', family }));
      qrAt = { x: PAD, y: H - PAD - QR_SIZE };
      contactsBottom = -1;
      break;
    }
  }

  companyColour = spec.layout === 'full' ? ink : companyColour;
  const textW = Math.max(220, rightEdge - (align === 'center' ? PAD : x));
  const bodyW = align === 'center' ? (qr ? 560 : 820) : textW;

  // Name block for the layouts that do not draw it inside a band.
  if (own) {
    // This layout drew its own name block above.
  } else if (spec.layout !== 'top-band') {
    line(ctx, name, x, nameBase, { align, color: ink, weight: 700, size: 66, family, maxW: align === 'center' ? 820 : textW });
    line(ctx, title, x, nameBase + 48, { align, color: titleColour, weight: 400, size: 30, family, maxW: align === 'center' ? 820 : textW });
    if (spec.layout !== 'left-panel') line(ctx, company, x, nameBase + 94, { align, color: companyColour, weight: 700, size: 26, family, maxW: align === 'center' ? 820 : textW });
    if (spec.layout !== 'left-panel') line(ctx, tagline, x, nameBase + 130, { align, color: tint(ink, 0.72), weight: 400, size: 24, family, maxW: align === 'center' ? 820 : textW });
    else line(ctx, tagline, 170, 448, { align: 'center', color: tint(onFill(spec.fill, accentColour), 0.88), weight: 400, size: 21, family, maxW: 280 });
    if (spec.rule) {
      ctx.fillStyle = ruleColour;
      const ruleY = nameBase + (spec.layout === 'left-panel' ? 78 : 130) + (tagline && spec.layout !== 'left-panel' ? 36 : 0);
      ctx.fillRect(align === 'center' ? x - 45 : x, ruleY, 90, 4);
    }
  } else {
    line(ctx, tagline, x, 362, { align, color: tint(ink, 0.72), weight: 400, size: 24, family, maxW: W - PAD * 2 - (qr ? 190 : 0) });
    if (spec.rule) {
      ctx.fillStyle = ruleColour;
      ctx.fillRect(x, tagline ? 384 : 346, 90, 4);
    }
  }

  // Contact lines, stacked up from the bottom, leaving room for the code.
  if (contactsBottom >= 0) {
    const qrLeft = qr && spec.layout !== 'center' ? qrAt.x - 30 : rightEdge;
    const width = align === 'center' ? bodyW : Math.max(200, qrLeft - x);
    stackedContacts(ctx, contactLines, x, contactsBottom, align, ink, dot, family, width);
  }

  if (qr) drawQr(ctx, qr, qrAt.x, qrAt.y);
  ctx.restore();
}
