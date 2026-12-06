/**
 * Visiting card designs. A design is a layout and a typographic character (font, capitals, spacing, frame), not a colour:
 * the colour, the paper, the font and the sizes of every part can all be changed on top of any design, so two designs
 * are only kept when they look different in how the card is built. `drawCard` paints any of them from the same details.
 */
import type { ResumeFont } from '../careers/resumeTemplates';

export type ArtLayout = 'diag' | 'chevron' | 'angle' | 'swoosh' | 'orbit' | 'hexa' | 'ring' | 'lines' | 'diamonds' | 'geo' | 'pulse' | 'ribbon' | 'slant';
export type CardLayout = 'plain' | 'center' | 'top-band' | 'shop' | 'corp' | 'monogram' | 'split' | 'stack' | 'sign' | 'icons' | ArtLayout;
/** What stands in front of each phone, email, web and address line. */
export type Marker = 'none' | 'dot' | 'round' | 'square' | 'outline';
const ART: ArtLayout[] = ['diag', 'chevron', 'angle', 'swoosh', 'orbit', 'hexa', 'ring', 'lines', 'diamonds', 'geo', 'pulse', 'ribbon', 'slant'];
export const isArtLayout = (layout: CardLayout): layout is ArtLayout => (ART as string[]).includes(layout);
export type CardFill = 'solid' | 'h' | 'v' | 'd';
export interface CardTemplateSpec {
  id: string;
  name: string;
  blurb: string;
  /** Uses the accent colour picker. Black and white designs ignore it. */
  colour: boolean;
  font: ResumeFont;
  layout: CardLayout;
  /** How the coloured area is filled: one colour, or a gradient across, down or diagonally. */
  fill: CardFill;
  /** Colour of the card paper. */
  page: string;
  accent: string;
  /** A thin colour bar down the left edge (plain layout). */
  bar?: boolean;
  /** A short colour line under the name block. */
  rule?: boolean;
  /** The name in capital letters. */
  caps?: boolean;
  /** Extra space between letters of the name, in pixels. */
  tracking?: number;
  /** A thin frame inside the card edge. */
  frame?: boolean;
  /** The job title in small spaced capitals. */
  titleCaps?: boolean;
  /** The name size in pixels (66 when not set). */
  nameSize?: number;
  /** What stands in front of each contact line (a dot when not set). */
  marker?: Marker;
  /** The second colour of a design with shapes and lines: a hex colour, 'dark' (a darker accent) or 'tint' (a lighter accent). */
  second?: string;
}

export const CARD_TEMPLATES: CardTemplateSpec[] = [
  { id: 'classic', name: 'Classic', blurb: 'Serif, black on white, a short rule', colour: false, font: 'serif', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#111111', rule: true },
  { id: 'elegant', name: 'Elegant', blurb: 'Centred, spaced capitals, thin frame', colour: true, font: 'serif', layout: 'center', fill: 'solid', page: '#ffffff', accent: '#1e3a5f', caps: true, tracking: 4, frame: true, titleCaps: true },
  { id: 'poster', name: 'Poster', blurb: 'Huge name on two lines, bold', colour: true, font: 'sans', layout: 'stack', fill: 'solid', page: '#ffffff', accent: '#be123c', caps: true, titleCaps: true, bar: true },
  { id: 'banner', name: 'Banner', blurb: 'Name on a colour band', colour: true, font: 'sans', layout: 'top-band', fill: 'solid', page: '#ffffff', accent: '#be123c' },
  { id: 'icons', name: 'Icons', blurb: 'Round icons for phone, email, web, address', colour: true, font: 'humanist', layout: 'icons', fill: 'solid', page: '#ffffff', accent: '#0f766e' },
  // Designs with shapes, lines and icons, in the style of printed cards.
  { id: 'diag', name: 'Diagonal', blurb: 'Diagonal colour split, ringed initials', colour: true, font: 'sans', layout: 'diag', fill: 'solid', page: '#ebe5de', accent: '#f4c542', second: '#2b2b2b', caps: true, tracking: 5, titleCaps: true, marker: 'none' },
  { id: 'chevron', name: 'Gold chevrons', blurb: 'Dark card, two chevron lines', colour: true, font: 'sans', layout: 'chevron', fill: 'h', page: '#16171a', accent: '#d4a72c', second: '#f3e3a3', caps: true, tracking: 2, marker: 'round' },
  { id: 'angle', name: 'Angle cut', blurb: 'Dark and yellow, details on colour', colour: true, font: 'sans', layout: 'angle', fill: 'solid', page: '#121212', accent: '#f5c518', second: '#1a1a1a', caps: true, marker: 'round' },
  { id: 'swoosh', name: 'Wave', blurb: 'Curved colour wave with a brand mark', colour: true, font: 'sans', layout: 'swoosh', fill: 'solid', page: '#ffffff', accent: '#2e7d32', second: 'tint', marker: 'round' },
  { id: 'orbit', name: 'Orbit', blurb: 'Big circle, details on the colour side', colour: true, font: 'sans', layout: 'orbit', fill: 'solid', page: '#ffffff', accent: '#43a047', second: 'dark', marker: 'round' },
  { id: 'hexa', name: 'Notch', blurb: 'Colour block with an arrow notch', colour: true, font: 'sans', layout: 'hexa', fill: 'v', page: '#ffffff', accent: '#2e7d32', second: 'dark', marker: 'square' },
  { id: 'ring', name: 'Gold ring', blurb: 'A ring holds the brand, details on the right', colour: true, font: 'sans', layout: 'ring', fill: 'd', page: '#14263a', accent: '#d4a72c', second: '#ffffff', caps: true, tracking: 2, marker: 'round' },
  { id: 'lines', name: 'Pin lines', blurb: 'Fine vertical lines and a diamond', colour: true, font: 'sans', layout: 'lines', fill: 'solid', page: '#ffffff', accent: '#d4a72c', second: '#111111', caps: true, tracking: 5, marker: 'outline' },
  { id: 'diamonds', name: 'Diamonds', blurb: 'A lattice of diamonds on a dark card', colour: true, font: 'sans', layout: 'diamonds', fill: 'h', page: '#0b0b0b', accent: '#d4a72c', second: '#333333', caps: true, marker: 'square' },
  { id: 'geo', name: 'Geometric', blurb: 'Navy and green blocks, boxed icons', colour: true, font: 'sans', layout: 'geo', fill: 'solid', page: '#ffffff', accent: '#1a1464', second: '#00a651', marker: 'square' },
  { id: 'pulse', name: 'Pulse', blurb: 'Heartbeat line, for doctors and clinics', colour: true, font: 'sans', layout: 'pulse', fill: 'solid', page: '#ffffff', accent: '#f59e0b', second: '#6b7280', caps: true, marker: 'round' },
  { id: 'ribbon', name: 'Ribbon', blurb: 'Patterned bands, everything centred', colour: true, font: 'humanist', layout: 'ribbon', fill: 'solid', page: '#d9cfc8', accent: '#5a3e36', second: '#eee7e1', rule: true, marker: 'none' },
  { id: 'slant', name: 'Slant', blurb: 'Slanted colour base with gold lines', colour: true, font: 'serif', layout: 'slant', fill: 'solid', page: '#ffffff', accent: '#0f3d5e', second: '#c9a227', caps: true, tracking: 3, marker: 'round' },
  // Made for one kind of person.
  { id: 'shopboard', name: 'Shop board', blurb: 'The shop name is the big line', colour: true, font: 'sans', layout: 'shop', fill: 'solid', page: '#fffdf5', accent: '#15803d' },
  { id: 'signboard', name: 'Signboard', blurb: 'Framed like a shop sign, big phone number', colour: true, font: 'serif', layout: 'sign', fill: 'solid', page: '#fdf6ec', accent: '#7f1d3a', caps: true, tracking: 3 },
  { id: 'executive', name: 'Executive', blurb: 'Company on top, details in two columns', colour: true, font: 'sans', layout: 'corp', fill: 'solid', page: '#ffffff', accent: '#1e3a5f' },
  { id: 'monogram', name: 'Monogram', blurb: 'A square mark with the company initials', colour: true, font: 'serif', layout: 'monogram', fill: 'solid', page: '#052e2b', accent: '#d4af37' },
  { id: 'labelled', name: 'Labelled panel', blurb: 'Phone, email and address with labels', colour: true, font: 'humanist', layout: 'split', fill: 'solid', page: '#ffffff', accent: '#0f766e' },
];

export const DEFAULT_CARD_TEMPLATE = 'banner';

/**
 * Designs that were removed because they only differed from another one in colour, paper, font or fill. A card saved with one of
 * them opens as the design that replaced it, with the same look.
 */
export const RETIRED_DESIGNS: Record<string, { id: string; paper?: CardPaper; font?: ResumeFont; fill?: 'solid' | 'gradient' }> = {
  developer: { id: 'classic', font: 'mono' }, minimal: { id: 'classic' }, edge: { id: 'classic' }, panel: { id: 'hexa' }, wave: { id: 'swoosh' }, footer: { id: 'banner' }, corner: { id: 'diag' }, stripe: { id: 'lines' }, cream: { id: 'classic', paper: 'warm' }, noir: { id: 'classic', paper: 'dark' },
  centred: { id: 'elegant' }, gala: { id: 'elegant', paper: 'dark' }, sunrise: { id: 'banner', fill: 'gradient' },
  ocean: { id: 'hexa' }, forest: { id: 'hexa', fill: 'solid', font: 'serif' }, violet: { id: 'swoosh' }, lagoon: { id: 'swoosh' },
  kirana: { id: 'shopboard' }, boutique: { id: 'shopboard', font: 'serif', fill: 'gradient' }, hardware: { id: 'shopboard' }, pharmacy: { id: 'shopboard', fill: 'gradient' },
  graphite: { id: 'executive' }, teamteal: { id: 'executive' }, emerald: { id: 'monogram' }, navysilver: { id: 'monogram', font: 'sans' }, ivory: { id: 'monogram', paper: 'warm' },
  clinic: { id: 'labelled' }, counsel: { id: 'labelled', font: 'serif' }, practice: { id: 'labelled', font: 'sans' },
};

export type CardPaper = 'own' | 'white' | 'warm' | 'dark';
export const PAPER_COLOURS: Record<Exclude<CardPaper, 'own'>, string> = { white: '#ffffff', warm: '#fbf5e9', dark: '#0f1623' };

export const getCardTemplate = (id: string): CardTemplateSpec => CARD_TEMPLATES.find((item) => item.id === id) ?? CARD_TEMPLATES.find((item) => item.id === DEFAULT_CARD_TEMPLATE)!;
export const isCardTemplateId = (id: unknown): id is string => typeof id === 'string' && CARD_TEMPLATES.some((item) => item.id === id);
