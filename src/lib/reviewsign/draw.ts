/** Drawing the "Review us" desk sign: a headline, QR codes that open your review, follow or pay pages, and your details. */
import { encodeQr } from '../qr/encoder';
import { FONT, SCRIPT_FONT, roundRect, star, wrap, type IconImage } from './canvasKit';
import { drawQuoteCard } from './quoteCard';
import { drawColumns, drawFeature, drawQrTile, drawRows, type Cell } from './blocks';

export type ThemeId = 'darkgold' | 'royal' | 'white' | 'orange' | 'green' | 'maroon' | 'black' | 'blackgold' | 'pink' | 'teal' | 'plum' | 'cream' | 'mint' | 'sky' | 'silver';
export type SizeId = 'tent' | 'a6' | 'a5' | 'a4' | 'four';
export type BorderId = 'auto' | 'double' | 'single' | 'corners' | 'dotted' | 'rounded' | 'arch' | 'none';
/** classic: codes in the middle. columns: coloured strips. rows: icon, label and code on each row. feature: one big code with a big icon. */
export type LayoutId = 'classic' | 'columns' | 'rows' | 'feature' | 'review';
export interface Theme { bg: string; text: string; muted: string; accent: string; ring: string; light: boolean; border: Exclude<BorderId, 'auto'> }
export const THEMES: Record<ThemeId, Theme> = {
  darkgold: { bg: '#1c2b38', text: '#ffffff', muted: '#cbd5e1', accent: '#e9c24f', ring: '#e9c24f', light: false, border: 'double' },
  royal: { bg: '#1e1b4b', text: '#ffffff', muted: '#ddd6fe', accent: '#fbbf24', ring: '#fbbf24', light: false, border: 'corners' },
  white: { bg: '#ffffff', text: '#111827', muted: '#4b5563', accent: '#c2410c', ring: '#c2410c', light: true, border: 'single' },
  orange: { bg: '#c2410c', text: '#ffffff', muted: '#ffedd5', accent: '#fde68a', ring: '#fde68a', light: false, border: 'dotted' },
  green: { bg: '#14532d', text: '#ffffff', muted: '#dcfce7', accent: '#fde047', ring: '#fde047', light: false, border: 'double' },
  maroon: { bg: '#5b1a1a', text: '#ffffff', muted: '#fde8e8', accent: '#f2c75c', ring: '#f2c75c', light: false, border: 'corners' },
  blackgold: { bg: '#0b0b0b', text: '#ffffff', muted: '#d6d3d1', accent: '#e9c24f', ring: '#e9c24f', light: false, border: 'single' },
  black: { bg: '#111111', text: '#ffffff', muted: '#d4d4d4', accent: '#f0b9a0', ring: '#f0b9a0', light: false, border: 'single' },
  teal: { bg: '#0f4c4c', text: '#ffffff', muted: '#ccfbf1', accent: '#f4d35e', ring: '#f4d35e', light: false, border: 'rounded' },
  plum: { bg: '#3b0764', text: '#ffffff', muted: '#f3e8ff', accent: '#f5c451', ring: '#f5c451', light: false, border: 'double' },
  cream: { bg: '#fff7ed', text: '#431407', muted: '#78350f', accent: '#9a3412', ring: '#b45309', light: true, border: 'corners' },
  mint: { bg: '#ecfdf5', text: '#064e3b', muted: '#065f46', accent: '#047857', ring: '#047857', light: true, border: 'dotted' },
  sky: { bg: '#f0f9ff', text: '#0c4a6e', muted: '#075985', accent: '#0369a1', ring: '#0369a1', light: true, border: 'rounded' },
  silver: { bg: '#e9ebed', text: '#1f2933', muted: '#52606d', accent: '#c62828', ring: '#9aa5b1', light: true, border: 'double' },
  pink: { bg: '#fdf2f8', text: '#500724', muted: '#831843', accent: '#be185d', ring: '#be185d', light: true, border: 'double' },
};
/** Paper sizes in millimetres. "four" is four small A6 signs on one A4 page. "tent" is two A6 panels in one strip that folds into a stand. */
export const SIZES: Record<SizeId, { w: number; h: number; pageW: number; pageH: number }> = {
  tent: { w: 105, h: 148, pageW: 210, pageH: 297 }, a6: { w: 105, h: 148, pageW: 105, pageH: 148 }, a5: { w: 148, h: 210, pageW: 148, pageH: 210 }, a4: { w: 210, h: 297, pageW: 210, pageH: 297 }, four: { w: 105, h: 148, pageW: 210, pageH: 297 },
};

export interface SignInput {
  theme: ThemeId; border: BorderId; layout: LayoutId; frame: boolean; script: boolean; stars: boolean; showRating: boolean; headline: string; scanLabel: string; subline: string; business: string; address: string; tagline: string; payNote: string;
  qrs: { url: string; caption: string; platform: string; icon: IconImage }[];
  rating: string; count: string; reviewsWord: string; caps: boolean;
  logo: { source: CanvasImageSource; width: number; height: number } | null;
  /** The customer review card: the review (a real one the owner pastes in), who wrote it and the two labels beside the rating. */
  quote: string; reviewer: string; ratingWord: string; ratingTitle: string;
}

/** A link that a phone can open, or '' when what was typed is not a web address. */
export function normaliseLink(raw: string): string {
  const text = raw.trim(); if (!text || text.length > 300 || /\s/.test(text)) return '';
  const full = /^https?:\/\//i.test(text) ? text : /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$|\?|#)/i.test(text) ? `https://${text}` : '';
  try { return full ? new URL(full).href : ''; } catch { return ''; }
}
/** The rating if it is a number from 1 to 5, else null. */
export function parseRating(raw: string): number | null { const n = Number(raw.trim().replace(',', '.')); return raw.trim() && n >= 1 && n <= 5 ? Math.round(n * 10) / 10 : null; }
export const parseCount = (raw: string): number | null => { const n = Number(raw.replace(/[,\s]/g, '')); return raw.trim() && Number.isInteger(n) && n > 0 && n < 100000000 ? n : null; };


function drawBorder(ctx: CanvasRenderingContext2D, W: number, H: number, u: number, t: Theme, style: Exclude<BorderId, 'auto'>) {
  ctx.strokeStyle = t.ring; ctx.fillStyle = t.ring; const m = 5 * u, thin = Math.max(1, 0.4 * u);
  if (style === 'none') return;
  if (style === 'single') { ctx.lineWidth = thin * 1.6; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); }
  if (style === 'double') { ctx.lineWidth = thin * 1.6; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); ctx.lineWidth = thin * 0.7; ctx.strokeRect(m + 1.8 * u, m + 1.8 * u, W - 2 * m - 3.6 * u, H - 2 * m - 3.6 * u); }
  if (style === 'rounded') { ctx.lineWidth = thin * 1.8; roundRect(ctx, m, m, W - 2 * m, H - 2 * m, 6 * u); ctx.stroke(); ctx.lineWidth = thin * 0.7; roundRect(ctx, m + 1.8 * u, m + 1.8 * u, W - 2 * m - 3.6 * u, H - 2 * m - 3.6 * u, 4.4 * u); ctx.stroke(); }
  if (style === 'arch') {
    const r = W / 2 - m, cxm = W / 2, arc = (inset: number, lw: number) => { const rr = r - inset; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(m + inset, H - m - inset); ctx.lineTo(m + inset, m + r); ctx.arc(cxm, m + r, rr, Math.PI, 0); ctx.lineTo(W - m - inset, H - m - inset); ctx.closePath(); ctx.stroke(); };
    arc(0, thin * 1.8); arc(1.8 * u, thin * 0.7);
  }
  if (style === 'dotted') { const r = 0.55 * u, step = 2.6 * u; for (let x = m; x <= W - m + 0.1; x += step) for (const y of [m, H - m]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); } for (let y = m + step; y < H - m - 0.1; y += step) for (const x of [m, W - m]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); } }
  if (style === 'corners') {
    ctx.lineWidth = thin * 0.8; ctx.strokeRect(m + 1.2 * u, m + 1.2 * u, W - 2 * m - 2.4 * u, H - 2 * m - 2.4 * u); ctx.lineWidth = thin * 2.2; const k = 12 * u;
    for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]] as const) { ctx.beginPath(); ctx.moveTo(x + dx * k, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * k); ctx.stroke(); }
  }
}

/** The sign as a canvas `px` pixels wide. */
export function drawSign(input: SignInput, size: SizeId, px: number): HTMLCanvasElement {
  const dims = SIZES[size], W = Math.round(px), H = Math.round((px * dims.h) / dims.w), u = W / 100, t = THEMES[input.theme];
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  const borderStyle = input.border === 'auto' ? t.border : input.border, arch = borderStyle === 'arch';
  drawBorder(ctx, W, H, u, t, borderStyle);
  const cx = W / 2, script = input.script, up = (s: string) => (input.caps ? s.toUpperCase() : s), upHead = (s: string) => (input.caps && !script ? s.toUpperCase() : s);
  const rating = input.showRating ? parseRating(input.rating) : null, count = input.showRating ? parseCount(input.count) : null;
  const cells: Cell[] = (input.qrs.length ? input.qrs : [{ url: '', caption: '', platform: 'google', icon: null }]).slice(0, 4).map((q) => ({ qr: encodeQr(q.url || 'https://example.com/review', 'M'), caption: q.caption.trim(), platform: q.platform, icon: q.icon }));
  if (input.layout === 'review') { drawQuoteCard(ctx, input, cells[0]!, W, H, u, t); return canvas; }
  const n = cells.length, multi = n > 1, rows = n === 4 ? 2 : 1, gapX = 4 * u, capH = multi ? 7 * u : 0, classic = input.layout === 'classic';
  const topPad = (arch ? 28 : 12) * u, headWidth = (arch ? 66 : 74) * u;
  // Headline: as large as fits.
  const headline = upHead(input.headline.trim() || (classic ? ' ' : ''));
  const maxLines = classic ? 3 : 2, headMax = (classic ? 11 : 9) * u, headFont = (px2: number) => (script ? `700 ${px2 * 1.12}px ${SCRIPT_FONT}` : `700 ${px2}px ${FONT}`);
  let headSize = headMax, lines: string[] = [];
  if (headline) for (; headSize >= 5.5 * u; headSize -= 0.5 * u) { ctx.font = headFont(headSize); lines = wrap(ctx, headline, headWidth); if (lines.length <= maxLines && Math.max(...lines.map((l) => ctx.measureText(l).width)) <= headWidth) break; }
  const headH = lines.length * headSize * 1.14;
  const addressLines = (() => { ctx.font = `400 ${3 * u}px ${FONT}`; return input.address.trim() ? wrap(ctx, input.address.trim(), 76 * u).slice(0, 4) : []; })();
  const subText = (input.subline.trim() ? (script ? input.subline.trim() : up(input.subline.trim())) : '');
  const subFont = script ? `700 ${3.9 * u}px ${SCRIPT_FONT}` : `600 ${2.9 * u}px ${FONT}`;
  const subLines = (() => { ctx.font = subFont; return subText ? wrap(ctx, subText, 80 * u).slice(0, 2) : ['']; })();
  const payLines = (() => { ctx.font = `500 ${2.5 * u}px ${FONT}`; return input.payNote.trim() ? wrap(ctx, input.payNote.trim(), 78 * u).slice(0, 2) : []; })();
  const extraSub = (subLines.length - 1) * 4 * u + (input.stars ? (input.logo ? 10.5 : 6.5) * u : 0) + (payLines.length ? payLines.length * 3.3 * u + 1 * u : 0);

  /** Everything under the codes: the line of thanks, five stars, the business name with its logo, the address, the rating. Returns where it ends. */
  const footer = (c: CanvasRenderingContext2D, from: number): number => {
    let y = from; c.textAlign = 'center';
    c.fillStyle = t.text; c.font = subFont; subLines.forEach((l, i) => { c.fillText(l, cx, y); y += i < subLines.length - 1 ? 4 * u : 0; }); y += 7 * u;
    if (input.stars) { for (let i = 0; i < 5; i += 1) { star(c, cx + (i - 2) * 7 * u, y - 0.5 * u, 2.7 * u); c.fillStyle = '#f5b50a'; c.fill(); } y += (input.logo ? 10.5 : 6.5) * u; }
    // Business name with the small logo to its left, centred together.
    const logo = input.logo, logoGap = 2.4 * u, logoMax = { w: 14 * u, h: 10 * u };
    const logoSize = logo ? (() => { const k = Math.min(logoMax.w / logo.width, logoMax.h / logo.height); return { w: logo.width * k, h: logo.height * k }; })() : { w: 0, h: 0 };
    const room = 82 * u - (logo ? logoSize.w + logoGap : 0);
    let nameSize = 6 * u; c.font = `700 ${nameSize}px ${FONT}`; while (c.measureText(input.business || ' ').width > room && nameSize > 3.2 * u) { nameSize -= 0.3 * u; c.font = `700 ${nameSize}px ${FONT}`; }
    const nameW = c.measureText(input.business.trim()).width, rowW = nameW + (logo ? logoSize.w + logoGap : 0), rowX = cx - rowW / 2;
    if (logo) c.drawImage(logo.source, rowX, y - nameSize * 0.36 - logoSize.h / 2, logoSize.w, logoSize.h);
    c.fillStyle = t.text; c.textAlign = 'left'; c.fillText(input.business.trim(), rowX + (logo ? logoSize.w + logoGap : 0), y); c.textAlign = 'center';
    y += Math.max(4.6 * u, logo ? logoSize.h / 2 - nameSize * 0.36 + 3 * u : 0);
    c.fillStyle = t.muted; c.font = `400 ${3 * u}px ${FONT}`; addressLines.forEach((l) => { c.fillText(l, cx, y); y += 4.1 * u; });
    if (payLines.length) { y += 0.4 * u; c.font = `500 ${2.5 * u}px ${FONT}`; c.fillStyle = t.text; payLines.forEach((l) => { c.fillText(l, cx, y); y += 3.3 * u; }); y += 0.6 * u; }
    // Rating row: the number and the stars are centred as one group, and the count sits under the middle star.
    if (rating) {
      y += 4 * u; const r = 3 * u, gap = 7 * u, starsW = gap * 4 + 2 * r, numSize = 6 * u;
      c.font = `700 ${numSize}px ${FONT}`; const numW = c.measureText(rating.toFixed(1)).width, space = 3 * u, groupW = numW + space + starsW, gx = cx - groupW / 2;
      c.fillStyle = t.text; c.textAlign = 'left'; c.fillText(rating.toFixed(1), gx, y + numSize * 0.36); c.textAlign = 'center';
      const sx = gx + numW + space + r;
      for (let i = 0; i < 5; i += 1) {
        const fill = Math.max(0, Math.min(1, rating - i)), x = sx + i * gap;
        c.save(); star(c, x, y, r); c.fillStyle = 'rgba(255,255,255,0.22)'; if (t.light) c.fillStyle = '#e5e7eb'; c.fill(); c.clip(); c.fillStyle = '#f5b50a'; c.fillRect(x - r, y - r, 2 * r * fill, 2 * r); c.restore();
      }
      y += r + 5.6 * u;
      if (count) { c.fillStyle = t.muted; c.font = `500 ${3.4 * u}px ${FONT}`; c.fillText(`${count.toLocaleString('en-IN')} ${input.reviewsWord.trim() || 'Reviews'}`, sx + 2 * gap, y); y += 2 * u; }
    }
    if (!rating && count) { y += 4 * u; c.fillStyle = t.text; c.font = `700 ${4.6 * u}px ${FONT}`; c.fillText(`${count.toLocaleString('en-IN')} ${input.reviewsWord.trim() || 'Reviews'}`, cx, y); y += 2 * u; }
    return y;
  };
  const header = (): number => {
    let y = topPad + headSize * 0.95;
    if (lines.length || classic) { ctx.fillStyle = t.accent; ctx.font = headFont(headSize); lines.forEach((l) => { ctx.fillText(l, cx, y); y += headSize * 1.14; }); y = y - headSize * 1.14 + 6 * u; } else y = topPad;
    if (input.scanLabel.trim() || classic) { ctx.fillStyle = t.text; ctx.font = `600 ${3.6 * u}px ${FONT}`; ctx.fillText(up(input.scanLabel.trim()), cx, y + 3 * u); y += 6 * u; }
    return y;
  };
  const tagline = () => { if (input.tagline.trim()) { ctx.fillStyle = t.muted; ctx.font = `500 ${2.3 * u}px ${FONT}`; ctx.fillText(up(input.tagline.trim()), cx, H - 10 * u); } };

  if (!classic) {
    const bodyTop = header() + (lines.length ? 1 : 0) * u, limit = H - (input.tagline.trim() ? 14 : 9) * u;
    const scratch = document.createElement('canvas').getContext('2d')!; scratch.textAlign = 'center';
    const footH = footer(scratch, 0), footTop = Math.max(bodyTop + 30 * u, limit - footH);
    const env = { ctx, W, u, t, frame: input.frame, up };
    const bodyBottom = footTop - 7 * u;
    if (input.layout === 'columns') drawColumns(env, cells, bodyTop, bodyBottom); else if (input.layout === 'rows') drawRows(env, cells, bodyTop, bodyBottom); else drawFeature(env, cells, bodyTop, bodyBottom);
    ctx.textAlign = 'center'; footer(ctx, footTop); tagline();
    return canvas;
  }

  // Classic: the codes in the middle, as large as fits.
  let tile = (n === 1 ? 50 : n === 2 ? 38 : n === 3 ? 25 : 37) * u;
  const blockH = (tileSize: number) => rows * (tileSize + capH) + (rows - 1) * 3 * u;
  const need = (tileSize: number) => topPad + headH + 4 * u + 5 * u + blockH(tileSize) + 5 * u + 3.4 * u + 6 * u + 7 * u + addressLines.length * 4.1 * u + extraSub + (rating ? (count ? 17 * u : 11 * u) : count ? 8 * u : 0) + 10 * u;
  while (tile > (multi ? 20 : 28) * u && need(tile) > H) tile -= 2 * u;
  let y = header();
  cells.forEach((item, i) => {
    const inRow = n === 4 ? 2 : n, rowIndex = Math.floor(i / inRow), colIndex = i % inRow, rowW = inRow * tile + (inRow - 1) * gapX, left = cx - rowW / 2 + colIndex * (tile + gapX), top = y + rowIndex * (tile + capH + 3 * u);
    drawQrTile(ctx, u, t, item.qr, left, top, tile, input.frame);
    if (multi && item.caption) { ctx.fillStyle = t.text; ctx.font = `600 ${2.5 * u}px ${FONT}`; ctx.textAlign = 'center'; wrap(ctx, up(item.caption), tile + gapX * 0.8).slice(0, 2).forEach((l, k) => ctx.fillText(l, left + tile / 2, top + tile + 3.6 * u + k * 3 * u)); }
  });
  y += blockH(tile) + 5 * u;
  footer(ctx, y); tagline();
  return canvas;
}

/** The whole printed page at `dpi`. "four" is four signs with cut marks. "tent" is two fold-and-stand strips: the lower panel is turned upside down so both faces stand upright. */
export function drawPage(input: SignInput, size: SizeId, dpi: number): HTMLCanvasElement {
  const dims = SIZES[size], mm = dpi / 25.4;
  if (size !== 'four' && size !== 'tent') return drawSign(input, size, Math.round(dims.w * mm));
  const page = document.createElement('canvas'); page.width = Math.round(dims.pageW * mm); page.height = Math.round(dims.pageH * mm);
  const ctx = page.getContext('2d')!; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, page.width, page.height);
  const one = drawSign(input, size, Math.round(dims.w * mm)), cw = one.width, ch = one.height, top = Math.round((page.height - 2 * ch) / 2);
  ctx.strokeStyle = '#9ca3af'; ctx.fillStyle = '#6b7280'; ctx.lineWidth = Math.max(1, mm * 0.2); const k = mm * 3;
  const marks = (x: number, y: number) => { for (const [px, py] of [[x, y], [x + cw, y], [x, y + ch], [x + cw, y + ch]] as const) { ctx.beginPath(); ctx.moveTo(px - k, py); ctx.lineTo(px + k, py); ctx.moveTo(px, py - k); ctx.lineTo(px, py + k); ctx.stroke(); } };
  if (size === 'four') { for (let r = 0; r < 2; r += 1) for (let c = 0; c < 2; c += 1) { ctx.drawImage(one, c * cw, top + r * ch); marks(c * cw, top + r * ch); } return page; }
  for (let c = 0; c < 2; c += 1) {
    const x = c * cw; ctx.drawImage(one, x, top);
    ctx.save(); ctx.translate(x + cw / 2, top + ch + ch / 2); ctx.rotate(Math.PI); ctx.drawImage(one, -cw / 2, -ch / 2); ctx.restore();
    ctx.setLineDash([mm * 2, mm * 1.5]); ctx.beginPath(); ctx.moveTo(x, top + ch); ctx.lineTo(x + cw, top + ch); ctx.stroke(); ctx.setLineDash([]);
    marks(x, top);
  }
  return page;
}
