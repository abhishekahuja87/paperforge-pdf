/**
 * Draws the slides of a PowerPoint (.pptx) file onto canvases, on the device, so the show can present a deck without PowerPoint.
 * It reads the file's own XML: slide order, layouts and masters, theme colours, text with bullets, pictures, basic shapes, lines, tables and groups.
 * Not drawn: animations, transitions, charts, SmartArt, embedded video and sound. Those are listed in `warnings` so the person knows.
 */
import JSZip from 'jszip';

export interface PptxSlideImage { dataUrl: string; hidden: boolean; warnings: string[] }

const SLIDE_WIDTH_PX = 1600;
const EMU_PT = 12700;
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

type El = Element;
const kids = (el: El | null | undefined, name?: string): El[] => (el ? Array.from(el.children).filter((child) => !name || child.localName === name) : []);
const kid = (el: El | null | undefined, name: string): El | null => kids(el, name)[0] ?? null;
const path = (el: El | null | undefined, ...names: string[]): El | null => names.reduce<El | null>((current, name) => kid(current, name), el ?? null);
const num = (el: El | null | undefined, name: string, fallback = 0): number => { const value = el?.getAttribute(name); const parsed = value === null || value === undefined ? NaN : Number(value); return Number.isFinite(parsed) ? parsed : fallback; };
const attr = (el: El | null | undefined, name: string): string | null => el?.getAttribute(name) ?? null;

interface Rel { id: string; type: string; target: string }
interface Ctx {
  zip: JSZip;
  docs: Map<string, Document | null>;
  theme: Record<string, string>;
  clrMap: Record<string, string>;
  majorFont: string;
  minorFont: string;
  media: Map<string, Promise<ImageBitmap | null>>;
  warnings: Set<string>;
}

const resolvePath = (base: string, target: string): string => {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/'); parts.pop();
  for (const piece of target.split('/')) { if (piece === '..') parts.pop(); else if (piece !== '.') parts.push(piece); }
  return parts.join('/');
};

async function readXml(ctx: Pick<Ctx, 'zip' | 'docs'>, name: string): Promise<Document | null> {
  if (ctx.docs.has(name)) return ctx.docs.get(name) ?? null;
  const file = ctx.zip.file(name);
  let doc: Document | null = null;
  if (file) { const parsed = new DOMParser().parseFromString(await file.async('string'), 'application/xml'); doc = parsed.getElementsByTagName('parsererror').length ? null : parsed; }
  ctx.docs.set(name, doc);
  return doc;
}
async function readRels(ctx: Pick<Ctx, 'zip' | 'docs'>, part: string): Promise<Rel[]> {
  const slash = part.lastIndexOf('/');
  const doc = await readXml(ctx, `${part.slice(0, slash + 1)}_rels/${part.slice(slash + 1)}.rels`);
  return doc ? Array.from(doc.getElementsByTagName('Relationship')).map((el) => ({ id: el.getAttribute('Id') ?? '', type: el.getAttribute('Type') ?? '', target: el.getAttribute('Target') ?? '' })).map((rel) => ({ ...rel, target: resolvePath(part, rel.target) })) : [];
}

// ---- Colour ----
const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const toHsl = (r: number, g: number, b: number): [number, number, number] => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b); let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) { const d = max - min; s = l > 0.5 ? d / (2 - max - min) : d / (max + min); h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  return [h, s, l];
};
const fromHsl = (h: number, s: number, l: number): [number, number, number] => {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
};
const SCHEME_FALLBACK: Record<string, string> = { dk1: '000000', lt1: 'FFFFFF', dk2: '44546A', lt2: 'E7E6E6', accent1: '4472C4', accent2: 'ED7D31', accent3: 'A5A5A5', accent4: 'FFC000', accent5: '5B9BD5', accent6: '70AD47', hlink: '0563C1', folHlink: '954F72' };
const PRESET_COLOURS: Record<string, string> = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', grey: '808080', orange: 'FFA500' };

/** The colour inside a fill or colour element (a:solidFill, a:fgClr, a:buClr...), as a CSS colour; null when there is none. */
function colourOf(ctx: Ctx, holder: El | null | undefined, placeholder?: string): string | null {
  const node = kids(holder).find((child) => ['srgbClr', 'schemeClr', 'sysClr', 'prstClr', 'scrgbClr', 'hslClr'].includes(child.localName));
  if (!node) return null;
  let hex: string;
  if (node.localName === 'srgbClr') hex = attr(node, 'val') ?? '000000';
  else if (node.localName === 'sysClr') hex = attr(node, 'lastClr') ?? (attr(node, 'val') === 'window' ? 'FFFFFF' : '000000');
  else if (node.localName === 'prstClr') hex = PRESET_COLOURS[attr(node, 'val') ?? ''] ?? '000000';
  else if (node.localName === 'schemeClr') {
    let key = attr(node, 'val') ?? 'tx1';
    if (key === 'phClr') return placeholder ?? '#000000';
    key = ctx.clrMap[key] ?? key;
    hex = ctx.theme[key] ?? SCHEME_FALLBACK[key] ?? '000000';
  } else return null;
  let r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16), alpha = 1;
  for (const mod of kids(node)) {
    const v = num(mod, 'val') / 100000;
    if (mod.localName === 'alpha') alpha = v;
    else if (mod.localName === 'lumMod' || mod.localName === 'lumOff' || mod.localName === 'satMod') {
      const [h, s, l] = toHsl(r, g, b);
      const next = mod.localName === 'lumMod' ? fromHsl(h, s, Math.min(1, l * v)) : mod.localName === 'lumOff' ? fromHsl(h, s, Math.min(1, l + v)) : fromHsl(h, Math.min(1, s * v), l);
      [r, g, b] = next;
    } else if (mod.localName === 'tint') { const f = (x: number) => 255 * Math.pow(Math.pow(x / 255, 2.2) * v + (1 - v), 1 / 2.2); r = f(r); g = f(g); b = f(b); }
    else if (mod.localName === 'shade') { const f = (x: number) => 255 * Math.pow(Math.pow(x / 255, 2.2) * v, 1 / 2.2); r = f(r); g = f(g); b = f(b); }
  }
  return `rgba(${clamp255(r)},${clamp255(g)},${clamp255(b)},${alpha})`;
}

// ---- Geometry ----
interface Frame { x: number; y: number; w: number; h: number; rot: number; flipH: boolean; flipV: boolean }
interface Group { offX: number; offY: number; extW: number; extH: number; chOffX: number; chOffY: number; chExtW: number; chExtH: number }

function frameOf(xfrm: El | null | undefined): Frame | null {
  if (!xfrm) return null;
  const off = kid(xfrm, 'off'), ext = kid(xfrm, 'ext');
  if (!off || !ext) return null;
  return { x: num(off, 'x'), y: num(off, 'y'), w: num(ext, 'cx'), h: num(ext, 'cy'), rot: num(xfrm, 'rot') / 60000, flipH: attr(xfrm, 'flipH') === '1', flipV: attr(xfrm, 'flipV') === '1' };
}
function mapFrame(frame: Frame, groups: Group[]): Frame {
  let { x, y, w, h } = frame;
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const g = groups[i]!;
    const sx = g.chExtW ? g.extW / g.chExtW : 1, sy = g.chExtH ? g.extH / g.chExtH : 1;
    x = g.offX + (x - g.chOffX) * sx; y = g.offY + (y - g.chOffY) * sy; w *= sx; h *= sy;
  }
  return { ...frame, x, y, w, h };
}

function shapePath(prst: string, w: number, h: number, adj: Map<string, number>): Path2D | null {
  const p = new Path2D();
  const a = (name: string, fallback: number) => (adj.get(name) ?? fallback) / 100000;
  switch (prst) {
    case 'rect': case 'flowChartProcess': case 'snip1Rect': p.rect(0, 0, w, h); return p;
    case 'roundRect': { const r = Math.min(w, h) * Math.min(0.5, a('adj', 16667)); p.roundRect(0, 0, w, h, r); return p; }
    case 'ellipse': case 'flowChartConnector': p.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); return p;
    case 'triangle': { const x = w * a('adj', 50000); p.moveTo(x, 0); p.lineTo(w, h); p.lineTo(0, h); p.closePath(); return p; }
    case 'rtTriangle': p.moveTo(0, 0); p.lineTo(w, h); p.lineTo(0, h); p.closePath(); return p;
    case 'diamond': p.moveTo(w / 2, 0); p.lineTo(w, h / 2); p.lineTo(w / 2, h); p.lineTo(0, h / 2); p.closePath(); return p;
    case 'parallelogram': { const o = Math.min(w, h) * a('adj', 25000) * (w / Math.min(w, h)); p.moveTo(o, 0); p.lineTo(w, 0); p.lineTo(w - o, h); p.lineTo(0, h); p.closePath(); return p; }
    case 'trapezoid': { const o = Math.min(w, h) * a('adj', 25000); p.moveTo(o, 0); p.lineTo(w - o, 0); p.lineTo(w, h); p.lineTo(0, h); p.closePath(); return p; }
    case 'hexagon': { const o = w * 0.25; p.moveTo(o, 0); p.lineTo(w - o, 0); p.lineTo(w, h / 2); p.lineTo(w - o, h); p.lineTo(o, h); p.lineTo(0, h / 2); p.closePath(); return p; }
    case 'rightArrow': { const t = h * (1 - a('adj1', 50000)) / 2, head = Math.min(w, h) * a('adj2', 50000); p.moveTo(0, t); p.lineTo(w - head, t); p.lineTo(w - head, 0); p.lineTo(w, h / 2); p.lineTo(w - head, h); p.lineTo(w - head, h - t); p.lineTo(0, h - t); p.closePath(); return p; }
    case 'leftArrow': { const t = h * (1 - a('adj1', 50000)) / 2, head = Math.min(w, h) * a('adj2', 50000); p.moveTo(w, t); p.lineTo(head, t); p.lineTo(head, 0); p.lineTo(0, h / 2); p.lineTo(head, h); p.lineTo(head, h - t); p.lineTo(w, h - t); p.closePath(); return p; }
    case 'chevron': { const o = Math.min(w, h) * a('adj', 50000); p.moveTo(0, 0); p.lineTo(w - o, 0); p.lineTo(w, h / 2); p.lineTo(w - o, h); p.lineTo(0, h); p.lineTo(o, h / 2); p.closePath(); return p; }
    case 'homePlate': { const o = Math.min(w, h) * a('adj', 50000); p.moveTo(0, 0); p.lineTo(w - o, 0); p.lineTo(w, h / 2); p.lineTo(w - o, h); p.lineTo(0, h); p.closePath(); return p; }
    default: return null;
  }
}
const LINE_SHAPES = new Set(['line', 'straightConnector1', 'bentConnector2', 'bentConnector3', 'curvedConnector3']);

function customPath(geom: El, w: number, h: number): Path2D | null {
  const list = path(geom, 'pathLst');
  const first = kid(list, 'path');
  if (!first) return null;
  const pw = num(first, 'w', w) || w, ph = num(first, 'h', h) || h;
  const sx = w / pw, sy = h / ph;
  const p = new Path2D();
  const pt = (node: El) => { const point = kid(node, 'pt'); return [num(point, 'x') * sx, num(point, 'y') * sy] as const; };
  for (const cmd of kids(first)) {
    if (cmd.localName === 'moveTo') { const [x, y] = pt(cmd); p.moveTo(x, y); }
    else if (cmd.localName === 'lnTo') { const [x, y] = pt(cmd); p.lineTo(x, y); }
    else if (cmd.localName === 'cubicBezTo') { const pts = kids(cmd, 'pt').map((n) => [num(n, 'x') * sx, num(n, 'y') * sy] as const); if (pts.length === 3) p.bezierCurveTo(pts[0]![0], pts[0]![1], pts[1]![0], pts[1]![1], pts[2]![0], pts[2]![1]); }
    else if (cmd.localName === 'quadBezTo') { const pts = kids(cmd, 'pt').map((n) => [num(n, 'x') * sx, num(n, 'y') * sy] as const); if (pts.length === 2) p.quadraticCurveTo(pts[0]![0], pts[0]![1], pts[1]![0], pts[1]![1]); }
    else if (cmd.localName === 'close') p.closePath();
  }
  return p;
}

// ---- Text ----
interface PProps {
  algn?: string; marL?: number; indent?: number; lnPct?: number; lnPts?: number; spcBefPts?: number; spcBefPct?: number; spcAftPts?: number; spcAftPct?: number;
  bu?: 'none' | 'char' | 'num'; buChar?: string; buType?: string; buStart?: number;
  sz?: number; b?: boolean; i?: boolean; u?: boolean; strike?: boolean; colorEl?: El; font?: string;
}
function mergeLevel(into: PProps, lvl: El | null | undefined): void {
  if (!lvl) return;
  if (lvl.hasAttribute('algn')) into.algn = attr(lvl, 'algn')!;
  if (lvl.hasAttribute('marL')) into.marL = num(lvl, 'marL');
  if (lvl.hasAttribute('indent')) into.indent = num(lvl, 'indent');
  const ln = kid(lvl, 'lnSpc'); if (ln) { const pct = kid(ln, 'spcPct'), pts = kid(ln, 'spcPts'); if (pct) { into.lnPct = num(pct, 'val') / 100000; into.lnPts = undefined; } if (pts) { into.lnPts = num(pts, 'val') / 100; into.lnPct = undefined; } }
  const bef = kid(lvl, 'spcBef'); if (bef) { const pct = kid(bef, 'spcPct'), pts = kid(bef, 'spcPts'); if (pct) { into.spcBefPct = num(pct, 'val') / 100000; into.spcBefPts = undefined; } if (pts) { into.spcBefPts = num(pts, 'val') / 100; into.spcBefPct = undefined; } }
  const aft = kid(lvl, 'spcAft'); if (aft) { const pct = kid(aft, 'spcPct'), pts = kid(aft, 'spcPts'); if (pct) { into.spcAftPct = num(pct, 'val') / 100000; into.spcAftPts = undefined; } if (pts) { into.spcAftPts = num(pts, 'val') / 100; into.spcAftPct = undefined; } }
  if (kid(lvl, 'buNone')) into.bu = 'none';
  const bc = kid(lvl, 'buChar'); if (bc) { into.bu = 'char'; into.buChar = attr(bc, 'char') ?? '•'; }
  const ba = kid(lvl, 'buAutoNum'); if (ba) { into.bu = 'num'; into.buType = attr(ba, 'type') ?? 'arabicPeriod'; into.buStart = num(ba, 'startAt', 1); }
  mergeRun(into, kid(lvl, 'defRPr'));
}
function mergeRun(into: PProps, rpr: El | null | undefined): void {
  if (!rpr) return;
  if (rpr.hasAttribute('sz')) into.sz = num(rpr, 'sz') / 100;
  if (rpr.hasAttribute('b')) into.b = attr(rpr, 'b') === '1' || attr(rpr, 'b') === 'true';
  if (rpr.hasAttribute('i')) into.i = attr(rpr, 'i') === '1' || attr(rpr, 'i') === 'true';
  if (rpr.hasAttribute('u')) into.u = attr(rpr, 'u') !== 'none';
  if (rpr.hasAttribute('strike')) into.strike = attr(rpr, 'strike') !== 'noStrike';
  const fill = kid(rpr, 'solidFill'); if (fill) into.colorEl = fill;
  const latin = kid(rpr, 'latin'); if (latin && attr(latin, 'typeface')) into.font = attr(latin, 'typeface')!;
}

const romanOf = (n: number) => { const map: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let out = ''; for (const [v, s] of map) while (n >= v) { out += s; n -= v; } return out; };
const alphaOf = (n: number) => { let out = ''; for (let k = n; k > 0; k = Math.floor((k - 1) / 26)) out = String.fromCharCode(65 + ((k - 1) % 26)) + out; return out; };
function numberText(type: string, n: number): string {
  const body = type.startsWith('alphaLc') ? alphaOf(n).toLowerCase() : type.startsWith('alphaUc') ? alphaOf(n) : type.startsWith('romanLc') ? romanOf(n).toLowerCase() : type.startsWith('romanUc') ? romanOf(n) : String(n);
  return type.endsWith('ParenBoth') ? `(${body})` : type.endsWith('ParenR') ? `${body})` : type.endsWith('Period') ? `${body}.` : body;
}

interface Seg { text: string; sizePt: number; bold: boolean; italic: boolean; underline: boolean; strike: boolean; colour: string; font: string; baseline: number }
interface Line { segs: Seg[]; width: number; maxPx: number }
interface ParaLayout { lines: Line[]; before: number; after: number; lineFactor: number; linePts: number | null; bullet: string; bulletSeg: Seg | null; marL: number; indent: number; algn: string }

interface TextEnv {
  ctx: Ctx;
  /** From weakest to strongest: lists of level properties. */
  chain: El[];
  defaultColour: string | null;
}

function fontFamily(ctx: Ctx, face: string | undefined): string {
  let name = face ?? '+mn-lt';
  if (name === '+mj-lt') name = ctx.majorFont; else if (name === '+mn-lt') name = ctx.minorFont;
  if (name.startsWith('+')) name = ctx.minorFont;
  const safe = name.replace(/"/g, '');
  return `"${safe}", Calibri, Carlito, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans Devanagari", "Noto Sans Malayalam", "Noto Sans Tamil", "Noto Sans Telugu", sans-serif`;
}

function buildParas(env: TextEnv, ctx2d: CanvasRenderingContext2D, txBody: El, scale: number, pxPerEmu: number, availW: number): ParaLayout[] {
  const { ctx } = env;
  const paras: ParaLayout[] = [];
  const counters: number[] = [];
  const own = kid(txBody, 'lstStyle');
  for (const p of kids(txBody, 'p')) {
    const pPr = kid(p, 'pPr');
    const lvl = Math.min(8, num(pPr, 'lvl'));
    const props: PProps = {};
    for (const source of env.chain) mergeLevel(props, kid(source, `lvl${lvl + 1}pPr`));
    // A shape's own style (white text on a coloured shape) beats the colour inherited from the master.
    if (env.defaultColour) props.colorEl = undefined;
    mergeLevel(props, kid(own, `lvl${lvl + 1}pPr`));
    mergeLevel(props, pPr);
    const endSz = num(kid(p, 'endParaRPr'), 'sz') / 100;
    const runs = kids(p).filter((child) => ['r', 'br', 'fld'].includes(child.localName));
    const segs: Seg[] = [];
    for (const run of runs) {
      const rp: PProps = { ...props };
      if (run.localName !== 'br') mergeRun(rp, kid(run, 'rPr')); else mergeRun(rp, kid(run, 'rPr'));
      const text = run.localName === 'br' ? '\n' : (run.getElementsByTagNameNS('*', 't')[0]?.textContent ?? '');
      const rpr = kid(run, 'rPr');
      const base = num(rpr, 'baseline');
      const colour = (rp.colorEl ? colourOf(ctx, rp.colorEl) : null) ?? env.defaultColour ?? '#000000';
      segs.push({ text, sizePt: (rp.sz ?? 18) * scale * (base ? 0.65 : 1), bold: !!rp.b, italic: !!rp.i, underline: !!rp.u, strike: !!rp.strike, colour, font: fontFamily(ctx, rp.font), baseline: base / 100000 });
    }
    const sizeForEmpty = (endSz || props.sz || 18) * scale;
    const marL = (props.marL ?? 0) * pxPerEmu, indent = (props.indent ?? 0) * pxPerEmu;
    // bullet
    let bullet = ''; let bulletSeg: Seg | null = null;
    const hasText = segs.some((seg) => seg.text.trim() !== '');
    if (hasText && props.bu === 'char') bullet = props.buChar ?? '•';
    else if (hasText && props.bu === 'num') { counters[lvl] = (counters[lvl] ?? (props.buStart ?? 1) - 1) + 1; bullet = numberText(props.buType ?? 'arabicPeriod', counters[lvl]!); }
    if (!(props.bu === 'num')) { counters.length = Math.min(counters.length, lvl); }
    if (bullet) {
      const first = segs.find((seg) => seg.text.trim() !== '')!;
      bulletSeg = { ...first, text: bullet, bold: false, italic: false, underline: false, strike: false };
    }
    // wrap
    const lines: Line[] = [];
    let current: Line = { segs: [], width: 0, maxPx: 0 };
    const startX = Math.max(0, marL + (bullet ? 0 : indent));
    const room = Math.max(10, availW - marL);
    const pushLine = () => { lines.push(current); current = { segs: [], width: 0, maxPx: 0 }; };
    const px = (seg: Seg) => seg.sizePt * EMU_PT * pxPerEmu;
    const setFont = (seg: Seg) => { ctx2d.font = `${seg.italic ? 'italic ' : ''}${seg.bold ? 'bold ' : ''}${Math.max(1, px(seg))}px ${seg.font}`; };
    void startX;
    for (const seg of segs) {
      setFont(seg);
      if (seg.text === '\n') { current.maxPx = Math.max(current.maxPx, px(seg)); pushLine(); continue; }
      for (const token of seg.text.split(/(\s+)/)) {
        if (!token) continue;
        const parts = ctx2d.measureText(token).width > room && !/\s/.test(token) ? Array.from(token) : [token];
        for (const part of parts) {
          const width = ctx2d.measureText(part).width;
          const isSpace = /^\s+$/.test(part);
          if (!isSpace && current.width + width > room && current.segs.length > 0) {
            const last = current.segs[current.segs.length - 1]!; last.text = last.text.replace(/\s+$/, ''); current.width = current.segs.reduce((sum, item) => { setFont(item); return sum + ctx2d.measureText(item.text).width; }, 0); setFont(seg);
            pushLine();
          }
          if (isSpace && current.segs.length === 0) continue;
          const lastSeg = current.segs[current.segs.length - 1];
          if (lastSeg && lastSeg.font === seg.font && lastSeg.sizePt === seg.sizePt && lastSeg.bold === seg.bold && lastSeg.italic === seg.italic && lastSeg.colour === seg.colour && lastSeg.underline === seg.underline && lastSeg.baseline === seg.baseline) lastSeg.text += part;
          else current.segs.push({ ...seg, text: part });
          current.width += width; current.maxPx = Math.max(current.maxPx, px(seg));
        }
      }
    }
    if (current.segs.length > 0 || lines.length === 0) { if (current.maxPx === 0) current.maxPx = sizeForEmpty * EMU_PT * pxPerEmu; pushLine(); }
    const spcBef = props.spcBefPts !== undefined ? props.spcBefPts * EMU_PT * pxPerEmu * scale : (props.spcBefPct ?? 0) * (lines[0]?.maxPx ?? 0) * 1.2;
    const spcAft = props.spcAftPts !== undefined ? props.spcAftPts * EMU_PT * pxPerEmu * scale : (props.spcAftPct ?? 0) * (lines[0]?.maxPx ?? 0) * 1.2;
    paras.push({ lines, before: spcBef, after: spcAft, lineFactor: props.lnPct ?? 1, linePts: props.lnPts !== undefined ? props.lnPts * EMU_PT * pxPerEmu : null, bullet, bulletSeg, marL, indent, algn: props.algn ?? 'l' });
  }
  return paras;
}
const paraHeight = (para: ParaLayout) => para.before + para.after + para.lines.reduce((sum, line) => sum + (para.linePts ?? line.maxPx * 1.2 * para.lineFactor), 0);

function drawParas(ctx2d: CanvasRenderingContext2D, paras: ParaLayout[], x: number, startY: number, w: number): void {
  let top = startY;
  for (const para of paras) {
    top += para.before;
    let lineTop = top;
    para.lines.forEach((line, lineIndex) => {
      const lineH = para.linePts ?? line.maxPx * 1.2 * para.lineFactor;
      const baseline = lineTop + lineH - line.maxPx * 0.28;
      lineTop += lineH;
      const left = x + para.marL + (lineIndex === 0 && para.bullet ? 0 : 0);
      const room = w - para.marL;
      const startX = left + (para.bullet ? 0 : (lineIndex === 0 ? para.indent : 0));
      let cx = para.algn === 'ctr' ? x + para.marL + (room - line.width) / 2 : para.algn === 'r' ? x + w - line.width : startX;
      if (para.algn === 'just' && lineIndex < para.lines.length - 1) cx = startX;
      if (lineIndex === 0 && para.bulletSeg) {
        const seg = para.bulletSeg;
        ctx2d.font = `${Math.max(1, seg.sizePt * EMU_PT * (line.maxPx / (seg.sizePt * EMU_PT)))}px ${seg.font}`; ctx2d.fillStyle = seg.colour; ctx2d.textAlign = 'left'; ctx2d.textBaseline = 'alphabetic';
        ctx2d.fillText(para.bullet, x + para.marL + para.indent, baseline);
      }
      for (const seg of line.segs) {
        const px = seg.sizePt * (line.maxPx / Math.max(...line.segs.map((s) => s.sizePt)));
        ctx2d.font = `${seg.italic ? 'italic ' : ''}${seg.bold ? 'bold ' : ''}${Math.max(1, px)}px ${seg.font}`;
        ctx2d.fillStyle = seg.colour; ctx2d.textAlign = 'left'; ctx2d.textBaseline = 'alphabetic';
        const width = ctx2d.measureText(seg.text).width;
        const by = baseline - seg.baseline * line.maxPx * 1.2;
        ctx2d.fillText(seg.text, cx, by);
        if (seg.underline) { ctx2d.fillRect(cx, by + px * 0.1, width, Math.max(1, px * 0.06)); }
        if (seg.strike) { ctx2d.fillRect(cx, by - px * 0.3, width, Math.max(1, px * 0.06)); }
        cx += width;
      }
    });
    top += para.lines.reduce((sum, line) => sum + (para.linePts ?? line.maxPx * 1.2 * para.lineFactor), 0) + para.after;
  }
}

// ---- Slide drawing ----
interface Part { path: string; doc: Document; rels: Rel[] }
interface SlideCtx {
  ctx: Ctx;
  c: CanvasRenderingContext2D;
  pxPerEmu: number;
  slide: Part;
  layout: Part | null;
  master: Part | null;
  presentation: Document;
}

const spTreeOf = (part: Part | null): El | null => path(part?.doc.documentElement, 'cSld', 'spTree');
const phOf = (shape: El): El | null => path(shape, 'nvSpPr', 'nvPr', 'ph') ?? path(shape, 'nvPicPr', 'nvPr', 'ph') ?? path(shape, 'nvGraphicFramePr', 'nvPr', 'ph');

function findPlaceholder(tree: El | null, ph: El | null): El | null {
  if (!tree || !ph) return null;
  const type = attr(ph, 'type') ?? 'body', idx = attr(ph, 'idx');
  const shapes = kids(tree).filter((child) => ['sp', 'pic', 'graphicFrame'].includes(child.localName));
  const sameIdx = idx !== null ? shapes.find((shape) => attr(phOf(shape), 'idx') === idx) : null;
  if (sameIdx) return sameIdx;
  const norm = (t: string | null) => (t === 'ctrTitle' ? 'title' : t === 'subTitle' ? 'body' : t ?? 'body');
  return shapes.find((shape) => { const p = phOf(shape); return p && norm(attr(p, 'type')) === norm(type); }) ?? null;
}

function fillStyle(sc: SlideCtx, spPr: El | null, style: El | null, frame: { w: number; h: number }, c: CanvasRenderingContext2D): string | CanvasGradient | null {
  const { ctx } = sc;
  const explicit = kids(spPr).find((child) => ['solidFill', 'gradFill', 'noFill', 'blipFill', 'pattFill', 'grpFill'].includes(child.localName));
  if (explicit) {
    if (explicit.localName === 'noFill') return null;
    if (explicit.localName === 'solidFill') return colourOf(ctx, explicit);
    if (explicit.localName === 'pattFill') return colourOf(ctx, kid(explicit, 'fgClr'));
    if (explicit.localName === 'gradFill') {
      const stops = kids(path(explicit, 'gsLst'), 'gs').map((gs) => ({ pos: num(gs, 'pos') / 100000, colour: colourOf(ctx, gs) ?? '#000' }));
      if (!stops.length) return null;
      const ang = num(path(explicit, 'lin'), 'ang') / 60000 * Math.PI / 180;
      const cx = frame.w / 2, cy = frame.h / 2, r = Math.abs(Math.cos(ang)) * frame.w / 2 + Math.abs(Math.sin(ang)) * frame.h / 2;
      const grad = c.createLinearGradient(cx - Math.cos(ang) * r, cy - Math.sin(ang) * r, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      stops.forEach((s) => grad.addColorStop(Math.max(0, Math.min(1, s.pos)), s.colour));
      return grad;
    }
    return null;
  }
  const ref = kid(style, 'fillRef');
  if (ref && num(ref, 'idx') > 0) return colourOf(ctx, ref);
  return null;
}
function lineStyle(sc: SlideCtx, spPr: El | null, style: El | null): { colour: string; width: number; dash: number[] } | null {
  const { ctx } = sc;
  const ln = kid(spPr, 'ln');
  const ref = kid(style, 'lnRef');
  let colour: string | null = null, width = 0;
  if (ln) {
    if (kid(ln, 'noFill')) return null;
    const fill = kid(ln, 'solidFill');
    if (fill) colour = colourOf(ctx, fill);
    width = ln.hasAttribute('w') ? num(ln, 'w') : 0;
  }
  if (!colour && ref && num(ref, 'idx') > 0) { colour = colourOf(ctx, ref); if (!width) width = 12700 * (num(ref, 'idx') === 1 ? 0.75 : num(ref, 'idx') === 2 ? 1.5 : 2.25); }
  if (!colour) return null;
  const dashName = attr(kid(ln, 'prstDash'), 'val') ?? 'solid';
  const unit = Math.max(1, width) * sc.pxPerEmu;
  const dash = dashName === 'dash' || dashName === 'sysDash' ? [4 * unit, 3 * unit] : dashName === 'dot' || dashName === 'sysDot' ? [1 * unit, 2 * unit] : [];
  return { colour, width: Math.max(1, (width || 12700) * sc.pxPerEmu), dash };
}

async function loadImage(ctx: Ctx, part: Part, relId: string): Promise<ImageBitmap | null> {
  const rel = part.rels.find((item) => item.id === relId);
  if (!rel) return null;
  if (!ctx.media.has(rel.target)) {
    ctx.media.set(rel.target, (async () => {
      const file = ctx.zip.file(rel.target);
      if (!file) return null;
      const lower = rel.target.toLowerCase();
      if (lower.endsWith('.emf') || lower.endsWith('.wmf')) { ctx.warnings.add('pictures in an old format (EMF or WMF) are left out'); return null; }
      try {
        const bytes = await file.async('uint8array');
        const type = lower.endsWith('.png') ? 'image/png' : lower.endsWith('.gif') ? 'image/gif' : lower.endsWith('.svg') ? 'image/svg+xml' : lower.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
        const blob = new Blob([bytes.slice().buffer], { type });
        if (type === 'image/svg+xml') {
          const url = URL.createObjectURL(blob);
          try { const image = new Image(); image.src = url; await image.decode(); return await createImageBitmap(image, { resizeWidth: 1024 }); } finally { URL.revokeObjectURL(url); }
        }
        return await createImageBitmap(blob);
      } catch { ctx.warnings.add('a picture could not be read'); return null; }
    })());
  }
  return ctx.media.get(rel.target)!;
}

function withTransform(c: CanvasRenderingContext2D, f: Frame, px: number, draw: (w: number, h: number) => void): void {
  const w = f.w * px, h = f.h * px;
  c.save();
  c.translate(f.x * px + w / 2, f.y * px + h / 2);
  if (f.rot) c.rotate(f.rot * Math.PI / 180);
  c.scale(f.flipH ? -1 : 1, f.flipV ? -1 : 1);
  c.translate(-w / 2, -h / 2);
  draw(w, h);
  c.restore();
}

function textEnvFor(sc: SlideCtx, shape: El, style: El | null): { env: TextEnv; bodyPr: El | null; layoutBodyPr: El | null; masterBodyPr: El | null; frame: Frame | null } {
  const ph = phOf(shape);
  const layoutShape = ph ? findPlaceholder(spTreeOf(sc.layout), ph) : null;
  const masterShape = ph ? findPlaceholder(spTreeOf(sc.master), layoutShape ? phOf(layoutShape) : ph) : null;
  const masterStyles = path(sc.master?.doc.documentElement, 'txStyles');
  const phType = attr(ph, 'type') ?? (ph ? 'body' : null);
  const styleName = !ph ? 'otherStyle' : phType === 'title' || phType === 'ctrTitle' ? 'titleStyle' : ['body', 'subTitle', 'obj'].includes(phType ?? '') || attr(ph, 'idx') !== null ? 'bodyStyle' : 'otherStyle';
  const chain: El[] = [];
  const defaults = path(sc.presentation.documentElement, 'defaultTextStyle');
  if (defaults) chain.push(defaults);
  const styleEl = kid(masterStyles, styleName);
  if (styleEl) chain.push(styleEl);
  for (const source of [masterShape, layoutShape]) { const ls = path(source, 'txBody', 'lstStyle'); if (ls) chain.push(ls); }
  const fontRef = kid(style, 'fontRef');
  const defaultColour = fontRef ? colourOf(sc.ctx, fontRef) : null;
  const own = frameOf(path(layoutShape, 'spPr', 'xfrm')) ?? frameOf(path(masterShape, 'spPr', 'xfrm'));
  return { env: { ctx: sc.ctx, chain, defaultColour }, bodyPr: path(shape, 'txBody', 'bodyPr'), layoutBodyPr: path(layoutShape, 'txBody', 'bodyPr'), masterBodyPr: path(masterShape, 'txBody', 'bodyPr'), frame: own };
}

function hasText(txBody: El): boolean {
  return kids(txBody, 'p').some((p) => kids(p).some((child) => child.localName === 'br' || ((child.localName === 'r' || child.localName === 'fld') && (child.textContent ?? '') !== '')));
}

function drawText(sc: SlideCtx, w: number, h: number, txBody: El, info: ReturnType<typeof textEnvFor>): void {
  const { c, pxPerEmu } = sc;
  if (!hasText(txBody)) return;
  const bodyAttr = (name: string) => attr(info.bodyPr, name) ?? attr(info.layoutBodyPr, name) ?? attr(info.masterBodyPr, name);
  const lIns = Number(bodyAttr('lIns') ?? 91440), tIns = Number(bodyAttr('tIns') ?? 45720), rIns = Number(bodyAttr('rIns') ?? 91440), bIns = Number(bodyAttr('bIns') ?? 45720);
  const x = lIns * pxPerEmu, y = tIns * pxPerEmu, availW = Math.max(10, w - (lIns + rIns) * pxPerEmu), availH = h - (tIns + bIns) * pxPerEmu;
  const wrapOff = bodyAttr('wrap') === 'none';
  const anchor = bodyAttr('anchor') ?? 't';
  const autofit = kid(info.bodyPr, 'normAutofit') ?? kid(info.layoutBodyPr, 'normAutofit') ?? kid(info.masterBodyPr, 'normAutofit');
  let scale = autofit && autofit.hasAttribute('fontScale') ? num(autofit, 'fontScale') / 100000 : 1;
  const build = () => buildParas(info.env, c, txBody, scale, pxPerEmu, wrapOff ? 1e6 : availW);
  let paras = build();
  let total = paras.reduce((sum, para) => sum + paraHeight(para), 0);
  if (autofit && total > availH * 1.02) {
    for (let k = scale - 0.05; k >= 0.5 && total > availH; k -= 0.05) { scale = k; paras = build(); total = paras.reduce((sum, para) => sum + paraHeight(para), 0); }
  }
  const startY = anchor === 'ctr' ? y + (availH - total) / 2 : anchor === 'b' ? y + availH - total : y;
  drawParas(c, paras, x, startY, availW);
}

async function drawShapeTree(sc: SlideCtx, tree: El, groups: Group[], part: Part, isSlide: boolean): Promise<void> {
  const { c, ctx, pxPerEmu } = sc;
  for (const node of kids(tree)) {
    const name = node.localName;
    if (name === 'grpSp') {
      const xfrm = path(node, 'grpSpPr', 'xfrm');
      const off = kid(xfrm, 'off'), ext = kid(xfrm, 'ext'), chOff = kid(xfrm, 'chOff'), chExt = kid(xfrm, 'chExt');
      const group: Group = { offX: num(off, 'x'), offY: num(off, 'y'), extW: num(ext, 'cx'), extH: num(ext, 'cy'), chOffX: num(chOff, 'x'), chOffY: num(chOff, 'y'), chExtW: num(chExt, 'cx'), chExtH: num(chExt, 'cy') };
      await drawShapeTree(sc, node, [...groups, group], part, isSlide);
      continue;
    }
    if (name !== 'sp' && name !== 'pic' && name !== 'graphicFrame' && name !== 'cxnSp') continue;
    const ph = phOf(node);
    if (!isSlide && ph) continue; // placeholders of the layout and master are only patterns
    if (attr(path(node, 'nvSpPr', 'cNvPr'), 'hidden') === '1') continue;
    const style = kid(node, 'style');
    const spPr = kid(node, 'spPr');
    const info = textEnvFor(sc, node, style);
    const own = name === 'graphicFrame' ? frameOf(kid(node, 'xfrm')) : (frameOf(path(spPr, 'xfrm')) ?? info.frame);
    if (!own) continue;
    const f = mapFrame(own, groups);

    if (name === 'pic') {
      const embed = path(node, 'blipFill', 'blip')?.getAttributeNS(NS_R, 'embed') ?? null;
      const bitmap = embed ? await loadImage(ctx, part, embed) : null;
      withTransform(c, f, pxPerEmu, (w, h) => {
        if (!bitmap) { c.fillStyle = '#e5e7eb'; c.fillRect(0, 0, w, h); return; }
        const src = path(node, 'blipFill', 'srcRect');
        const l = num(src, 'l') / 100000, t = num(src, 't') / 100000, r = num(src, 'r') / 100000, b = num(src, 'b') / 100000;
        c.drawImage(bitmap, bitmap.width * l, bitmap.height * t, bitmap.width * (1 - l - r), bitmap.height * (1 - t - b), 0, 0, w, h);
      });
      if (path(node, 'nvPicPr', 'nvPr', 'videoFile') || path(node, 'nvPicPr', 'nvPr', 'audioFile')) ctx.warnings.add('video and sound are not played');
      continue;
    }
    if (name === 'graphicFrame') {
      const data = path(node, 'graphic', 'graphicData');
      const tbl = kid(data, 'tbl');
      if (tbl) { drawTable(sc, tbl, f); continue; }
      const uri = attr(data, 'uri') ?? '';
      const label = uri.includes('chart') ? 'Chart' : uri.includes('diagram') ? 'SmartArt' : 'Object';
      ctx.warnings.add(uri.includes('chart') ? 'charts are shown as a grey box' : uri.includes('diagram') ? 'SmartArt is shown as a grey box' : 'embedded objects are shown as a grey box');
      withTransform(c, f, pxPerEmu, (w, h) => { c.fillStyle = '#eef0f3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c3c8d0'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); c.fillStyle = '#6b7280'; c.font = `${Math.max(14, Math.min(w, h) * 0.08)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, w / 2, h / 2); });
      continue;
    }
    const geom = kid(spPr, 'prstGeom'), cust = kid(spPr, 'custGeom');
    const prst = attr(geom, 'prst') ?? (name === 'cxnSp' ? 'line' : cust ? 'custom' : 'rect');
    const adj = new Map<string, number>();
    kids(path(geom, 'avLst'), 'gd').forEach((gd) => { const m = /val\s+(-?\d+)/.exec(attr(gd, 'fmla') ?? ''); if (m) adj.set(attr(gd, 'name') ?? '', Number(m[1])); });
    withTransform(c, f, pxPerEmu, (w, h) => {
      const fill = fillStyle(sc, spPr, style, { w, h }, c);
      const ln = lineStyle(sc, spPr, style);
      const isLine = LINE_SHAPES.has(prst);
      let p: Path2D | null = null;
      if (!isLine) {
        p = prst === 'custom' && cust ? customPath(cust, w, h) : shapePath(prst, w, h, adj);
        if (!p) { p = new Path2D(); p.rect(0, 0, w, h); if (prst !== 'custom') ctx.warnings.add('some shapes are drawn as plain rectangles'); }
      }
      if (p && fill) { c.fillStyle = fill; c.fill(p); }
      if (isLine) {
        if (ln) { c.strokeStyle = ln.colour; c.lineWidth = ln.width; c.setLineDash(ln.dash); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.stroke(); c.setLineDash([]); }
      } else if (p && ln) { c.strokeStyle = ln.colour; c.lineWidth = ln.width; c.setLineDash(ln.dash); c.stroke(p); c.setLineDash([]); }
      const txBody = kid(node, 'txBody');
      if (txBody && !isLine) drawText(sc, w, h, txBody, info);
    });
  }
}

function drawTable(sc: SlideCtx, tbl: El, f: Frame): void {
  const { c, ctx, pxPerEmu } = sc;
  const cols = kids(kid(tbl, 'tblGrid'), 'gridCol').map((col) => num(col, 'w'));
  const rows = kids(tbl, 'tr');
  const props = kid(tbl, 'tblPr');
  const firstRow = attr(props, 'firstRow') === '1', band = attr(props, 'bandRow') === '1';
  const accentHex = ctx.theme.accent1 ?? '4472C4';
  const tint = (hex: string, amount: number) => { const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16); return `rgb(${clamp255(r + (255 - r) * amount)},${clamp255(g + (255 - g) * amount)},${clamp255(b + (255 - b) * amount)})`; };
  withTransform(c, f, pxPerEmu, () => {
    let y = 0;
    rows.forEach((row, rowIndex) => {
      const h = num(row, 'h') * pxPerEmu;
      let x = 0;
      kids(row, 'tc').forEach((cell, colIndex) => {
        let w = (cols[colIndex] ?? 0) * pxPerEmu;
        const span = num(cell, 'gridSpan', 1);
        for (let k = 1; k < span; k += 1) w += (cols[colIndex + k] ?? 0) * pxPerEmu;
        if (attr(cell, 'hMerge') !== '1' && attr(cell, 'vMerge') !== '1') {
          const tcPr = kid(cell, 'tcPr');
          const explicit = kid(tcPr, 'solidFill') ? colourOf(ctx, kid(tcPr, 'solidFill')) : null;
          const head = firstRow && rowIndex === 0;
          const fill = kid(tcPr, 'noFill') ? null : explicit ?? (head ? `#${accentHex}` : tint(accentHex, band && rowIndex % 2 === 1 ? 0.8 : 0.9));
          if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
          c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = Math.max(1, pxPerEmu * 12700); c.strokeRect(x, y, w, h);
          const txBody = kid(cell, 'txBody');
          if (txBody) {
            const chain: El[] = [];
            const defaults = path(sc.presentation.documentElement, 'defaultTextStyle'); if (defaults) chain.push(defaults);
            const env: TextEnv = { ctx, chain, defaultColour: head && !explicit ? '#ffffff' : '#111111' };
            const lIns = num(tcPr, 'marL', 91440) * pxPerEmu, tIns = num(tcPr, 'marT', 45720) * pxPerEmu, rIns = num(tcPr, 'marR', 91440) * pxPerEmu, bIns = num(tcPr, 'marB', 45720) * pxPerEmu;
            const paras = buildParas(env, c, txBody, 1, pxPerEmu, Math.max(10, w - lIns - rIns));
            if (head && !explicit) paras.forEach((para) => para.lines.forEach((line) => line.segs.forEach((seg) => { seg.bold = true; })));
            const total = paras.reduce((sum, para) => sum + paraHeight(para), 0);
            const anchor = attr(tcPr, 'anchor') ?? 't';
            const top = anchor === 'ctr' ? y + (h - total) / 2 : anchor === 'b' ? y + h - total - bIns : y + tIns;
            c.save(); c.beginPath(); c.rect(x, y, w, Math.max(h, total + tIns + bIns)); c.clip();
            drawParas(c, paras, x + lIns, top, Math.max(10, w - lIns - rIns));
            c.restore();
          }
        }
        x += w;
      });
      y += h;
    });
  });
}

async function backgroundOf(sc: SlideCtx, c: CanvasRenderingContext2D, width: number, height: number): Promise<void> {
  const { ctx } = sc;
  for (const part of [sc.slide, sc.layout, sc.master]) {
    const bg = path(part?.doc.documentElement, 'cSld', 'bg');
    if (!bg) continue;
    const pr = kid(bg, 'bgPr'), ref = kid(bg, 'bgRef');
    if (pr) {
      const fill = fillStyle(sc, pr, null, { w: width, h: height }, c);
      if (fill) { c.fillStyle = fill; c.fillRect(0, 0, width, height); return; }
      const embed = path(pr, 'blipFill', 'blip')?.getAttributeNS(NS_R, 'embed');
      const bitmap = embed && part ? await loadImage(ctx, part, embed) : null;
      if (bitmap) { c.drawImage(bitmap, 0, 0, width, height); return; }
    } else if (ref) {
      const colour = colourOf(ctx, ref);
      if (colour) { c.fillStyle = colour; c.fillRect(0, 0, width, height); return; }
    }
  }
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, width, height);
}

const BAD_FILE = 'This is not a PowerPoint (.pptx) file, or it is damaged. Old .ppt files must be saved as .pptx first.';

/** Turns every slide of a .pptx file into a picture. Slides marked hidden in PowerPoint come back with `hidden` set. */
export async function renderPptx(file: File): Promise<PptxSlideImage[]> {
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); } catch { throw new Error(BAD_FILE); }
  const base = { zip, docs: new Map<string, Document | null>() };
  const presentationDoc = await readXml(base, 'ppt/presentation.xml');
  if (!presentationDoc) throw new Error(BAD_FILE);
  const presRels = await readRels(base, 'ppt/presentation.xml');
  const size = path(presentationDoc.documentElement, 'sldSz');
  const cx = num(size, 'cx', 12192000), cy = num(size, 'cy', 6858000);
  const width = SLIDE_WIDTH_PX, height = Math.max(1, Math.round(SLIDE_WIDTH_PX * cy / cx));
  const pxPerEmu = width / cx;
  const order = kids(path(presentationDoc.documentElement, 'sldIdLst'), 'sldId').map((item) => item.getAttributeNS(NS_R, 'id') ?? '').map((id) => presRels.find((rel) => rel.id === id)?.target).filter((value): value is string => !!value);
  if (order.length === 0) throw new Error('No slides were found in this file.');
  const out: PptxSlideImage[] = [];
  const mediaCache = new Map<string, Promise<ImageBitmap | null>>();
  for (const slidePath of order) {
    const warnings = new Set<string>();
    const ctx: Ctx = { ...base, theme: {}, clrMap: {}, majorFont: 'Calibri', minorFont: 'Calibri', media: mediaCache, warnings };
    const slideDoc = await readXml(base, slidePath);
    if (!slideDoc) continue;
    const slide: Part = { path: slidePath, doc: slideDoc, rels: await readRels(base, slidePath) };
    const layoutRel = slide.rels.find((rel) => rel.type.endsWith('/slideLayout'));
    const layoutDoc = layoutRel ? await readXml(base, layoutRel.target) : null;
    const layout: Part | null = layoutRel && layoutDoc ? { path: layoutRel.target, doc: layoutDoc, rels: await readRels(base, layoutRel.target) } : null;
    const masterRel = layout?.rels.find((rel) => rel.type.endsWith('/slideMaster'));
    const masterDoc = masterRel ? await readXml(base, masterRel.target) : null;
    const master: Part | null = masterRel && masterDoc ? { path: masterRel.target, doc: masterDoc, rels: await readRels(base, masterRel.target) } : null;
    const themeRel = master?.rels.find((rel) => rel.type.endsWith('/theme'));
    const themeDoc = themeRel ? await readXml(base, themeRel.target) : null;
    if (themeDoc) {
      const scheme = path(themeDoc.documentElement, 'themeElements', 'clrScheme');
      for (const entry of kids(scheme)) { const inner = kids(entry)[0]; if (inner) ctx.theme[entry.localName] = inner.localName === 'sysClr' ? (attr(inner, 'lastClr') ?? '000000') : (attr(inner, 'val') ?? '000000'); }
      const fonts = path(themeDoc.documentElement, 'themeElements', 'fontScheme');
      ctx.majorFont = attr(path(fonts, 'majorFont', 'latin'), 'typeface') || 'Calibri';
      ctx.minorFont = attr(path(fonts, 'minorFont', 'latin'), 'typeface') || 'Calibri';
    }
    const map = path(master?.doc.documentElement, 'clrMap');
    if (map) for (const a of Array.from(map.attributes)) ctx.clrMap[a.name] = a.value;
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const c = canvas.getContext('2d', { alpha: false });
    if (!c) throw new Error('Canvas rendering is unavailable in this browser.');
    const sc: SlideCtx = { ctx, c, pxPerEmu, slide, layout, master, presentation: presentationDoc };
    try {
      await backgroundOf(sc, c, width, height);
      const showMaster = attr(layout?.doc.documentElement, 'showMasterSp') !== '0' && attr(slide.doc.documentElement, 'showMasterSp') !== '0';
      if (master && showMaster) { const tree = spTreeOf(master); if (tree) await drawShapeTree(sc, tree, [], master, false); }
      if (layout) { const tree = spTreeOf(layout); if (tree) await drawShapeTree(sc, tree, [], layout, false); }
      const tree = spTreeOf(slide);
      if (tree) await drawShapeTree(sc, tree, [], slide, true);
    } catch { warnings.add('part of this slide could not be drawn'); }
    out.push({ dataUrl: canvas.toDataURL('image/jpeg', 0.88), hidden: attr(slideDoc.documentElement, 'show') === '0', warnings: Array.from(warnings) });
    canvas.width = 0; canvas.height = 0;
  }
  return out;
}
