import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { MakerPreview } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { labelOf, joinSummary } from '../../../lib/ui/summary';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ExercisePictures } from '../shared/ExercisePictures';
import { MOTION_CSS } from '../shared/flipCss';
import {
  EQUIPMENT, EXERCISES, GROUPS, LEVELS, filterExercises,
  type Exercise, type ExerciseEquipment, type ExerciseGroup, type ExerciseLevel,
} from '../../../lib/fitness/exercises';

const CHIP = 'min-h-10 rounded-lg border px-3 text-xs font-semibold transition';
const chipClass = (on: boolean) => `${CHIP} ${on ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;

/**
 * Two photos per exercise (start and end position) fade into each other in a loop, so each card shows the movement.
 * Images load as they scroll into view. With "reduce motion" on, the start photo is shown still.
 */
const ANIMATION_CSS = `
.mdu-ex-b { animation: mdu-ex-fade 3.4s ease-in-out infinite; }
@keyframes mdu-ex-fade { 0%, 30% { opacity: 0; } 50%, 80% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .mdu-ex-b { animation: none; opacity: 0; } }
`;

const Card: React.FC<{ item: Exercise; chosen: boolean; onChoose: () => void }> = ({ item, chosen, onChoose }) => {
  const equipment = EQUIPMENT.find((entry) => entry.id === item.equipment)?.label ?? '';
  return (
    <li className={`overflow-hidden rounded-xl border bg-white ${chosen ? 'border-orange-700' : 'border-slate-200'}`}>
      <button type="button" aria-pressed={chosen} onClick={onChoose} className="block w-full text-left">
      <div className="relative aspect-[3/2] bg-slate-100">
        <ExercisePictures id={item.id} lazy twoClass="mdu-ex-b" alt={item.group === 'yoga' ? `${item.name}: moving from the start into the hold` : `${item.name}: start and end position`} />
      </div>
      <div className="space-y-2 p-3">
        <h3 className="text-sm font-bold leading-snug text-slate-900">{item.name}</h3>
        <p className="text-xs text-slate-600"><span className="font-semibold text-slate-700">Works:</span> {[...item.muscles, ...item.secondary.map((muscle) => `${muscle} (helps)`)].join(', ')}</p>
        <p className="flex flex-wrap gap-1.5 text-xs font-semibold">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{equipment}</span>
          <span className="rounded-full bg-orange-50 px-2 py-0.5 capitalize text-orange-800">{item.level}</span>
        </p>
        <p className="text-xs font-semibold text-slate-700 underline">How to do it</p>
      </div>
      </button>
    </li>
  );
};

/** The chosen exercise, large, with its steps: the right-hand panel. */
const Detail: React.FC<{ item: Exercise }> = ({ item }) => (
  <div className="space-y-3">
    <div className="relative aspect-[3/2] overflow-hidden rounded-lg bg-slate-100">
      <ExercisePictures id={item.id} twoClass="mdu-ex-b" alt={item.group === 'yoga' ? `${item.name}: moving from the start into the hold` : `${item.name}: start and end position`} />
    </div>
    <div>
      <p className="text-sm font-bold text-slate-900">{item.name}</p>
      <p className="text-xs text-slate-600"><span className="font-semibold text-slate-700">Works:</span> {[...item.muscles, ...item.secondary.map((muscle) => `${muscle} (helps)`)].join(', ')}</p>
    </div>
    <ol className="max-h-[calc(100vh-36rem)] min-h-24 list-decimal space-y-1.5 overflow-y-auto pl-4 text-xs leading-5 text-slate-700">
      {item.steps.map((step, index) => <li key={index}>{step}</li>)}
    </ol>
  </div>
);

export const ExerciseLibrary: React.FC = () => {
  const [group, setGroup] = useState<ExerciseGroup | 'all'>('all');
  const [equipment, setEquipment] = useState<ExerciseEquipment | 'all'>('all');
  const [level, setLevel] = useState<ExerciseLevel | 'all'>('all');
  const [query, setQuery] = useState('');
  const [chosenId, setChosenId] = useState('');

  const results = useMemo(() => filterExercises({ group, equipment, level, query }), [group, equipment, level, query]);
  const counts = useMemo(() => Object.fromEntries(GROUPS.map((entry) => [entry.id, EXERCISES.filter((item) => item.group === entry.id).length])) as Record<ExerciseGroup, number>, []);
  const reset = () => { setGroup('all'); setEquipment('all'); setLevel('all'); setQuery(''); };
  const active = query ? '' : STARTERS.exercises.find((item) => item.values.group === group && item.values.equipment === equipment && item.values.level === level)?.id ?? '';
  const pick = (id: string) => {
    const item = STARTERS.exercises.find((entry) => entry.id === id);
    if (!item) return;
    setGroup(item.values.group as ExerciseGroup | 'all'); setEquipment(item.values.equipment as ExerciseEquipment | 'all'); setLevel(item.values.level as ExerciseLevel | 'all'); setQuery('');
  };
  const chosen = results.find((item) => item.id === chosenId) ?? results[0];
  const filterSummary = joinSummary(
    query ? `"${query}"` : '',
    group === 'all' ? 'All areas' : labelOf(Object.fromEntries(GROUPS.map((entry) => [entry.id, entry.label])), group),
    equipment === 'all' ? 'any equipment' : labelOf(Object.fromEntries(EQUIPMENT.map((entry) => [entry.id, entry.label])), equipment),
    level === 'all' ? 'any level' : labelOf(Object.fromEntries(LEVELS.map((entry) => [entry.id, entry.label])), level)
  );

  return (
    <section className="min-w-0">
      <style>{ANIMATION_CSS + MOTION_CSS}</style>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={`order-2 lg:order-1 ${optionsColumn}`}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.exercises, active)} openAlways openOnDesktop rememberAs="exlib-start">
            <StarterChoices starters={STARTERS.exercises} active={active} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title="Search and filter" summary={filterSummary} openOnDesktop rememberAs="exlib-filter">
            <label className="relative block">
              <span className="sr-only">Search exercises or muscles</span>
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search an exercise or a muscle, for example squat or biceps" className="min-h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900" />
            </label>
            <p className="mb-1.5 mt-3 text-xs font-semibold text-slate-700">Body area</p>
            <div role="group" aria-label="Body area" className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')} className={chipClass(group === 'all')}>All ({EXERCISES.length})</button>
              {GROUPS.map((entry) => (
                <button key={entry.id} type="button" aria-pressed={group === entry.id} onClick={() => setGroup(entry.id)} className={chipClass(group === entry.id)}>{entry.label} ({counts[entry.id]})</button>
              ))}
            </div>
            <p className="mb-1.5 mt-3 text-xs font-semibold text-slate-700">Equipment</p>
            <div role="group" aria-label="Equipment" className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={equipment === 'all'} onClick={() => setEquipment('all')} className={chipClass(equipment === 'all')}>Any</button>
              {EQUIPMENT.map((entry) => <button key={entry.id} type="button" aria-pressed={equipment === entry.id} onClick={() => setEquipment(entry.id)} className={chipClass(equipment === entry.id)}>{entry.label}</button>)}
            </div>
            <p className="mb-1.5 mt-3 text-xs font-semibold text-slate-700">Level</p>
            <div role="group" aria-label="Level" className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={level === 'all'} onClick={() => setLevel('all')} className={chipClass(level === 'all')}>Any</button>
              {LEVELS.map((entry) => <button key={entry.id} type="button" aria-pressed={level === entry.id} onClick={() => setLevel(entry.id)} className={chipClass(level === entry.id)}>{entry.label}</button>)}
            </div>
          </MakerSection>
          <MakerSection step={3} title="Exercises" summary={`${results.length} exercise${results.length === 1 ? '' : 's'}`} openAlways openOnDesktop rememberAs="exlib-list">
            <p className="text-xs text-slate-600" aria-live="polite">
              {results.length} exercise{results.length === 1 ? '' : 's'}. Tap one to see how to do it.
              {(group !== 'all' || equipment !== 'all' || level !== 'all' || query) && <> · <button type="button" onClick={reset} className="font-semibold text-slate-700 underline">Clear filters</button></>}
            </p>
            {results.length === 0 && <p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">No exercise matches. Try a different word or clear the filters.</p>}
            {GROUPS.map((entry) => {
              const list = results.filter((item) => item.group === entry.id);
              if (list.length === 0) return null;
              return (
                <section key={entry.id} id={`group-${entry.id}`} className="mt-4 scroll-mt-20">
                  <h3 className="text-sm font-bold text-slate-900">{entry.label} <span className="text-xs font-semibold text-slate-500">({list.length})</span></h3>
                  <p className="mb-3 text-xs text-slate-600">{entry.blurb}</p>
                  <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {list.map((item) => <Card key={item.id} item={item} chosen={chosen?.id === item.id} onChoose={() => setChosenId(item.id)} />)}
                  </ul>
                </section>
              );
            })}
          </MakerSection>
          <ToolNotes folded items={[
            'General information, not medical advice. Start light, keep good form and stop if something hurts.',
            'Photos and instructions come from the public-domain free-exercise-db project. The yoga pictures are our own line drawings. Move slowly into any pose and never force it.',
            'Nothing is saved or sent; the library works in this browser.',
          ]} />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview size={chosen ? `${labelOf(Object.fromEntries(GROUPS.map((entry) => [entry.id, entry.label])), chosen.group)} · ${chosen.level}` : ''} actions={null}>
            {chosen ? <Detail item={chosen} /> : <p className="py-8 text-center text-xs text-slate-500">No exercise matches the filters.</p>}
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default ExerciseLibrary;
