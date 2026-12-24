/** The "Customer review" card: one real review in large type, who wrote it, the rating and number of reviews, and a small code to leave one more. */
import type { SignInput, Theme } from './draw';
import { FONT, drawGlyph, star, wrap } from './canvasKit';
import { drawQrTile, type Cell } from './blocks';

export const MAX_QUOTE = 520;

/** Draws everything inside the border. `canvas` is already filled with the background and the border. */
export function drawQuoteCard(ctx: CanvasRenderingContext2D, input: SignInput, cell: Cell, W: number, H: number, u: number, t: Theme): void {
  const cx = W / 2, left = 11 * u, boxW = W - 22 * u, up = (s: string) => (input.caps ? s.toUpperCase() : s);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

  // Big quotation marks in the corners, in a soft tint of the accent colour.
  ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = t.accent; ctx.font = `700 ${24 * u}px Georgia, "Times New Roman", serif`;
  ctx.fillText('\u201C', 8 * u, 24 * u); ctx.textAlign = 'right'; ctx.fillText('\u201D', W - 8 * u, 70 * u); ctx.restore(); ctx.textAlign = 'left';

  // The review, as large as fits in its box.
  const quote = input.quote.trim().slice(0, MAX_QUOTE), top = 15 * u, boxH = 39 * u;
  let size = 5.4 * u, rows: string[] = [];
  const text = quote || 'Type a real customer review here. Use only reviews that a customer really wrote.';
  for (; size >= 2.3 * u; size -= 0.2 * u) { ctx.font = `400 ${size}px ${FONT}`; rows = wrap(ctx, text, boxW - 8 * u); if (rows.length * size * 1.42 <= boxH) break; }
  ctx.fillStyle = quote ? t.text : t.muted; ctx.font = `400 ${size}px ${FONT}`;
  let y = top + size; rows.forEach((row) => { ctx.fillText(row, left + 5 * u, y); y += size * 1.42; });

  // Who wrote it: a plain avatar, the name and five gold stars.
  const nameY = 63 * u;
  ctx.strokeStyle = t.text; ctx.lineWidth = Math.max(1, 0.4 * u); ctx.beginPath(); ctx.arc(left + 6 * u, nameY - 1.2 * u, 5 * u, 0, 7); ctx.stroke();
  drawGlyph(ctx, 'person', left + 6 * u, nameY - 1.2 * u, 6 * u, t.text);
  const name = input.reviewer.trim();
  if (name) { ctx.fillStyle = t.text; ctx.font = `700 ${4.4 * u}px ${FONT}`; ctx.fillText(name, left + 13 * u, nameY - 1.2 * u); }
  for (let i = 0; i < 5; i += 1) { star(ctx, left + 14 * u + i * 3.8 * u, nameY + 3.2 * u, 1.5 * u); ctx.fillStyle = '#f5b50a'; ctx.fill(); }

  ctx.strokeStyle = t.ring; ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1, 0.35 * u); ctx.beginPath(); ctx.moveTo(left, 72 * u); ctx.lineTo(W - left, 72 * u); ctx.stroke(); ctx.globalAlpha = 1;

  // Where the review is from, then the rating and the number of reviews.
  ctx.textAlign = 'center';
  const place = input.headline.trim();
  if (place) { ctx.fillStyle = t.muted; ctx.font = `700 ${5.2 * u}px ${FONT}`; ctx.fillText(place, cx, 80 * u); }
  const rating = Number(input.rating.trim().replace(',', '.')), count = Number(input.count.replace(/[,\s]/g, ''));
  /** A big number with a word after it, centred, shrunk if the pair is wider than the card. */
  const pair = (number: string, word: string, numSize: number, wordSize: number, y: number, numColour: string, wordWeight: number) => {
    let k = 1; const gap = 2 * u;
    const width = () => { ctx.font = `700 ${numSize * k}px ${FONT}`; const a = ctx.measureText(number).width; ctx.font = `${wordWeight} ${wordSize * k}px ${FONT}`; return a + gap + ctx.measureText(word).width; };
    while (width() > boxW && k > 0.5) k -= 0.05;
    ctx.font = `700 ${numSize * k}px ${FONT}`; const nW = ctx.measureText(number).width; const gx = cx - width() / 2;
    ctx.textAlign = 'left'; ctx.fillStyle = numColour; ctx.font = `700 ${numSize * k}px ${FONT}`; ctx.fillText(number, gx, y);
    ctx.fillStyle = t.text; ctx.font = `${wordWeight} ${wordSize * k}px ${FONT}`; ctx.fillText(word, gx + nW + gap, y); ctx.textAlign = 'center';
  };
  const hasRating = input.showRating && rating >= 1 && rating <= 5, hasCount = input.showRating && Number.isInteger(count) && count > 0;
  let rowY = 92 * u;
  if (hasRating) {
    pair(rating.toFixed(1), up(input.ratingWord.trim() || 'Star'), 13 * u, 8 * u, rowY, t.accent, 600);
    ctx.fillStyle = t.text; ctx.font = `600 ${4.2 * u}px ${FONT}`; ctx.fillText(up(input.ratingTitle.trim() || 'Customer rating'), cx, rowY + 6 * u); rowY += 14 * u;
  }
  if (hasCount) pair(count.toLocaleString('en-IN'), up(input.reviewsWord.trim() || 'Reviews'), 8.5 * u, 4 * u, rowY, t.accent, 600);

  // The business, its address and a small code to leave a review.
  const tile = 19 * u, footTop = H - 11 * u - tile, qx = W - 10 * u - tile;
  drawQrTile(ctx, u, t, cell.qr, qx, footTop, tile, input.frame);
  ctx.textAlign = 'center'; ctx.fillStyle = t.text; ctx.font = `600 ${2.3 * u}px ${FONT}`;
  const cap = input.scanLabel.trim(); if (cap) wrap(ctx, up(cap), tile + 6 * u).slice(0, 2).forEach((l, i) => ctx.fillText(l, qx + tile / 2, footTop + tile + 3.2 * u + i * 2.8 * u));
  ctx.textAlign = 'left'; const textW = qx - left - 4 * u; let by = footTop + 7 * u;
  let nameSize = 5.4 * u; ctx.font = `700 ${nameSize}px ${FONT}`; while (ctx.measureText(input.business || ' ').width > textW && nameSize > 3 * u) { nameSize -= 0.3 * u; ctx.font = `700 ${nameSize}px ${FONT}`; }
  const logo = input.logo; let textX = left;
  if (logo) { const k = Math.min(11 * u / logo.width, 11 * u / logo.height); ctx.drawImage(logo.source, left, footTop, logo.width * k, logo.height * k); by = footTop + 14 * u; }
  ctx.fillStyle = t.accent; ctx.fillText(input.business.trim(), textX, by); by += 4.6 * u;
  ctx.fillStyle = t.muted; ctx.font = `400 ${2.7 * u}px ${FONT}`; wrap(ctx, input.address.trim(), textW).slice(0, 3).forEach((l) => { ctx.fillText(l, textX, by); by += 3.6 * u; });
  const tagline = input.tagline.trim(); if (tagline) { ctx.fillStyle = t.muted; ctx.font = `500 ${2.2 * u}px ${FONT}`; ctx.fillText(up(tagline), textX, H - 7 * u); }
  textX = 0; void textX;
}
