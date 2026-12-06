/**
 * Visiting card templates. A template is a small description (font, where the colour goes, page colour);
 * `drawCard` paints any of them from the same card details, so a new template is one entry here.
 */
import type { ResumeFont } from '../careers/resumeTemplates';

export type CardLayout = 'plain' | 'center' | 'top-band' | 'left-panel' | 'full' | 'bottom-band' | 'corner' | 'stripe' | 'shop' | 'corp' | 'monogram' | 'split';
/** Who a card is for. A template lists the people it suits best first. */
export type CardPersona = 'shop' | 'business' | 'company' | 'professional' | 'creative';
export const CARD_PERSONAS: { id: CardPersona; label: string; hint: string }[] = [
  { id: 'shop', label: 'Shop owner', hint: 'Shop name first, tagline, two phones and GSTIN' },
  { id: 'business', label: 'Business owner', hint: 'Founder, director or trader' },
  { id: 'company', label: 'Works at a company', hint: 'Clean and corporate' },
  { id: 'professional', label: 'Doctor, lawyer, CA', hint: 'Clinics, chambers and practices' },
  { id: 'creative', label: 'Freelancer or creative', hint: 'Designers, makers, photographers' },
];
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
  /** The people it suits, best fit first. */
  for: CardPersona[];
}

export const CARD_TEMPLATES: CardTemplateSpec[] = [
  { id: 'classic', name: 'Classic', blurb: 'Serif, black on white', colour: false, font: 'serif', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#111111', rule: true, for: ['company', 'professional'] },
  { id: 'minimal', name: 'Minimal', blurb: 'Quiet and airy', colour: false, font: 'humanist', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#111111', for: ['creative', 'company'] },
  { id: 'developer', name: 'Developer', blurb: 'Monospace, plain', colour: false, font: 'mono', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#111111', rule: true, for: ['creative'] },
  { id: 'cream', name: 'Cream', blurb: 'Warm paper, serif', colour: true, font: 'serif', layout: 'plain', fill: 'solid', page: '#fbf5e9', accent: '#9a3412', rule: true, for: ['professional', 'business'] },
  { id: 'edge', name: 'Edge', blurb: 'Colour bar on the left', colour: true, font: 'sans', layout: 'plain', fill: 'solid', page: '#ffffff', accent: '#1d4ed8', bar: true, for: ['company', 'business'] },
  { id: 'noir', name: 'Noir', blurb: 'Dark with a gold accent', colour: true, font: 'sans', layout: 'plain', fill: 'solid', page: '#0b0f19', accent: '#f5b400', rule: true, for: ['business', 'creative'] },
  { id: 'centred', name: 'Centred', blurb: 'Serif, everything centred', colour: true, font: 'serif', layout: 'center', fill: 'solid', page: '#ffffff', accent: '#1e3a5f', rule: true, for: ['professional', 'business'] },
  { id: 'gala', name: 'Gala', blurb: 'Dark, centred, gold', colour: true, font: 'serif', layout: 'center', fill: 'solid', page: '#111827', accent: '#d4af37', rule: true, for: ['business', 'professional'] },
  { id: 'banner', name: 'Banner', blurb: 'Solid colour top band', colour: true, font: 'sans', layout: 'top-band', fill: 'solid', page: '#ffffff', accent: '#be123c', for: ['shop', 'business'] },
  { id: 'sunrise', name: 'Sunrise', blurb: 'Gradient top band', colour: true, font: 'humanist', layout: 'top-band', fill: 'h', page: '#ffffff', accent: '#ea580c', for: ['shop', 'creative'] },
  { id: 'ocean', name: 'Ocean panel', blurb: 'Gradient side panel with initials', colour: true, font: 'sans', layout: 'left-panel', fill: 'v', page: '#ffffff', accent: '#0369a1', for: ['company', 'professional'] },
  { id: 'forest', name: 'Forest panel', blurb: 'Solid side panel with initials', colour: true, font: 'serif', layout: 'left-panel', fill: 'solid', page: '#ffffff', accent: '#15803d', for: ['shop', 'professional'] },
  { id: 'violet', name: 'Violet wave', blurb: 'Full diagonal gradient', colour: true, font: 'sans', layout: 'full', fill: 'd', page: '#ffffff', accent: '#6d28d9', for: ['creative'] },
  { id: 'lagoon', name: 'Lagoon', blurb: 'Full horizontal gradient', colour: true, font: 'humanist', layout: 'full', fill: 'h', page: '#ffffff', accent: '#0f766e', for: ['creative', 'business'] },
  { id: 'footer', name: 'Footer', blurb: 'Contact details in a colour strip', colour: true, font: 'sans', layout: 'bottom-band', fill: 'solid', page: '#ffffff', accent: '#334155', for: ['shop', 'company'] },
  { id: 'corner', name: 'Corner', blurb: 'Colour triangle in the corner', colour: true, font: 'sans', layout: 'corner', fill: 'solid', page: '#ffffff', accent: '#db2777', for: ['creative', 'shop'] },
  { id: 'stripe', name: 'Stripe', blurb: 'Gradient stripe on the right', colour: true, font: 'humanist', layout: 'stripe', fill: 'v', page: '#ffffff', accent: '#4f46e5', for: ['business', 'creative'] },
  // For a shop: the shop's name is the big line.
  { id: 'kirana', name: 'Kirana store', blurb: 'Big shop name on green', colour: true, font: 'sans', layout: 'shop', fill: 'solid', page: '#fffdf5', accent: '#15803d', for: ['shop'] },
  { id: 'boutique', name: 'Boutique', blurb: 'Maroon and cream, serif', colour: true, font: 'serif', layout: 'shop', fill: 'v', page: '#fdf6ec', accent: '#7f1d3a', for: ['shop'] },
  { id: 'hardware', name: 'Hardware and tools', blurb: 'Bold yellow, easy to read', colour: true, font: 'sans', layout: 'shop', fill: 'solid', page: '#ffffff', accent: '#f5b400', for: ['shop'] },
  { id: 'pharmacy', name: 'Medical and pharmacy', blurb: 'Fresh teal gradient', colour: true, font: 'humanist', layout: 'shop', fill: 'h', page: '#ffffff', accent: '#0f766e', for: ['shop', 'professional'] },
  // For someone who works at a company: the company on top, details in two tidy columns.
  { id: 'executive', name: 'Executive', blurb: 'Navy, company on top', colour: true, font: 'sans', layout: 'corp', fill: 'solid', page: '#ffffff', accent: '#1e3a5f', for: ['company', 'business'] },
  { id: 'graphite', name: 'Graphite', blurb: 'Soft grey, understated', colour: true, font: 'humanist', layout: 'corp', fill: 'solid', page: '#f8fafc', accent: '#334155', for: ['company'] },
  { id: 'teamteal', name: 'Corporate teal', blurb: 'Modern, two columns', colour: true, font: 'sans', layout: 'corp', fill: 'solid', page: '#ffffff', accent: '#0e7490', for: ['company'] },
  // For an owner or founder: a monogram mark and a quiet, premium look.
  { id: 'emerald', name: 'Emerald and gold', blurb: 'Dark green, gold monogram', colour: true, font: 'serif', layout: 'monogram', fill: 'solid', page: '#052e2b', accent: '#d4af37', for: ['business'] },
  { id: 'navysilver', name: 'Navy and silver', blurb: 'Dark navy, silver mark', colour: true, font: 'sans', layout: 'monogram', fill: 'solid', page: '#0b1f3a', accent: '#cbd5e1', for: ['business', 'company'] },
  { id: 'ivory', name: 'Ivory and ink', blurb: 'Warm paper, brown mark', colour: true, font: 'serif', layout: 'monogram', fill: 'solid', page: '#faf6ee', accent: '#7c2d12', for: ['business', 'professional'] },
  // For a doctor, lawyer, accountant or architect: details with labels in a side panel.
  { id: 'clinic', name: 'Clinic', blurb: 'Labelled details in a panel', colour: true, font: 'humanist', layout: 'split', fill: 'solid', page: '#ffffff', accent: '#0f766e', for: ['professional'] },
  { id: 'counsel', name: 'Chambers', blurb: 'Serif, navy, formal', colour: true, font: 'serif', layout: 'split', fill: 'solid', page: '#ffffff', accent: '#1e3a5f', for: ['professional'] },
  { id: 'practice', name: 'Practice', blurb: 'Clean, with a red accent', colour: true, font: 'sans', layout: 'split', fill: 'solid', page: '#ffffff', accent: '#be123c', for: ['professional', 'creative'] },
];

export const DEFAULT_CARD_TEMPLATE = 'banner';

/** The templates for one kind of person, best fit first. Everyone: all of them, in their usual order. */
export const templatesFor = (persona: CardPersona | 'all'): CardTemplateSpec[] => {
  if (persona === 'all') return CARD_TEMPLATES;
  const rank = (item: CardTemplateSpec) => item.for.indexOf(persona);
  // Designs made for a kind of person come before the general ones that also suit them.
  const made = (item: CardTemplateSpec) => (['shop', 'corp', 'monogram', 'split'].includes(item.layout) ? 0 : 1);
  return CARD_TEMPLATES.filter((item) => rank(item) >= 0).sort((a, b) => rank(a) - rank(b) || made(a) - made(b));
};

export const getCardTemplate = (id: string): CardTemplateSpec => CARD_TEMPLATES.find((item) => item.id === id) ?? CARD_TEMPLATES[0];
export const isCardTemplateId = (id: unknown): id is string => typeof id === 'string' && CARD_TEMPLATES.some((item) => item.id === id);
