import { bool, isRecord, num, oneOf, str } from '../screens/read';
import type { Face } from './text';
import { minutesOf } from '../screens/clock';
import { lookById, lookForTheme, type Paint } from './looks';
import { STARTERS, type Starter, type StarterSection } from './menuStarters';
import { DRESS } from './menuDress';
import type { Change, Mark, MenuBlock, MenuLayout, MenuScene, SizeStep } from './paint';
import { LIST_GROUPS, OFFICE_GROUPS, READY_LISTS, type ReadyList } from './menuTemplates';
import { guessArt } from './words';

export { LIST_GROUPS, OFFICE_GROUPS, READY_LISTS, STARTERS };

/** The menu board: sections with items, templates, and the reader for a pasted list. No screen code here. */
export interface MenuItem { id: string; name: string; price: string; was: string; note: string; picture: string; mark: Mark; sold: boolean; /** Starts a new screen, when the person chooses the breaks. */ fresh?: boolean }
/** The settings of one screen; what is left out follows the rest of the board. */
export interface ScreenChoice { seconds?: number; change?: Change; off?: boolean }
export type Flow = 'auto' | 'section' | 'fewest' | 'own';
export interface MenuSection { id: string; title: string; from: string; to: string; items: MenuItem[]; /** A picture beside the section, for the styles that have room for one. */ picture: string; /** Names of the sizes, with commas. Prices are then written as 99/149/199. */ sizes: string; boxed: boolean }
export interface MenuBoard { /** The ready board it came from, or empty. */ from: string; shop: string; currency: string; sections: MenuSection[]; hours: boolean; layout: MenuLayout; /** How a long list is shared out over screens. */ flow: Flow; /** Items on one screen; 0 lets the board decide. */ perPage: number; /** Every screen stays equally long, or longer with more items on it. */ pace: 'same' | 'items'; /** Seconds for each item, when more items get more time. */ perItem: number; change: Change; /** What the person set for single screens, in their order. */ screens: ScreenChoice[]; /** Shows 1 / 3 on the board. */ pages: boolean; seconds: number; look: string; text: SizeStep; ticker: string; clock: boolean; logo: string; backdrop: string; /** The word under the name. */ word: string; tagline: string; /** The large picture places: a picture, 'none', or empty for one of the items' pictures. */ photos: string[]; numbers: boolean; paint: Paint }
export const MARKS: Mark[] = ['', 'veg', 'nonveg', 'egg', 'new', 'best', 'spicy'];
export const MARK_LABEL: Record<Mark, string> = { '': 'No mark', veg: 'Veg', nonveg: 'Non-veg', egg: 'Egg', new: 'New', best: 'Bestseller', spicy: 'Spicy' };
const LAYOUT_IDS: MenuLayout[] = STARTERS.map((s) => s.id);
/** What a style has room for, beside the items. `photos` is the number of large picture places on a wide and on an upright screen. */
export const PLACES: Partial<Record<MenuLayout, { photos?: [number, number]; word?: boolean; tagline?: boolean; sectionPicture?: boolean; sizes?: boolean; box?: boolean }>> = { side: { photos: [3, 3], word: true, tagline: true, sectionPicture: true }, splash: { photos: [3, 3], word: true, tagline: true }, plates: { word: true }, counter: { photos: [5, 3], word: true, box: true }, frames: { photos: [1, 1], word: true, tagline: true }, halves: { photos: [1, 1], tagline: true, sectionPicture: true, sizes: true }, poster: { photos: [1, 1], tagline: true }, duo: { word: true }, sale: { word: true, tagline: true }, numbers: { tagline: true }, clients: { tagline: true }, quotes: { tagline: true }, dashboard: { word: true, tagline: true } };
/** Here the second field is a count, a year or stars, so no currency goes before it. */
export const COUNTS: MenuLayout[] = ['numbers', 'clients', 'quotes', 'dashboard'];
/** The styles of the office board, which has its own page. */
export const OFFICE_STYLES: MenuLayout[] = ['dashboard', 'numbers', 'clients', 'quotes'];
/** These show an ornament, not one of the items, until a picture is chosen. */
const OWN_ORNAMENT: MenuLayout[] = ['frames', 'halves'];

let last = 0; export const newId = (): string => `${Date.now().toString(36)}${(last += 1).toString(36)}`;
export const newItem = (more: Partial<MenuItem> = {}): MenuItem => ({ id: newId(), name: '', price: '', was: '', note: '', picture: '', mark: '', sold: false, ...more });

export const newSection = (more: Partial<MenuSection> = {}): MenuSection => ({ id: newId(), title: '', from: '', to: '', items: [], picture: '', sizes: '', boxed: false, ...more });
const readLine = (line: string, art: boolean): MenuItem => { const [name = '', price = '', note = '', mark = '', was = '', own = ''] = line.split('|'); return newItem({ name, price, note, was, mark: mark as Mark, picture: own ? `art:${own}` : art ? guessArt(name) : '' }); };
const HOURS: Record<string, [string, string]> = { Breakfast: ['07:00', '11:30'], Lunch: ['11:30', '16:00'], Evening: ['16:00', '23:00'] };
const COMPACT: StarterSection[] = READY_LISTS.find((list) => list.id === 'compact-fastfood')!.sections.map(([title, lines]) => ({ title, lines }));
const sectionsOf = (starter: Starter): StarterSection[] => (starter.sections.length ? starter.sections : COMPACT);
const wordsOf = (sections: Array<{ title: string; items: Array<{ name: string; price: string }> }>) => sections.map((s) => `${s.title}:${s.items.map((i) => `${i.name}=${i.price}`).join(',')}`).join(';');
const plain = (title: string, lines: string[]) => ({ title, items: lines.map((line) => { const [name = '', price = ''] = line.split('|'); return { name, price }; }) });
const EXAMPLES = new Set([...STARTERS.map((s) => wordsOf(sectionsOf(s).map((x) => plain(x.title, x.lines)))), ...READY_LISTS.map((l) => wordsOf(l.sections.map(([title, lines]) => plain(title, lines))))]), EXAMPLE_SHOPS = new Set([...STARTERS, ...READY_LISTS].map((x) => x.shop));
/** True when the items are still one of our examples, so nothing of the person's own is lost when another one takes their place. */
export const isExample = (board: MenuBoard): boolean => EXAMPLES.has(wordsOf(board.sections));
const EMPTY: Omit<MenuBoard, 'shop' | 'look' | 'layout' | 'sections'> = { from: '', currency: '₹', clock: false, logo: '', backdrop: '', text: 'm', perPage: 0, flow: 'auto', pace: 'same', perItem: 1, change: 'soft', screens: [], pages: true, seconds: 10, hours: false, ticker: '', word: '', tagline: '', photos: [], numbers: true, paint: {} };
/** Words of our examples give way to those of the next style; a word of the person's own stays. */
const OUR_WORDS = new Set(['', ...STARTERS.map((s) => s.word ?? ''), ...Object.values(DRESS).map((d) => d.word ?? '')]);
const nextWord = (now: string, next = ''): string => (OUR_WORDS.has(now) ? next : now);
/** Another style for a board. Our example goes with it; the person's own items, name, pictures and words stay. */
export function withStyle(starter: Starter, board?: MenuBoard): MenuBoard {
  const own = !!board && !isExample(board), look = { layout: starter.id, look: starter.look, paint: {}, perPage: 0, screens: [], from: '' };
  if (own) return { ...board, ...look, word: nextWord(board.word, starter.word) };
  const shop = board && board.shop.trim() && !EXAMPLE_SHOPS.has(board.shop) ? board.shop : starter.shop, tickers = new Set([...STARTERS, ...READY_LISTS].map((x) => x.ticker ?? ''));
  return { ...EMPTY, ...board, ...look, shop, word: starter.word ?? '', tagline: starter.tagline ?? '', ticker: board && !tickers.has(board.ticker) ? board.ticker : starter.ticker ?? '', hours: false, photos: board?.photos.some((photo) => photo && photo !== 'none' && !photo.startsWith('art:')) ? board.photos : starter.photos ?? [], sections: sectionsOf(starter).map((s) => newSection({ title: s.title, items: s.lines.map((line) => readLine(line, starter.id === 'highlight')), picture: s.picture ?? '', sizes: s.sizes ?? '', boxed: !!s.boxed })) };
}
/** Fills the board with a ready list of another trade. The style and its colours stay. */
export const withList = (list: ReadyList, board: MenuBoard): MenuBoard => ({ ...board, shop: board.shop.trim() && !EXAMPLE_SHOPS.has(board.shop) ? board.shop : list.shop, ticker: list.ticker ?? '', hours: list.id === 'breakfast', photos: board.photos.filter((photo) => !photo.startsWith('art:')), perPage: 0, screens: [], from: '', tagline: '',
  sections: list.sections.map(([title, lines, more]) => { const hours = list.id === 'breakfast' ? HOURS[title] : undefined, items = lines.map((line) => readLine(line, true)); return newSection({ title, from: hours?.[0] ?? '', to: hours?.[1] ?? '', items, picture: items.find((item) => item.picture)?.picture ?? '', sizes: more?.sizes ?? '', boxed: !!more?.boxed }); }) });
/** A ready board of the Quick start: a list in the style and design that suit it. The person's own items stay, unless `fill` says to take its items too. */
export function withReady(list: ReadyList, board?: MenuBoard, fill = false): MenuBoard {
  const dress = DRESS[list.id] ?? { style: 'columns' as const, look: 'kraft' }, starter = STARTERS.find((s) => s.id === dress.style)!, next = withStyle({ ...starter, look: dress.look }, board);
  if (board && !isExample(board) && !fill) return { ...next, word: nextWord(board.word, dress.word), from: list.id };
  return { ...withList(list, next), word: dress.word ?? '', tagline: dress.tagline ?? '', from: list.id };
}

// ---- The whole menu as a list to type or paste ----
const PRICE = /^(.*?)[\s\-–—:.…|]*?((?:(?:₹|rs\.?|inr|\$|€|£|aed|usd)\s*)?\d[\d,]*(?:\.\d{1,2})?(?:\s*\/\s*\d[\d,]*(?:\.\d{1,2})?)*)\s*(?:\/-)?\s*$/i;
export function splitLine(line: string): { name: string; price: string } {
  const cells = line.split('\t').map((cell) => cell.trim()).filter(Boolean);
  if (cells.length > 1) return { name: cells[0]!, price: cells[1]! };
  const match = PRICE.exec(line.trim()); if (!match || !match[1]!.trim()) return { name: line.trim(), price: '' };
  return { name: match[1]!.trim(), price: match[2]!.replace(/^(₹|rs\.?|inr)\s*/i, '').trim() };
}
/** A line of dashes starts a new screen. */
export const BREAK = /^\s*[-–—_=*]{3,}\s*$/;
const BREAK_LINE = '---';
/** "Tea 20" is an item; a line without a price, followed by lines with one, is a heading. Items that were there before keep their picture, note and mark. */
export function readList(text: string, before: MenuSection[]): MenuSection[] {
  const old = new Map(before.flatMap((s) => s.items).map((item) => [item.name.trim().toLowerCase(), item])), oldSections = new Map(before.map((s) => [s.title.trim().toLowerCase(), s])), lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 300);
  const parsed = lines.map((line) => (BREAK.test(line) ? { name: BREAK_LINE, price: '' } : splitLine(line))), prices = parsed.some((line) => line.price), sections: MenuSection[] = [], used = new Set<string>();
  const start = (title: string) => { const was = oldSections.get(title.toLowerCase()); sections.push(was && !used.has(was.id) ? { ...was, title, items: [] } : newSection({ title })); used.add(sections.at(-1)!.id); };
  let fresh = false;
  parsed.forEach((line, i) => {
    if (line.name === BREAK_LINE) { fresh = true; return; }
    if (!line.price && (/[:：]$/.test(line.name) || (prices && !!parsed[i + 1]?.price))) { start(line.name.replace(/[:：]$/, '').trim()); return; }
    if (!sections.length) start(before[0]?.title ?? 'Menu');
    const was = old.get(line.name.toLowerCase()); sections.at(-1)!.items.push(was && !used.has(was.id) ? { ...was, name: line.name, price: line.price, fresh } : newItem({ name: line.name, price: line.price, picture: guessArt(line.name), fresh })); fresh = false; used.add(sections.at(-1)!.items.at(-1)!.id);
  });
  return sections.filter((s) => s.items.length || s.title);
}
export const writeList = (sections: MenuSection[], breaks = false): string => sections.map((s) => [`${s.title}:`, ...s.items.filter((i) => i.name || i.price).map((i) => `${breaks && i.fresh ? `${BREAK_LINE}\n` : ''}${i.price ? `${i.name}  ${i.price}` : i.name}`)].join('\n')).join('\n\n');

// ---- From the menu to the screens ----
const money = (currency: string, price: string): string => { const text = price.trim(); return text && /^\d/.test(text) && !text.includes('%') && !/\d\s*(?:to|-|–|:)\s*\d|[ap]m\b/i.test(text) && currency.trim() ? `${currency.trim()}${currency.trim().length > 1 && /[a-z]$/i.test(currency.trim()) ? ' ' : ''}${text}` : text; };
const ROOM: Record<MenuLayout, [number, number]> = { list: [6, 9], columns: [10, 9], cards: [8, 8], blocks: [44, 48], compact: [90, 96], highlight: [3, 3], side: [34, 34], splash: [18, 20], plates: [6, 8], counter: [24, 24], frames: [14, 14], halves: [26, 28], poster: [7, 7], circles: [6, 6], tickets: [6, 6], flaps: [8, 11], duo: [2, 2], sale: [3, 3], numbers: [6, 6], clients: [12, 10], quotes: [2, 2], dashboard: [34, 30] };
/** Styles that show whole sections beside each other: the most sections on one screen, and the longest part of a section. */
const GROUPED: Partial<Record<MenuLayout, { most: [number, number]; long: [number, number] }>> = { blocks: { most: [99, 99], long: [18, 26] }, side: { most: [8, 8], long: [9, 9] }, splash: { most: [5, 4], long: [6, 6] }, counter: { most: [4, 3], long: [9, 12] }, frames: { most: [6, 4], long: [6, 6] }, halves: { most: [4, 4], long: [12, 12] }, dashboard: { most: [5, 5], long: [12, 12] } };
/** True for styles that put several sections on one screen. The others give every section a screen of its own. */
export const sharesScreen = (layout: MenuLayout): boolean => layout === 'compact' || !!GROUPED[layout];
/** The largest number of items people may choose for one screen. */
const MOST: Record<MenuLayout, number> = { compact: 140, blocks: 70, highlight: 4, side: 48, halves: 44, counter: 36, splash: 32, frames: 28, columns: 16, cards: 16, plates: 12, circles: 12, tickets: 12, flaps: 12, list: 10, poster: 10, duo: 2, sale: 3, numbers: 8, clients: 30, quotes: 4, dashboard: 48 };
export const mostOnPage = (layout: MenuLayout): number => MOST[layout];
export const autoPage = (layout: MenuLayout, tall: boolean): number => ROOM[layout][tall ? 1 : 0];
/** True when a section should be on the screen at this minute of the day. A time over midnight (22:00 to 02:00) works too. */
export function openAt(section: MenuSection, minutes: number): boolean { const from = minutesOf(section.from), to = minutesOf(section.to); if (from === null || to === null || from === to) return true; return from < to ? minutes >= from && minutes < to : minutes >= from || minutes < to; }

/** Seconds for a screen with so many items: a short start, then one for each item. */
export const paceSeconds = (items: number, perItem = 1): number => Math.min(300, Math.max(5, Math.round(items * perItem + 3)));
/** Shares a list out over screens: a new one where `cut` says so, and even parts when a part is longer than `size`. */
function share<T>(list: T[], size: number, cut: (item: T, at: number) => boolean): T[][] {
  const parts: T[][] = []; list.forEach((item, i) => { if (!i || cut(item, i)) parts.push([]); parts.at(-1)!.push(item); });
  return parts.flatMap((part) => { const pieces = Math.ceil(part.length / size), even = Math.ceil(part.length / pieces); return Array.from({ length: pieces }, (_, i) => part.slice(i * even, (i + 1) * even)).filter((piece) => piece.length); });
}
/** Marks the breaks as they are now, so a person who wants to choose them starts from a board that already works. */
export function markBreaks(board: MenuBoard, tall: boolean): MenuSection[] { const first = new Set(splitScenes(board, tall).slice(1).map((scene) => scene.items[0]?.id)); return board.sections.map((s) => ({ ...s, items: s.items.map((item) => ({ ...item, fresh: first.has(item.id) })) })); }

/** Every screen with the person's own settings for it, also the ones that are left out. */
export function everyScreen(board: MenuBoard, tall: boolean): Array<MenuScene & { off: boolean }> {
  return splitScenes(board, tall).map((scene, i) => { const own = board.screens[i]; return { ...scene, seconds: own?.seconds ?? scene.seconds, change: own?.change ?? scene.change, off: !!own?.off }; });
}
/** The screens as they are shown, one after the other. With `minutes` only the sections that are open at that time. */
export function menuScenes(board: MenuBoard, tall: boolean, minutes?: number): MenuScene[] {
  const all = everyScreen(board, tall), chosen = new Map(all.map((scene) => [scene.items[0]?.id, scene]));
  // At some hours the screens are others than in the full list: a screen is known again by its first item.
  const now = minutes === undefined || !board.hours ? all : splitScenes(board, tall, minutes).map((scene) => { const same = chosen.get(scene.items[0]?.id); return { ...scene, seconds: same?.seconds ?? scene.seconds, change: same?.change ?? scene.change, off: same?.off ?? false }; });
  if (!now.some((scene) => scene.off)) return now.map(({ off: _, ...scene }) => scene);
  // The page numbers are counted again without the screens that are left out.
  const runs: Array<typeof now> = []; for (const scene of now) { if (!runs.length || !scene.page || scene.page.startsWith('1 /')) runs.push([]); runs.at(-1)!.push(scene); }
  return runs.flatMap((run) => { const shown = run.filter((scene) => !scene.off); return shown.map(({ off: _, ...scene }, i) => ({ ...scene, page: scene.page && shown.length > 1 ? `${i + 1} / ${shown.length}` : '' })); });
}
function splitScenes(board: MenuBoard, tall: boolean, minutes?: number): MenuScene[] {
  const { flow } = board, most = mostOnPage(board.layout), dense = flow === 'fewest' || flow === 'own', size = dense ? most : Math.min(most, board.perPage || autoPage(board.layout, tall)), pageNo = (at: number, all: number) => (board.pages && all > 1 ? `${at + 1} / ${all}` : ''), secondsFor = (n: number) => (board.pace === 'items' ? paceSeconds(n, board.perItem) : board.seconds), scenes: MenuScene[] = [], filled = board.sections.filter((s) => s.items.some((item) => item.name.trim())), open = board.hours && minutes !== undefined ? filled.filter((s) => openAt(s, minutes)) : filled;
  const upright = tall ? 1 : 0, places = PLACES[board.layout], common = { kind: 'menu' as const, look: board.look, paint: board.paint, word: board.word.trim() || undefined, tagline: places?.tagline ? board.tagline.trim() || undefined : undefined, numbers: board.numbers, change: board.change, text: board.text, logo: board.logo || undefined, backdrop: board.backdrop || undefined, shop: board.shop.trim(), layout: board.layout };
  const count = places?.photos?.[upright] ?? 0, spread = (list: string[], n: number) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[Math.floor(i * list.length / Math.min(n, list.length))]!);
  /** The large pictures: the chosen ones, and pictures of the items on this screen for the places nobody has filled. */
  const photos = (items: Array<{ picture?: string }>, sections: Array<{ picture?: string }> = []): string[] | undefined => { if (!count) return undefined; const chosen = board.photos.slice(0, count), free = OWN_ORNAMENT.includes(board.layout) ? [] : [...new Set([...sections, ...items].map((x) => x.picture).filter((x): x is string => !!x && !chosen.includes(x)))], own = free.filter((x) => !x.startsWith('art:')), auto = spread(own.length ? [...own, ...free.filter((x) => x.startsWith('art:'))].slice(0, Math.max(count, own.length)) : free, count); let next = 0; return Array.from({ length: count }, (_, i) => (chosen[i] === 'none' ? '' : chosen[i] || auto[next++] || '')); };
  const each = (price: string): string[] | undefined => { const parts = price.split('/').map((part) => part.trim()); return parts.length > 1 && parts.every((part) => /\d/.test(part)) ? parts.map((part) => money(board.currency, part)) : undefined; };
  const sign = COUNTS.includes(board.layout) ? '' : board.currency;
  const drawn = (item: MenuItem) => ({ id: item.id, name: item.name.trim(), price: money(sign, item.price), prices: places?.sizes ? each(item.price) : undefined, was: money(sign, item.was) || undefined, note: item.note.trim() || undefined, picture: item.picture || undefined, mark: item.mark, sold: item.sold });
  const breaks = new Set(flow === 'own' ? open.flatMap((s) => s.items.filter((item) => item.fresh).map((item) => item.id)) : []);
  if (board.layout === 'compact') {
    // The list simply runs on: a section may go over to the next screen, where its heading stands again.
    const all = open.flatMap((section) => section.items.filter((item) => item.name.trim()).map((item) => ({ section, item: drawn(item) }))), pages = share(all, size, ({ section, item }, i) => (flow === 'own' ? breaks.has(item.id!) : flow === 'section' && section !== all[i - 1]?.section));
    return pages.map((part, i) => { const blocks: MenuBlock[] = []; let now: MenuSection | undefined; for (const { section, item } of part) { if (section !== now) { blocks.push({ title: section.title.trim(), items: [] }); now = section; } blocks.at(-1)!.items.push(item); } return { ...common, title: board.shop.trim(), page: pageNo(i, pages.length), seconds: secondsFor(part.length), blocks, items: part.map(({ item }) => item) }; });
  }
  const grouped = GROUPED[board.layout];
  if (grouped) {
    // Whole sections stay together; only a section longer than its place is cut, and a full screen goes on to the next one.
    const parts: Array<MenuBlock & { section: MenuSection }> = open.flatMap((section) => { const items = section.items.filter((item) => item.name.trim()).map(drawn), long = dense ? Math.max(grouped.long[upright], Math.ceil(items.length / (tall ? 2 : 4))) : grouped.long[upright], more = { section, picture: places?.sectionPicture ? section.picture || undefined : undefined, sizes: places?.sizes && section.sizes.trim() ? section.sizes.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 6) : undefined, boxed: !!places?.box && section.boxed }; return share(items, long, (item) => breaks.has(item.id!)).map((piece) => ({ title: section.title.trim(), ...more, items: piece })); });
    const pages: MenuBlock[][] = [], limit = dense ? 99 : grouped.most[upright]; let room = 0, last: MenuSection | undefined;
    for (const { section, ...part } of parts) { const cut = flow === 'own' ? breaks.has(part.items[0]!.id!) : flow === 'section' && section !== last; last = section; if (!pages.length || cut || part.items.length > room || pages.at(-1)!.length >= limit) { pages.push([]); room = size; } pages.at(-1)!.push(part); room -= part.items.length; }
    return pages.map((blocks, i) => { const items = blocks.flatMap((block) => block.items); return { ...common, title: board.shop.trim(), page: pageNo(i, pages.length), seconds: secondsFor(items.length), blocks, items, photos: photos(items, blocks) }; });
  }
  for (const section of open) {
    const items = section.items.filter((item) => item.name.trim()), pages = share(items, size, (item) => breaks.has(item.id));
    for (const [page, part] of pages.entries()) { const own = part.map(drawn); scenes.push({ ...common, title: section.title.trim() || board.shop.trim() || 'Menu', page: pageNo(page, pages.length), seconds: secondsFor(own.length), items: own, photos: photos(own) }); }
  }
  return scenes;
}

// ---- Reading saved menus, also those of the first version ----
const readItem = (value: Record<string, unknown>): MenuItem => ({ id: str(value.id) || newId(), name: str(value.name), price: str(value.price), was: str(value.was), note: str(value.note), picture: str(value.picture) || str(value.image) || str(value.icon), mark: oneOf(value.mark, MARKS, ''), sold: bool(value.sold, false), ...(value.fresh === true ? { fresh: true } : {}) });
const COLOURS = ['bg', 'bg2', 'tag', 'accent', 'ink', 'box'] as const, FACES: Face[] = ['sans', 'rounded', 'elegant', 'hand', 'marker'];
function readPaint(value: unknown): Paint { if (!isRecord(value)) return {}; const paint: Paint = {}; for (const key of COLOURS) { const colour = str(value[key]); if (/^#[0-9a-f]{6}$/i.test(colour)) paint[key] = colour; } for (const key of ['title', 'body'] as const) { const face = FACES.find((f) => f === value[key]); if (face) paint[key] = face; } return paint; }
const CHANGES: Change[] = ['soft', 'slide', 'cut'];
function readScreen(value: unknown): ScreenChoice { if (!isRecord(value)) return {}; const own: ScreenChoice = {}, seconds = num(value.seconds, 0), change = CHANGES.find((x) => x === value.change); if (seconds >= 3) own.seconds = Math.min(300, seconds); if (change) own.change = change; if (value.off === true) own.off = true; return own; }
export function readMenu(value: unknown): MenuBoard | null {
  if (!isRecord(value)) return null; let sections: MenuSection[] = [], look = str(value.look) ? lookById(str(value.look)).id : 'kraft', text: SizeStep = oneOf(value.text, ['s', 'm', 'l'], 'm');
  if (Array.isArray(value.sections)) sections = value.sections.filter(isRecord).map((s) => ({ id: str(s.id) || newId(), title: str(s.title), from: str(s.from), to: str(s.to), picture: str(s.picture), sizes: str(s.sizes), boxed: bool(s.boxed, false), items: Array.isArray(s.items) ? s.items.filter(isRecord).map(readItem) : [] }));
  else if (Array.isArray(value.rows)) {
    look = lookForTheme(str(value.theme)); if (isRecord(value.sizes)) text = value.sizes.text === 's' ? 's' : value.sizes.text === 'l' || value.sizes.text === 'xl' ? 'l' : 'm';
    for (const row of value.rows.filter(isRecord)) { const title = str(row.section).trim(); let section = sections.find((s) => s.title === title); if (!section) { section = newSection({ title }); sections.push(section); } section.items.push(readItem(row)); }
  } else return null;
  if (!sections.length) return null;
  return { from: str(value.from), shop: str(value.shop), currency: str(value.currency, '₹'), sections, hours: bool(value.hours, false), layout: value.layout === 'photo' ? 'poster' : oneOf(value.layout, LAYOUT_IDS, 'columns'), perPage: Math.min(140, Math.max(0, Math.round(num(value.perPage, 0)))), flow: oneOf(value.flow, ['auto', 'section', 'fewest', 'own'], 'auto'), pace: oneOf(value.pace, ['same', 'items'], 'same'), perItem: Math.min(10, Math.max(0.5, num(value.perItem, 1))), change: oneOf(value.change, CHANGES, 'soft'), screens: Array.isArray(value.screens) ? value.screens.slice(0, 200).map(readScreen) : [], pages: bool(value.pages, true), seconds: Math.min(300, Math.max(3, num(value.seconds, 10))), look, text, ticker: str(value.ticker), clock: bool(value.clock, false), logo: str(value.logo), backdrop: str(value.backdrop), word: str(value.word), tagline: str(value.tagline), photos: Array.isArray(value.photos) ? value.photos.slice(0, 5).map((photo) => str(photo)) : [], numbers: bool(value.numbers, true), paint: readPaint(value.paint) };
}
