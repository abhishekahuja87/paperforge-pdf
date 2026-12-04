/** A small description of a slide deck. The same description is drawn as a preview on the page and saved as a .pptx (write.ts). */
export type SlideKind = 'title' | 'section' | 'bullets' | 'two' | 'table' | 'big' | 'closing';
export interface Slide {
  kind: SlideKind;
  title: string;
  /** Second line on a title, section, big or closing slide. A line break starts a new line. */
  sub?: string;
  bullets?: string[];
  /** The two columns of a two-column slide. */
  columns?: { head: string; bullets: string[] }[];
  /** Rows of a table slide. The first row is the heading. */
  table?: string[][];
}
/** left: a colour strip down the whole left edge. boxed: the content sits on a rounded panel. */
export type HeadStyle = 'bar' | 'band' | 'line' | 'dot' | 'left' | 'boxed';
/** corner: a big circle of colour in the top corner. band: the title in a wide band of colour. half: a coloured panel on the right. stack: rounded blocks stacked on a coloured slide. */
export type HeroStyle = 'solid' | 'split' | 'light' | 'frame' | 'corner' | 'band' | 'half' | 'stack';
export type DecoStyle = 'none' | 'corner' | 'stripes' | 'circles' | 'dots' | 'ring' | 'blocks';
export interface Theme {
  bg: string; text: string; muted: string; accent: string; accentText: string;
  /** A second colour for small touches: lines, circles and stripes. */
  accent2: string;
  /** Light panel colour, used for table stripes. */
  panel: string; line: string; font: string;
  head: HeadStyle; hero: HeroStyle; deco: DecoStyle;
}
export interface DeckModel { title: string; slides: Slide[]; theme: Theme }

/** Slide size in EMU (English Metric Units): 13.333 by 7.5 inches, the widescreen shape. */
export const SLIDE_W = 12192000;
export const SLIDE_H = 6858000;
export const EMU_PT = 12700;

type Design = Omit<Theme, 'font'> & { font: string };
const D = (accent: string, accent2: string, o: Partial<Design> & Pick<Design, 'head' | 'hero' | 'deco' | 'font'>): Design => ({ bg: 'FFFFFF', text: '1F2933', muted: '5B6770', accent, accentText: 'FFFFFF', accent2, panel: 'F1F4F8', line: 'C9D1DA', ...o });
/** Ready-made designs: colours, a font to start with, and the look of the title slide, the headings and the decoration. */
export const LOOKS: Record<string, Design> = {
  blue: D('1F4E79', '5B9BD5', { head: 'bar', hero: 'solid', deco: 'none', font: 'Calibri', panel: 'EEF3F8', line: 'C5D0DB' }),
  navygold: D('14213D', 'E0A100', { head: 'line', hero: 'frame', deco: 'stripes', font: 'Georgia', panel: 'F4F1E8', line: 'D9D2BC' }),
  teal: D('0F766E', 'F59E0B', { head: 'band', hero: 'split', deco: 'none', font: 'Calibri', panel: 'E8F5F3', line: 'BFDCD8' }),
  green: D('2E6B3A', '9CCB6B', { head: 'line', hero: 'split', deco: 'corner', font: 'Verdana', panel: 'EEF5EF', line: 'C5D6C8' }),
  orange: D('C2410C', 'F59E0B', { head: 'band', hero: 'solid', deco: 'circles', font: 'Trebuchet MS', text: '2B2118', muted: '6B5B4D', panel: 'FBF1EA', line: 'E6CDBD' }),
  purple: D('5B21B6', 'C4B5FD', { head: 'band', hero: 'frame', deco: 'corner', font: 'Calibri', panel: 'F3EFFC', line: 'D6CAEF' }),
  rose: D('BE185D', 'F9A8D4', { head: 'dot', hero: 'light', deco: 'circles', font: 'Georgia', panel: 'FDF0F5', line: 'F0CFDD' }),
  sky: D('0369A1', '38BDF8', { head: 'line', hero: 'light', deco: 'stripes', font: 'Arial', bg: 'F6FBFE', panel: 'E4F2FA', line: 'BCD9EA' }),
  pastel: D('E07A5F', '81B29A', { head: 'dot', hero: 'light', deco: 'corner', font: 'Trebuchet MS', bg: 'FFF8F0', text: '3D2C2E', muted: '7A6A66', panel: 'FBEBDD', line: 'EBD3BF' }),
  dark: D('1D6FA5', '38BDF8', { head: 'bar', hero: 'solid', deco: 'none', font: 'Calibri', bg: '16202B', text: 'F1F5F9', muted: 'A9B6C3', panel: '1F2D3B', line: '3A4B5C' }),
  bold: D('FACC15', 'FFFFFF', { head: 'bar', hero: 'solid', deco: 'stripes', font: 'Arial', accentText: '111111', bg: '111111', text: 'F5F5F5', muted: 'B8B8B8', panel: '1E1E1E', line: '3A3A3A' }),
  mono: D('222222', '999999', { head: 'line', hero: 'light', deco: 'none', font: 'Times New Roman', text: '111111', muted: '555555', panel: 'F2F2F2', line: 'CCCCCC' }),
  coral: D('E4572E', 'FFC857', { head: 'left', hero: 'corner', deco: 'dots', font: 'Segoe UI', bg: 'FFFDF9', text: '2A1E1A', muted: '6E5A52', panel: 'FDEEE8', line: 'F0D2C6' }),
  indigo: D('6366F1', '22D3EE', { head: 'boxed', hero: 'stack', deco: 'ring', font: 'Segoe UI', bg: '0F172A', text: 'E2E8F0', muted: '94A3B8', panel: '1E293B', line: '334155' }),
  lavender: D('6D5BA8', 'F2B5D4', { head: 'dot', hero: 'corner', deco: 'blocks', font: 'Georgia', bg: 'FBF9FF', text: '2E2640', muted: '6B6380', panel: 'F0ECFA', line: 'DCD3F0' }),
  corporate: D('0B3C5D', '1FB5C9', { head: 'band', hero: 'stack', deco: 'dots', font: 'Arial', panel: 'EAF2F7', line: 'C3D5E2' }),
  paper: D('1F1F1F', 'C0392B', { head: 'line', hero: 'band', deco: 'none', font: 'Georgia', bg: 'F7F3EA', text: '1F1F1F', muted: '5E5A52', panel: 'EFE8DA', line: 'D6CDBA' }),
  mint: D('2F9C8A', 'FFB347', { head: 'boxed', hero: 'half', deco: 'ring', font: 'Trebuchet MS', bg: 'F5FBF9', panel: 'E3F4EF', line: 'C2E2D9' }),
  berry: D('C2185B', 'F8BBD0', { head: 'left', hero: 'stack', deco: 'blocks', font: 'Calibri', bg: '2A0F23', text: 'FBEFF4', muted: 'D9B3C5', panel: '3A1832', line: '5A2A4D' }),
  sand: D('A0522D', 'E9C46A', { head: 'line', hero: 'half', deco: 'dots', font: 'Cambria', bg: 'FBF6EE', text: '3B2A20', muted: '7A6455', panel: 'F3E7D6', line: 'E2CFB6' }),
  ocean: D('005F73', '94D2BD', { head: 'boxed', hero: 'band', deco: 'circles', font: 'Calibri', panel: 'E6F2F2', line: 'BFDADB' }),
  lime: D('A3E635', 'D9F99D', { head: 'left', hero: 'corner', deco: 'stripes', font: 'Arial', accentText: '111111', bg: '1C1C1E', text: 'F4F4F5', muted: 'A1A1AA', panel: '27272A', line: '3F3F46' }),
};
export const themeOf = (look: string, font: string): Theme => { const d = LOOKS[look] ?? LOOKS.blue!; return { ...d, font: font || d.font }; };
