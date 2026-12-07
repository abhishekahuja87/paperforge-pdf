import React, { useMemo, useState } from 'react';
import { Archive, ArrowDown, ArrowLeft, ArrowUp, CalendarDays, Calculator, Check, FileText, ListPlus, Pencil, Pin, Plus, RotateCcw, Search, X } from 'lucide-react';
import { ConfirmButton } from '../shared/ConfirmButton';
import ui from '../../../locales/packs/desk.ui.en.json';
import { NOTE_COLOURS, daysUntil, moveNote, newItem, newNote, sumOf, visibleNotes, type DeskData, type Note, type NoteColour, type NoteKind } from '../../../lib/desk/notes';

const t = ui.notes;
const KIND_ICON: Record<NoteKind, React.ReactNode> = {
  sticky: <Pencil className="h-4 w-4" aria-hidden="true" />, todo: <Check className="h-4 w-4" aria-hidden="true" />, list: <ListPlus className="h-4 w-4" aria-hidden="true" />,
  page: <FileText className="h-4 w-4" aria-hidden="true" />, sums: <Calculator className="h-4 w-4" aria-hidden="true" />, reminder: <CalendarDays className="h-4 w-4" aria-hidden="true" />,
};
const PAPER: Record<NoteColour, string> = {
  yellow: 'bg-yellow-100 border-yellow-300', peach: 'bg-orange-100 border-orange-300', pink: 'bg-pink-100 border-pink-300', mint: 'bg-emerald-100 border-emerald-300',
  sky: 'bg-sky-100 border-sky-300', lilac: 'bg-violet-100 border-violet-300', white: 'bg-white border-slate-300',
};
const DOT: Record<NoteColour, string> = { yellow: '#fde047', peach: '#fdba74', pink: '#f9a8d4', mint: '#6ee7b7', sky: '#7dd3fc', lilac: '#c4b5fd', white: '#ffffff' };
const field = 'rounded-lg border border-black/10 bg-white/70 px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200';
const tiny = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-white/70 text-slate-700 hover:bg-white disabled:opacity-30';
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

const dueText = (due: string) => {
  const days = daysUntil(due);
  if (days === null) return null;
  if (days < 0) return { text: days === -1 ? t.overdue1 : fill(t.overdue, { n: -days }), late: true };
  return { text: days === 0 ? t.today : days === 1 ? t.tomorrow : fill(t.inDays, { n: days }), late: false };
};

const NoteCard: React.FC<{ note: Note; first: boolean; last: boolean; onChange: (next: Note) => void; onMove: (step: -1 | 1) => void; onDelete: () => void }> = ({ note, first, last, onChange, onMove, onDelete }) => {
  const [draft, setDraft] = useState('');
  const edit = (patch: Partial<Note>) => onChange({ ...note, ...patch, updated: Date.now() });
  const setItem = (id: string, patch: Partial<Note['items'][number]>) => edit({ items: note.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const addItem = () => { edit({ items: [...note.items, newItem(draft)] }); setDraft(''); };
  const ordered = note.kind === 'todo' || note.kind === 'list' ? [...note.items.filter((item) => !item.done), ...note.items.filter((item) => item.done)] : note.items;
  const done = note.items.filter((item) => item.done).length;
  const due = note.kind === 'reminder' ? dueText(note.due) : null;
  const words = note.body.trim() ? note.body.trim().split(/\s+/).length : 0;

  return (
    <article className={`flex flex-col gap-2 rounded-xl border p-3 shadow-sm ${PAPER[note.colour]}`} aria-label={note.title || t.kinds[note.kind]}>
      <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
        <span className="inline-flex items-center gap-1">{KIND_ICON[note.kind]}{t.kinds[note.kind]}</span>
        {note.pinned && <Pin className="h-3.5 w-3.5 text-orange-700" aria-label={t.pin} />}
        {due && <span className={`ml-auto rounded-full px-2 py-0.5 ${due.late ? 'bg-red-600 text-white' : 'bg-white/80 text-slate-800'}`}>{due.text}</span>}
        {(note.kind === 'todo' || note.kind === 'list') && note.items.length > 0 && <span className="ml-auto font-medium text-slate-600">{fill(t.progress, { done, all: note.items.length })}</span>}
        {note.kind === 'page' && <span className="ml-auto font-medium text-slate-600">{fill(t.words, { n: words })}</span>}
      </div>
      <input value={note.title} maxLength={200} onChange={(event) => edit({ title: event.target.value })} placeholder={t.titleHint} aria-label={t.title} className={`${field} w-full font-bold`} />

      {(note.kind === 'sticky' || note.kind === 'reminder' || note.kind === 'page') && (
        <textarea value={note.body} onChange={(event) => edit({ body: event.target.value })} placeholder={t.body} aria-label={t.body} rows={note.kind === 'page' ? 10 : 5} maxLength={50000} className={`${field} w-full resize-y leading-relaxed`} />
      )}
      {note.kind === 'reminder' && (
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">{t.due}
          <input type="date" value={note.due} onChange={(event) => edit({ due: event.target.value })} className={field} />
        </label>
      )}

      {(note.kind === 'todo' || note.kind === 'list') && (
        <ul className="space-y-1.5">
          {ordered.map((item) => (
            <li key={item.id} className="flex items-center gap-1.5">
              <input type="checkbox" checked={item.done} onChange={(event) => setItem(item.id, { done: event.target.checked })} aria-label={t.tick} className="h-5 w-5 shrink-0 accent-orange-600" />
              <input value={item.text} maxLength={500} onChange={(event) => setItem(item.id, { text: event.target.value })} aria-label={t.item} className={`${field} min-w-0 flex-1 ${item.done ? 'text-slate-500 line-through' : ''}`} />
              {note.kind === 'list' && <input value={item.qty} maxLength={30} onChange={(event) => setItem(item.id, { qty: event.target.value })} placeholder={t.qty} aria-label={t.qty} className={`${field} w-16 shrink-0`} />}
              <button type="button" onClick={() => edit({ items: note.items.filter((other) => other.id !== item.id) })} aria-label={t.removeItem} className="shrink-0 rounded p-1 text-slate-500 hover:bg-white/70"><X className="h-4 w-4" aria-hidden="true" /></button>
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && draft.trim()) addItem(); }} placeholder={t.addItem} aria-label={t.addItem} className={`${field} flex-1`} />
            <button type="button" onClick={addItem} disabled={!draft.trim()} aria-label={t.addItem} className={tiny}><Plus className="h-4 w-4" aria-hidden="true" /></button>
          </li>
        </ul>
      )}

      {note.kind === 'sums' && (
        <div>
          <ul className="space-y-1.5">
            {note.items.map((item) => (
              <li key={item.id} className="flex items-center gap-1.5">
                <input value={item.text} maxLength={500} onChange={(event) => setItem(item.id, { text: event.target.value })} placeholder={t.label} aria-label={t.label} className={`${field} min-w-0 flex-1`} />
                <input type="number" inputMode="decimal" value={item.amount ?? ''} onChange={(event) => setItem(item.id, { amount: event.target.value === '' ? null : Number(event.target.value) })} placeholder={t.amount} aria-label={t.amount} className={`${field} w-24 shrink-0 text-right`} />
                <button type="button" onClick={() => edit({ items: note.items.filter((other) => other.id !== item.id) })} aria-label={t.removeItem} className="shrink-0 rounded p-1 text-slate-500 hover:bg-white/70"><X className="h-4 w-4" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button type="button" onClick={() => edit({ items: [...note.items, newItem()] })} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-black/10 bg-white/70 px-3 text-xs font-bold text-slate-800 hover:bg-white"><Plus className="h-4 w-4" aria-hidden="true" />{t.addLine}</button>
            <p className="text-sm font-bold text-slate-900">{t.total}: {sumOf(note.items).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        <div className="flex items-center gap-1" role="group" aria-label={t.colour}>
          {NOTE_COLOURS.map((colour) => (
            <button key={colour} type="button" aria-label={t.colours[colour]} aria-pressed={note.colour === colour} onClick={() => edit({ colour })} style={{ background: DOT[colour] }}
              className={`h-6 w-6 rounded-full border-2 ${note.colour === colour ? 'border-slate-800' : 'border-black/15'}`} />
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => edit({ pinned: !note.pinned })} aria-pressed={note.pinned} aria-label={note.pinned ? t.unpin : t.pin} title={note.pinned ? t.unpin : t.pin} className={tiny}>{note.pinned ? <Pin className="h-4 w-4" aria-hidden="true" /> : <Pin className="h-4 w-4" aria-hidden="true" />}</button>
          <button type="button" onClick={() => onMove(-1)} disabled={first} aria-label={t.up} title={t.up} className={tiny}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => onMove(1)} disabled={last} aria-label={t.down} title={t.down} className={tiny}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => edit({ archived: !note.archived })} aria-label={note.archived ? t.restore : t.archive} title={note.archived ? t.restore : t.archive} className={tiny}>{note.archived ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : <Archive className="h-4 w-4" aria-hidden="true" />}</button>
        </div>
      </div>
      {note.archived && <div><ConfirmButton label={t.delete} confirmLabel={t.deleteConfirm} onConfirm={onDelete} icon={<X className="h-4 w-4" aria-hidden="true" />} /></div>}
    </article>
  );
};

/** The Notes tab: coloured cards in a grid, in six kinds. */
export const NotesTab: React.FC<{ data: DeskData; setData: (change: (current: DeskData) => DeskData) => void }> = ({ data, setData }) => {
  const [query, setQuery] = useState('');
  const [archived, setArchived] = useState(false);
  const shown = useMemo(() => visibleNotes(data.notes, archived, query), [data.notes, archived, query]);
  const archivedCount = data.notes.filter((note) => note.archived).length;
  const add = (kind: NoteKind) => { setArchived(false); setQuery(''); setData((current) => ({ ...current, notes: [newNote(kind), ...current.notes] })); };

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-bold text-slate-700">{t.add}</p>
        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
          {(Object.keys(t.kinds) as NoteKind[]).map((kind) => (
            <li key={kind}>
              <button type="button" onClick={() => add(kind)} className="flex min-h-14 w-full flex-col items-start justify-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left hover:border-orange-300 hover:bg-orange-50">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">{KIND_ICON[kind]}{t.kinds[kind]}</span>
                <span className="text-[11px] leading-tight text-slate-500">{t.blurbs[kind]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-48">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200" />
        </label>
        <button type="button" onClick={() => setArchived((value) => !value)} aria-pressed={archived} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">
          {archived ? <ArrowLeft className="h-4 w-4" aria-hidden="true" /> : <Archive className="h-4 w-4" aria-hidden="true" />}{archived ? t.showActive : `${t.showArchived}${archivedCount ? ` (${archivedCount})` : ''}`}
        </button>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-600">{query ? t.emptySearch : archived ? t.emptyArchive : t.empty}</p>
      ) : (
        <ul className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((note, index) => (
            <li key={note.id}>
              <NoteCard note={note} first={index === 0} last={index === shown.length - 1}
                onChange={(next) => setData((current) => ({ ...current, notes: current.notes.map((item) => (item.id === next.id ? next : item)) }))}
                onMove={(step) => setData((current) => ({ ...current, notes: moveNote(current.notes, shown, note.id, step) }))}
                onDelete={() => setData((current) => ({ ...current, notes: current.notes.filter((item) => item.id !== note.id) }))} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
