/** The desk's data: notes today, and room for the other tabs later. Kept free of React so it can be tested alone. */

export type NoteKind = 'sticky' | 'todo' | 'list' | 'page' | 'sums' | 'reminder';
export const NOTE_KINDS: readonly NoteKind[] = ['sticky', 'todo', 'list', 'page', 'sums', 'reminder'];
export const NOTE_COLOURS = ['yellow', 'peach', 'pink', 'mint', 'sky', 'lilac', 'white'] as const;
export type NoteColour = (typeof NOTE_COLOURS)[number];

export interface NoteItem {
  id: string;
  text: string;
  done: boolean;
  /** Quantity text on a shopping or packing list, for example "2 kg". */
  qty: string;
  /** Amount on a numbers note. */
  amount: number | null;
}

export interface Note {
  id: string;
  kind: NoteKind;
  title: string;
  body: string;
  items: NoteItem[];
  colour: NoteColour;
  pinned: boolean;
  archived: boolean;
  /** Reminder date as YYYY-MM-DD, or ''. */
  due: string;
  created: number;
  updated: number;
}

export interface DeskData {
  version: 1;
  notes: Note[];
  /** Data of tabs this version does not know yet. It is kept and written back, so a newer backup is not damaged by an older page. */
  extra: Record<string, unknown>;
}

export const EMPTY_DESK: DeskData = { version: 1, notes: [], extra: {} };

let counter = 0;
export const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function newItem(text = ''): NoteItem {
  return { id: newId(), text, done: false, qty: '', amount: null };
}

export function newNote(kind: NoteKind, now = Date.now()): Note {
  const colour: NoteColour = ({ sticky: 'yellow', todo: 'mint', list: 'peach', page: 'white', sums: 'sky', reminder: 'pink' } as const)[kind];
  return { id: newId(), kind, title: '', body: '', items: kind === 'todo' || kind === 'list' || kind === 'sums' ? [newItem()] : [], colour, pinned: false, archived: false, due: '', created: now, updated: now };
}

const str = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function cleanItem(raw: unknown): NoteItem | null {
  if (!isObject(raw)) return null;
  const amount = typeof raw.amount === 'number' && Number.isFinite(raw.amount) ? raw.amount : null;
  return { id: str(raw.id, 40) || newId(), text: str(raw.text, 500), done: raw.done === true, qty: str(raw.qty, 30), amount };
}

function cleanNote(raw: unknown): Note | null {
  if (!isObject(raw)) return null;
  const kind = NOTE_KINDS.includes(raw.kind as NoteKind) ? (raw.kind as NoteKind) : null;
  if (!kind) return null;
  const colour = NOTE_COLOURS.includes(raw.colour as NoteColour) ? (raw.colour as NoteColour) : 'yellow';
  const items = Array.isArray(raw.items) ? raw.items.slice(0, 300).map(cleanItem).filter((item): item is NoteItem => item !== null) : [];
  const due = typeof raw.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.due) ? raw.due : '';
  const created = typeof raw.created === 'number' ? raw.created : Date.now();
  return { id: str(raw.id, 40) || newId(), kind, title: str(raw.title, 200), body: str(raw.body, 50000), items, colour, pinned: raw.pinned === true, archived: raw.archived === true, due, created, updated: typeof raw.updated === 'number' ? raw.updated : created };
}

/** Make anything read from storage or a backup file safe to use. Returns null when it is not desk data at all. */
export function cleanDesk(raw: unknown): DeskData | null {
  if (!isObject(raw) || !Array.isArray(raw.notes)) return null;
  const seen = new Set<string>();
  const notes: Note[] = [];
  for (const item of raw.notes.slice(0, 2000)) {
    const note = cleanNote(item);
    if (!note) continue;
    if (seen.has(note.id)) note.id = newId();
    seen.add(note.id);
    notes.push(note);
  }
  const extra = isObject(raw.extra) ? { ...raw.extra } : {};
  return { version: 1, notes, extra };
}

/** Add the notes of a backup to the desk. A note that is already there (same id) is replaced only when the backup copy is newer. */
export function mergeDesk(current: DeskData, incoming: DeskData): DeskData {
  const notes = [...current.notes];
  const index = new Map(notes.map((note, position) => [note.id, position]));
  for (const note of incoming.notes) {
    const at = index.get(note.id);
    if (at === undefined) { index.set(note.id, notes.length); notes.push(note); } else if (note.updated > notes[at]!.updated) notes[at] = note;
  }
  return { version: 1, notes, extra: { ...incoming.extra, ...current.extra } };
}

export const FILE_KIND = 'mydailyutils-desk';

export function exportJson(data: DeskData, now = new Date()): string {
  return JSON.stringify({ app: FILE_KIND, version: 1, exported: now.toISOString(), notes: data.notes, extra: data.extra }, null, 2);
}

export type ParseResult = { ok: true; data: DeskData } | { ok: false; reason: 'json' | 'other' | 'empty' };

export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, reason: 'json' }; }
  if (!isObject(raw) || raw.app !== FILE_KIND) return { ok: false, reason: 'other' };
  const data = cleanDesk(raw);
  return data ? { ok: true, data } : { ok: false, reason: 'empty' };
}

/** Pinned notes first, then the order the person arranged. Archived notes are separate. */
export function visibleNotes(notes: Note[], archived: boolean, query: string): Note[] {
  const needle = query.trim().toLowerCase();
  const matches = (note: Note) => !needle || [note.title, note.body, note.items.map((item) => `${item.text} ${item.qty}`).join(' ')].join(' ').toLowerCase().includes(needle);
  const list = notes.filter((note) => note.archived === archived && matches(note));
  return [...list.filter((note) => note.pinned), ...list.filter((note) => !note.pinned)];
}

/** Move a note one place up or down among the notes now shown, by swapping with its neighbour in the full list. */
export function moveNote(notes: Note[], shown: Note[], id: string, step: -1 | 1): Note[] {
  const at = shown.findIndex((note) => note.id === id);
  const neighbour = shown[at + step];
  if (at < 0 || !neighbour) return notes;
  const a = notes.findIndex((note) => note.id === id);
  const b = notes.findIndex((note) => note.id === neighbour.id);
  const next = [...notes];
  [next[a], next[b]] = [next[b]!, next[a]!];
  return next;
}

export const sumOf = (items: NoteItem[]) => items.reduce((total, item) => total + (item.amount ?? 0), 0);

/** Days from today to the due date: negative when it has passed. null when there is no date. */
export function daysUntil(due: string, today = new Date()): number | null {
  if (!due) return null;
  const [y, m, d] = due.split('-').map(Number) as [number, number, number];
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - start) / 86400000);
}
