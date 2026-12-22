import { INK, clamp, drawLogo, fillRect, fitText, flag, line, lines, makePages, num, str, text, titleBar, wrap, type Ctx } from './draw';
import type { FontId } from '../paper/geometry';
import type { ThemeId } from './theme';
import type { Family, Field, SheetDef, SheetTemplate } from './types';

export interface LabelSpec {
  id: string;
  label: string;
  hint: string;
  cols: number;
  rows: number;
  /** Text labels use one typed line per label; form labels have fixed lines to fill. */
  kind: 'text' | 'form';
  /** Small words above each label, such as "To:". */
  header?: string;
  /** A second small line under the typed text, such as "Class". */
  subLabel?: string;
  /** The fixed lines of a form label. */
  formLines?: string[];
  items?: { label: string; hint: string; defaults: string };
  size: 'small' | 'medium' | 'large';
  border: 'none' | 'plain' | 'double' | 'dashed';
  /** Prints the name from "Name and logo" as a small "From:" line at the bottom of every label (parcels and envelopes). */
  sender?: boolean;
  /** Ready-made looks (colours, border, accent, size) shown above the options. Everything stays editable. */
  templates?: SheetTemplate[];
  /** Offers "Labels on a page": other grids than `cols` x `rows`. Text, spacing and logo grow with the label. */
  layouts?: { value: string; label: string; cols: number; rows: number }[];
  /** Offers an optional handling note such as FRAGILE at the top right of each label. */
  note?: boolean;
}

const HANDLING = [{ value: 'none', label: 'None' }, { value: 'FRAGILE', label: 'FRAGILE' }, { value: 'HANDLE WITH CARE', label: 'HANDLE WITH CARE' }, { value: 'THIS SIDE UP', label: 'THIS SIDE UP' }, { value: 'KEEP DRY', label: 'KEEP DRY' }];
/** A label about the size of the 14 to a sheet grid; bigger or smaller labels scale their text from this. */
const REF_W = 92.6; const REF_H = 37.2;

const SIZES = { small: 11, medium: 15, large: 22 };

function frameLabel(c: Ctx, x: number, y: number, w: number, h: number, border: string): void {
  if (border === 'none') return;
  if (border === 'filled') fillRect(c, x, y, w, h, c.tint);
  const dash: [number, number] | undefined = border === 'dashed' ? [1.5, 1] : undefined;
  const stroke = border === 'filled' ? 'plain' : border;
  const edge = (x1: number, y1: number, x2: number, y2: number, weight = c.weight) => c.items.push({ t: 'line', x1, y1, x2, y2, w: weight, c: c.color, ...(dash ? { dash } : {}) });
  edge(x, y, x + w, y); edge(x + w, y, x + w, y + h); edge(x + w, y + h, x, y + h); edge(x, y + h, x, y);
  if (stroke === 'double') { const i = 1.6; edge(x + i, y + i, x + w - i, y + i, c.weight * 0.7); edge(x + w - i, y + i, x + w - i, y + h - i, c.weight * 0.7); edge(x + w - i, y + h - i, x + i, y + h - i, c.weight * 0.7); edge(x + i, y + h - i, x + i, y + i, c.weight * 0.7); }
}

/** A sheet of stickers or tags in a grid: typed text for each label, or lines to fill in by hand. */
export function labelSheet(s: LabelSpec): SheetDef {
  const gridOf = (v: Record<string, string | number | boolean>) => {
    const pick = s.layouts?.find((l) => l.value === String(v.layout ?? ''));
    return { cols: pick?.cols ?? s.cols, rows: pick?.rows ?? s.rows };
  };
  const maxPer = Math.max(s.cols * s.rows, ...(s.layouts ?? []).map((l) => l.cols * l.rows));
  const per = maxPer;
  const fields: Field[] = [];
  if (s.kind === 'text') {
    fields.push({ type: 'list', key: 'items', label: s.items?.label ?? 'Text for each label', hint: s.items?.hint ?? 'One per line. Each line is one label. Paste a column or rows from Excel or Sheets; extra columns become extra lines on the label.', max: per * 12 });
    if (s.sender) fields.push({ type: 'list', key: 'from', label: 'From: your name and address (printed small on every label)', hint: 'Name on the first line, then your address. Up to three short lines, for example Sharma Stores / 12 Market Road / Pune 411001.', placeholder: 'Sharma Stores\n12 Market Road\nPune 411001', max: 3, noSave: true });
    if (s.subLabel) fields.push({ type: 'text', key: 'sub', label: `${s.subLabel} (printed on every label)`, placeholder: '', max: 30 });
    fields.push({ type: 'toggle', key: 'repeat', label: 'Repeat the first label to fill the sheet', hint: 'Useful when you need many of the same label.' });
    if (s.layouts) fields.push({ type: 'select', key: 'layout', label: 'Labels on a page', options: s.layouts.map((l) => ({ value: l.value, label: l.label })) });
    if (s.note) fields.push({ type: 'select', key: 'note', label: 'Handling note (optional)', options: HANDLING });
  } else {
    (s.formLines ?? []).forEach((lab, i) => fields.push({ type: 'text', key: `f${i}`, label: `${lab} (optional)`, placeholder: '', max: 30 }));
    fields.push({ type: 'toggle', key: 'repeat', label: 'Fill in the typed details on every label', hint: 'Turn off to print blank labels.' });
  }
  fields.push({ type: 'select', key: 'size', label: 'Text size', options: [{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }] });
  fields.push({ type: 'select', key: 'border', label: 'Border', options: [{ value: 'plain', label: 'Plain line' }, { value: 'double', label: 'Double line' }, { value: 'dashed', label: 'Dashed cut line' }, { value: 'filled', label: 'Tinted with a line' }, { value: 'none', label: 'None' }] });
  fields.push({ type: 'select', key: 'accent', label: 'Colour accent', options: [{ value: 'none', label: 'None' }, { value: 'band', label: 'Band at the top' }, { value: 'stripe', label: 'Stripe on the left' }, { value: 'rule', label: 'Line under the heading' }] });
  fields.push({ type: 'number', key: 'pages', label: 'Pages (when repeating)', min: 1, max: 6, step: 1, unit: 'pages' });
  const defaults: Record<string, string | number | boolean> = { size: s.size, border: s.border, repeat: s.kind === 'form', accent: 'none', pages: 1, layout: s.layouts ? String(s.cols * s.rows) : '', note: 'none', items: s.items?.defaults ?? '', sub: '', from: s.sender ? 'Sharma Stores\n12 Market Road\nPune 411001' : '' };
  return {
    id: s.id, label: s.label, hint: s.hint, path: `/${s.id}`, landscape: false, fields, defaults, ...((s.templates ?? LOOKS[s.id]) ? { templates: s.templates ?? LOOKS[s.id] } : {}), noHeading: true,
    build: (v, common) => {
      const grid = gridOf(v);
      const per = grid.cols * grid.rows;
      const typed = s.kind === 'text' ? lines(v, 'items', maxPer * 12) : [];
      const repeat = flag(v, 'repeat');
      const pages = repeat || typed.length === 0 ? clamp(num(v, 'pages', 1), 1, 6) : Math.max(1, Math.min(12, Math.ceil(typed.length / per)));
      const baseSize = SIZES[(str(v, 'size') || s.size) as keyof typeof SIZES] ?? 15;
      return makePages(common, pages, (c, pi) => {
        const cw = c.w / grid.cols; const ch = c.h / grid.rows;
        /** Everything below is in millimetres for a label of the usual size and grows or shrinks with the label. */
        const k = s.layouts ? clamp(Math.sqrt(((cw - 2.4) / REF_W) * ((ch - 2.4) / REF_H)), 0.7, 2.4) : 1;
        const size = baseSize * k;
        for (let slot = 0; slot < per; slot += 1) {
          const x = c.x + (slot % grid.cols) * cw + 1.2; const y = c.y + Math.floor(slot / grid.cols) * ch + 1.2; const w = cw - 2.4; const h = ch - 2.4;
          frameLabel(c, x, y, w, h, str(v, 'border') || s.border);
          const accent = str(v, 'accent') || 'none';
          const banded = accent === 'band';
          const shade = c.fill ? c.accent : c.color;
          /** Room taken by a stripe on the left, so the text does not run over it. */
          const pad = accent === 'stripe' ? 4.5 * k : 0;
          if (banded) { fillRect(c, x, y, w, 8 * k, shade); if (s.header) { const withNote = s.note && str(v, 'note') !== 'none'; text(c, withNote ? x + 3 * k + pad : x + w / 2, y + 5.6 * k, 7.5 * k, s.header.toUpperCase(), true, withNote ? 'start' : 'middle', '#ffffff'); } }
          if (accent === 'stripe') fillRect(c, x, y, 3 * k, h, shade);
          const logoBox = Math.min(14 * k, w * 0.3);
          /** The top band covers the usual logo spot, so with a band the logo moves to the bottom right corner. */
          const logoBelow = Boolean(c.logo) && banded;
          if (accent === 'rule') fillRect(c, x + 3 * k, y + (s.header ? 6.8 : 3.6) * k, w - 6 * k - (c.logo ? logoBox + 1 : 0), 0.7 * k, shade);
          if (c.logo && !banded) drawLogo(c, x + w - logoBox - 2 * k, y + 2 * k, logoBox, Math.min(8 * k, h * 0.28), 'end');
          /** "From": name first, then the address, up to three small lines at the bottom. */
          const sender = s.sender ? lines(v, 'from', 3) : [];
          const tail = sender.length ? (2.8 + sender.length * 3.3) * k : logoBelow ? 6 * k : 0;
          if (logoBelow) drawLogo(c, x + w - logoBox - 2 * k, y + h - 6.4 * k, logoBox, 5 * k, 'end');
          if (sender.length) {
            line(c, x + 3 * k + pad, y + h - tail - k, x + w - 3 * k, y + h - tail - k, c.weight * 0.5, '#bdbdbd');
            sender.forEach((part, i) => fitText(c, x + 3 * k + pad, y + h - 3 * k - (sender.length - 1 - i) * 3.3 * k, w - 6 * k - pad - (logoBelow && i === sender.length - 1 ? logoBox + 2 * k : 0), 3 * k, i === 0 ? `From: ${part}` : part, 7 * k, false, 'start', '#444444'));
          }
          const note = s.note ? str(v, 'note') : '';
          if (note && note !== 'none') {
            const room = w * 0.5 - (c.logo && !banded ? logoBox + 3 * k : 0);
            const noteSize = Math.min(7.5 * k, room / (note.length * c.cw));
            text(c, x + w - 3 * k - (c.logo && !banded ? logoBox + 2 * k : 0), y + (banded ? 5.6 : 5) * k, noteSize, note, true, 'end', banded ? '#ffffff' : shade);
          }
          if (s.kind === 'form') {
            const formLines = s.formLines ?? [];
            const offset = banded ? 8 : accent === 'rule' ? 5 : 0;
            const step = (h - offset) / (formLines.length + 1);
            formLines.forEach((lab, i) => {
              const ly = y + offset + step * (i + 1);
              text(c, x + 3 + pad, ly, Math.min(9, step * 0.55), `${lab}:`, true, 'start', INK);
              const at = x + 4 + pad + lab.length * Math.min(9, step * 0.55) * 0.22 + 2;
              line(c, at, ly + 0.8, x + w - 3, ly + 0.8, c.weight * 0.8);
              const value = repeat ? str(v, `f${i}`) : '';
              if (value) fitText(c, at + 1, ly - 0.6, x + w - at - 4, Math.min(9, step * 0.7), value, Math.min(11, step * 0.7));
            });
          } else {
            const entry = (repeat ? (typed[0] ?? '') : (typed[pi * per + slot] ?? '')).replace(/\t+/g, ' / ');
            if (s.header && !banded) text(c, x + 3 * k + pad, y + 5 * k, 7.5 * k, s.header, true, 'start', '#666666');
            if (entry) {
              const parts = entry.split('/').map((p) => p.trim()).filter(Boolean);
              if (parts.length > 1) {
                const top = y + (s.header || banded ? 9 : accent === 'rule' ? 7 : 4) * k;
                const stepY = Math.min(size * 0.45, (h - (top - y) - 3 * k - tail) / parts.length);
                parts.slice(0, 6).forEach((part, i) => fitText(c, x + 3 * k + pad, top + stepY * (i + 0.8), w - 6 * k - pad, Math.min(stepY, 4.5 * k), part, Math.min(size, stepY * 2.2), i === 0));
              } else {
                const head = (s.header || banded ? 10 : accent === 'rule' ? 7 : 4) * k;
                const box = h - head - (str(v, 'sub') ? 7 * k : 0) - tail;
                fitText(c, x + 2 * k + pad, y + (head - 1 * k) + box / 2 + Math.min(size, box * 1.6) * 0.15, w - 4 * k - pad, box, entry, size, true, 'middle');
              }
            }
            if (str(v, 'sub')) text(c, x + w / 2, y + h - 3 * k, 8 * k, str(v, 'sub'), false, 'middle', '#555555');
          }
        }
      });
    },
  };
}

/** Ready-made looks for address labels: three that print well in black and white, three in colour. Each sets the colours, typeface, border, accent and text size, and all of them can be changed afterwards. */
const ADDRESS_TEMPLATES: SheetTemplate[] = [
  { id: 'classic', label: 'Everyday parcel', hint: 'Plain black lines. Clear and safe on any printer.', grey: true, look: { theme: 'classic', font: 'sans', weight: 'normal' }, values: { border: 'plain', accent: 'none', size: 'medium' } },
  { id: 'soft-grey', label: 'Economy', hint: 'Light dashed cut lines. Saves ink.', grey: true, look: { theme: 'gray', font: 'sans', weight: 'normal' }, values: { border: 'dashed', accent: 'none', size: 'medium' } },
  { id: 'black-band', label: 'Courier bold', hint: 'A dark band with "To:" in white. Stands out in black and white.', grey: true, look: { theme: 'classic', font: 'sans', weight: 'normal' }, values: { border: 'plain', accent: 'band', size: 'medium' } },
  { id: 'business-blue', label: 'Shop and office', hint: 'A neat line under "To:". Looks professional.', look: { theme: 'ocean', font: 'sans', weight: 'normal' }, values: { border: 'plain', accent: 'rule', size: 'medium' } },
  { id: 'festive-maroon', label: 'Festival and wedding', hint: 'Left stripe, double line and elegant type for gifts and invitations.', look: { theme: 'maroon', font: 'elegant', weight: 'normal' }, values: { border: 'double', accent: 'stripe', size: 'medium' } },
  { id: 'fresh-green', label: 'Home business', hint: 'Coloured band, rounded type and larger text. Friendly for small sellers.', look: { theme: 'forest', font: 'rounded', weight: 'normal' }, values: { border: 'plain', accent: 'band', size: 'large' } },
];

type Look = [id: string, label: string, hint: string, theme: string, font: string, border: string, accent: string, size: string];
/** Ready-made looks per label sheet. They differ in typeface, border and layout (band, stripe, line), not just colour; `grey` ones print well in black and white. */
const looks = (list: Look[]): SheetTemplate[] => list.map(([id, label, hint, theme, font, border, accent, size]) => ({
  id, label, hint, grey: theme === 'classic' || theme === 'gray' || theme === 'slate', look: { theme: theme as ThemeId, font: font as FontId, weight: 'normal' as const }, values: { border, accent, size },
}));
const LOOKS: Record<string, SheetTemplate[]> = {
  'name-tag-sticker-sheet-printable': looks([
    ['office', 'Office and meetings', 'Plain sans type, neat line under the heading.', 'classic', 'sans', 'plain', 'rule', 'large'],
    ['party', 'Party', 'Rounded type and a bright band.', 'sunset', 'rounded', 'plain', 'band', 'large'],
    ['wedding', 'Wedding and events', 'Elegant type, double line and a side stripe.', 'maroon', 'elegant', 'double', 'stripe', 'large'],
    ['kids', 'School and kids', 'Handwriting type on a tinted tag.', 'teal', 'hand', 'filled', 'none', 'large'],
  ]),
  'kids-name-labels-printable': looks([
    ['plain', 'Plain', 'Simple black name, dashed cut line.', 'classic', 'sans', 'dashed', 'none', 'medium'],
    ['fun', 'Fun', 'Rounded type on a tinted label.', 'rose', 'rounded', 'filled', 'none', 'medium'],
    ['neat', 'Neat', 'Side stripe and a plain line.', 'ocean', 'sans', 'plain', 'stripe', 'medium'],
    ['hand', 'Handwritten', 'Handwriting type, no border.', 'gray', 'hand', 'none', 'none', 'large'],
  ]),
  'spice-jar-label-printable': looks([
    ['classic', 'Kitchen classic', 'Serif type and a plain line.', 'classic', 'serif', 'plain', 'none', 'medium'],
    ['rustic', 'Rustic', 'Warm brown, elegant type, double line.', 'sepia', 'elegant', 'double', 'none', 'medium'],
    ['modern', 'Modern', 'Clean sans with a green band on top.', 'forest', 'sans', 'plain', 'band', 'medium'],
    ['hand', 'Handwritten', 'Handwriting type with a line under it.', 'mustard', 'hand', 'dashed', 'rule', 'large'],
  ]),
  'storage-box-and-file-label-printable': looks([
    ['office', 'Office files', 'Big plain type with a dark band.', 'classic', 'sans', 'plain', 'band', 'large'],
    ['home', 'Home boxes', 'Rounded type, tinted label, side stripe.', 'teal', 'rounded', 'filled', 'stripe', 'large'],
    ['bold', 'Bold and clear', 'Typewriter type and a double line.', 'classic', 'mono', 'double', 'none', 'large'],
    ['neat', 'Neat', 'Serif type with a slate line under the heading.', 'slate', 'serif', 'plain', 'rule', 'large'],
  ]),
  'table-place-card-printable': looks([
    ['dinner', 'Elegant dinner', 'Elegant type in a double line. Black and white.', 'classic', 'elegant', 'double', 'none', 'large'],
    ['wedding', 'Wedding', 'Maroon stripe and elegant type.', 'maroon', 'elegant', 'double', 'stripe', 'large'],
    ['garden', 'Garden party', 'Handwriting type with a green line.', 'forest', 'hand', 'dashed', 'rule', 'large'],
    ['birthday', 'Birthday', 'Rounded type under a bright band.', 'sunset', 'rounded', 'filled', 'band', 'large'],
  ]),
  'school-book-label-printable': looks([
    ['school', 'Neat school', 'Blue band, clear sans type.', 'ocean', 'sans', 'plain', 'band', 'medium'],
    ['plain', 'Plain', 'Black lines only. Cheapest to print.', 'classic', 'sans', 'plain', 'none', 'medium'],
    ['cheerful', 'Cheerful', 'Rounded type, tinted, with a side stripe.', 'sunset', 'rounded', 'filled', 'stripe', 'medium'],
    ['classic', 'Classic serif', 'Serif type, double line and a rule.', 'classic', 'serif', 'double', 'rule', 'medium'],
  ]),
  'freezer-food-date-label-printable': looks([
    ['plain', 'Plain', 'Black text, dashed cut line.', 'classic', 'sans', 'dashed', 'none', 'small'],
    ['fresh', 'Fresh', 'Rounded type with a teal band.', 'teal', 'rounded', 'plain', 'band', 'small'],
    ['kitchen', 'Kitchen', 'Typewriter type, tinted with a line.', 'mustard', 'mono', 'filled', 'rule', 'small'],
  ]),
  'gift-tag-printable': looks([
    ['classic', 'Classic gift', 'Elegant type in a double line. Black and white.', 'classic', 'elegant', 'double', 'none', 'medium'],
    ['festive', 'Festive', 'Maroon stripe with elegant type.', 'maroon', 'elegant', 'double', 'stripe', 'medium'],
    ['birthday', 'Birthday', 'Rounded type under a bright band.', 'sunset', 'rounded', 'filled', 'band', 'medium'],
    ['natural', 'Natural', 'Handwriting type with a green line.', 'forest', 'hand', 'dashed', 'rule', 'medium'],
  ]),
};

const ADDRESS_LAYOUTS = [
  { value: '1', label: '1 per page (full page or envelope)', cols: 1, rows: 1 },
  { value: '2', label: '2 per page', cols: 1, rows: 2 },
  { value: '4', label: '4 per page (courier slips)', cols: 2, rows: 2 },
  { value: '8', label: '8 per page', cols: 2, rows: 4 },
  { value: '14', label: '14 per page (2 by 7)', cols: 2, rows: 7 },
  { value: '21', label: '21 per page (3 by 7, small)', cols: 3, rows: 7 },
];

const SPECS: LabelSpec[] = [
  { id: 'name-tag-sticker-sheet-printable', label: 'Name tags', hint: 'Hello my name is', cols: 2, rows: 5, kind: 'text', header: 'HELLO, my name is', items: { label: 'Names', hint: 'One name per line. Each is one tag.', defaults: 'Aarav Sharma\nPriya Nair\nRahul Verma\nMeera Iyer' }, size: 'large', border: 'double' },
  { id: 'school-book-label-printable', label: 'School book labels', hint: 'Name, class, subject, school', cols: 2, rows: 5, kind: 'form', formLines: ['Name', 'Class', 'Subject', 'School'], size: 'medium', border: 'plain' },
  { id: 'kids-name-labels-printable', label: 'Kids name labels', hint: 'Small labels for bottles and things', cols: 4, rows: 12, kind: 'text', items: { label: 'Names', hint: 'One name per line, or tick repeat to fill the sheet with one name.', defaults: 'Aarav\nDiya\nKabir\nMira' }, size: 'small', border: 'dashed' },
  { id: 'spice-jar-label-printable', label: 'Spice jar labels', hint: 'Kitchen and pantry', cols: 3, rows: 8, kind: 'text', items: { label: 'Names of the jars', hint: 'One per line, such as Jeera, Haldi, Rice.', defaults: 'Jeera\nHaldi\nDhania powder\nRed chilli\nGaram masala\nMustard seeds\nSalt\nSugar\nTea\nRice\nAtta\nToor dal' }, subLabel: 'Small line', size: 'medium', border: 'plain' },
  { id: 'address-label-printable', label: 'Address labels', hint: 'Parcels and envelopes', cols: 2, rows: 7, kind: 'text', header: 'To:', sender: true, note: true, layouts: ADDRESS_LAYOUTS, templates: ADDRESS_TEMPLATES, items: { label: 'To: name and address (one label per line)', hint: 'Start each label with the name, then the address. Separate the lines of one address with a slash, for example Mr Sharma / 12 Park Road / Pune 411001.', defaults: 'Mr Rakesh Verma / 14 Gandhi Nagar / Jaipur 302021\nMrs Anita Kapoor / Flat 302, Sunrise Heights / Noida 201301\nDr S. Ramachandran / 22 Lake View Road / Chennai 600020' }, size: 'medium', border: 'plain' },
  { id: 'storage-box-and-file-label-printable', label: 'Storage and file labels', hint: 'Boxes, folders and shelves', cols: 2, rows: 8, kind: 'text', items: { label: 'Labels', hint: 'One per line, such as Tax papers, Winter clothes, Toys.', defaults: 'Bills\nWarranty cards\nWinter clothes\nToys\nBooks\nTools\nPhotos\nDocuments' }, size: 'large', border: 'double' },
  { id: 'freezer-food-date-label-printable', label: 'Food date labels', hint: 'Item, made on, use by', cols: 3, rows: 8, kind: 'form', formLines: ['Item', 'Made on', 'Use by'], size: 'small', border: 'dashed' },
  { id: 'gift-tag-printable', label: 'Gift tags', hint: 'To, from and a message', cols: 2, rows: 4, kind: 'form', formLines: ['To', 'From', 'Message'], size: 'medium', border: 'double' },
  { id: 'table-place-card-printable', label: 'Place cards', hint: 'Names for a party table', cols: 2, rows: 4, kind: 'text', items: { label: 'Guest names', hint: 'One per line. Each is one card. Fold or cut as you like.', defaults: 'Mr and Mrs Sharma\nAnita Kapoor\nDr Ramachandran\nMeera Iyer' }, subLabel: 'Table', size: 'large', border: 'dashed' },
];

/* ---------- Door signs ---------- */

const MESSAGES = ['OPEN', 'CLOSED', 'WELCOME', 'BACK IN 10 MINUTES', 'PLEASE KNOCK', 'RESERVED', 'SILENCE PLEASE', 'STAFF ONLY', 'PUSH', 'PULL', 'PLEASE WAIT HERE', 'THANK YOU, VISIT AGAIN', 'MEETING IN PROGRESS', 'PLEASE TAKE OFF YOUR SHOES'];

const doorSign: SheetDef = {
  id: 'door-sign-printable', label: 'Door signs', hint: 'Open, closed, welcome and more', path: '/door-sign-printable', landscape: true,
  fields: [
    { type: 'select', key: 'message', label: 'Message', options: [...MESSAGES.map((m) => ({ value: m, label: m })), { value: 'custom', label: 'My own words' }] },
    { type: 'text', key: 'custom', label: 'Your own words', placeholder: 'Closed for Diwali', max: 40 },
    { type: 'text', key: 'small', label: 'Small line below (optional)', placeholder: 'Please call 98xxxxxx for help', max: 60 },
    { type: 'select', key: 'border', label: 'Border', options: [{ value: 'double', label: 'Double line' }, { value: 'plain', label: 'Bold line' }, { value: 'dashed', label: 'Dashed' }, { value: 'filled', label: 'Tinted with a line' }, { value: 'none', label: 'None' }] },
    { type: 'number', key: 'pages', label: 'Copies', min: 1, max: 6, step: 1, unit: 'copies' },
  ],
  defaults: { message: 'OPEN', custom: '', small: '', border: 'double', pages: 1 },
  build: (v, common) => makePages(common, clamp(num(v, 'pages', 1), 1, 6), (c) => {
    frameLabel(c, c.x + 2, c.y + 2, c.w - 4, c.h - 4, str(v, 'border') || 'double');
    const msg = str(v, 'message') === 'custom' ? str(v, 'custom') || ' ' : str(v, 'message') || 'OPEN';
    const lines2 = wrap(msg, 16);
    const size = lines2.length > 1 ? 70 : 110;
    lines2.slice(0, 3).forEach((part, i) => fitText(c, c.x + 10, c.y + c.h / 2 - (lines2.length - 1) * 18 + i * 36 + (lines2.length === 1 ? 14 : 4), c.w - 20, 40, part, size, true, 'middle'));
    if (str(v, 'small')) fitText(c, c.x + 10, c.y + c.h - 24, c.w - 20, 12, str(v, 'small'), 20, false, 'middle');
    if (c.heading.trim()) fitText(c, c.x + 10, c.y + 18, c.w - 20, 10, c.heading.trim(), 18, true, 'middle');
  }),
};

/* ---------- Seating chart ---------- */

const seatingChart: SheetDef = {
  id: 'wedding-seating-chart-printable', label: 'Seating chart', hint: 'Tables with a line for each guest', path: '/wedding-seating-chart-printable', landscape: false,
  fields: [
    { type: 'list', key: 'tables', label: 'Table names (optional)', hint: 'One per line, up to 24, such as Family, Friends, Table 1. Empty gives numbered tables.', max: 24 },
    { type: 'number', key: 'count', label: 'Tables', min: 2, max: 24, step: 1, unit: 'tables' },
    { type: 'number', key: 'seats', label: 'Seats at each table', min: 2, max: 12, step: 1, unit: 'seats' },
  ],
  defaults: { tables: '', count: 8, seats: 8 },
  build: (v, common) => {
    const names = lines(v, 'tables', 24);
    const count = names.length > 0 ? names.length : clamp(num(v, 'count', 8), 2, 24);
    const seats = clamp(num(v, 'seats', 8), 2, 12);
    const perPage = 6;
    return makePages(common, Math.ceil(count / perPage), (c, pi) => {
      const top = c.y + titleBar(c, 'Seating chart');
      const cw = c.w / 2; const ch = (c.y + c.h - top) / 3;
      for (let k = 0; k < perPage; k += 1) {
        const idx = pi * perPage + k;
        if (idx >= count) break;
        const x = c.x + (k % 2) * cw + 2; const y = top + Math.floor(k / 2) * ch + 2; const w = cw - 4; const h = ch - 4;
        line(c, x, y, x + w, y, c.weight * 1.6); line(c, x, y + h, x + w, y + h, c.weight * 1.6); line(c, x, y, x, y + h, c.weight * 1.6); line(c, x + w, y, x + w, y + h, c.weight * 1.6);
        fitText(c, x + 3, y + 7, w - 6, 9, names[idx] ?? `Table ${idx + 1}`, 12, true);
        const step = Math.min(8, (h - 12) / seats);
        for (let s2 = 0; s2 < seats; s2 += 1) { const ly = y + 12 + (s2 + 1) * step - 1; text(c, x + 3, ly - 0.8, 6.5, `${s2 + 1}.`, false, 'start', '#777777'); line(c, x + 9, ly, x + w - 3, ly, c.weight * 0.7, '#999999'); }
      }
    });
  },
};

export const LABEL_FAMILY: Family = {
  key: 'label',
  headingLabel: 'Business or home name (printed on door signs)',
  headingPlaceholder: 'Sharma Stores',
  note: 'Print on plain paper and cut, or on sticker sheets. Check one sheet before printing many, since printers differ.',
  sheets: [...SPECS.map(labelSheet), doorSign, seatingChart],
};
