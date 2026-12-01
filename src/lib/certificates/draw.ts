/**
 * Drawing a certificate. The page has two parts: the fixed part (border, title, organisation, date, signatures), which is drawn once and shared
 * by every certificate, and the personal part (the name and a line about what it is for), drawn on its own for each person.
 * A page is always 2339 units wide for A4 and 2200 for Letter (200 dots an inch), so the preview and the PDF look the same.
 */
export type DesignId = 'classic' | 'elegant' | 'royal' | 'corporate' | 'modern' | 'simple' | 'bright' | 'gilded' | 'dotted' | 'band' | 'tinted' | 'ribbon' | 'stars';
/** The lettering used for the title and the name. 'auto' picks what suits the design. */
export type FontId = 'auto' | 'script' | 'serif' | 'display' | 'modern' | 'strong';
export type AccentId = 'gold' | 'orange' | 'green' | 'maroon' | 'blue' | 'purple' | 'teal' | 'black';
export type PaperId = 'a4' | 'letter';

export interface CertificateWords {
  title: string;
  preface: string;
  reason: string;
  organisation: string;
  date: string;
  signOneName: string;
  signOneRole: string;
  signTwoName: string;
  signTwoRole: string;
  /** An event or programme name printed above the signatures, the same on every certificate (optional). */
  event?: string;
}

/** A logo drawn at the top centre (a loaded picture: an image or canvas and its size). */
export interface CertificateLogo { source: CanvasImageSource; width: number; height: number }

export interface CertificateLook { design: DesignId; accent: AccentId; paper: PaperId; font?: FontId }

export const SIZE: Record<PaperId, { width: number; height: number; points: [number, number] }> = {
  a4: { width: 2339, height: 1654, points: [841.89, 595.28] },
  letter: { width: 2200, height: 1700, points: [792, 612] },
};

const ACCENTS: Record<AccentId, string> = { gold: '#b8860b', orange: '#ea580c', green: '#15803d', maroon: '#9f1239', blue: '#1d4ed8', purple: '#6d28d9', teal: '#0f766e', black: '#1f2937' };
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", "Noto Serif Devanagari", serif';
const SANS = 'Poppins, "Segoe UI", system-ui, "Noto Sans", "Noto Sans Devanagari", sans-serif';

const FALLBACK = '"Noto Serif", "Noto Serif Devanagari", "Noto Sans Devanagari", serif';
interface Lettering { title: string; titleWeight: string; name: string; nameWeight: string; nameStyle: string; nameStart: number; body: string }
const LETTERING: Record<Exclude<FontId, 'auto'>, Lettering> = {
  script: { title: `"Playfair Display", ${SERIF}`, titleWeight: '700', name: `"Dancing Script", ${FALLBACK}`, nameWeight: '700', nameStyle: '', nameStart: 150, body: SERIF },
  serif: { title: SERIF, titleWeight: '700', name: SERIF, nameWeight: '600', nameStyle: 'italic', nameStart: 120, body: SERIF },
  display: { title: `"Playfair Display", ${SERIF}`, titleWeight: '700', name: `"DM Serif Display", ${FALLBACK}`, nameWeight: '400', nameStyle: '', nameStart: 120, body: SERIF },
  modern: { title: SANS, titleWeight: '700', name: SANS, nameWeight: '700', nameStyle: '', nameStart: 110, body: SANS },
  strong: { title: `Montserrat, ${SANS}`, titleWeight: '700', name: `Montserrat, ${SANS}`, nameWeight: '700', nameStyle: '', nameStart: 104, body: `Montserrat, ${SANS}` },
};
const AUTO_FONT: Record<DesignId, Exclude<FontId, 'auto'>> = { classic: 'serif', elegant: 'script', royal: 'display', corporate: 'strong', modern: 'modern', simple: 'modern', bright: 'modern', gilded: 'display', dotted: 'serif', band: 'strong', tinted: 'script', ribbon: 'display', stars: 'modern' };
const lettering = (look: CertificateLook): Lettering => LETTERING[look.font && look.font !== 'auto' ? look.font : AUTO_FONT[look.design]];

/** Fonts to load before drawing, in the form `document.fonts.load` takes. */
export const FONT_LOADS = ['600 30px Poppins', '700 30px Poppins', '700 30px Montserrat', '700 30px "Playfair Display"', '700 30px "Dancing Script"', '400 30px "DM Serif Display"'];

const DARK: DesignId = 'royal';
const LIGHT_ACCENT: Record<AccentId, string> = { gold: '#e6c35c', orange: '#fb923c', green: '#4ade80', maroon: '#fb7185', blue: '#93c5fd', purple: '#c4b5fd', teal: '#5eead4', black: '#e5e7eb' };
const isDark = (look: CertificateLook) => look.design === DARK;
/** Colour of the accent as it should show on the page (lighter on the dark design). */
const tint = (look: CertificateLook) => (isDark(look) ? LIGHT_ACCENT[look.accent] : ACCENTS[look.accent]);

export const accentColor = (accent: AccentId) => ACCENTS[accent];

/** The part of the page between the left and right edges where the text sits. */
function column(look: CertificateLook, width: number): { left: number; right: number; centre: number } {
  const left = look.design === 'modern' ? width * 0.2 : width * 0.1, right = width * 0.9;
  return { left, right, centre: (left + right) / 2 };
}

/** Where the personal part goes, as a rectangle in page units. */
export function personalBox(look: CertificateLook): { x: number; y: number; width: number; height: number } {
  const { width, height } = SIZE[look.paper], c = column(look, width);
  return { x: c.left, y: height * 0.43, width: c.right - c.left, height: height * 0.33 };
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const attempt = line ? `${line} ${word}` : word;
      if (ctx.measureText(attempt).width <= maxWidth || !line) line = attempt; else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out.filter((line) => line !== '' || out.length === 1);
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, family: string, weight: string, style: string, start: number, maxWidth: number): number {
  let size = start;
  for (; size > 24; size -= 4) { ctx.font = `${style} ${weight} ${size}px ${family}`; if (ctx.measureText(text).width <= maxWidth) break; }
  return size;
}

/** Light tint of a hex colour, for page backgrounds. */
function wash(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16), mix = (v: number) => Math.round(v + (255 - v) * amount);
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

/** Five-point star, for the playful design. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

/** Borders of the six designs that came from the single-certificate maker. Returns false for the older designs. */
function drawNewBorder(ctx: CanvasRenderingContext2D, look: CertificateLook, width: number, height: number, accent: string): boolean {
  if (look.design === 'gilded') {
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 4; ctx.strokeRect(60, 60, width - 120, height - 120);
    ctx.strokeStyle = accent;
    for (const [x, y, sx, sy] of [[60, 60, 1, 1], [width - 60, 60, -1, 1], [60, height - 60, 1, -1], [width - 60, height - 60, -1, -1]] as [number, number, number, number][]) {
      ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(x, y + sy * 230); ctx.lineTo(x, y); ctx.lineTo(x + sx * 230, y); ctx.stroke();
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + sx * 40, y + sy * 180); ctx.lineTo(x + sx * 40, y + sy * 40); ctx.lineTo(x + sx * 180, y + sy * 40); ctx.stroke();
    }
    return true;
  }
  if (look.design === 'dotted') {
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 10; ctx.strokeRect(60, 60, width - 120, height - 120);
    ctx.fillStyle = accent;
    for (let x = 120; x < width - 100; x += 34) { ctx.beginPath(); ctx.arc(x, 110, 6, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, height - 110, 6, 0, Math.PI * 2); ctx.fill(); }
    for (let y = 144; y < height - 120; y += 34) { ctx.beginPath(); ctx.arc(110, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(width - 110, y, 6, 0, Math.PI * 2); ctx.fill(); }
    return true;
  }
  if (look.design === 'band') {
    ctx.fillStyle = accent; ctx.fillRect(0, 0, width, 150); ctx.fillRect(0, height - 150, width, 150);
    ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.strokeRect(80, 200, width - 160, height - 400);
    return true;
  }
  if (look.design === 'tinted') {
    ctx.fillStyle = wash(accent, 0.82); ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(110, 110, width - 220, height - 220);
    ctx.strokeStyle = accent; ctx.lineWidth = 10; ctx.strokeRect(110, 110, width - 220, height - 220);
    ctx.lineWidth = 3; ctx.strokeRect(140, 140, width - 280, height - 280);
    return true;
  }
  if (look.design === 'ribbon') {
    ctx.strokeStyle = accent; ctx.lineWidth = 8; ctx.strokeRect(60, 60, width - 120, height - 120);
    ctx.fillStyle = accent; ctx.fillRect(width / 2 - 300, 60, 600, 110); ctx.fillRect(width / 2 - 300, height - 170, 600, 110);
    // a round seal in the bottom right corner, clear of the signature lines
    const sx = width - 200, sy = height - 230;
    ctx.beginPath(); ctx.arc(sx, sy, 90, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(sx, sy, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; star(ctx, sx, sy, 40);
    return true;
  }
  if (look.design === 'stars') {
    ctx.strokeStyle = accent; ctx.lineWidth = 14; ctx.strokeRect(70, 70, width - 140, height - 140);
    const colours = [accent, '#f59e0b', '#0ea5e9', '#ec4899', '#22c55e'];
    let k = 0;
    for (let x = 150; x < width - 100; x += 210) { ctx.fillStyle = colours[k++ % colours.length]!; star(ctx, x, 150, 34); ctx.fillStyle = colours[k++ % colours.length]!; star(ctx, x + 100, height - 150, 34); }
    for (let y = 330; y < height - 250; y += 220) { ctx.fillStyle = colours[k++ % colours.length]!; star(ctx, 150, y, 30); ctx.fillStyle = colours[k++ % colours.length]!; star(ctx, width - 150, y, 30); }
    return true;
  }
  return false;
}

/** The fixed part of the certificate. */
export function drawTemplate(ctx: CanvasRenderingContext2D, look: CertificateLook, words: CertificateWords, logo: CertificateLogo | null = null): void {
  const { width, height } = SIZE[look.paper], accent = tint(look), c = column(look, width), type = lettering(look), dark = isDark(look);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const ink = dark ? '#f8fafc' : look.design === 'classic' || look.design === 'elegant' ? '#2b2118' : '#111827', muted = dark ? '#cbd5e1' : '#4b5563', faint = dark ? '#94a3b8' : '#6b7280';
  ctx.fillStyle = dark ? '#0f1b3d' : look.design === 'classic' ? '#fffdf5' : look.design === 'elegant' ? '#fffefa' : look.design === 'bright' ? '#fffbea' : '#ffffff'; ctx.fillRect(0, 0, width, height);

  if (drawNewBorder(ctx, look, width, height, accent)) {
    /* drawn above */
  } else if (look.design === 'classic') {
    ctx.strokeStyle = accent; ctx.lineWidth = 14; ctx.strokeRect(70, 70, width - 140, height - 140);
    ctx.lineWidth = 4; ctx.strokeRect(105, 105, width - 210, height - 210);
    ctx.fillStyle = accent;
    for (const [x, y] of [[70, 70], [width - 70, 70], [70, height - 70], [width - 70, height - 70]] as [number, number][]) { ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill(); }
  } else if (look.design === 'elegant') {
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.strokeRect(60, 60, width - 120, height - 120);
    ctx.lineWidth = 9; ctx.strokeRect(92, 92, width - 184, height - 184);
    // a quarter circle in each corner, inside the thick line
    ctx.lineWidth = 4;
    for (const [x, y, a] of [[92, 92, 0], [width - 92, 92, 0.5], [width - 92, height - 92, 1], [92, height - 92, 1.5]] as [number, number, number][]) {
      for (const radius of [60, 100]) { ctx.beginPath(); ctx.arc(x, y, radius, a * Math.PI, (a + 0.5) * Math.PI); ctx.stroke(); }
    }
  } else if (look.design === 'royal') {
    ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.strokeRect(64, 64, width - 128, height - 128);
    ctx.lineWidth = 3; ctx.strokeRect(100, 100, width - 200, height - 200);
    ctx.fillStyle = accent;
    for (const [x, y] of [[100, 100], [width - 100, 100], [100, height - 100], [width - 100, height - 100]] as [number, number][]) {
      ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x + 34, y); ctx.lineTo(x, y + 34); ctx.lineTo(x - 34, y); ctx.closePath(); ctx.fill();
    }
  } else if (look.design === 'corporate') {
    ctx.fillStyle = accent; ctx.fillRect(0, 0, width, height * 0.06); ctx.fillRect(0, height * 0.94, width, height * 0.06);
    ctx.fillStyle = '#111827'; ctx.fillRect(0, height * 0.06, width, 10); ctx.fillRect(0, height * 0.94 - 10, width, 10);
  } else if (look.design === 'modern') {
    ctx.fillStyle = accent; ctx.fillRect(0, 0, width * 0.14, height);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(width * 0.07, height * 0.2, width * 0.034, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(width * 0.07, height * 0.2, width * 0.022, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(width * 0.07, height * 0.2, width * 0.01, 0, Math.PI * 2); ctx.fill();
  } else if (look.design === 'simple') {
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 6; ctx.strokeRect(80, 80, width - 160, height - 160);
  } else {
    const colours = [accent, '#f59e0b', '#16a34a', '#db2777', '#7c3aed'];
    let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let n = 0; n < 150; n += 1) {
      const side = n % 4, t = rand(), depth = 20 + rand() * 90;
      const x = side === 0 ? t * width : side === 1 ? width - depth : side === 2 ? t * width : depth - 20;
      const y = side === 0 ? depth - 20 : side === 1 ? t * height : side === 2 ? height - depth : t * height;
      ctx.fillStyle = colours[n % colours.length]!; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x, y, 8 + rand() * 18, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (logo && logo.width > 0 && logo.height > 0) {
    const boxH = height * 0.075, boxW = width * 0.16, k = Math.min(boxW / logo.width, boxH / logo.height);
    const w = logo.width * k, h = logo.height * k, top = look.design === 'band' ? height * 0.1 : height * 0.06;
    ctx.drawImage(logo.source, c.centre - w / 2, top + (boxH - h) / 2, w, h);
  }
  if (words.organisation.trim()) {
    const text = words.organisation.trim().toUpperCase(); const size = fitFont(ctx, text, SANS, '600', '', 46, c.right - c.left);
    ctx.fillStyle = look.design === 'classic' || dark ? accent : muted; ctx.font = `600 ${size}px ${SANS}`; ctx.fillText(text, c.centre, height * 0.17);
  }
  const titleFamily = type.title, titleWeight = type.titleWeight;
  const title = words.title.trim() || ' ';
  const titleSize = fitFont(ctx, title, titleFamily, titleWeight, '', look.design === 'simple' ? 120 : 150, c.right - c.left);
  ctx.fillStyle = look.design === 'modern' || look.design === 'bright' || look.design === 'elegant' || look.design === 'corporate' || dark ? accent : ink; ctx.font = `${titleWeight} ${titleSize}px ${titleFamily}`; ctx.fillText(title, c.centre, height * 0.31);
  ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(c.centre - 220, height * 0.345); ctx.lineTo(c.centre + 220, height * 0.345); ctx.stroke();
  ctx.fillStyle = muted; ctx.font = `400 50px ${type.body}`; ctx.fillText(words.preface.trim(), c.centre, height * 0.41);

  const lineY = height * 0.86;
  if (words.event?.trim()) {
    const text = words.event.trim(); const size = fitFont(ctx, text, type.title, '700', '', 52, c.right - c.left);
    ctx.fillStyle = accent; ctx.font = `700 ${size}px ${type.title}`; ctx.fillText(text, c.centre, height * 0.795);
  }
  const sign = (x: number, name: string, role: string) => {
    ctx.strokeStyle = dark ? '#94a3b8' : ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 260, lineY); ctx.lineTo(x + 260, lineY); ctx.stroke();
    ctx.fillStyle = ink; ctx.font = `600 44px ${SANS}`; ctx.fillText(name.trim(), x, lineY + 58);
    ctx.fillStyle = faint; ctx.font = `400 38px ${SANS}`; ctx.fillText(role.trim(), x, lineY + 108);
  };
  const quarter = (c.right - c.left) / 4;
  sign(c.left + quarter * 0.9, words.signOneName, words.signOneRole);
  sign(c.right - quarter * 0.9, words.signTwoName, words.signTwoRole);
  if (words.date.trim()) { ctx.fillStyle = dark ? '#e2e8f0' : '#374151'; ctx.font = `500 44px ${SANS}`; ctx.fillText(words.date.trim(), c.centre, lineY + 58); }
  ctx.textAlign = 'left';
}

/** The personal part: the name and the line about what it is for, on a transparent canvas the size of `personalBox`. */
export function drawPersonal(ctx: CanvasRenderingContext2D, look: CertificateLook, name: string, reason: string): void {
  const box = personalBox(look), accent = tint(look), type = lettering(look), dark = isDark(look);
  ctx.clearRect(0, 0, box.width, box.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const text = name.trim() || ' ';
  const size = fitFont(ctx, text, type.name, type.nameWeight, type.nameStyle, type.nameStart, box.width * 0.92);
  ctx.fillStyle = look.design === 'classic' || look.design === 'elegant' ? '#2b2118' : look.design === 'simple' || look.design === 'corporate' ? '#111827' : dark ? '#ffffff' : accent;
  ctx.font = `${type.nameStyle} ${type.nameWeight} ${size}px ${type.name}`;
  ctx.fillText(text, box.width / 2, box.height * 0.34);
  ctx.strokeStyle = dark ? accent : '#9ca3af'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(box.width * 0.2, box.height * 0.43); ctx.lineTo(box.width * 0.8, box.height * 0.43); ctx.stroke();
  if (reason.trim()) {
    ctx.fillStyle = dark ? '#e2e8f0' : '#374151'; ctx.font = `400 52px ${type.body}`;
    const lines = wrapLines(ctx, reason.trim(), box.width * 0.9).slice(0, 3);
    lines.forEach((line, n) => ctx.fillText(line, box.width / 2, box.height * 0.62 + n * 74));
  }
  ctx.textAlign = 'left';
}

export interface Person { name: string; reason: string }

/** Reads the list: one person on each line, with an optional "Name | what for" to change the line for that person. */
export function parsePeople(text: string, defaultReason: string): Person[] {
  const people: Person[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue;
    const bar = line.indexOf('|');
    const name = (bar < 0 ? line : line.slice(0, bar)).trim(), reason = bar < 0 ? defaultReason : line.slice(bar + 1).trim() || defaultReason;
    if (name) people.push({ name, reason });
  }
  return people;
}

/** One full certificate on a canvas, for the preview. */
export function drawWhole(canvas: HTMLCanvasElement, look: CertificateLook, words: CertificateWords, person: Person | null, scale: number, logo: CertificateLogo | null = null): void {
  const { width, height } = SIZE[look.paper];
  canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d')!;
  const base = document.createElement('canvas'); base.width = width; base.height = height;
  drawTemplate(base.getContext('2d')!, look, words, logo);
  if (person) {
    const box = personalBox(look), layer = document.createElement('canvas'); layer.width = Math.round(box.width); layer.height = Math.round(box.height);
    drawPersonal(layer.getContext('2d')!, look, person.name, person.reason); base.getContext('2d')!.drawImage(layer, box.x, box.y);
  }
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
}
