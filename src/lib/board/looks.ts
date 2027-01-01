import { inkOn, mix } from './colour';
import type { Face } from './text';

/** The designs of the TV boards: a drawn background, colours, lettering and how titles and rows look. No picture files, so nothing is downloaded. */
export type LookGroup = 'Food and shops' | 'Clean and modern' | 'Festivals and parties' | 'School and office' | 'Colour blocks' | 'Bold colours';
export type TitleStyle = 'plain' | 'line' | 'flourish' | 'band' | 'neon' | 'chalk';
export type RowStyle = 'dots' | 'line' | 'card' | 'plain';
export interface Look {
  id: string; label: string; group: LookGroup;
  /** The painter in backdrops.ts. */
  back: string;
  bg: string; bg2: string;
  /** Words, quieter words, headings and prices, thin lines. */
  ink: string; soft: string; accent: string; line: string;
  /** The box behind a row, a counter or a call, and the words on it. */
  box: string; boxInk: string;
  title: Face; body: Face; titleStyle: TitleStyle; rows: RowStyle;
  /** Free edge kept for the frame or drawings, as a share of the short side: top, sides, bottom. */
  edge: [number, number, number];
  /** Titles stand in a coloured panel at the side (wide) or on top (upright). */
  split?: boolean;
  /** The colour of banners, ribbons and labels; the headings' colour when left out. */
  tag?: string;
  /** Colours of the blocks when all sections stand on one screen. Without them a block is a card with a coloured heading. */
  blocks?: string[];
}

const L = (id: string, label: string, group: LookGroup, back: string, colours: [string, string, string, string, string, string, string, string], title: Face, body: Face, titleStyle: TitleStyle, rows: RowStyle, edge: [number, number, number] = [0.06, 0.07, 0.06], split = false): Look => {
  const [bg, bg2, ink, soft, accent, line, box, boxInk] = colours;
  return { id, label, group, back, bg, bg2, ink, soft, accent, line, box, boxInk, title, body, titleStyle, rows, edge, split };
};
const F: LookGroup = 'Food and shops', M: LookGroup = 'Clean and modern', P: LookGroup = 'Festivals and parties', S: LookGroup = 'School and office', B: LookGroup = 'Colour blocks', N: LookGroup = 'Bold colours';

export const LOOKS: Look[] = [
  L('chalk', 'Chalkboard', F, 'chalk', ['#232b27', '#17201b', '#f5f2e8', '#c9cdc4', '#ffe08a', '#8f9a92', 'rgba(255,255,255,.07)', '#f5f2e8'], 'hand', 'marker', 'chalk', 'dots', [0.075, 0.09, 0.075]),
  L('kraft', 'Kraft paper', F, 'kraft', ['#e6d0a8', '#d5b987', '#3b2412', '#73502f', '#9a3412', '#9c7a4d', 'rgba(255,250,240,.55)', '#3b2412'], 'elegant', 'elegant', 'flourish', 'dots', [0.085, 0.095, 0.085]),
  L('wood', 'Wooden table', F, 'wood', ['#5b3a22', '#3f2614', '#3b2412', '#7a5a3b', '#a3320b', '#c9ab7d', 'rgba(120,70,30,.10)', '#3b2412'], 'elegant', 'elegant', 'flourish', 'dots', [0.13, 0.16, 0.13]),
  L('goldnight', 'Black and gold', F, 'deco', ['#0d0d0f', '#1c1a17', '#fff7e6', '#cdbf9f', '#e9b949', '#7a6331', 'rgba(233,185,73,.10)', '#fff7e6'], 'elegant', 'elegant', 'flourish', 'dots', [0.095, 0.11, 0.095]),
  L('marble', 'White marble', F, 'marble', ['#fbfaf8', '#e7e4df', '#292524', '#78716c', '#a07424', '#d6c089', 'rgba(255,255,255,.75)', '#292524'], 'elegant', 'elegant', 'flourish', 'dots', [0.095, 0.11, 0.095]),
  L('garden', 'Garden leaves', F, 'garden', ['#fbf8ee', '#e5eedb', '#1f3524', '#5b7059', '#2f7d3b', '#a9c4a0', 'rgba(255,255,255,.8)', '#1f3524'], 'elegant', 'rounded', 'flourish', 'dots', [0.09, 0.13, 0.09]),
  L('diner', 'Red diner', F, 'diner', ['#fff6e4', '#dc2626', '#3a1410', '#8a5a4a', '#d11f1f', '#f0c9ae', '#ffffff', '#3a1410'], 'rounded', 'rounded', 'band', 'line', [0.13, 0.08, 0.13]),
  L('awning', 'Shop awning', F, 'awning', ['#fff5f7', '#f472b6', '#4a1d34', '#97607a', '#db2777', '#f6bfd6', '#ffffff', '#4a1d34'], 'rounded', 'rounded', 'plain', 'card', [0.22, 0.07, 0.06]),
  L('mintawning', 'Mint awning', F, 'awning', ['#f1fbf6', '#14b8a6', '#12403a', '#4f7f77', '#0f766e', '#b2e3d6', '#ffffff', '#12403a'], 'rounded', 'rounded', 'plain', 'card', [0.22, 0.07, 0.06]),
  L('neon', 'Neon sign', F, 'neon', ['#17141f', '#0c0a12', '#ffffff', '#c4bdd6', '#ff5ca8', '#5b4a78', 'rgba(255,255,255,.06)', '#ffffff'], 'hand', 'rounded', 'neon', 'line', [0.085, 0.09, 0.085]),
  L('juice', 'Fresh juice', F, 'juice', ['#fff8e8', '#fb923c', '#3f2a10', '#8b6d43', '#e2570b', '#f7d9a8', '#ffffff', '#3f2a10'], 'rounded', 'rounded', 'plain', 'card', [0.08, 0.08, 0.07]),
  L('sunburst', 'Retro sunburst', F, 'rays', ['#f59e0b', '#fbbf24', '#3b1c05', '#7a4a12', '#b91c1c', '#d48806', 'rgba(255,251,235,.92)', '#3b1c05'], 'rounded', 'rounded', 'band', 'card', [0.075, 0.08, 0.075]),
  L('fresh', 'Fresh market', F, 'market', ['#f6fbf2', '#16a34a', '#14321d', '#567060', '#15803d', '#bfe0c5', '#ffffff', '#14321d'], 'rounded', 'rounded', 'plain', 'line', [0.17, 0.07, 0.07]),
  L('boldprice', 'Black and yellow', F, 'plain', ['#111111', '#facc15', '#ffffff', '#d4d4d4', '#facc15', '#444444', 'rgba(250,204,21,.12)', '#ffffff'], 'rounded', 'rounded', 'band', 'line'),

  L('splitorange', 'Side panel, orange', M, 'split', ['#ffffff', '#c2410c', '#1c1917', '#78716c', '#c2410c', '#e7e5e4', '#fafaf9', '#1c1917'], 'rounded', 'rounded', 'plain', 'line', [0.08, 0.07, 0.08], true),
  L('splitblue', 'Side panel, blue', M, 'split', ['#ffffff', '#1d4ed8', '#0f172a', '#64748b', '#1d4ed8', '#e2e8f0', '#f8fafc', '#0f172a'], 'rounded', 'rounded', 'plain', 'line', [0.08, 0.07, 0.08], true),
  L('clean', 'Clean white', M, 'clean', ['#ffffff', '#ea580c', '#1c1917', '#6b645e', '#c2410c', '#e7e5e4', '#f7f6f4', '#1c1917'], 'rounded', 'rounded', 'line', 'line'),
  L('clinic', 'Clinic blue', M, 'clinic', ['#eff8ff', '#0284c7', '#0c3350', '#4c7390', '#0369a1', '#bfe0f3', '#ffffff', '#0c3350'], 'rounded', 'rounded', 'line', 'card', [0.075, 0.08, 0.12]),
  L('ocean', 'Ocean waves', M, 'waves', ['#0b3a63', '#0ea5e9', '#ffffff', '#c3dff2', '#7dd3fc', '#2c6a97', 'rgba(255,255,255,.10)', '#ffffff'], 'rounded', 'rounded', 'plain', 'line', [0.075, 0.08, 0.14]),
  L('midnight', 'Midnight glow', M, 'glow', ['#0b1023', '#6d28d9', '#ffffff', '#c1c5dd', '#a5b4fc', '#343b63', 'rgba(255,255,255,.08)', '#ffffff'], 'rounded', 'rounded', 'plain', 'card'),
  L('blushgold', 'Blush and gold', M, 'blush', ['#fdf1ee', '#f3c6bd', '#4a2b2a', '#93706b', '#a8642f', '#e6c3b4', 'rgba(255,255,255,.75)', '#4a2b2a'], 'elegant', 'elegant', 'flourish', 'dots', [0.09, 0.1, 0.09]),

  L('toran', 'Marigold garland', P, 'toran', ['#6b1220', '#4a0a15', '#fff4dc', '#f0cfa0', '#ffc94d', '#a1483b', 'rgba(255,201,77,.12)', '#fff4dc'], 'elegant', 'elegant', 'flourish', 'dots', [0.23, 0.09, 0.08]),
  L('jali', 'Royal pattern', P, 'jali', ['#0f4c4a', '#0a3533', '#fdf6e3', '#bcd9d2', '#f4c55c', '#3c7d78', 'rgba(244,197,92,.12)', '#fdf6e3'], 'elegant', 'elegant', 'flourish', 'dots', [0.12, 0.13, 0.12]),
  L('diwali', 'Diwali lights', P, 'diwali', ['#2a0f45', '#12061f', '#fff7e0', '#dcc6ee', '#ffc648', '#6a3d92', 'rgba(255,198,72,.12)', '#fff7e0'], 'elegant', 'rounded', 'flourish', 'dots', [0.1, 0.09, 0.2]),
  L('holi', 'Holi colours', P, 'holi', ['#ffffff', '#ec4899', '#312e4a', '#6d6a86', '#c026d3', '#e9d5f5', 'rgba(255,255,255,.88)', '#312e4a'], 'hand', 'rounded', 'plain', 'card', [0.1, 0.12, 0.1]),
  L('eid', 'Crescent night', P, 'eid', ['#06382e', '#032019', '#fdf8e4', '#b9d8cb', '#f3cd6b', '#2a6d5c', 'rgba(243,205,107,.12)', '#fdf8e4'], 'elegant', 'elegant', 'flourish', 'dots', [0.1, 0.12, 0.2]),
  L('christmas', 'Christmas snow', P, 'snow', ['#8f1420', '#5c0a13', '#ffffff', '#f7cfcf', '#ffd98a', '#b8434d', 'rgba(255,255,255,.12)', '#ffffff'], 'hand', 'rounded', 'plain', 'card', [0.09, 0.09, 0.17]),
  L('tricolour', 'Tricolour', P, 'tricolour', ['#ffffff', '#f97316', '#1e2a4a', '#5d6785', '#1d4ed8', '#dbe2f0', 'rgba(255,255,255,.9)', '#1e2a4a'], 'elegant', 'rounded', 'line', 'line', [0.2, 0.09, 0.2]),
  L('confetti', 'Party confetti', P, 'confetti', ['#fff7fb', '#ec4899', '#3b1d4a', '#7d6289', '#be185d', '#f3d3e6', 'rgba(255,255,255,.88)', '#3b1d4a'], 'hand', 'rounded', 'plain', 'card', [0.11, 0.11, 0.09]),
  L('balloonsky', 'Balloons', P, 'balloons', ['#cdeafe', '#7cc4f8', '#17304f', '#4b6a8c', '#be123c', '#a8d3f0', 'rgba(255,255,255,.85)', '#17304f'], 'rounded', 'rounded', 'plain', 'card', [0.08, 0.19, 0.08]),

  L('cork', 'Cork board', S, 'cork', ['#c79a63', '#a67a45', '#33241a', '#6e5a49', '#b91c1c', '#e3dac8', '#f6f1e4', '#33241a'], 'marker', 'marker', 'plain', 'line', [0.15, 0.17, 0.14]),
  L('notebook', 'Notebook page', S, 'notebook', ['#fdfdf8', '#bcd7f0', '#1e3a6e', '#5570a0', '#dc2626', '#b7cfe8', 'rgba(255,255,255,.8)', '#1e3a6e'], 'marker', 'marker', 'chalk', 'plain', [0.09, 0.13, 0.07]),
  L('office', 'Office navy', S, 'office', ['#ffffff', '#12305c', '#12233f', '#5b6b85', '#1d5fb8', '#dbe4f0', '#f3f6fb', '#12233f'], 'rounded', 'rounded', 'line', 'line', [0.09, 0.09, 0.13]),
  L('alert', 'Safety stripes', S, 'hazard', ['#ffd60a', '#1c1917', '#1c1917', '#4a4238', '#1c1917', '#c9a400', 'rgba(255,255,255,.55)', '#1c1917'], 'rounded', 'rounded', 'plain', 'card', [0.17, 0.09, 0.17]),
  L('red', 'Important red', S, 'glow', ['#8b0f1a', '#dc2626', '#ffffff', '#fbd0d0', '#ffe08a', '#b83a43', 'rgba(255,255,255,.12)', '#ffffff'], 'rounded', 'rounded', 'plain', 'card'),

  { ...L('bright', 'Bright blocks', B, 'frame', ['#ffffff', '#c81e1e', '#1c1917', '#57534e', '#c81e1e', '#e7e5e4', '#fff7d6', '#1c1917'], 'rounded', 'rounded', 'plain', 'card', [0.045, 0.045, 0.045]), blocks: ['#facc15', '#15803d', '#c81e1e', '#7dd3fc'] },
  { ...L('fruity', 'Fruit colours', B, 'frame', ['#fff7ed', '#ea580c', '#431407', '#9a5b34', '#c2410c', '#fed7aa', '#ffffff', '#431407'], 'rounded', 'rounded', 'plain', 'card', [0.045, 0.045, 0.045]), blocks: ['#c2410c', '#15803d', '#be185d', '#fbbf24'] },
  { ...L('nightblocks', 'Night blocks', B, 'frame', ['#131316', '#facc15', '#ffffff', '#d4d4d4', '#facc15', '#3f3f46', 'rgba(255,255,255,.09)', '#ffffff'], 'rounded', 'rounded', 'plain', 'card', [0.045, 0.045, 0.045]), blocks: ['#b91c1c', '#0f766e', '#facc15', '#6d28d9'] },
  { ...L('blueblocks', 'Blue and teal', B, 'frame', ['#f0f7ff', '#1d4ed8', '#0f2547', '#4c6690', '#1d4ed8', '#c7dbf5', '#ffffff', '#0f2547'], 'rounded', 'rounded', 'line', 'card', [0.05, 0.05, 0.045]), blocks: ['#1d4ed8', '#0f766e', '#0369a1', '#4338ca'] },
  { ...L('pastel', 'Soft pastel', B, 'frame', ['#fffdf9', '#f0abbd', '#3b2f3a', '#7b6b78', '#be185d', '#eadfe6', '#fbeff4', '#3b2f3a'], 'rounded', 'rounded', 'line', 'card', [0.05, 0.05, 0.045]), blocks: ['#ffd9df', '#d3f2dc', '#d9e9ff', '#fff0c2', '#e9e1ff'] },
  { ...L('royalblocks', 'Royal colours', B, 'frame', ['#fdf6e3', '#b0822b', '#3b1a12', '#85664a', '#8a2a14', '#e2cd9c', '#fffaf0', '#3b1a12'], 'elegant', 'elegant', 'flourish', 'card', [0.055, 0.055, 0.05]), blocks: ['#6b1220', '#0f4c4a', '#3d1d5c', '#7a430f'] },

  { ...L('leaf', 'Leaf green', N, 'paper', ['#f5f5f2', '#1f7a3d', '#1f2421', '#5d665f', '#15803d', '#b9d8c2', '#ffffff', '#1f2421'], 'rounded', 'rounded', 'line', 'dots'), tag: '#2f9a4f' },
  { ...L('ember', 'Black and orange', N, 'flat', ['#161616', '#2b2b2b', '#f7f4ee', '#c9c3b8', '#eda63a', '#6b5330', '#262626', '#f7f4ee'], 'rounded', 'rounded', 'line', 'dots'), tag: '#e39b2d' },
  { ...L('taco', 'Cream and yellow', N, 'paper', ['#fbf1d6', '#35251c', '#2a1d16', '#6d5a49', '#b3261a', '#e2cf9f', '#ffffff', '#2a1d16'], 'rounded', 'rounded', 'line', 'plain'), tag: '#fbd22d' },
  { ...L('ketchup', 'Red and yellow', N, 'flat', ['#b3282a', '#35251c', '#ffffff', '#fbdcd6', '#ffe27a', '#d97a72', '#ffffff', '#2a1d16'], 'rounded', 'rounded', 'line', 'dots'), tag: '#fbd22d' },
  { ...L('plum', 'Plum and pink', N, 'flat', ['#f2eff1', '#7d2153', '#3a2016', '#6d5560', '#7d2153', '#d6457f', '#ffffff', '#3a2016'], 'elegant', 'rounded', 'line', 'plain'), tag: '#7d2153' },
  { ...L('slate', 'Grey and copper', N, 'flat', ['#e3e2e0', '#3f4042', '#2f3032', '#66676a', '#b4531f', '#c9a58f', '#ffffff', '#2f3032'], 'rounded', 'rounded', 'line', 'plain'), tag: '#b4531f' },
  { ...L('lagoon', 'Teal and coral', N, 'paper', ['#eefaf8', '#0f5f63', '#12393b', '#4d7375', '#c8412b', '#a5d8d3', '#ffffff', '#12393b'], 'rounded', 'rounded', 'line', 'dots'), tag: '#ff8a6b' },
  { ...L('royalblue', 'Blue and gold', N, 'flat', ['#12275a', '#0b193d', '#ffffff', '#c6d2f2', '#ffd257', '#4761a8', '#1c3577', '#ffffff'], 'rounded', 'rounded', 'line', 'dots'), tag: '#ffc62e' },
  { ...L('flap', 'Station board', N, 'flat', ['#101113', '#1c1d20', '#f4f1e6', '#a9a69b', '#ffd23f', '#3a3b3f', '#26272b', '#f4f1e6'], 'rounded', 'rounded', 'line', 'plain'), tag: '#ffd23f' },
];
const BY_ID = new Map(LOOKS.map((look) => [look.id, look]));
export const lookById = (id: string): Look => BY_ID.get(id) ?? LOOKS[0]!;
export const LOOK_GROUPS: LookGroup[] = [N, F, P, M, B, S];

/** Colours and lettering of the person's own, put over a design. */
export interface Paint { bg?: string; bg2?: string; tag?: string; accent?: string; ink?: string; box?: string; title?: Face; body?: Face }
const mixed = new Map<string, Look>();
/** The design of a screen with the person's own colours in it. */
export function lookOf(scene: { look: string; paint?: Paint }): Look {
  const base = lookById(scene.look), p = scene.paint; if (!p || !Object.values(p).some(Boolean)) return base;
  const key = `${base.id}|${JSON.stringify(p)}`; let look = mixed.get(key);
  if (!look) {
    look = { ...base, ...Object.fromEntries(Object.entries(p).filter(([, value]) => value)), id: key };
    // A drawn background has its own fixed colours, so a background colour of your own takes its place.
    if (p.bg) { if (!look.split && look.back !== 'frame') { look.back = 'flat'; look.edge = [0.06, 0.07, 0.06]; } if (!p.ink) look.ink = inkOn(p.bg); if (!p.box) { look.box = mix(p.bg, inkOn(p.bg), 0.08); look.boxInk = inkOn(p.bg); } }
    if (p.ink || p.bg) { look.soft = mix(look.ink, look.bg, 0.3); look.line = mix(look.accent, look.bg, 0.6); }
    if (p.box) look.boxInk = inkOn(p.box); if (p.tag && look.blocks) look.blocks = [p.tag, mix(p.tag, '#000000', 0.28), look.accent];
    if (mixed.size > 120) mixed.clear(); mixed.set(key, look);
  }
  return look;
}

/** Boards saved before the designs existed only had a colour. */
export const lookForTheme = (theme: string): string => ({ light: 'clean', cream: 'garden', kraft: 'kraft', mint: 'mintawning', sky: 'clinic', blush: 'awning', lavender: 'confetti', lemon: 'juice', dark: 'boldprice', midnight: 'midnight', chalk: 'chalk', gold: 'goldnight', orange: 'splitorange', green: 'jali', blue: 'ocean', teal: 'jali', purple: 'diwali', rose: 'red', maroon: 'toran' } as Record<string, string>)[theme] ?? 'chalk';
