/**
 * Visiting card designs. A design is a layout and a typographic character (font, capitals, spacing, frame), not a colour:
 * the colour, the paper, the font and the sizes of every part can all be changed on top of any design, so two designs
 * are only kept when they look different in how the card is built. `drawCard` paints any of them from the same details.
 */
import type { ResumeFont } from '../careers/resumeTemplates';

export type CardLayout = 'plain' | 'center' | 'top-band' | 'left-panel' | 'full' | 'bottom-band' | 'corner' | 'stripe' | 'shop' | 'corp' | 'monogram' | 'split' | 'stack' | 'sign' | 'icons';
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
}

export const CARD_TEMPLATES: CardTemplateSpec[] = [
  { id: 'classic', name: 'Classic', blurb: 'Serif, black on white, a short rule', colour: false, font: 'serif', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#111111', rule: true },
  { id: 'minimal', name: 'Minimal', blurb: 'Smaller name, spaced capitals for the title', colour: true, font: 'humanist', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#334155', titleCaps: true, nameSize: 56 },
  { id: 'elegant', name: 'Elegant', blurb: 'Centred, spaced capitals, thin frame', colour: true, font: 'serif', layout: 'center', fill: 'solid', page: '#ffffff', accent: '#1e3a5f', caps: true, tracking: 4, frame: true, titleCaps: true },
  { id: 'poster', name: 'Poster', blurb: 'Huge name on two lines, bold', colour: true, font: 'sans', layout: 'stack', fill: 'solid', page: '#ffffff', accent: '#be123c', caps: true, titleCaps: true, bar: true },
  { id: 'edge', name: 'Edge', blurb: 'Colour bar on the left edge', colour: true, font: 'sans', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#1d4ed8', bar: true },
  { id: 'banner', name: 'Banner', blurb: 'Name on a colour band', colour: true, font: 'sans', layout: 'top-band', fill: 'solid', page: '#ffffff', accent: '#be123c' },
  { id: 'panel', name: 'Side panel', blurb: 'Initials and company in a side panel', colour: true, font: 'sans', layout: 'left-panel', fill: 'v', page: '#ffffff', accent: '#0369a1' },
  { id: 'wave', name: 'Full colour', blurb: 'The whole card in colour, with circles', colour: true, font: 'sans', layout: 'full', fill: 'd', page: '#ffffff', accent: '#6d28d9' },
  { id: 'footer', name: 'Footer', blurb: 'Contact details in a colour strip', colour: true, font: 'sans', layout: 'bottom-band', fill: 'solid', page: '#ffffff', accent: '#334155' },
  { id: 'corner', name: 'Corner', blurb: 'Colour triangle in the corner', colour: true, font: 'sans', layout: 'corner', fill: 'solid', page: '#ffffff', accent: '#db2777' },
  { id: 'stripe', name: 'Stripe', blurb: 'A stripe down the right', colour: true, font: 'humanist', layout: 'stripe', fill: 'v', page: '#ffffff', accent: '#4f46e5' },
  { id: 'icons', name: 'Icons', blurb: 'Round icons for phone, email, web, address', colour: true, font: 'humanist', layout: 'icons', fill: 'solid', page: '#ffffff', accent: '#0f766e' },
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
  developer: { id: 'classic', font: 'mono' }, cream: { id: 'classic', paper: 'warm' }, noir: { id: 'classic', paper: 'dark' },
  centred: { id: 'elegant' }, gala: { id: 'elegant', paper: 'dark' }, sunrise: { id: 'banner', fill: 'gradient' },
  ocean: { id: 'panel' }, forest: { id: 'panel', fill: 'solid', font: 'serif' }, violet: { id: 'wave' }, lagoon: { id: 'wave' },
  kirana: { id: 'shopboard' }, boutique: { id: 'shopboard', font: 'serif', fill: 'gradient' }, hardware: { id: 'shopboard' }, pharmacy: { id: 'shopboard', fill: 'gradient' },
  graphite: { id: 'executive' }, teamteal: { id: 'executive' }, emerald: { id: 'monogram' }, navysilver: { id: 'monogram', font: 'sans' }, ivory: { id: 'monogram', paper: 'warm' },
  clinic: { id: 'labelled' }, counsel: { id: 'labelled', font: 'serif' }, practice: { id: 'labelled', font: 'sans' },
};

export type CardPaper = 'own' | 'white' | 'warm' | 'dark';
export const PAPER_COLOURS: Record<Exclude<CardPaper, 'own'>, string> = { white: '#ffffff', warm: '#fbf5e9', dark: '#0f1623' };

export const getCardTemplate = (id: string): CardTemplateSpec => CARD_TEMPLATES.find((item) => item.id === id) ?? CARD_TEMPLATES.find((item) => item.id === DEFAULT_CARD_TEMPLATE)!;
export const isCardTemplateId = (id: unknown): id is string => typeof id === 'string' && CARD_TEMPLATES.some((item) => item.id === id);
