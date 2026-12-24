/**
 * Working out new file names and folders for a batch of files, before anything is touched. Everything here is plain
 * calculation on names and dates, so the page can show the full before and after list and the person approves it first.
 */
export interface FileInfo { name: string; size: number; modified: number; /** When the photo was taken (from the picture itself), when known. */ taken?: number }

export type CaseMode = 'keep' | 'lower' | 'upper' | 'title' | 'sentence';
export type SpaceMode = 'keep' | 'dash' | 'underscore' | 'remove';
export type NumberMode = 'none' | 'prefix' | 'suffix' | 'replace';
export type DateMode = 'none' | 'prefix' | 'suffix';
export type OrderBy = 'name' | 'modified' | 'taken';

export interface RenameRules {
  find: string;
  replace: string;
  matchCase: boolean;
  prefix: string;
  suffix: string;
  date: DateMode;
  /** Use the date taken for photos that have one, and the date changed otherwise. */
  dateFormat: 'ymd' | 'ymd-hm' | 'dmy';
  number: NumberMode;
  start: number;
  digits: number;
  /** The new name when numbering replaces it, such as "Holiday" giving Holiday-001. */
  numberBase: string;
  order: OrderBy;
  caseMode: CaseMode;
  spaces: SpaceMode;
  /** Remove characters that file names cannot hold and tidy repeated spaces. */
  tidy: boolean;
  lowerExtension: boolean;
}

export const DEFAULT_RULES: RenameRules = {
  find: '', replace: '', matchCase: false, prefix: '', suffix: '', date: 'none', dateFormat: 'ymd', number: 'none', start: 1, digits: 3, numberBase: '', order: 'name',
  caseMode: 'keep', spaces: 'keep', tidy: true, lowerExtension: false,
};

export interface Planned {
  from: string;
  to: string;
  changed: boolean;
  /** Why this file cannot be renamed as planned. Clashes can be fixed by adding (2). */
  problem?: 'empty' | 'clash' | 'long';
}

const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f]/g;

/** Splits `holiday.final.JPG` into `holiday.final` and `.JPG`. A name that only starts with a dot (.gitignore) has no extension. */
export function splitName(name: string): { stem: string; ext: string } {
  const at = name.lastIndexOf('.');
  if (at <= 0 || at === name.length - 1) return { stem: name, ext: '' };
  return { stem: name.slice(0, at), ext: name.slice(at) };
}

const naturalCompare = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

export function sortFiles<T extends FileInfo>(files: T[], order: OrderBy): T[] {
  const dateOf = (file: FileInfo) => (order === 'taken' ? file.taken ?? file.modified : file.modified);
  return [...files].sort((a, b) => (order === 'name' ? naturalCompare(a.name, b.name) : dateOf(a) - dateOf(b) || naturalCompare(a.name, b.name)));
}

const two = (value: number) => String(value).padStart(2, '0');
/** A date in the person's own time zone. */
export function formatDate(time: number, format: RenameRules['dateFormat']): string {
  const d = new Date(time);
  const day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  if (format === 'dmy') return `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`;
  return format === 'ymd-hm' ? `${day}_${two(d.getHours())}${two(d.getMinutes())}` : day;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function applyCase(text: string, mode: CaseMode): string {
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'title') return text.toLowerCase().replace(/(^|[\s_\-.(])([a-z\u00c0-\u024f])/g, (_, lead: string, letter: string) => lead + letter.toUpperCase());
  if (mode === 'sentence') { const lower = text.toLowerCase(); return lower.charAt(0).toUpperCase() + lower.slice(1); }
  return text;
}

/** The new name of one file, before clashes are checked. `position` is its place (0 first) in the chosen order. */
export function newName(file: FileInfo, position: number, rules: RenameRules): string {
  const { stem, ext } = splitName(file.name);
  let body = stem;
  if (rules.find) body = body.replace(new RegExp(escapeRegExp(rules.find), rules.matchCase ? 'g' : 'gi'), () => rules.replace);
  body = applyCase(body, rules.caseMode);
  if (rules.spaces !== 'keep') body = body.replace(/\s+/g, rules.spaces === 'dash' ? '-' : rules.spaces === 'underscore' ? '_' : '');
  if (rules.number === 'replace') body = rules.numberBase;
  const joiner = rules.spaces === 'underscore' ? '_' : rules.spaces === 'dash' ? '-' : ' ';
  const parts: string[] = [];
  const count = String(Math.max(0, Math.round(rules.start) + position)).padStart(Math.max(1, Math.round(rules.digits)), '0');
  const dateText = rules.date === 'none' ? '' : formatDate(file.taken ?? file.modified, rules.dateFormat);
  if (rules.date === 'prefix') parts.push(dateText);
  if (rules.number === 'prefix') parts.push(count);
  if (rules.prefix) parts.push(rules.prefix.replace(/\s+/g, rules.spaces === 'keep' ? ' ' : joiner));
  const middle = rules.number === 'replace' ? [body, count].filter(Boolean).join(rules.spaces === 'keep' ? '-' : joiner) : body;
  parts.push(middle);
  if (rules.suffix) parts.push(rules.suffix.replace(/\s+/g, rules.spaces === 'keep' ? ' ' : joiner));
  if (rules.number === 'suffix') parts.push(count);
  if (rules.date === 'suffix') parts.push(dateText);
  let result = parts.filter((part) => part !== '').join(rules.spaces === 'keep' ? ' ' : joiner);
  if (rules.tidy) result = result.replace(FORBIDDEN, '').replace(/\s{2,}/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '');
  const extension = rules.lowerExtension ? ext.toLowerCase() : ext;
  return `${result}${extension}`;
}

/** The plan for all files: the new name of each, and which cannot be renamed as planned. `taken` is the names already in the folder that are not part of the batch. */
export function planRenames(files: FileInfo[], rules: RenameRules, others: Iterable<string> = []): Planned[] {
  const ordered = sortFiles(files, rules.order);
  const planned: Planned[] = ordered.map((file, position) => {
    const to = newName(file, position, rules);
    return { from: file.name, to, changed: to !== file.name, problem: !to || to === splitName(to).ext ? 'empty' : to.length > 200 ? 'long' : undefined };
  });
  const taken = new Set<string>(); for (const name of others) taken.add(name.toLowerCase());
  const counts = new Map<string, number>();
  planned.forEach((item) => counts.set(item.to.toLowerCase(), (counts.get(item.to.toLowerCase()) ?? 0) + 1));
  for (const item of planned) {
    if (item.problem) continue;
    if ((counts.get(item.to.toLowerCase()) ?? 0) > 1 || taken.has(item.to.toLowerCase())) item.problem = 'clash';
  }
  return planned;
}

/** Adds (2), (3) and so on to names that clash, so nothing is overwritten. */
export function fixClashes(planned: Planned[], others: Iterable<string> = []): Planned[] {
  const used = new Set<string>(); for (const name of others) used.add(name.toLowerCase());
  planned.forEach((item) => { if (item.problem !== 'clash') used.add(item.to.toLowerCase()); });
  return planned.map((item) => {
    if (item.problem !== 'clash') return item;
    const { stem, ext } = splitName(item.to);
    let n = 2; let to = `${stem} (${n})${ext}`;
    while (used.has(to.toLowerCase())) { n += 1; to = `${stem} (${n})${ext}`; }
    used.add(to.toLowerCase());
    return { ...item, to, changed: to !== item.from, problem: undefined };
  });
}

export type SortBy = 'month' | 'year' | 'type';
const TYPES: Record<string, string[]> = {
  Pictures: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'bmp', 'tif', 'tiff', 'svg', 'raw', 'cr2', 'nef', 'dng'],
  Videos: ['mp4', 'mov', 'mkv', 'avi', 'webm', 'm4v', '3gp', 'wmv', 'flv'],
  Music: ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'opus', 'wma', 'amr'],
  Documents: ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', 'ods', 'odp', 'md'],
  Archives: ['zip', 'rar', '7z', 'tar', 'gz'],
};
export const typeFolder = (name: string): string => {
  const ext = splitName(name).ext.slice(1).toLowerCase();
  return Object.entries(TYPES).find(([, list]) => list.includes(ext))?.[0] ?? 'Other';
};

/** The folder a file goes into when sorting, or `''` when it stays where it is. */
export function folderFor(file: FileInfo, by: SortBy): string {
  if (by === 'type') return typeFolder(file.name);
  const d = new Date(file.taken ?? file.modified);
  return by === 'year' ? String(d.getFullYear()) : `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
}

export interface Move { name: string; folder: string; to: string }
/** Where each file goes when sorting into folders. A name already used inside its folder gets (2) added, so nothing is overwritten. */
export function planSort(files: FileInfo[], by: SortBy, inFolders: Record<string, Set<string>> = {}): Move[] {
  const used: Record<string, Set<string>> = {};
  const has = (folder: string, name: string) => (used[folder] ??= new Set([...(inFolders[folder] ?? [])].map((n) => n.toLowerCase()))).has(name.toLowerCase());
  return sortFiles(files, 'name').map((file) => {
    const folder = folderFor(file, by);
    let to = file.name; const { stem, ext } = splitName(file.name); let n = 2;
    while (has(folder, to)) { to = `${stem} (${n})${ext}`; n += 1; }
    used[folder]!.add(to.toLowerCase());
    return { name: file.name, folder, to };
  });
}
