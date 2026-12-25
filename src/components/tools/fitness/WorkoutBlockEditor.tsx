import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { imageUrl, type ExerciseGroup } from '../../../lib/fitness/exercises';
import { customItem, itemFromExercise, type WorkoutItem } from '../../../lib/fitness/workout';
import { ExercisePicker } from '../shared/ExercisePicker';

const FIELD = 'min-h-10 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100';
const SMALL_BUTTON = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-40';

interface Props {
  label: string;
  hint: string;
  items: WorkoutItem[];
  onChange: (items: WorkoutItem[]) => void;
  /** Which exercise group the picker opens on. */
  startGroup: ExerciseGroup | 'all';
  /** Show only the list; the planner adds exercises from one shared step. */
  listOnly?: boolean;
}

/** One part of the day (warm-up, main workout or cool-down): its list, a picker for the Exercise Library, and a form for your own entries. */
export const WorkoutBlockEditor: React.FC<Props> = ({ label, hint, items, onChange, startGroup, listOnly = false }) => {
  const [ownName, setOwnName] = useState('');
  const [ownNote, setOwnNote] = useState('');

  const move = (index: number, by: -1 | 1) => {
    const target = index + by;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(target, 0, moved);
    onChange(next);
  };
  const setDetail = (key: string, detail: string) => onChange(items.map((item) => (item.key === key ? { ...item, detail } : item)));
  const addOwn = () => {
    if (ownName.trim() === '') return;
    onChange([...items, customItem(ownName, ownNote)]);
    setOwnName('');
    setOwnNote('');
  };

  return (
    <section className="space-y-2 rounded-lg border border-stone-200 bg-white p-3" aria-label={label}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-bold text-stone-900">{label} <span className="text-xs font-semibold text-stone-500">({items.length})</span></h3>
        <p className="text-xs text-stone-500">{hint}</p>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-500">Nothing here yet. Pick a starter in step 1 or add exercises in step 3.</p>
      ) : (
        <ol className="space-y-1.5">
          {items.map((item, index) => (
            <li key={item.key} className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white p-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-800">{index + 1}</span>
              {item.exerciseId
                ? <img src={imageUrl(item.exerciseId, 0)} alt="" width={48} height={32} loading="lazy" className="h-8 w-12 shrink-0 rounded object-cover" />
                : <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded bg-stone-100 text-xs font-semibold text-stone-500">No picture</span>}
              <span className="min-w-0 flex-1 basis-32 truncate text-sm font-semibold text-stone-900">{item.name}</span>
              <input type="text" value={item.detail} onChange={(event) => setDetail(item.key, event.target.value)} placeholder="Sets, reps or a note" aria-label={`Note for ${item.name}`} className={`${FIELD} basis-40 text-xs sm:w-44 sm:flex-none`} />
              <span className="flex gap-1">
                <button type="button" className={SMALL_BUTTON} aria-label={`Move ${item.name} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" className={SMALL_BUTTON} aria-label={`Move ${item.name} down`} disabled={index === items.length - 1} onClick={() => move(index, 1)}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" className={SMALL_BUTTON} aria-label={`Remove ${item.name}`} onClick={() => onChange(items.filter((entry) => entry.key !== item.key))}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </span>
            </li>
          ))}
        </ol>
      )}

      {!listOnly && <ExercisePicker startGroup={startGroup} label={label} onPick={(exercise) => onChange([...items, itemFromExercise(exercise)])} />}

      {!listOnly && <details className="group rounded-xl border border-stone-200 bg-white">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-xs font-bold text-orange-800 [&::-webkit-details-marker]:hidden"><Plus className="h-4 w-4" aria-hidden="true" />Add your own (not in the list)</summary>
        <div className="space-y-2 border-t border-stone-200 p-3">
          <p className="text-xs leading-4 text-stone-500">Type any name, for example foam rolling or yoga flow, and a note such as the time or the reason. These show on the slide without a picture.</p>
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input type="text" value={ownName} onChange={(event) => setOwnName(event.target.value)} placeholder="Exercise name" aria-label={`Your own exercise for ${label}`} className={FIELD} />
            <input type="text" value={ownNote} onChange={(event) => setOwnNote(event.target.value)} placeholder="Note, for example 5 minutes" aria-label="Note for your own exercise" className={FIELD} />
            <button type="button" onClick={addOwn} disabled={ownName.trim() === ''} className="min-h-10 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800 disabled:bg-stone-300 disabled:text-stone-500">Add</button>
          </div>
        </div>
      </details>}
    </section>
  );
};
