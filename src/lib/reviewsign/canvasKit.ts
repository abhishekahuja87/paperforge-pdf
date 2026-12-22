/** Small canvas helpers shared by the sign layouts: text wrapping, shapes, plain line icons and the colours of each place. */
export const FONT = 'Poppins, "Segoe UI", system-ui, "Noto Sans", "Noto Sans Devanagari", sans-serif';
export const SCRIPT_FONT = '"Dancing Script", "Pacifico", "Brush Script MT", cursive';

export function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) { const next = line ? `${line} ${word}` : word; if (line && ctx.measureText(next).width > width) { out.push(line); line = word; } else line = next; }
    out.push(line);
  }
  return out.filter((l, i, all) => l || (i > 0 && i < all.length - 1));
}
export function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath(); for (let i = 0; i < 10; i += 1) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.42 : r; ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } ctx.closePath();
}
export const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };

/** True when white text reads better than dark text on this colour. */
export function isDark(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
}

export type GlyphKind = 'star' | 'heart' | 'chat' | 'fork' | 'globe' | 'rupee' | 'pin' | 'play' | 'person' | 'people' | 'phone' | 'tag';
/** A plain, neutral icon for each place. They are simple line drawings, not the logos of those companies. */
export const GLYPH: Record<string, GlyphKind> = {
  google: 'star', instagram: 'heart', facebook: 'people', youtube: 'play', whatsapp: 'chat', zomato: 'fork', swiggy: 'fork', tripadvisor: 'star', justdial: 'tag', maps: 'pin', marketplace: 'tag', apps: 'phone', website: 'globe', menu: 'fork', telegram: 'chat', linkedin: 'person', other: 'globe', upi: 'rupee',
};
/** Background of each strip in the Columns layout: a colour (or two to three for a gradient) and nothing else. */
export const STRIP: Record<string, string[]> = {
  google: ['#ffffff'], instagram: ['#7c3aed', '#db2777', '#f97316'], facebook: ['#1d4ed8'], youtube: ['#b91c1c'], whatsapp: ['#15803d'], zomato: ['#be123c'], swiggy: ['#ea580c'], tripadvisor: ['#047857'], justdial: ['#1e40af'], maps: ['#0f766e'], marketplace: ['#7e22ce'], apps: ['#1e3a8a'], website: ['#0e7490'], menu: ['#92400e'], telegram: ['#0369a1'], linkedin: ['#0a66c2'], upi: ['#312e81'], other: ['#334155'],
};

/** A line icon centred on (cx, cy) that fits a square of side `s`. */
export function drawGlyph(ctx: CanvasRenderingContext2D, kind: GlyphKind, cx: number, cy: number, s: number, color: string) {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1, s * 0.075); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const r = s / 2, line = (x1: number, y1: number, x2: number, y2: number) => { ctx.beginPath(); ctx.moveTo(cx + x1 * s, cy + y1 * s); ctx.lineTo(cx + x2 * s, cy + y2 * s); ctx.stroke(); };
  if (kind === 'star') { star(ctx, cx, cy + s * 0.03, r * 0.95); ctx.stroke(); }
  if (kind === 'heart') { ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.85); ctx.bezierCurveTo(cx - r * 1.35, cy + r * 0.05, cx - r * 0.95, cy - r * 0.95, cx, cy - r * 0.35); ctx.bezierCurveTo(cx + r * 0.95, cy - r * 0.95, cx + r * 1.35, cy + r * 0.05, cx, cy + r * 0.85); ctx.closePath(); ctx.stroke(); }
  if (kind === 'chat') { roundRect(ctx, cx - r * 0.9, cy - r * 0.72, r * 1.8, r * 1.2, r * 0.3); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy + r * 0.48); ctx.lineTo(cx - r * 0.55, cy + r * 0.92); ctx.lineTo(cx - r * 0.05, cy + r * 0.48); ctx.stroke(); for (const dx of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.arc(cx + dx * r, cy - r * 0.12, s * 0.035, 0, 7); ctx.fill(); } }
  if (kind === 'fork') { line(-0.24, -0.45, -0.24, 0.45); for (const x of [-0.38, -0.24, -0.1]) line(x, -0.45, x, -0.12); ctx.beginPath(); ctx.moveTo(cx - 0.38 * s, cy - 0.12 * s); ctx.quadraticCurveTo(cx - 0.24 * s, cy + 0.06 * s, cx - 0.1 * s, cy - 0.12 * s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + 0.2 * s, cy - 0.45 * s); ctx.quadraticCurveTo(cx + 0.46 * s, cy - 0.28 * s, cx + 0.32 * s, cy + 0.1 * s); ctx.lineTo(cx + 0.2 * s, cy + 0.1 * s); ctx.closePath(); ctx.stroke(); line(0.2, 0.1, 0.2, 0.45); }
  if (kind === 'globe') { ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.38, r * 0.9, 0, 0, 7); ctx.stroke(); line(-0.45, 0, 0.45, 0); line(-0.37, -0.2, 0.37, -0.2); line(-0.37, 0.2, 0.37, 0.2); }
  if (kind === 'rupee') { ctx.font = `700 ${s * 1.05}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('\u20B9', cx, cy + s * 0.04); ctx.textBaseline = 'alphabetic'; }
  if (kind === 'pin') { ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.95); ctx.bezierCurveTo(cx - r * 1.1, cy - r * 0.1, cx - r * 0.8, cy - r * 0.9, cx, cy - r * 0.9); ctx.bezierCurveTo(cx + r * 0.8, cy - r * 0.9, cx + r * 1.1, cy - r * 0.1, cx, cy + r * 0.95); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy - r * 0.3, r * 0.26, 0, 7); ctx.stroke(); }
  if (kind === 'play') { roundRect(ctx, cx - r * 0.95, cy - r * 0.65, r * 1.9, r * 1.3, r * 0.35); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - r * 0.2, cy - r * 0.3); ctx.lineTo(cx + r * 0.38, cy); ctx.lineTo(cx - r * 0.2, cy + r * 0.3); ctx.closePath(); ctx.fill(); }
  if (kind === 'person') { ctx.beginPath(); ctx.arc(cx, cy - r * 0.4, r * 0.3, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy + r * 0.95, r * 0.75, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  if (kind === 'people') { for (const [dx, k] of [[-0.3, 0.8], [0.22, 1]] as const) { ctx.beginPath(); ctx.arc(cx + dx * r, cy - r * 0.4 * k, r * 0.27 * k, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + dx * r, cy + r * 0.9, r * 0.68 * k, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); } }
  if (kind === 'phone') { roundRect(ctx, cx - r * 0.5, cy - r * 0.92, r, r * 1.84, r * 0.2); ctx.stroke(); line(-0.12, 0.34, 0.12, 0.34); }
  if (kind === 'tag') { ctx.beginPath(); ctx.moveTo(cx - r * 0.85, cy - r * 0.1); ctx.lineTo(cx - r * 0.1, cy - r * 0.85); ctx.lineTo(cx + r * 0.85, cy - r * 0.85); ctx.lineTo(cx + r * 0.85, cy + r * 0.1); ctx.lineTo(cx + r * 0.1, cy + r * 0.85); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + r * 0.42, cy - r * 0.42, r * 0.14, 0, 7); ctx.fill(); }
  ctx.restore();
}

export type IconImage = { source: CanvasImageSource; width: number; height: number } | null;
/** The owner's own icon when one was added, otherwise the plain icon for that place. */
export function drawIcon(ctx: CanvasRenderingContext2D, platform: string, image: IconImage, cx: number, cy: number, s: number, color: string) {
  if (!image) { drawGlyph(ctx, GLYPH[platform] ?? 'globe', cx, cy, s, color); return; }
  const k = Math.min(s / image.width, s / image.height), w = image.width * k, h = image.height * k;
  ctx.drawImage(image.source, cx - w / 2, cy - h / 2, w, h);
}
