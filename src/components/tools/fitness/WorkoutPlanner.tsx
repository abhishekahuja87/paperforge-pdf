import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, LayoutGrid, Play } from 'lucide-react';
import { ChoiceButtons } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { actionButton } from '../../common/MakerPreview';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { ConfirmButton } from '../shared/ConfirmButton';
import { ExercisePicker } from '../shared/ExercisePicker';
import { ScreenLayout, ScreenPanel, ShowButton, SlidePreview } from '../screens/ScreenLayout';
import type { TimedSlide } from '../../../lib/screens/timed';
import { EXERCISES, imageUrl } from '../../../lib/fitness/exercises';
import {
  BLOCKS, PLAN_STORAGE_KEY, buildSlides, clampSeconds, customItem, emptyPlan, formatDuration, itemFromExercise, planItemCount, planToText, readSavedPlan, totalSeconds,
  type BlockId, type WorkoutItem, type WorkoutPlan,
} from '../../../lib/fitness/workout';
import { QUICK_STARTS, type QuickStart } from '../../../lib/fitness/workoutStarts';
import { buildWorkout, type BuildOptions } from '../../../lib/fitness/buildWorkout';
import { BuildWorkoutPanel } from './BuildWorkoutPanel';
import { WorkoutBlockEditor } from './WorkoutBlockEditor';
import { WorkoutBoard } from './WorkoutBoard';
import { ThemePicker } from '../shared/ThemePicker';
import { DEFAULT_SHOW, WorkoutPlayer, type ShowOptions } from './WorkoutPlayer';

const STORAGE_KEY = PLAN_STORAGE_KEY;
const FIELD = 'min-h-10 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100';
const LABEL = 'block space-y-1 text-xs font-bold text-stone-700';
const START_GROUP: Record<BlockId, 'all' | 'stretching' | 'cardio'> = { warmup: 'cardio', main: 'all', cooldown: 'stretching' };
const BY_ID = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));

const SHOW_LABELS: Array<[Exclude<keyof ShowOptions, 'theme'>, string]> = [
  ['date', 'Date'], ['title', 'Workout name'], ['place', 'Gym or trainer name'], ['pictures', 'Pictures'], ['muscles', 'Muscles worked'],
  ['steps', 'How-to steps'], ['timer', 'Countdown timer'], ['next', 'Next exercise'],
];

const planFromStart = (start: QuickStart, keep: WorkoutPlan): WorkoutPlan => {
  const toItems = (ids: string[]): WorkoutItem[] => ids.flatMap((id) => { const exercise = BY_ID.get(id); return exercise ? [itemFromExercise(exercise)] : []; });
  return { ...keep, title: start.title, blocks: { warmup: toItems(start.blocks.warmup), main: toItems(start.blocks.main), cooldown: toItems(start.blocks.cooldown) } };
};

/** The first ready plan, so the page opens with a workout to look at instead of empty lists. */
const firstPlan = (): WorkoutPlan => planFromStart(QUICK_STARTS[0]!, emptyPlan());

function loadPlan(): WorkoutPlan {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const saved = raw ? readSavedPlan(JSON.parse(raw)) : null;
    // An empty saved plan (everything cleared) opens with the first ready plan again.
    const empty = !saved || (saved.blocks.warmup.length + saved.blocks.main.length + saved.blocks.cooldown.length === 0);
    return empty ? firstPlan() : saved;
  } catch {
    return firstPlan();
  }
}

/** The ready plan whose exercises the current lists still match, if any. */
const matchingStart = (plan: WorkoutPlan): string => QUICK_STARTS.find((start) => BLOCKS.every((block) => {
  const ids = plan.blocks[block.id].map((item) => item.exerciseId ?? '');
  const want = start.blocks[block.id].filter((id) => BY_ID.has(id));
  return ids.length === want.length && ids.every((id, i) => id === want[i]);
}))?.id ?? '';

export const WorkoutPlanner: React.FC = () => {
  const [plan, setPlan] = useState<WorkoutPlan>(loadPlan);
  const [previous, setPrevious] = useState<WorkoutPlan | null>(null);
  const [notice, setNotice] = useState('');
  const [show, setShow] = useState<ShowOptions>(DEFAULT_SHOW);
  const [work, setWork] = useState(40);
  const [rest, setRest] = useState(15);
  const [lastBuild, setLastBuild] = useState<BuildOptions | null>(null);
  const [playing, setPlaying] = useState<'slides' | 'board' | null>(null);
  const [addTo, setAddTo] = useState<BlockId>('main');
  const [ownName, setOwnName] = useState('');
  const [ownNote, setOwnNote] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan)); } catch { /* the plan still works without saving */ }
  }, [plan]);

  const timing = useMemo(() => ({ work: clampSeconds(work, 5, 600, 40), rest: clampSeconds(rest, 0, 300, 15) }), [work, rest]);
  const count = planItemCount(plan);
  const duration = useMemo(() => formatDuration(totalSeconds(buildSlides(plan, timing))), [plan, timing]);
  const close = useCallback(() => setPlaying(null), []);

  const setBlock = (id: BlockId, items: WorkoutItem[]) => setPlan((current) => ({ ...current, blocks: { ...current.blocks, [id]: items } }));
  const applyStart = (start: QuickStart) => {
    setPrevious(plan);
    setPlan((current) => planFromStart(start, current));
    setNotice(`Loaded ${start.label}. Change anything in steps 2 and 3.`);
  };
  const applyBuild = (options: BuildOptions) => {
    const built = buildWorkout(options);
    const toItems = (ids: string[]): WorkoutItem[] => ids.flatMap((id) => { const exercise = BY_ID.get(id); return exercise ? [itemFromExercise(exercise, exercise.group === 'yoga' ? 'Hold and breathe' : '')] : []; });
    setPrevious(plan);
    setPlan((current) => ({ ...current, title: built.title.charAt(0).toUpperCase() + built.title.slice(1), blocks: { warmup: toItems(built.blocks.warmup), main: toItems(built.blocks.main), cooldown: toItems(built.blocks.cooldown) } }));
    setWork(built.work);
    setRest(built.rest);
    setLastBuild(options);
    setNotice(`Built a ${options.minutes} minute workout. Change anything in steps 2 and 3, or press the button again for different moves.`);
  };
  const clearAll = () => {
    setPrevious(plan);
    setPlan((current) => ({ ...current, blocks: { warmup: [], main: [], cooldown: [] } }));
    setNotice('Cleared the exercises.');
  };
  const undo = () => {
    if (previous) setPlan(previous);
    setPrevious(null);
    setNotice('Undone.');
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(planToText(plan));
      setNotice('Copied. Paste it into a chat or a note.');
    } catch {
      setNotice('Could not copy here. Select the plan and copy it by hand.');
    }
  };

  const activeStart = matchingStart(plan);
  const starters = QUICK_STARTS.map((start) => ({ id: start.id, label: start.label, hint: start.blurb }));
  const startAgain = () => {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* nothing kept */ }
    setPlan(firstPlan()); setPrevious(null); setNotice(''); setShow(DEFAULT_SHOW); setWork(40); setRest(15); setLastBuild(null); setSlideIndex(0);
  };
  const addOwn = () => {
    if (ownName.trim() === '') return;
    setBlock(addTo, [...plan.blocks[addTo], customItem(ownName, ownNote)]);
    setOwnName(''); setOwnNote('');
  };
  // The panel shows the exercise slides one at a time, drawn like the big screen.
  const exerciseSlides = useMemo(() => buildSlides(plan, timing).flatMap((slide): TimedSlide[] => (slide.kind === 'exercise' ? [{
    key: slide.item.key, chip: `${BLOCKS.find((block) => block.id === slide.block)?.label} · ${slide.number} of ${slide.total}`, title: slide.item.name,
    note: slide.item.detail || undefined, image: show.pictures && slide.item.exerciseId ? imageUrl(slide.item.exerciseId, 0) : undefined,
    seconds: slide.seconds, next: show.next ? slide.next?.name : undefined,
  } as TimedSlide] : [])), [plan, timing, show.pictures, show.next]);
  const shownIndex = Math.min(slideIndex, Math.max(0, exerciseSlides.length - 1));
  const blockSummary = BLOCKS.map((block) => `${block.label} ${plan.blocks[block.id].length}`).join(' · ');
  const showSummary = SHOW_LABELS.filter(([key]) => show[key]).length;

  return (
    <div className="min-w-0">
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start: pick a ready plan" summary={starterSummary(starters, activeStart)} openAlways openOnDesktop rememberAs="workout-start">
            <StarterChoices starters={starters} active={activeStart} onPick={(id) => { const start = QUICK_STARTS.find((entry) => entry.id === id); if (start) applyStart(start); }} />
            {notice && (
              <p role="status" className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                {notice}
                {previous && <button type="button" onClick={undo} className="underline">Undo</button>}
              </p>
            )}
          </MakerSection>
          <MakerSection step={2} title="Exercises" summary={blockSummary} openAlways openOnDesktop rememberAs="workout-lists">
            <div className="space-y-3">
              {BLOCKS.map((block) => (
                <WorkoutBlockEditor key={block.id} listOnly label={block.label} hint={block.hint} items={plan.blocks[block.id]} onChange={(items) => setBlock(block.id, items)} startGroup={START_GROUP[block.id]} />
              ))}
            </div>
          </MakerSection>
          <MakerSection step={3} title="Add exercises" summary={`${EXERCISES.length} exercises with pictures · adding to ${BLOCKS.find((block) => block.id === addTo)?.label}`} openOnDesktop rememberAs="workout-add">
            <div className="space-y-3">
              <ChoiceButtons label="Add to" value={addTo} onChange={(v) => setAddTo(v as BlockId)} options={BLOCKS.map((block) => ({ value: block.id, label: block.label }))} />
              <ExercisePicker key={addTo} inline startGroup={START_GROUP[addTo]} label={BLOCKS.find((block) => block.id === addTo)?.label ?? ''} onPick={(exercise) => setBlock(addTo, [...plan.blocks[addTo], itemFromExercise(exercise)])} />
              <div>
                <p className="mb-1.5 text-xs font-semibold text-stone-700">Your own (not in the list)</p>
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input type="text" value={ownName} onChange={(event) => setOwnName(event.target.value)} placeholder="Exercise name" aria-label="Your own exercise name" className={FIELD} />
                  <input type="text" value={ownNote} onChange={(event) => setOwnNote(event.target.value)} placeholder="Note, for example 5 minutes" aria-label="Note for your own exercise" className={FIELD} />
                  <button type="button" onClick={addOwn} disabled={ownName.trim() === ''} className={actionButton}>Add</button>
                </div>
                <p className="mt-1.5 text-xs text-stone-500">For example foam rolling or yoga flow. These show on the slide without a picture.</p>
              </div>
            </div>
          </MakerSection>
          <MakerSection step={4} title="Build me a workout (optional)" summary={lastBuild ? `${lastBuild.minutes} min · ${lastBuild.equipment === 'none' ? 'no equipment' : 'with equipment'}` : 'Pick a time and press Build'} rememberAs="workout-build">
            <BuildWorkoutPanel onBuild={applyBuild} last={lastBuild} />
          </MakerSection>
          <MakerSection step={5} title="Name, place and date" summary={[plan.title, plan.place, plan.date].filter(Boolean).join(' · ')} openOnDesktop rememberAs="workout-name">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
              <label className={LABEL}>Workout name<input type="text" value={plan.title} onChange={(event) => setPlan({ ...plan, title: event.target.value })} className={FIELD} /></label>
              <label className={LABEL}>Gym or trainer (optional)<input type="text" value={plan.place} onChange={(event) => setPlan({ ...plan, place: event.target.value })} placeholder="For example your gym name" className={FIELD} /></label>
              <label className={LABEL}>Date<input type="date" value={plan.date} onChange={(event) => setPlan({ ...plan, date: event.target.value })} className={FIELD} /></label>
            </div>
          </MakerSection>
          <MakerSection step={6} title="What the screen shows" summary={`${showSummary} of ${SHOW_LABELS.length} shown · ${timing.work} s work, ${timing.rest} s rest`} openOnDesktop rememberAs="workout-show">
            <div className="space-y-3">
              <ThemePicker name="workout-theme" value={show.theme} onChange={(theme) => setShow({ ...show, theme })} />
              <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {SHOW_LABELS.map(([key, label]) => (
                  <label key={key} className="flex min-h-10 items-center gap-2 text-sm text-stone-800">
                    <input type="checkbox" checked={show[key]} onChange={(event) => setShow({ ...show, [key]: event.target.checked })} className="h-4 w-4 accent-orange-700" />
                    {label}
                  </label>
                ))}
              </div>
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <label className={LABEL}>Seconds per exercise<input type="number" inputMode="numeric" min={5} max={600} value={work} onChange={(event) => setWork(Number(event.target.value))} className={FIELD} /></label>
                <label className={LABEL}>Rest between exercises (seconds, 0 for none)<input type="number" inputMode="numeric" min={0} max={300} value={rest} onChange={(event) => setRest(Number(event.target.value))} className={FIELD} /></label>
              </div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Your plan is saved only in this browser. Start again clears it.',
            'The slideshow and the one-screen view fill the screen and try to keep it awake; use the arrow keys, space bar or the buttons to move, pause and close.',
            'This is general information, not medical advice: start light, keep good form and stop if something hurts.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<SlidePreview slide={exerciseSlides[shownIndex]} theme={show.theme} timer={show.timer} empty="Add some exercises to start." />}
            page={{ index: shownIndex, count: exerciseSlides.length, onChange: setSlideIndex }}
            summary={count === 0 ? 'Add some exercises to start.' : `${count} ${count === 1 ? 'exercise' : 'exercises'}, about ${duration} on screen.`}
            action={<ShowButton onClick={() => setPlaying('slides')} disabled={count === 0} label="Start slideshow" icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={(
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setPlaying('board')} disabled={count === 0} className={actionButton}><LayoutGrid className="h-4 w-4" aria-hidden="true" />All on one screen</button>
                <button type="button" onClick={() => void copyText()} disabled={count === 0} className={actionButton}><Copy className="h-4 w-4" aria-hidden="true" />Copy as text</button>
                <ConfirmButton label="Clear exercises" onConfirm={clearAll} disabled={count === 0} />
                <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>
              </div>
            )}
          />
        )}
      />

      {playing === 'slides' && <WorkoutPlayer plan={plan} timing={timing} show={show} onClose={close} />}
      {playing === 'board' && <WorkoutBoard plan={plan} timing={timing} show={show} onClose={close} />}
    </div>
  );
};

export default WorkoutPlanner;
