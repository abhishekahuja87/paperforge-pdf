/**
 * The hidden text under each page picture, so words in the PDF can be searched, selected and copied in any language.
 * The page itself stays a picture (Hindi and emoji look exactly as on the device). The text uses one tiny font with empty shapes, in which every
 * character code is its own Unicode value, the same method scanners use for searchable PDFs.
 */
import { PDFHexString, PDFName, type PDFDocument, type PDFPage, type PDFRef } from 'pdf-lib';

/** One line as it was drawn, in page units (1000 wide) measured from the top left. */
export interface DrawnText { text: string; x: number; y: number; width: number; size: number }

const UNITS = 1000, ADVANCE = 500;

/** A valid TrueType font with two empty shapes. */
function emptyFont(): Uint8Array {
  const words = (...values: number[]) => { const out = new Uint8Array(values.length * 2); const view = new DataView(out.buffer); values.forEach((value, n) => view.setUint16(n * 2, value & 0xffff)); return out; };
  const tables: [string, Uint8Array][] = [
    ['OS/2', words(3, ADVANCE, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x4d44, 0x5520, 0x40, 0x20, 0xffff, 800, -200 & 0xffff, 0, 800, 200, 0, 0, 0, 0, 500, 700, 0, 0x20, 0)],
    ['cmap', words(0, 1, 3, 1, 0, 12, 4, 24, 0, 2, 2, 0, 0, 0xffff, 0, 0xffff, 1, 0)],
    ['glyf', new Uint8Array(4)],
    ['head', words(1, 0, 1, 0, 0, 0, 0x5f0f, 0x3cf5, 3, UNITS, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 2, 0, 0)],
    ['hhea', words(1, 0, 800, -200 & 0xffff, 0, ADVANCE, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1)],
    ['hmtx', words(ADVANCE, 0, 0)],
    ['loca', words(0, 0, 0)],
    ['maxp', words(1, 0, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
    ['name', words(0, 0, 6)],
    ['post', words(3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)],
  ];
  const pad = (n: number) => (n + 3) & ~3;
  const sum = (bytes: Uint8Array) => { let total = 0; for (let n = 0; n < bytes.length; n += 1) total = (total + (bytes[n]! << (24 - (n % 4) * 8) >>> 0)) >>> 0; return total; };
  let at = 12 + tables.length * 16;
  const out = new Uint8Array(at + tables.reduce((total, [, bytes]) => total + pad(bytes.length), 0));
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x00010000); view.setUint16(4, tables.length); view.setUint16(6, 128); view.setUint16(8, 3); view.setUint16(10, tables.length * 16 - 128);
  let headAt = 0;
  tables.forEach(([tag, bytes], n) => {
    const row = 12 + n * 16;
    for (let c = 0; c < 4; c += 1) out[row + c] = tag.charCodeAt(c);
    view.setUint32(row + 4, sum(bytes)); view.setUint32(row + 8, at); view.setUint32(row + 12, bytes.length);
    out.set(bytes, at); if (tag === 'head') headAt = at; at += pad(bytes.length);
  });
  view.setUint32(headAt + 8, (0xb1b0afba - sum(out)) >>> 0);
  return out;
}

/** Emoji and other characters above FFFF do not fit one code, so each gets its own code from here on. */
const FIRST_EXTRA = 0xe000;
const hex4 = (n: number) => n.toString(16).padStart(4, '0');
const utf16 = (text: string) => Array.from({ length: text.length }, (_, n) => hex4(text.charCodeAt(n))).join('');

/** Which character each code stands for. */
function toUnicode(extra: Map<string, number>): string {
  const rows = [...extra].map(([character, code]) => `<${hex4(code)}> <${utf16(character)}>`), blocks: string[] = [];
  for (let n = 0; n < rows.length; n += 100) { const block = rows.slice(n, n + 100); blocks.push(`${block.length} beginbfchar\n${block.join('\n')}\nendbfchar\n`); }
  return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
1 beginbfrange
<0000> <DFFF> <0000>
endbfrange
${blocks.join('')}endcmap
CMapName currentdict /CMap defineresource pop
end
end`;
}

export interface HiddenFont { ref: PDFRef; extra: Map<string, number>; finish: () => void }

/** Adds the hidden font to the file once. Call `finish` after the last page. */
export function addHiddenFont(doc: PDFDocument): HiddenFont {
  const { context } = doc;
  const bytes = emptyFont(), base = PDFName.of('HiddenText');
  const everyCodeToShapeOne = new Uint8Array(0x20000); for (let n = 1; n < everyCodeToShapeOne.length; n += 2) everyCodeToShapeOne[n] = 1;
  const file = context.register(context.flateStream(bytes, { Length1: bytes.length }));
  const map = context.register(context.flateStream(everyCodeToShapeOne));
  const unicode = context.nextRef(), extra = new Map<string, number>();
  const descriptor = context.register(context.obj({ Type: 'FontDescriptor', FontName: base, Flags: 5, FontBBox: [0, -200, ADVANCE, 800], ItalicAngle: 0, Ascent: 800, Descent: -200, CapHeight: 800, StemV: 80, FontFile2: file }));
  const descendant = context.register(context.obj({ Type: 'Font', Subtype: 'CIDFontType2', BaseFont: base, CIDSystemInfo: { Registry: PDFHexString.of('41646F6265'), Ordering: PDFHexString.of('4964656E74697479'), Supplement: 0 }, FontDescriptor: descriptor, DW: ADVANCE, CIDToGIDMap: map }));
  const ref = context.register(context.obj({ Type: 'Font', Subtype: 'Type0', BaseFont: base, Encoding: 'Identity-H', DescendantFonts: [descendant], ToUnicode: unicode }));
  return { ref, extra, finish: () => context.assign(unicode, context.flateStream(toUnicode(extra))) };
}

const RTL = '\\p{Script=Arabic}\\p{Script=Hebrew}\\p{Script=Syriac}\\p{Script=Thaana}';
const HAS_RTL = new RegExp(`[${RTL}]`, 'u'), STARTS_RTL = new RegExp(`^[^\\p{L}]*[${RTL}]`, 'u');
/** Words written from right to left (with the spaces between them), words and numbers written from left to right, or one other character. */
const RUNS = new RegExp(`[${RTL}](?:[${RTL}\\p{M}\\s]*[${RTL}\\p{M}])?|(?![${RTL}])[\\p{L}\\p{N}](?:[^${RTL}]*(?![${RTL}])[\\p{L}\\p{N}])?|[\\s\\S]`, 'gu');

/** The characters in the order they stand on the page, from the left. PDF readers turn right-to-left words round again, so the text must be stored this way to be found and copied. */
function asSeen(text: string): string {
  if (!HAS_RTL.test(text)) return text;
  const runs = (text.match(RUNS) ?? []).map((run) => (HAS_RTL.test(run) ? Array.from(run).reverse().join('') : run));
  return (STARTS_RTL.test(text) ? runs.reverse() : runs).join('');
}

/** Puts the drawn lines on the page as text nobody sees. `scale` turns page units into points. */
export function addHiddenText(doc: PDFDocument, page: PDFPage, font: HiddenFont, lines: DrawnText[], scale: number): void {
  const height = page.getHeight(), round = (n: number) => Number(n.toFixed(2));
  const out: string[] = ['BT', '3 Tr'];
  for (const { text, x, y, width, size } of lines) {
    if (text.trim() === '' || width <= 0) continue;
    let hex = '', codes = 0;
    for (const character of asSeen(text)) {
      let code = character.codePointAt(0)!;
      if (code >= FIRST_EXTRA) {
        const known = font.extra.get(character) ?? FIRST_EXTRA + font.extra.size;
        if (known > 0xfffe) continue;
        font.extra.set(character, known); code = known;
      }
      hex += hex4(code); codes += 1;
    }
    if (codes === 0) continue;
    const points = size * scale, natural = codes * points * ADVANCE / UNITS;
    out.push(`/Hidden ${round(points)} Tf ${round(width * scale / natural * 100)} Tz 1 0 0 1 ${round(x * scale)} ${round(height - y * scale)} Tm <${hex}> Tj`);
  }
  out.push('ET');
  page.node.setFontDictionary(PDFName.of('Hidden'), font.ref);
  page.node.addContentStream(doc.context.register(doc.context.flateStream(out.join('\n'))));
}
