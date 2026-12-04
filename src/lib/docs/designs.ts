/** Looks for the Word makers: colours, a font, a cover style and a heading style. The same design drives the preview and the saved file. */
import type { Block, Cell, DocImage, Para } from '../docx/model';
import { sized } from './photo';
import { P } from './kit';

/**
 * poster: a tall block of colour with the title in white. masthead: a big title in capitals over a facts box between thick rules.
 * sidebar: a coloured column down the left with the details, the title beside it. frame: the page inside a thick coloured border.
 */
export type CoverStyle = 'centre' | 'band' | 'side' | 'line' | 'poster' | 'masthead' | 'sidebar' | 'frame';
/** caps: small spaced-out capitals, like a magazine. */
export type HeadStyle = 'rule' | 'shade' | 'bar' | 'plain' | 'caps';
export interface WordDesign { id: string; accent: string; accent2: string; font: string; cover: CoverStyle; head: HeadStyle; /** A colour for the whole page. */ page?: string }

export const WORD_DESIGNS: WordDesign[] = [
  { id: 'classic', accent: '1F4E79', accent2: '2E75B6', font: 'Calibri', cover: 'centre', head: 'rule' },
  { id: 'executive', accent: '1B2A41', accent2: 'B8912A', font: 'Georgia', cover: 'line', head: 'rule' },
  { id: 'forest', accent: '2E5E3A', accent2: '6B9E4F', font: 'Cambria', cover: 'side', head: 'bar' },
  { id: 'burgundy', accent: '7B1E3A', accent2: 'B5546F', font: 'Georgia', cover: 'band', head: 'shade' },
  { id: 'teal', accent: '0F766E', accent2: '14A39A', font: 'Calibri', cover: 'band', head: 'bar' },
  { id: 'slate', accent: '334155', accent2: '64748B', font: 'Arial', cover: 'side', head: 'rule' },
  { id: 'sunset', accent: 'C2410C', accent2: 'F59E0B', font: 'Trebuchet MS', cover: 'band', head: 'shade' },
  { id: 'violet', accent: '5B21B6', accent2: '8B5CF6', font: 'Cambria', cover: 'line', head: 'bar' },
  { id: 'rose', accent: 'BE185D', accent2: 'EC6FA3', font: 'Georgia', cover: 'centre', head: 'shade' },
  { id: 'ocean', accent: '0369A1', accent2: '38A9DB', font: 'Arial', cover: 'line', head: 'bar' },
  { id: 'mono', accent: '1A1A1A', accent2: '6B7280', font: 'Times New Roman', cover: 'centre', head: 'rule' },
  { id: 'modern', accent: '27272A', accent2: 'EA580C', font: 'Trebuchet MS', cover: 'side', head: 'bar' },
  { id: 'paper', accent: '1A1A1A', accent2: '0B6B4B', font: 'Century Gothic', cover: 'masthead', head: 'caps', page: 'F3F1EE' },
  { id: 'botanic', accent: '3E5C4F', accent2: 'E8875B', font: 'Georgia', cover: 'poster', head: 'caps', page: 'FBF8F3' },
  { id: 'midnight', accent: '14213D', accent2: '8DB3C7', font: 'Segoe UI', cover: 'poster', head: 'shade' },
  { id: 'lavender', accent: '4B3A6B', accent2: 'C3B4DA', font: 'Arial', cover: 'poster', head: 'bar' },
  { id: 'sky', accent: '2F5597', accent2: '5B9BD5', font: 'Calibri', cover: 'masthead', head: 'caps' },
  { id: 'terracotta', accent: 'B5470F', accent2: 'E0A458', font: 'Trebuchet MS', cover: 'masthead', head: 'caps' },
  { id: 'columnist', accent: '1F3A5F', accent2: 'E8B04B', font: 'Segoe UI', cover: 'sidebar', head: 'caps' },
  { id: 'sage', accent: '4A6B5D', accent2: 'D9A441', font: 'Georgia', cover: 'sidebar', head: 'bar', page: 'FBF8F3' },
  { id: 'board', accent: '7A1F1F', accent2: 'C9A227', font: 'Cambria', cover: 'frame', head: 'shade' },
  { id: 'heritage', accent: '0F4C5C', accent2: 'B08D57', font: 'Georgia', cover: 'frame', head: 'caps', page: 'FAF7F0' },
];

/** The title-page layouts, in the order the picker shows them. */
export const LAYOUTS: CoverStyle[] = ['centre', 'band', 'side', 'line', 'poster', 'masthead', 'sidebar', 'frame'];
/** The page colour used when warm paper is ticked for a colour scheme that has none of its own. */
const PAPER = 'FAF7F0';

/** A look is a layout, a colour scheme and whether the page is warm paper, written as "frame.board.1". The names of the older designs, such as "board", still work and mean that design's own layout and page. */
export interface LookParts { layout: CoverStyle; colours: string; paper: boolean }
export const lookOf = (p: LookParts): string => `${p.layout}.${p.colours}.${p.paper ? 1 : 0}`;
export function splitLook(look: string | undefined): LookParts {
  const [a, b, c] = (look ?? '').split('.');
  if (b !== undefined) {
    const scheme = WORD_DESIGNS.find((d) => d.id === b) ?? WORD_DESIGNS[0]!;
    return { layout: LAYOUTS.includes(a as CoverStyle) ? (a as CoverStyle) : scheme.cover, colours: scheme.id, paper: c === '1' };
  }
  const d = WORD_DESIGNS.find((x) => x.id === a) ?? WORD_DESIGNS[0]!;
  return { layout: d.cover, colours: d.id, paper: Boolean(d.page) };
}
/** The design for a look: the colours, font and headings of the colour scheme, with the chosen layout and page. */
export function designOf(look: string | undefined): WordDesign {
  const p = splitLook(look), scheme = WORD_DESIGNS.find((d) => d.id === p.colours) ?? WORD_DESIGNS[0]!;
  return { ...scheme, cover: p.layout, page: p.paper ? (scheme.page ?? PAPER) : undefined };
}

/** A pale version of a colour, for the shaded headings. */
export function tint(hex: string, amount = 0.88): string {
  const n = parseInt(hex, 16), mix = (c: number) => Math.round(c + (255 - c) * amount).toString(16).padStart(2, '0');
  return `${mix((n >> 16) & 255)}${mix((n >> 8) & 255)}${mix(n & 255)}`.toUpperCase();
}

/** A heading in the design: coloured text, with a rule, a shaded band or a bar as the design asks. Level 2 stays plain. */
export function headingPara(d: WordDesign, text: string, level: 1 | 2, size?: number): Para {
  const base: Partial<Para> = { style: level === 1 ? 'h1' : 'h2', size: size ?? (level === 1 ? 16 : 13), keepNext: true, before: level === 1 ? 14 : 8, after: level === 1 ? 6 : 3 };
  if (level === 2) return P(text, { ...base, color: d.accent });
  if (d.head === 'rule') return P(text, { ...base, color: d.accent, rule: d.accent2 });
  if (d.head === 'shade') return P(text, { ...base, color: d.accent, fill: tint(d.accent) });
  if (d.head === 'bar') return P(text, { ...base, color: d.accent, bar: d.accent2 });
  if (d.head === 'caps') return P(text, { ...base, size: size ?? 12.5, bold: true, color: d.accent, caps: true, spacing: 1.5, before: 18, after: 4 });
  return P(text, { ...base, color: d.accent });
}

/** The title page, or the title block at the top of a document without a cover page. */
export function titleBlocks(d: WordDesign, title: string, subtitle: string, facts: string[], logo?: DocImage): Block[] {
  const out: Block[] = [];
  const logoPara = (align: 'left' | 'center', w = 32, o: Partial<Para> = {}): Para[] => (logo ? [P([{ text: '', image: sized(logo, w) }], { align, after: 10, ...o })] : []);
  const factLines = (align: 'center' | 'left') => facts.forEach((f, k) => out.push(P(f, { size: 12, align, before: k === 0 ? 30 : 0, after: 4, color: k === 0 ? d.accent : '404040', bold: k === 0 })));
  if (d.cover === 'poster') {
    out.push(P('', { before: 30, after: 0 }));
    const block: Cell = { runs: '', fill: d.accent, valign: 'bottom', edges: { bottom: { color: d.accent2, size: 6 } }, blocks: [
      ...logoPara('left', 30, { before: 12, after: 120 }),
      P(title, { size: 34, bold: true, color: 'FFFFFF', after: 6 }),
      P(subtitle || ' ', { size: 13, caps: true, spacing: 2, color: tint(d.accent2, 0.35), after: 16 }),
    ] };
    out.push({ type: 'table', widths: [1], pad: 16, heights: [330], rows: [[block]] });
    factLines('left');
  } else if (d.cover === 'sidebar') {
    const label = (t: string, k: number): Para => P(t, { size: k === 0 ? 12 : 10.5, bold: k === 0, color: k === 0 ? 'FFFFFF' : tint(d.accent, 0.8), after: 8 });
    out.push({ type: 'table', widths: [1, 2.1], pad: 14, heights: [620], rows: [[
      { runs: '', fill: d.accent, valign: 'bottom', blocks: [...logoPara('left', 34), P('', { rule: d.accent2, after: 12 }), ...(facts.length ? facts.map(label) : [P(' ')]), P('', { after: 24 })] },
      { runs: '', valign: 'center', blocks: [
        P('', { bar: d.accent2, size: 4, after: 14 }),
        P(title, { size: 32, bold: true, color: d.accent, after: 8 }),
        P(subtitle || ' ', { size: 14, caps: true, spacing: 2, color: '595959', after: 0 }),
      ] },
    ]] });
  } else if (d.cover === 'frame') {
    const frame = { color: d.accent, size: 6 };
    out.push({ type: 'table', widths: [1], pad: 28, heights: [620], rows: [[{ runs: '', valign: 'center', align: 'center', edges: { top: frame, bottom: frame, left: frame, right: frame }, blocks: [
      ...logoPara('center', 30),
      P('', { after: 0 }),
      P(subtitle || ' ', { size: 12, caps: true, spacing: 3, color: d.accent2, bold: true, align: 'center', after: 10 }),
      P(title, { size: 32, bold: true, color: d.accent, align: 'center', after: 16 }),
      P('', { rule: d.accent2, after: 18 }),
      ...facts.map((f, k) => P(f, { size: 12, align: 'center', bold: k === 0, color: k === 0 ? d.accent : '404040', after: 4 })),
    ] }]] });
  } else if (d.cover === 'masthead') {
    out.push(P('', { before: 70, after: 0 }));
    out.push(...logoPara('left', 30));
    out.push(P(title, { size: 34, bold: true, caps: true, spacing: 1, color: d.accent, after: 4 }));
    if (subtitle) out.push(P(subtitle, { size: 14, caps: true, spacing: 3, color: '404040', after: 18 }));
    if (facts.length) {
      const thick = { color: d.accent2, size: 2.25 };
      out.push({ type: 'table', widths: [1], pad: 6, heights: facts.map(() => 24), rows: facts.map((f, k): Cell[] => [{ runs: f, size: 12, bold: k === 0, color: k === 0 ? d.accent : '595959', valign: 'center', edges: { ...(k === 0 ? { top: thick } : {}), ...(k === facts.length - 1 ? { bottom: thick } : {}) } }]) });
    }
  } else if (d.cover === 'band') {
    out.push(P('', { before: 90, after: 0 }));
    out.push(...logoPara('left'));
    out.push(P(title, { size: 30, bold: true, color: 'FFFFFF', fill: d.accent, before: 0, after: 0 }));
    out.push(P(subtitle || ' ', { size: 15, color: 'FFFFFF', fill: d.accent, before: 0, after: 0 }));
    out.push(P('', { after: 0, fill: d.accent2, size: 3 }));
    factLines('left');
  } else if (d.cover === 'side') {
    out.push(P('', { before: 90, after: 0 }));
    out.push(...logoPara('left'));
    out.push(P(title, { size: 32, bold: true, color: d.accent, bar: d.accent2, after: 4 }));
    if (subtitle) out.push(P(subtitle, { size: 16, color: '595959', bar: d.accent2, after: 4 }));
    factLines('left');
  } else if (d.cover === 'line') {
    out.push(...logoPara('left'));
    out.push(P('', { before: 80, after: 0, rule: d.accent }));
    out.push(P(title, { size: 30, bold: true, color: d.accent, before: 14, after: 4 }));
    if (subtitle) out.push(P(subtitle, { size: 15, color: '595959', after: 10 }));
    out.push(P('', { after: 0, rule: d.accent2 }));
    factLines('left');
  } else {
    out.push(P('', { before: 110, after: 0 }));
    out.push(...logoPara('center'));
    out.push(P(title, { size: 30, bold: true, color: d.accent, align: 'center', before: 60, after: 12 }));
    if (subtitle) out.push(P(subtitle, { size: 16, align: 'center', after: 36, color: '595959' }));
    out.push(P('', { after: 0, rule: d.accent2 }));
    factLines('center');
  }
  return out;
}

/** A thin mark at the top of a letter or notice, so the page carries the design. */
export function topMark(d: WordDesign): Block[] {
  if (d.cover === 'sidebar') return [P('', { bar: d.accent, size: 4, after: 0 }), P('', { fill: d.accent2, size: 2, after: 12 })];
  if (d.cover === 'frame') return [P('', { rule: d.accent, after: 2 }), P('', { rule: d.accent2, size: 3, after: 12 })];
  if (d.cover === 'poster') return [P('', { fill: d.accent, size: 3, after: 0 }), P('', { fill: d.accent2, size: 2, after: 12 })];
  if (d.cover === 'masthead') return [P('', { rule: d.accent2, after: 12 })];
  if (d.cover === 'band') return [P('', { fill: d.accent, size: 3, after: 12 })];
  if (d.cover === 'line') return [P('', { rule: d.accent, after: 12 }), P('', { rule: d.accent2, after: 12, size: 3 })];
  if (d.cover === 'centre') return [P('', { rule: d.accent2, after: 12, size: 3 })];
  return [];
}

/** A line that stands out in the design, such as the subject of a letter. */
export const subjectPara = (d: WordDesign, text: string, o: Partial<Para> = {}): Para => (d.cover === 'side' ? P(text, { bold: true, color: d.accent, bar: d.accent2, ...o }) : P(text, { bold: true, color: d.accent, ...o }));

/** The sender block at the top of a letter: a name with address and contact lines, in the design. */
export function senderBlock(d: WordDesign, name: string, rest: string[]): Block[] {
  const out: Block[] = [];
  const lines = rest.filter(Boolean);
  if (d.cover === 'band' || d.cover === 'poster') {
    out.push(P(name, { bold: true, size: 16, color: 'FFFFFF', fill: d.accent, after: 0 }));
    lines.forEach((l) => out.push(P(l, { size: 10, color: 'FFFFFF', fill: d.accent, after: 0 })));
    out.push(P('', { size: 3, fill: d.accent2, after: 0 }));
  } else if (d.cover === 'side') {
    out.push(P(name, { bold: true, size: 16, color: d.accent, bar: d.accent2, after: 0 }));
    lines.forEach((l) => out.push(P(l, { size: 10, color: '404040', bar: d.accent2, after: 0 })));
  } else if (d.cover === 'masthead') {
    out.push(P(name, { bold: true, size: 18, caps: true, spacing: 1, color: d.accent, after: 2 }));
    lines.forEach((l) => out.push(P(l, { size: 10, color: '404040', after: 0 })));
    out.push(P('', { rule: d.accent2, size: 3, after: 0 }));
  } else if (d.cover === 'line') {
    out.push(P(name, { bold: true, size: 16, color: d.accent, after: 0 }));
    lines.forEach((l) => out.push(P(l, { size: 10, color: '404040', after: 0 })));
    out.push(P('', { rule: d.accent2, size: 3, after: 0 }));
  } else {
    out.push(P(name, { bold: true, size: 16, color: d.accent, align: 'center', after: 0 }));
    lines.forEach((l) => out.push(P(l, { size: 10, color: '404040', align: 'center', after: 0 })));
    out.push(P('', { rule: d.accent2, size: 3, after: 0 }));
  }
  return out;
}
