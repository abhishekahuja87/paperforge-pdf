import type { Sheet } from '../paper/geometry';
import type { FontId } from '../paper/geometry';
import type { PageSizeId, ToneId, Weight } from '../paper/types';
import type { Logo } from '../paper/image';
import type { ThemeId } from './theme';

/** Paper and ink settings shared by every record sheet, plus the name printed on each page (shop, household or pet). */
export interface Common {
  page: PageSizeId;
  landscape: boolean;
  margin: number;
  /** Extra room on the binding edge (12 mm on the left of a portrait page, on the top of a landscape one) for punching holes or spiral rings. */
  binding?: boolean;
  tone: ToneId;
  weight: Weight;
  heading: string;
  /** Colour theme and typeface. Older callers that leave them out get the ink tone and sans. */
  theme?: ThemeId;
  font?: FontId;
  /** A logo or picture printed on the sheet, when the person added one. */
  logo?: Logo | null;
}

export type Values = Record<string, string | number | boolean>;

export type Field =
  | { type: 'text'; key: string; label: string; placeholder?: string; max?: number }
  | { type: 'number'; key: string; label: string; min: number; max: number; step?: number; unit?: string }
  | { type: 'date'; key: string; label: string }
  | { type: 'toggle'; key: string; label: string; hint?: string }
  | { type: 'select'; key: string; label: string; options: { value: string; label: string }[] }
  /** Several short lines, one per line in a box. `max` is the number of lines kept. */
  | { type: 'list'; key: string; label: string; hint?: string; placeholder?: string; max: number; /** Names of people: never kept in the browser. */ noSave?: boolean };

/** A ready-made look for a sheet: colours, typeface, line weight and some of the sheet's own options. Picking one only sets these; the person can change each afterwards. */
export interface SheetTemplate {
  id: string;
  label: string;
  hint: string;
  /** True when it prints well in black and white. */
  grey?: boolean;
  look: { theme: ThemeId; font: FontId; weight: Weight };
  /** Values of the sheet's own fields (border, accent, size). Typed text is never part of a template. */
  values: Values;
}

/** One sheet of a family: its address, its form and the function that draws its pages. */
export interface SheetDef {
  id: string;
  label: string;
  hint: string;
  path: string;
  landscape: boolean;
  fields: Field[];
  defaults: Values;
  /** Optional ready-made looks, shown above the options. */
  templates?: SheetTemplate[];
  /** The sheet never prints the shared name, so "Name and logo" shows only the logo. */
  noHeading?: boolean;
  build: (values: Values, common: Common) => Sheet[];
}

export interface Family {
  key: 'home' | 'shop' | 'pet' | 'teach' | 'clean' | 'study' | 'event' | 'kin' | 'auto' | 'life' | 'play' | 'label' | 'notice' | 'ops' | 'shopdoc';
  /** Label and example for the name printed at the top of every page. */
  headingLabel: string;
  headingPlaceholder: string;
  /** Closing note under the maker. */
  note?: string;
  sheets: SheetDef[];
}

export const MAX_TEXT = 60;
/** Room for one typed line in a list box. The text box keeps exactly what is typed (cutting it while typing makes the cursor jump); a line longer than the sheet allows is shrunk or trimmed when the sheet is drawn. */
export const LIST_CHARS_PER_LINE = 120;
