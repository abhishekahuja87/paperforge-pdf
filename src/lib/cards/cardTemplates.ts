/**
 * Visiting card designs. A design is a layout and a typographic character (font, capitals, spacing, frame), not a colour:
 * the colour, the paper, the font and the sizes of every part can all be changed on top of any design, so two designs
 * are only kept when they look different in how the card is built. `drawCard` paints any of them from the same details.
 */
import type { ResumeFont } from '../careers/resumeTemplates';

export type ArtLayout = 'diag' | 'chevron' | 'angle' | 'swoosh' | 'orbit' | 'hexa' | 'ring' | 'lines' | 'diamonds' | 'geo' | 'pulse' | 'ribbon' | 'slant' | 'slash' | 'crest' | 'tab' | 'blobs' | 'luxe' | 'sidebar' | 'dots' | 'steps';
export type CardLayout = 'plain' | 'center' | 'top-band' | 'shop' | 'corp' | 'monogram' | 'split' | 'stack' | 'sign' | 'icons' | ArtLayout;
/** What stands in front of each phone, email, web and address line. */
export type Marker = 'none' | 'dot' | 'round' | 'square' | 'outline';
const ART: ArtLayout[] = ['diag', 'chevron', 'angle', 'swoosh', 'orbit', 'hexa', 'ring', 'lines', 'diamonds', 'geo', 'pulse', 'ribbon', 'slant', 'slash', 'crest', 'tab', 'blobs', 'luxe', 'sidebar', 'dots', 'steps'];
/** Ready-made single colours for the designs with one colour, soft ones included. */
export const SINGLE_COLOURS: { name: string; value: string; light?: true }[] = [
  { name: 'Crimson', value: '#be123c' }, { name: 'Orange', value: '#ea580c' }, { name: 'Amber', value: '#d4a72c' }, { name: 'Green', value: '#15803d' },
  { name: 'Teal', value: '#0f766e' }, { name: 'Blue', value: '#1d4ed8' }, { name: 'Navy', value: '#1e3a5f' }, { name: 'Purple', value: '#6d28d9' },
  { name: 'Charcoal', value: '#374151' }, { name: 'Black', value: '#111111' }, { name: 'Brown', value: '#78452a' }, { name: 'Maroon', value: '#7f1d1d' }, { name: 'Rust', value: '#c2410c' }, { name: 'Copper', value: '#b45309' }, { name: 'Peach', value: '#fdba74', light: true }, { name: 'Mint', value: '#86efac', light: true }, { name: 'Sky', value: '#7dd3fc', light: true },
  { name: 'Lilac', value: '#c4b5fd', light: true }, { name: 'Blush', value: '#fda4af', light: true }, { name: 'Butter', value: '#fde68a', light: true }, { name: 'Aqua', value: '#99f6e4', light: true },
];

export const isArtLayout = (layout: CardLayout): layout is ArtLayout => (ART as string[]).includes(layout);
/** How a coloured area is filled: one colour, a gradient across (h), down (v) or diagonal (d), metallic (m), from the accent to the second colour (g), or a glow from the middle (r). */
export type CardFill = 'solid' | 'h' | 'v' | 'd' | 'm' | 'g' | 'r';
/** The same choices as the person sees them in the Coloured areas options. */
export type CardFillChoice = 'solid' | 'gradient' | 'metal' | 'blend' | 'glow';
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
  /** Which ready-made colour pairs suit the second colour: a dark partner, a light partner or a contrasting colour. A design with none uses one colour. */
  palette?: 'dark' | 'light' | 'contrast';
}

export interface ColourPair { name: string; accent: string; second: string; /** A paper colour that goes with the pair; the design's own when not set. */ page?: string; /** A soft, pastel pair. */ light?: true; /** A dark, rich pair (black, brown, deep red and the like). */ rich?: true; /** The way coloured areas are filled with this pair. */ fill?: CardFillChoice }
/** Ready-made pairs for the designs with two colours, so the two never have to be matched by hand. */
export const COLOUR_PAIRS: Record<'dark' | 'light' | 'contrast', ColourPair[]> = {
  dark: [
    { name: 'Sunshine and charcoal', accent: '#f4c542', second: '#2b2b2b' }, { name: 'Green and navy', accent: '#43a047', second: '#0b3954' },
    { name: 'Sky and midnight', accent: '#0ea5e9', second: '#0c2d48' }, { name: 'Ruby and wine', accent: '#dc2626', second: '#450a0a' },
    { name: 'Orange and cocoa', accent: '#f97316', second: '#3b1d0a' }, { name: 'Violet and indigo', accent: '#8b5cf6', second: '#2e1065' },
    { name: 'Teal and forest', accent: '#14b8a6', second: '#134e4a' }, { name: 'Pink and plum', accent: '#ec4899', second: '#500724' },
    { name: 'Gold and navy', accent: '#d4a72c', second: '#14263a' }, { name: 'Slate and ink', accent: '#475569', second: '#0f172a' },
    { name: 'Lime and olive', accent: '#84cc16', second: '#1a2e05' }, { name: 'Copper and brown', accent: '#b45309', second: '#3f2a14' },
    { name: 'Mint and forest', accent: '#86efac', second: '#14532d', page: '#f4faf5', light: true }, { name: 'Peach and brown', accent: '#fdba74', second: '#7c2d12', page: '#fff7ed', light: true },
    { name: 'Sky and navy', accent: '#93c5fd', second: '#1e3a8a', page: '#f1f7ff', light: true }, { name: 'Lilac and plum', accent: '#c4b5fd', second: '#4c1d95', page: '#f6f3ff', light: true },
    { name: 'Blush and wine', accent: '#fda4af', second: '#881337', page: '#fff1f2', light: true }, { name: 'Butter and umber', accent: '#fde68a', second: '#78350f', page: '#fffbeb', light: true },
    { name: 'Aqua and teal', accent: '#99f6e4', second: '#134e4a', page: '#f0fdfa', light: true }, { name: 'Orchid and grape', accent: '#e9a8fd', second: '#581c87', page: '#fdf4ff', light: true },
    { name: 'Black and gold', accent: '#d4a72c', second: '#2a2210', page: '#0e0e0f', rich: true, fill: 'metal' },
    { name: 'Black and silver', accent: '#c0c7d1', second: '#2b2f36', page: '#0d0e10', rich: true, fill: 'metal' },
    { name: 'Espresso and caramel', accent: '#c68642', second: '#5a3a22', page: '#1c120c', rich: true, fill: 'glow' },
    { name: 'Chocolate and cream', accent: '#e8d5b7', second: '#6b4226', page: '#2a1a10', rich: true, fill: 'gradient' },
    { name: 'Black and red', accent: '#e11d48', second: '#4c0519', page: '#0f0f10', rich: true, fill: 'blend' },
    { name: 'Midnight and orange', accent: '#fb923c', second: '#9a3412', page: '#0b1220', rich: true, fill: 'blend' },
    { name: 'Charcoal and amber', accent: '#fbbf24', second: '#78350f', page: '#1f2024', rich: true, fill: 'gradient' },
    { name: 'Maroon and gold', accent: '#d4a72c', second: '#7f1d1d', page: '#3b0a10', rich: true, fill: 'metal' },
    { name: 'Forest and lime', accent: '#a3e635', second: '#14532d', page: '#0b1f14', rich: true, fill: 'glow' },
    { name: 'Navy and sky', accent: '#38bdf8', second: '#1e3a8a', page: '#0b1630', rich: true, fill: 'blend' },
    { name: 'Plum and pink', accent: '#f472b6', second: '#6b21a8', page: '#1e0b2b', rich: true, fill: 'blend' },
    { name: 'Rust and sand', accent: '#e9a06b', second: '#9a3412', page: '#2a1408', rich: true, fill: 'gradient' },
    { name: 'Sunset orange', accent: '#f97316', second: '#dc2626', page: '#fff7ed', rich: true, fill: 'blend' },
    { name: 'Red hot', accent: '#dc2626', second: '#7f1d1d', page: '#ffffff', rich: true, fill: 'gradient' },
    { name: 'Orange and brown', accent: '#ea580c', second: '#7c2d12', page: '#fffaf5', rich: true, fill: 'blend' },
    { name: 'Brown and tan', accent: '#a16207', second: '#422006', page: '#fefce8', rich: true, fill: 'gradient' },
  ],
  light: [
    { name: 'Green and mint', accent: '#2e7d32', second: '#c5e1a5' }, { name: 'Blue and ice', accent: '#1d4ed8', second: '#bfdbfe' },
    { name: 'Rose and blush', accent: '#be123c', second: '#fecdd3' }, { name: 'Rust and peach', accent: '#c2410c', second: '#fed7aa' },
    { name: 'Purple and lilac', accent: '#6d28d9', second: '#ddd6fe' }, { name: 'Teal and aqua', accent: '#0f766e', second: '#99f6e4' },
    { name: 'Navy and sand', accent: '#0f3d5e', second: '#e8d9a8' }, { name: 'Gold and white', accent: '#d4a72c', second: '#ffffff' },
    { name: 'Gold and cream', accent: '#d4a72c', second: '#f3e3a3' }, { name: 'Silver and white', accent: '#9ca3af', second: '#ffffff' },
    { name: 'Brown and cream', accent: '#5a3e36', second: '#eee7e1' }, { name: 'Red and pink', accent: '#e11d48', second: '#ffe4e6' },
    { name: 'Peach and cream', accent: '#fb923c', second: '#ffedd5', page: '#fffdf9', light: true }, { name: 'Mint and snow', accent: '#34d399', second: '#d1fae5', page: '#fbfffd', light: true },
    { name: 'Sky and frost', accent: '#38bdf8', second: '#e0f2fe', page: '#fbfdff', light: true }, { name: 'Lilac and mist', accent: '#a78bfa', second: '#ede9fe', page: '#fdfcff', light: true },
    { name: 'Pink and petal', accent: '#f472b6', second: '#fce7f3', page: '#fffcfe', light: true }, { name: 'Butter and cream', accent: '#facc15', second: '#fef9c3', page: '#fffef7', light: true },
    { name: 'Coral and sand', accent: '#fb7185', second: '#fde4d0', page: '#fffaf6', light: true }, { name: 'Sage and linen', accent: '#84a98c', second: '#e6efe3', page: '#fafcf8', light: true },
    { name: 'Black and gold', accent: '#d4a72c', second: '#f3e3a3', page: '#101010', rich: true, fill: 'metal' },
    { name: 'Black and silver', accent: '#cbd5e1', second: '#ffffff', page: '#111111', rich: true, fill: 'metal' },
    { name: 'Espresso and cream', accent: '#c68642', second: '#f5e6d3', page: '#24160e', rich: true, fill: 'glow' },
    { name: 'Red and blush', accent: '#e11d48', second: '#ffe4e6', page: '#1a0b0e', rich: true, fill: 'blend' },
    { name: 'Orange and cream', accent: '#f97316', second: '#fff1e0', page: '#1c0f06', rich: true, fill: 'gradient' },
    { name: 'Brown and sand', accent: '#b0713a', second: '#f1dfc6', page: '#fbf5ec', rich: true, fill: 'gradient' },
    { name: 'Sunset glow', accent: '#ef4444', second: '#fbbf24', page: '#fffaf0', rich: true, fill: 'blend' },
    { name: 'Red and orange', accent: '#dc2626', second: '#fed7aa', page: '#ffffff', rich: true, fill: 'gradient' },
  ],
  contrast: [
    { name: 'Navy and green', accent: '#1a1464', second: '#00a651' }, { name: 'Navy and gold', accent: '#0f3d5e', second: '#c9a227' },
    { name: 'Maroon and amber', accent: '#7f1d1d', second: '#f59e0b' }, { name: 'Black and red', accent: '#111827', second: '#ef4444' },
    { name: 'Emerald and yellow', accent: '#065f46', second: '#fbbf24' }, { name: 'Blue and orange', accent: '#1e3a8a', second: '#f97316' },
    { name: 'Purple and green', accent: '#4c1d95', second: '#22c55e' }, { name: 'Crimson and sky', accent: '#be123c', second: '#0ea5e9' },
    { name: 'Teal and amber', accent: '#0f766e', second: '#f59e0b' }, { name: 'Orange and grey', accent: '#f59e0b', second: '#6b7280' },
    { name: 'Red and grey', accent: '#dc2626', second: '#6b7280' }, { name: 'Green and grey', accent: '#16a34a', second: '#6b7280' },
    { name: 'Peach and teal', accent: '#fdba74', second: '#0f766e', page: '#fffaf3', light: true }, { name: 'Mint and navy', accent: '#6ee7b7', second: '#1e3a8a', page: '#f7fffb', light: true },
    { name: 'Sky and coral', accent: '#7dd3fc', second: '#fb7185', page: '#f7fcff', light: true }, { name: 'Lilac and mint', accent: '#c4b5fd', second: '#34d399', page: '#fbfaff', light: true },
    { name: 'Butter and blue', accent: '#fde68a', second: '#3b82f6', page: '#fffdf3', light: true }, { name: 'Pink and teal', accent: '#f9a8d4', second: '#0d9488', page: '#fff8fc', light: true },
    { name: 'Lemon and violet', accent: '#fef08a', second: '#7c3aed', page: '#fffff2', light: true }, { name: 'Blush and slate', accent: '#fecdd3', second: '#475569', page: '#fff8f9', light: true },
    { name: 'Black and gold', accent: '#111111', second: '#d4a72c', page: '#ffffff', rich: true, fill: 'metal' },
    { name: 'Black and red', accent: '#111827', second: '#ef4444', page: '#ffffff', rich: true, fill: 'gradient' },
    { name: 'Brown and orange', accent: '#5a3e36', second: '#f97316', page: '#fffaf5', rich: true, fill: 'gradient' },
    { name: 'Red and black', accent: '#b91c1c', second: '#111827', page: '#ffffff', rich: true, fill: 'gradient' },
    { name: 'Orange and navy', accent: '#ea580c', second: '#0f172a', page: '#ffffff', rich: true, fill: 'blend' },
    { name: 'Chocolate and gold', accent: '#4a2c17', second: '#e0a526', page: '#fdf8ef', rich: true, fill: 'gradient' },
    { name: 'Maroon and cream', accent: '#7f1d1d', second: '#f5e6c8', page: '#fffaf0', rich: true, fill: 'gradient' },
    { name: 'Sunset blend', accent: '#f97316', second: '#be123c', page: '#ffffff', rich: true, fill: 'blend' },
  ],
};

export const CARD_TEMPLATES: CardTemplateSpec[] = [
  { id: 'classic', name: 'Classic', blurb: 'Serif, black on white, a short rule', colour: false, font: 'serif', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#111111', rule: true },
  { id: 'elegant', name: 'Elegant', blurb: 'Centred, spaced capitals, thin frame', colour: true, font: 'serif', layout: 'center', fill: 'solid', page: '#ffffff', accent: '#1e3a5f', caps: true, tracking: 4, frame: true, titleCaps: true },
  { id: 'poster', name: 'Poster', blurb: 'Huge name on two lines, bold', colour: true, font: 'sans', layout: 'stack', fill: 'solid', page: '#ffffff', accent: '#be123c', caps: true, titleCaps: true, bar: true },
  { id: 'banner', name: 'Banner', blurb: 'Name on a colour band', colour: true, font: 'sans', layout: 'top-band', fill: 'solid', page: '#ffffff', accent: '#be123c' },
  { id: 'icons', name: 'Icons', blurb: 'Round icons for phone, email, web, address', colour: true, font: 'humanist', layout: 'icons', fill: 'solid', page: '#ffffff', accent: '#0f766e' },
  // Designs with shapes, lines and icons, in the style of printed cards.
  { id: 'diag', name: 'Diagonal', blurb: 'Diagonal colour split, ringed initials', colour: true, font: 'sans', layout: 'diag', fill: 'solid', page: '#ebe5de', accent: '#f4c542', second: '#2b2b2b', caps: true, tracking: 5, titleCaps: true, marker: 'none', palette: 'dark' },
  { id: 'chevron', name: 'Gold chevrons', blurb: 'Dark card, two chevron lines', colour: true, font: 'sans', layout: 'chevron', fill: 'h', page: '#16171a', accent: '#d4a72c', second: '#f3e3a3', caps: true, tracking: 2, marker: 'round' },
  { id: 'angle', name: 'Angle cut', blurb: 'Dark and yellow, details on colour', colour: true, font: 'sans', layout: 'angle', fill: 'solid', page: '#121212', accent: '#f5c518', second: '#1a1a1a', caps: true, marker: 'round', palette: 'dark' },
  { id: 'swoosh', name: 'Wave', blurb: 'Curved colour wave with a brand mark', colour: true, font: 'sans', layout: 'swoosh', fill: 'solid', page: '#ffffff', accent: '#2e7d32', second: 'tint', marker: 'round', palette: 'light' },
  { id: 'orbit', name: 'Orbit', blurb: 'Big circle, details on the colour side', colour: true, font: 'sans', layout: 'orbit', fill: 'solid', page: '#ffffff', accent: '#43a047', second: 'dark', marker: 'round', palette: 'dark' },
  { id: 'hexa', name: 'Notch', blurb: 'Colour block with an arrow notch', colour: true, font: 'sans', layout: 'hexa', fill: 'v', page: '#ffffff', accent: '#ea580c', second: 'dark', marker: 'square', palette: 'dark' },
  { id: 'ring', name: 'Gold ring', blurb: 'A ring holds the brand, details on the right', colour: true, font: 'sans', layout: 'ring', fill: 'd', page: '#14263a', accent: '#d4a72c', second: '#ffffff', caps: true, tracking: 2, marker: 'round', palette: 'light' },
  { id: 'lines', name: 'Pin lines', blurb: 'Fine vertical lines and a diamond', colour: true, font: 'sans', layout: 'lines', fill: 'solid', page: '#ffffff', accent: '#d4a72c', second: '#111111', caps: true, tracking: 5, marker: 'outline' },
  { id: 'diamonds', name: 'Diamonds', blurb: 'A lattice of diamonds on a dark card', colour: true, font: 'sans', layout: 'diamonds', fill: 'h', page: '#0b0b0b', accent: '#d4a72c', second: '#333333', caps: true, marker: 'square' },
  { id: 'geo', name: 'Geometric', blurb: 'Navy and green blocks, boxed icons', colour: true, font: 'sans', layout: 'geo', fill: 'solid', page: '#ffffff', accent: '#1a1464', second: '#00a651', marker: 'square', palette: 'contrast' },
  { id: 'pulse', name: 'Pulse', blurb: 'Heartbeat line, for doctors and clinics', colour: true, font: 'sans', layout: 'pulse', fill: 'solid', page: '#ffffff', accent: '#f59e0b', second: '#6b7280', caps: true, marker: 'round', palette: 'contrast' },
  { id: 'ribbon', name: 'Ribbon', blurb: 'Patterned bands, everything centred', colour: true, font: 'humanist', layout: 'ribbon', fill: 'solid', page: '#d9cfc8', accent: '#5a3e36', second: '#eee7e1', rule: true, marker: 'none', palette: 'light' },
  { id: 'slant', name: 'Slant', blurb: 'Slanted colour base with gold lines', colour: true, font: 'serif', layout: 'slant', fill: 'solid', page: '#ffffff', accent: '#0f3d5e', second: '#c9a227', caps: true, tracking: 3, marker: 'round', palette: 'contrast' },
  { id: 'slash', name: 'Slash', blurb: 'Colour slashed with thin lines, details beside it', colour: true, font: 'sans', layout: 'slash', fill: 'solid', page: '#ffffff', accent: '#f5c518', second: '#1f2937', caps: true, marker: 'round', palette: 'dark' },
  { id: 'crest', name: 'Crest', blurb: 'Brand mark and name on colour, details below', colour: true, font: 'sans', layout: 'crest', fill: 'solid', page: '#ffffff', accent: '#c1121f', second: '#7f0d15', caps: true, tracking: 1, marker: 'square', palette: 'contrast' },
  { id: 'tab', name: 'Tab', blurb: 'A raised tab holds the brand, details below', colour: true, font: 'sans', layout: 'tab', fill: 'v', page: '#ffffff', accent: '#8b5e3c', second: 'dark', caps: true, marker: 'outline', palette: 'dark' },
  { id: 'blobs', name: 'Soft circles', blurb: 'Overlapping soft circles, gentle colours', colour: true, font: 'humanist', layout: 'blobs', fill: 'solid', page: '#fffaf5', accent: '#fb923c', second: '#ffedd5', marker: 'round', palette: 'light' },
  { id: 'luxe', name: 'Luxe frame', blurb: 'Double frame on a dark card, centred', colour: true, font: 'serif', layout: 'luxe', fill: 'h', page: '#101c2c', accent: '#d4a72c', caps: true, tracking: 4, titleCaps: true, marker: 'none' },
  { id: 'sidebar', name: 'Sidebar', blurb: 'A colour bar with initials down the side', colour: true, font: 'sans', layout: 'sidebar', fill: 'v', page: '#ffffff', accent: '#ea580c', second: 'dark', marker: 'round', palette: 'dark' },
  { id: 'dots', name: 'Halftone', blurb: 'Dots fading out from a corner', colour: true, font: 'sans', layout: 'dots', fill: 'solid', page: '#ffffff', accent: '#111111', caps: true, tracking: 3, marker: 'dot' },
  { id: 'steps', name: 'Steps', blurb: 'Rising bars on the right', colour: true, font: 'sans', layout: 'steps', fill: 'solid', page: '#ffffff', accent: '#b91c1c', second: '#f59e0b', marker: 'square', palette: 'contrast' },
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
