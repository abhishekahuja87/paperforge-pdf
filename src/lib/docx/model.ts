/** A small description of a Word document: paragraphs, bullets, tables and pictures. The same description is saved as a .docx (write.ts) and drawn as a preview on the page. */

/** A picture placed in the text. The bytes go into the Word file; the address is for the preview on the page. */
export interface DocImage { bytes: Uint8Array; type: 'png' | 'jpeg'; url: string; /** Width in millimetres. */ w: number; /** Height in millimetres. */ h: number }
export interface Run {
  text: string; bold?: boolean; italic?: boolean; size?: number; color?: string;
  /** Capital letters, for labels and big titles. */
  caps?: boolean;
  /** Extra room between letters, in points. */
  spacing?: number;
  /** A font for this run only, such as a display font for a big title. */
  font?: string;
  /** A picture in place of text. */
  image?: DocImage;
}
export type Align = 'left' | 'center' | 'right' | 'both';
export interface Para {
  type: 'p';
  /** A plain string, or runs when parts need their own look. */
  runs: string | Run[];
  align?: Align;
  /** Font size in points. */
  size?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  /** Capital letters and extra room between letters (points) for the whole paragraph. */
  caps?: boolean;
  spacing?: number;
  /** A font for the whole paragraph. */
  font?: string;
  /** Space before and after, in points. */
  before?: number;
  after?: number;
  bullet?: boolean;
  /** Left indent in points. */
  indent?: number;
  /** A thin line under the paragraph, in this colour. */
  rule?: string;
  /** A solid band of this colour behind the paragraph, with a little room around the text. */
  fill?: string;
  /** A thick bar down the left side of the paragraph, in this colour. */
  bar?: string;
  /** Keep with the next paragraph, so a heading is never left alone at the bottom of a page. */
  keepNext?: boolean;
  /** A real Word heading style, so the Navigation pane and the contents list can find it. */
  style?: 'h1' | 'h2' | 'h3';
  /** A right-aligned stop at this distance from the left, in millimetres: text after a tab lines up there, like a price on a menu. */
  tabRight?: number;
  /** Dots leading up to the right-aligned stop. */
  leader?: boolean;
}
/** A line on one side of a table cell. */
export interface Line { color: string; /** Thickness in points. */ size: number; /** A dashed line, such as a cut-here line. */ dashed?: boolean }
export interface Cell {
  runs: string | Run[]; bold?: boolean; fill?: string; color?: string; align?: Align; size?: number;
  /** Several paragraphs (and pictures) in the cell instead of one line of runs. */
  blocks?: Para[];
  /** Where the content sits in a tall cell. */
  valign?: 'top' | 'center' | 'bottom';
  /** Lines on chosen sides of this cell, in place of the table's grid lines. */
  edges?: Partial<Record<'top' | 'bottom' | 'left' | 'right', Line>>;
  /** Spread over this many columns. */
  span?: number;
}
export interface TableBlock {
  type: 'table';
  rows: Cell[][];
  /** Column widths as shares of the page width. */
  widths: number[];
  /** Colour of the grid lines. No lines when empty. */
  lines?: string;
  /** Repeat the first row on each page. */
  header?: boolean;
  /** Least height of each row in points, for rows that leave room to write. */
  heights?: (number | undefined)[];
  /** Room inside each cell, left and right, in points (4 when not set). */
  pad?: number;
}
export interface BreakBlock { type: 'break' }
/** A contents list. The entries are written as the first version; Word can update it and add page numbers. */
export interface TocBlock { type: 'toc'; entries: { text: string; level: 1 | 2 | 3 }[] }
export type Block = Para | TableBlock | BreakBlock | TocBlock;
export interface DocModel {
  title: string;
  blocks: Block[];
  paper: 'a4' | 'letter';
  font?: string;
  /** Base size in points. */
  size?: number;
  /** Page margin in millimetres. */
  margin?: number;
  /** Page numbers at the bottom centre. */
  pageNumbers?: boolean;
  /** The first page is a cover: no page number on it. */
  coverPage?: boolean;
  /** A colour for the whole page, such as warm paper. Word shows it; it prints when the print setting for background colours is on. */
  background?: string;
  /** Wide pages. */
  landscape?: boolean;
  /** A small grey line at the bottom of every page, such as the "Made with" credit. */
  footer?: string;
}

export const runsOf = (r: string | Run[]): Run[] => (typeof r === 'string' ? [{ text: r }] : r);
const cellText = (c: Cell): string => (c.blocks ? c.blocks.map((p) => runsOf(p.runs).map((r) => r.text).join('')).join(' ') : runsOf(c.runs).map((r) => r.text).join(''));
export const plain = (b: Block): string => (b.type === 'p' ? runsOf(b.runs).map((r) => r.text).join('') : b.type === 'table' ? b.rows.map((row) => row.map(cellText).join(' ')).join(' ') : b.type === 'toc' ? b.entries.map((e) => e.text).join(' ') : '');

/** Page size in millimetres. */
export const PAPER = { a4: { w: 210, h: 297 }, letter: { w: 215.9, h: 279.4 } } as const;
/** Page width and height in millimetres, turned for wide pages. */
export const pageSize = (doc: Pick<DocModel, 'paper' | 'landscape'>): { w: number; h: number } => { const p = PAPER[doc.paper]; return doc.landscape ? { w: p.h, h: p.w } : { w: p.w, h: p.h }; };
