/** Saves a DocModel as a .docx file: a zip of small XML parts. No macros, no links to the internet. */
import JSZip from 'jszip';
import { pageSize, runsOf, type Block, type Cell, type DocImage, type DocModel, type Para, type Run, type TableBlock, type TocBlock } from './model';

const MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const esc = (t: string) => t.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]!)).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const twips = (mm: number) => Math.round((mm / 25.4) * 1440);
const emu = (mm: number) => Math.round(mm * 36000);
const hex = (c: string) => c.replace('#', '').toUpperCase();

/** Pictures found while writing, so they can be added to the zip with their links. */
interface Ctx { images: DocImage[] }

function imageXml(img: DocImage, ctx: Ctx): string {
  let n = ctx.images.indexOf(img);
  if (n < 0) { ctx.images.push(img); n = ctx.images.length - 1; }
  const id = n + 1, cx = emu(img.w), cy = emu(img.h);
  return `<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Picture ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="Picture ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rImg${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`;
}

type RunBase = { bold?: boolean; italic?: boolean; size?: number; color?: string; caps?: boolean; spacing?: number; font?: string };
function runXml(r: Run, base: RunBase, ctx: Ctx): string {
  const bold = r.bold ?? base.bold, italic = r.italic ?? base.italic, size = r.size ?? base.size, color = r.color ?? base.color, caps = r.caps ?? base.caps, spacing = r.spacing ?? base.spacing, font = r.font ?? base.font;
  const props = `${font ? `<w:rFonts w:ascii="${esc(font)}" w:hAnsi="${esc(font)}" w:cs="${esc(font)}"/>` : ''}${bold ? '<w:b/>' : ''}${italic ? '<w:i/>' : ''}${caps ? '<w:caps/>' : ''}${color ? `<w:color w:val="${hex(color)}"/>` : ''}${spacing ? `<w:spacing w:val="${Math.round(spacing * 20)}"/>` : ''}${size ? `<w:sz w:val="${Math.round(size * 2)}"/><w:szCs w:val="${Math.round(size * 2)}"/>` : ''}`;
  if (r.image) return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${imageXml(r.image, ctx)}</w:r>`;
  // A line break inside a run is written as a break element, a tab as a tab.
  const parts = r.text.split(/(\n|\t)/).map((p) => (p === '\n' ? '<w:br/>' : p === '\t' ? '<w:tab/>' : p ? `<w:t xml:space="preserve">${esc(p)}</w:t>` : '')).join('');
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${parts}</w:r>`;
}

/** Borders and shading of a paragraph: a rule under it, a bar at its left, or a solid band around it. */
function borderXml(p: Para): string {
  const side = (n: string, size: number, space: number, color: string) => `<w:${n} w:val="single" w:sz="${size}" w:space="${space}" w:color="${hex(color)}"/>`;
  const parts = [
    p.fill ? side('top', 4, 4, p.fill) : '',
    p.bar ? side('left', 36, 8, p.bar) : p.fill ? side('left', 4, 4, p.fill) : '',
    p.rule ? side('bottom', 6, 1, p.rule) : p.fill ? side('bottom', 4, 4, p.fill) : '',
    p.fill ? side('right', 4, 4, p.fill) : '',
  ].join('');
  return `${parts ? `<w:pBdr>${parts}</w:pBdr>` : ''}${p.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(p.fill)}"/>` : ''}`;
}

function paraXml(p: Para, ctx: Ctx): string {
  const base: RunBase = { bold: p.bold, italic: p.italic, size: p.size, color: p.color, caps: p.caps, spacing: p.spacing, font: p.font };
  const styleId = p.style === 'h1' ? 'Heading1' : p.style === 'h2' ? 'Heading2' : p.style === 'h3' ? 'Heading3' : '';
  const props = `${styleId ? `<w:pStyle w:val="${styleId}"/>` : ''}${p.keepNext ? '<w:keepNext/>' : ''}${p.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}${borderXml(p)}${p.tabRight ? `<w:tabs><w:tab w:val="right"${p.leader ? ' w:leader="dot"' : ''} w:pos="${twips(p.tabRight)}"/></w:tabs>` : ''}<w:spacing w:before="${Math.round((p.before ?? 0) * 20)}" w:after="${Math.round((p.after ?? 6) * 20)}"/>${p.indent ? `<w:ind w:left="${Math.round(p.indent * 20)}"/>` : ''}${p.align ? `<w:jc w:val="${p.align}"/>` : ''}`;
  return `<w:p><w:pPr>${props}</w:pPr>${runsOf(p.runs).map((r) => runXml(r, base, ctx)).join('')}</w:p>`;
}

function cellXml(c: Cell, width: number, lines: string | undefined, ctx: Ctx): string {
  const sides = ['top', 'left', 'bottom', 'right'] as const;
  const borders = c.edges
    ? `<w:tcBorders>${sides.map((s) => { const e = c.edges![s]; return e ? `<w:${s} w:val="${e.dashed ? 'dashed' : 'single'}" w:sz="${Math.max(2, Math.round(e.size * 8))}" w:space="0" w:color="${hex(e.color)}"/>` : `<w:${s} w:val="nil"/>`; }).join('')}</w:tcBorders>`
    : lines ? `<w:tcBorders>${sides.map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="${hex(lines)}"/>`).join('')}</w:tcBorders>` : '';
  const content = c.blocks && c.blocks.length
    ? c.blocks.map((p) => paraXml({ align: c.align, color: c.color, size: c.size, bold: c.bold, ...p }, ctx)).join('')
    : paraXml({ type: 'p', runs: c.runs, align: c.align, bold: c.bold, color: c.color, size: c.size, before: 2, after: 2 }, ctx);
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${c.span && c.span > 1 ? `<w:gridSpan w:val="${c.span}"/>` : ''}${borders}${c.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(c.fill)}"/>` : ''}${c.valign ? `<w:vAlign w:val="${c.valign}"/>` : ''}</w:tcPr>${content}</w:tc>`;
}

function tableXml(t: TableBlock, usable: number, ctx: Ctx): string {
  const total = t.widths.reduce((a, b) => a + b, 0) || 1, cols = t.widths.map((w) => Math.round((w / total) * usable));
  const rows = t.rows.map((row, i) => {
    const h = t.heights?.[i];
    const trPr = `<w:trPr><w:cantSplit/>${t.header && i === 0 ? '<w:tblHeader/>' : ''}${h ? `<w:trHeight w:val="${Math.round(h * 20)}" w:hRule="atLeast"/>` : ''}</w:trPr>`;
    let col = 0;
    const cells = row.map((c) => {
      const span = Math.max(1, c.span ?? 1);
      const width = cols.slice(col, col + span).reduce((a, b) => a + b, 0) || cols[cols.length - 1]!;
      col += span;
      return cellXml(c, width, t.lines, ctx);
    }).join('');
    return `<w:tr>${trPr}${cells}</w:tr>`;
  }).join('');
  const pad = t.pad !== undefined ? Math.round(t.pad * 20) : 80;
  return `<w:tbl><w:tblPr><w:tblW w:w="${usable}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${pad}" w:type="dxa"/><w:right w:w="${pad}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows}</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="60" w:lineRule="exact"/></w:pPr></w:p>`;
}

/** A contents field. Each entry is a paragraph, so the list looks right before Word updates it. */
function tocXml(t: TocBlock, ctx: Ctx): string {
  const field = (type: string) => `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
  const last = t.entries.length - 1;
  return t.entries.map((e, i) => {
    const pre = i === 0 ? `${field('begin')}<w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r>${field('separate')}` : '';
    return `<w:p><w:pPr><w:spacing w:before="0" w:after="60"/><w:ind w:left="${(e.level - 1) * 360}"/></w:pPr>${pre}${runXml({ text: e.text }, {}, ctx)}${i === last ? field('end') : ''}</w:p>`;
  }).join('') || '<w:p/>';
}

const heading = (level: number, pt: number): string => `<w:style w:type="paragraph" w:styleId="Heading${level}"><w:name w:val="heading ${level}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${level === 1 ? 360 : 240}" w:after="120"/><w:outlineLvl w:val="${level - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${pt * 2}"/><w:szCs w:val="${pt * 2}"/></w:rPr></w:style>`;

const blockXml = (b: Block, usable: number, ctx: Ctx): string => (b.type === 'p' ? paraXml(b, ctx) : b.type === 'table' ? tableXml(b, usable, ctx) : b.type === 'toc' ? tocXml(b, ctx) : '<w:p><w:r><w:br w:type="page"/></w:r></w:p>');

export async function buildDocx(doc: DocModel): Promise<Blob> {
  const paper = pageSize(doc), margin = twips(doc.margin ?? 20), pageW = twips(paper.w), pageH = twips(paper.h), usable = pageW - margin * 2;
  const font = doc.font ?? 'Calibri', size = Math.round((doc.size ?? 11) * 2);
  const ctx: Ctx = { images: [] };
  const hasFooter = Boolean(doc.pageNumbers || doc.footer);
  const body = doc.blocks.map((b) => blockXml(b, usable, ctx)).join('');
  const pics = ctx.images.length > 0;
  const ns = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"${pics ? ' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"' : ''}`;
  const plainNs = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const background = doc.background ? `<w:background w:color="${hex(doc.background)}"/>` : '';
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}>${background}<w:body>${body}<w:sectPr>${hasFooter ? '<w:footerReference w:type="default" r:id="rId3"/>' : ''}<w:pgSz w:w="${pageW}" w:h="${pageH}"${doc.landscape ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="720" w:footer="720" w:gutter="0"/>${doc.pageNumbers && doc.coverPage ? '<w:titlePg/>' : ''}</w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${plainNs}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${esc(font)}" w:hAnsi="${esc(font)}" w:cs="${esc(font)}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${heading(1, 16)}${heading(2, 13)}${heading(3, 12)}</w:styles>`;
  const pageField = '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';
  const footLine = doc.footer ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:rPr><w:color w:val="9A9A9A"/><w:sz w:val="14"/><w:szCs w:val="14"/></w:rPr><w:t xml:space="preserve">${esc(doc.footer)}</w:t></w:r></w:p>` : '';
  const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${plainNs}>${doc.pageNumbers ? pageField : ''}${footLine}</w:ftr>`;
  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${plainNs}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="260"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
  // Word shows a page colour only when the settings say so.
  const settings = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ${plainNs}><w:displayBackgroundShape/></w:settings>`;
  const zip = new JSZip();
  const types = [...new Set(ctx.images.map((i) => i.type))].map((t) => `<Default Extension="${t}" ContentType="image/${t}"/>`).join('');
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${hasFooter ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ''}${doc.background ? '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' : ''}</Types>`);
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
  const imageRels = ctx.images.map((img, n) => `<Relationship Id="rImg${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${n + 1}.${img.type}"/>`).join('');
  zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${hasFooter ? '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : ''}${doc.background ? '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' : ''}${imageRels}</Relationships>`);
  if (hasFooter) zip.file('word/footer1.xml', footer);
  if (doc.background) zip.file('word/settings.xml', settings);
  ctx.images.forEach((img, n) => zip.file(`word/media/image${n + 1}.${img.type}`, img.bytes));
  zip.file('word/document.xml', document); zip.file('word/styles.xml', styles); zip.file('word/numbering.xml', numbering);
  zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(doc.title)}</dc:title><dc:creator></dc:creator></cp:coreProperties>`);
  return zip.generateAsync({ type: 'blob', mimeType: MIME });
}
