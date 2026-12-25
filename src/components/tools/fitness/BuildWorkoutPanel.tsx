import React, { useState } from 'react';
import { RefreshCw, Wand2 } from 'lucide-react';
import { EQUIPMENT_CHOICES, FOCUS_CHOICES, MINUTE_CHOICES, type BuildEquipment, type BuildFocus, type BuildOptions } from '../../../lib/fitness/buildWorkout';
import { LEVELS, type ExerciseLevel } from '../../../lib/fitness/exercises';

const chip = (on: boolean) => `min-h-10 rounded-lg border px-3 text-xs font-semibold transition ${on ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'}`;
const button = 'inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50';
const newSeed = () => Math.floor(Math.random() * 1_000_000_000);

interface Props {
  onBuild: (options: BuildOptions) => void;
  /** What was built last, so "Build another" can repeat the settings with new exercises. */
  last: BuildOptions | null;
}

/** Picks the time, focus, level and equipment, then asks the planner to fill the three lists. Shown open, with no fold. */
export const BuildWorkoutPanel: React.FC<Props> = ({ onBuild, last }) => {
  const [focus, setFocus] = useState<BuildFocus>('full');
  const [level, setLevel] = useState<ExerciseLevel>('beginner');
  const [minutes, setMinutes] = useState(10);
  const [equipment, setEquipment] = useState<BuildEquipment>('none');

  return (
    <div className="space-y-3">
      <p className="text-xs text-stone-500">Choose how long you have and what you have at home. A warm-up, a main part and a cool-down are picked to fit the time, and you can change every move afterwards.</p>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-stone-700">Time</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Time">{MINUTE_CHOICES.map((value) => <button key={value} type="button" aria-pressed={minutes === value} className={chip(minutes === value)} onClick={() => setMinutes(value)}>{value} min</button>)}</div>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-stone-700">Equipment</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Equipment">{EQUIPMENT_CHOICES.map((entry) => <button key={entry.id} type="button" aria-pressed={equipment === entry.id} title={entry.hint} className={chip(equipment === entry.id)} onClick={() => setEquipment(entry.id)}>{entry.label}</button>)}</div>
        <p className="mt-1.5 text-xs text-stone-500">{EQUIPMENT_CHOICES.find((entry) => entry.id === equipment)?.hint}</p>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-stone-700">Focus</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Focus">{FOCUS_CHOICES.map((entry) => <button key={entry.id} type="button" aria-pressed={focus === entry.id} className={chip(focus === entry.id)} onClick={() => setFocus(entry.id)}>{entry.label}</button>)}</div>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-stone-700">Level</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Level">{LEVELS.map((entry) => <button key={entry.id} type="button" aria-pressed={level === entry.id} className={chip(level === entry.id)} onClick={() => setLevel(entry.id)}>{entry.label}</button>)}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onBuild({ minutes, equipment, focus, level, seed: newSeed() })} className={button}><Wand2 className="h-4 w-4" aria-hidden="true" />Build my workout</button>
        {last && <button type="button" onClick={() => onBuild({ ...last, seed: newSeed() })} className={button}><RefreshCw className="h-4 w-4" aria-hidden="true" />Build another with the same choices</button>}
      </div>
    </div>
  );
};
