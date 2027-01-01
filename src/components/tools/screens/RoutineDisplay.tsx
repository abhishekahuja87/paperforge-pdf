import React, { useCallback, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton, SlidePreview } from './ScreenLayout';
import { EXERCISES, framesOf, imageUrl, type Exercise } from '../../../lib/fitness/exercises';
import { bool, isRecord, num, str } from '../../../lib/screens/read';
import { buildSequenceSlides, clampInt, formatDuration, readTheme, totalSeconds, type Theme } from '../../../lib/screens/timed';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { useScrollTo } from '../../../lib/screens/useScrollTo';
import { ExercisePicker } from '../shared/ExercisePicker';
import { ThemePicker } from '../shared/ThemePicker';
import { ConfirmButton } from '../shared/ConfirmButton';
import { LogoField } from './LogoField';
import { PresetGrid, type Preset } from './PresetGrid';
import { SizePicker } from './SizePicker';
import { readSizes, type ScreenSizes } from '../../../lib/screens/sizes';
import { makeRow, readRows, RowsEditor, sameRows, type Column, type FormRow } from './RowsEditor';
import { TimedPlayer } from './TimedPlayer';
import { CHECK, FIELD, LABEL } from './ui';

interface Saved { rows: FormRow[]; prepare: number; sound: boolean; timer: boolean; theme: Theme; seconds: number; logo: string; sizes: ScreenSizes }
const KEYS = ['name', 'note', 'seconds', 'image', 'exerciseId'];
const COLUMNS: Column[] = [
  { key: 'name', label: 'Step', placeholder: 'For example Child’s pose, Add the flour, Station 1', size: 'wide' },
  { key: 'note', label: 'Cue (optional)', placeholder: 'For example Breathe slowly', size: 'wide' },
  { key: 'seconds', label: 'Seconds', type: 'number', size: 'narrow' },
  { key: 'image', label: 'Own picture (optional)', type: 'image', size: 'mid' },
];

const BY_NAME = new Map(EXERCISES.map((exercise) => [exercise.name, exercise]));
/** A step. When the name matches an exercise in the library, the step also gets that exercise's two pictures. */
const step = (name: string, note: string, seconds: number) => ({ name, note, seconds: String(seconds), image: '', exerciseId: BY_NAME.get(name)?.id ?? '' });
const SETS: Array<Preset & { steps: Array<ReturnType<typeof step>> }> = [
  { id: 'morning', label: 'Morning stretch', blurb: 'Seven gentle stretches with pictures, about 5 minutes.', steps: [
    step('Side Neck Stretch', 'Ear towards shoulder, then switch.', 30), step('Shoulder Circles', 'Slow circles, both ways.', 30), step('Standing Lateral Stretch', 'Reach over, then switch sides.', 40),
    step('Standing Toe Touches', 'Let the head hang, knees soft.', 40), step('Cat Stretch', 'Move with your breath.', 45), step("Child's Pose", 'Rest and breathe slowly.', 45), step('Torso Rotation', 'Turn gently, then switch sides.', 40)] },
  { id: 'desk', label: 'Desk break', blurb: 'Chair stretches with pictures, about 3 minutes.', steps: [
    step('Side Neck Stretch', 'Ear towards shoulder, then switch.', 30), step('Upward Stretch', 'Reach tall, then relax.', 20), step('Chair Upper Body Stretch', 'Open the chest.', 30), step('Chair Lower Back Stretch', 'Fold forward slowly.', 40), step('Chair Leg Extended Stretch', 'One leg at a time.', 40)] },
  { id: 'cooldown', label: 'Cool-down stretch', blurb: 'Slow holds with pictures for after exercise, about 4 minutes.', steps: [
    step('Quad Stretch', 'Hold your foot, then switch.', 40), step('Hamstring Stretch', 'Reach towards your toes.', 40), step('Chest And Front Of Shoulder Stretch', 'Hands clasped behind you.', 30), step('Triceps Stretch', 'Elbow up, then switch.', 30), step('Standing Gastrocnemius Calf Stretch', 'Heel down, then switch.', 40), step("Child's Pose", 'Rest and breathe.', 45)] },
  { id: 'breathing', label: 'Breathing and relaxing', blurb: 'A calm sequence with no pictures, about 6 minutes.', steps: [
    step('Settle in', 'Sit comfortably and close your eyes.', 45), step('Slow breaths', 'Breathe in for four, out for six.', 120), step('Body check', 'Notice each part, from your feet upwards.', 120), step('Gentle stretch', 'Roll the shoulders and neck.', 45), step('Open your eyes', 'Take a last slow breath.', 30)] },
  { id: 'kids', label: 'Kids’ morning routine', blurb: 'Steps with times for getting ready for school.', steps: [
    step('Wake up and stretch', 'Big stretch, then out of bed.', 120), step('Brush teeth', 'Top, bottom and front.', 120), step('Wash face', 'Splash and dry.', 60), step('Get dressed', 'Uniform, socks and shoes.', 300), step('Breakfast', 'Sit and eat well.', 600), step('Pack the bag', 'Books, bottle and lunch.', 180)] },
  { id: 'stations', label: 'Classroom stations', blurb: 'Four stations with a rotation timer.', steps: [
    step('Station 1', 'Reading corner', 300), step('Station 2', 'Maths puzzles', 300), step('Station 3', 'Writing task', 300), step('Station 4', 'Group discussion', 300)] },
  { id: 'yoga', label: 'Gentle yoga', blurb: 'Nine poses with pictures, about 7 minutes.', steps: [
    step('Mountain Pose (Tadasana)', 'Stand tall, breathe slowly.', 30), step('Standing Forward Fold (Uttanasana)', 'Knees soft, head hangs.', 40), step('Downward-Facing Dog (Adho Mukha Svanasana)', 'Push the hips up and back.', 45), step('Low Lunge (Anjaneyasana)', 'Change legs halfway.', 60), step('Cobra Pose (Bhujangasana)', 'Lift the chest, elbows close.', 30), step("Child's Pose (Balasana)", 'Rest the forehead.', 45), step('Tree Pose (Vrksasana)', 'Change legs halfway.', 60), step('Seated Forward Bend (Paschimottanasana)', 'Fold only as far as it is easy.', 45), step('Corpse Pose (Savasana)', 'Lie still and relax.', 90)] },
  { id: 'unwind', label: 'Evening yoga', blurb: 'Six slow floor poses with pictures, about 7 minutes.', steps: [
    step('Easy Pose (Sukhasana)', 'Sit and slow your breath.', 60), step("Child's Pose (Balasana)", 'Arms long or by your side.', 60), step('Sphinx Pose (Salamba Bhujangasana)', 'Rest on the forearms.', 45), step('Bridge Pose (Setu Bandhasana)', 'Lift slowly, lower slowly.', 45), step('Happy Baby Pose (Ananda Balasana)', 'Rock gently from side to side.', 60), step('Corpse Pose (Savasana)', 'Let everything go.', 150)] },
  { id: 'bedtime', label: 'Kids’ bedtime', blurb: 'From tidying up to lights out, 30 minutes.', steps: [
    step('Tidy up the toys', 'Everything back in its place.', 300), step('Bath or wash', 'Face, hands and feet.', 480), step('Night clothes on', 'Put the day clothes away.', 180), step('Brush teeth', 'Top, bottom and front.', 120), step('Story time', 'Pick one book.', 600), step('Lights out', 'Good night.', 120)] },
  { id: 'assembly', label: 'School assembly', blurb: 'The order of a morning assembly, 13 minutes.', steps: [
    step('Prayer', 'Stand straight, eyes closed.', 180), step('Thought for the day', 'Read by a student.', 60), step('News', 'Three headlines.', 120), step('Birthdays and prizes', 'Clap for each name.', 180), step('Notices', 'From the class teachers.', 180), step('National anthem', 'Stand at attention.', 60)] },
  { id: 'party', label: 'Children’s party', blurb: 'Games, cake and gifts in order, 1 hour 30 minutes.', steps: [
    step('Welcome', 'Shoes off, name stickers on.', 600), step('Musical chairs', 'Everyone joins in.', 900), step('Treasure hunt', 'Work in pairs.', 1200), step('Cake', 'Sing first, then cut.', 900), step('Food', 'Sit down to eat.', 1200), step('Return gifts', 'One for each child.', 600)] },
];

/** A routine shows pictures of each step, so pictures start large and the words and timer small. */
const ROUTINE_SIZES: ScreenSizes = { text: 's', picture: 'l', timer: 's' };
const FIRST = SETS[0]!;
const DEFAULTS: Saved = { rows: FIRST.steps.map(makeRow), prepare: 10, sound: true, timer: true, theme: 'dark', seconds: 30, logo: '', sizes: ROUTINE_SIZES };
const read = (value: unknown): Saved | null => (isRecord(value) ? { sizes: readSizes(value.sizes, ROUTINE_SIZES), rows: readRows(value.rows, KEYS) ?? [], prepare: num(value.prepare, 10), sound: bool(value.sound, true), timer: bool(value.timer, true), theme: readTheme(value.theme, value.light), seconds: num(value.seconds, 30), logo: str(value.logo) } : null);

export const RoutineDisplay: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-routine-v1', DEFAULTS, read);
  const [active, setActive] = useState<string | null>(() => SETS.find((set) => sameRows(saved.rows, set.steps, ['name', 'note', 'seconds']))?.id ?? null);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(0);
  const { ref, scroll } = useScrollTo<HTMLDivElement>();
  const close = useCallback(() => setPlaying(false), []);
  const steps = useMemo(() => saved.rows.filter((row) => (row.name ?? '').trim()).map((row) => {
    const own = row.image || undefined;
    const library = row.exerciseId ? row.exerciseId : '';
    return { name: row.name.trim(), note: row.note ?? '', seconds: clampInt(Number(row.seconds), 3, 3600, 30), image: own ?? (library ? imageUrl(library, 0) : undefined), image2: !own && library ? imageUrl(library, 1) : undefined, middle: !own && library && framesOf(library) >= 4 ? [imageUrl(library, 2), imageUrl(library, 3)] : undefined };
  }), [saved.rows]);
  const slides = useMemo(() => buildSequenceSlides(steps, clampInt(saved.prepare, 0, 120, 10), 'Step'), [steps, saved.prepare]);
  const update = (patch: Partial<Saved>) => setSaved({ ...saved, ...patch });
  const addFromLibrary = (exercise: Exercise) => { update({ rows: [...saved.rows, makeRow({ name: exercise.name, note: '', seconds: String(saved.seconds), image: '', exerciseId: exercise.id })] }); setActive(null); };

  const shownIndex = Math.min(shown, Math.max(0, slides.length - 1));

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start" summary={active ? SETS.find((entry) => entry.id === active)?.label : 'Your own routine'} openAlways openOnDesktop rememberAs="routine-start">
            <PresetGrid compact presets={SETS} active={active} hint="Pick a ready routine, then change, add or remove any step. Stretches come with pictures; your own steps can have a picture of your own or none." onPick={(id) => { const set = SETS.find((entry) => entry.id === id); if (!set) return; update({ rows: set.steps.map(makeRow) }); setActive(id); scroll(); }} />
          </MakerSection>
          <div ref={ref} className="scroll-mt-[69px]">
            <MakerSection step={2} title="Steps" summary={`${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`} openOnDesktop rememberAs="routine-steps">
              <RowsEditor
                bare
                title="Steps"
                columns={COLUMNS}
                rows={saved.rows}
                onChange={(rows) => { update({ rows }); setActive(null); }}
                blank={{ name: '', note: '', seconds: String(saved.seconds), image: '', exerciseId: '' }}
                addLabel="Add your own step"
                empty="Nothing here yet. Pick a quick start above, add a stretch or exercise with pictures, or add your own step."
                thumb={(row) => (row.exerciseId ? imageUrl(row.exerciseId, 0) : undefined)}
                bulk={{ keys: ['name', 'note', 'seconds'], hint: 'One step per line: name | cue | seconds. The cue and seconds are optional.', example: 'Mix the batter | Whisk until smooth | 120\nRest | Cover the bowl | 600' }}
                extra={<ExercisePicker startGroup="stretching" label="the routine" onPick={addFromLibrary} />}
              />
            </MakerSection>
          </div>
          <MakerSection step={3} title="Screen options" summary={`${saved.seconds} s a step · get ready ${saved.prepare} s${saved.sound ? ' · beep' : ''}`} openOnDesktop rememberAs="routine-screen">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <div className="grid gap-3 sm:grid-cols-2 md:col-span-2">
                <label className={LABEL}>Seconds for each new step<input type="number" inputMode="numeric" min={3} max={3600} value={saved.seconds} onChange={(event) => update({ seconds: Number(event.target.value) })} className={FIELD} /></label>
                <label className={LABEL}>Get ready (seconds)<input type="number" inputMode="numeric" min={0} max={120} value={saved.prepare} onChange={(event) => update({ prepare: Number(event.target.value) })} className={FIELD} /></label>
              </div>
              <div className="space-y-1">
                <label className={CHECK}><input type="checkbox" checked={saved.timer} onChange={(event) => update({ timer: event.target.checked })} className="h-4 w-4 accent-orange-700" />Show the big countdown</label>
                <label className={CHECK}><input type="checkbox" checked={saved.sound} onChange={(event) => update({ sound: event.target.checked })} className="h-4 w-4 accent-orange-700" />Soft beep at each change</label>
              </div>
              <ThemePicker name="routine-theme" value={saved.theme} onChange={(theme) => update({ theme })} />
              <SizePicker value={saved.sizes} onChange={(sizes) => update({ sizes })} />
              <div className="md:col-span-2"><LogoField logo={saved.logo} onChange={(logo) => update({ logo })} /></div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Each step shows its name, your cue, a picture if it has one, a countdown and the next step.',
            'Your routine is saved only in this browser.',
            'For exercises and stretches this is general information, not medical advice: move gently, never force a stretch and stop if something hurts.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<SlidePreview slide={slides[shownIndex]} theme={saved.theme} sizes={saved.sizes} timer={saved.timer} empty="Add a step to see the routine." />}
            page={{ index: shownIndex, count: slides.length, onChange: setShown }}
            summary={steps.length === 0 ? 'Add some steps to start.' : `${steps.length} ${steps.length === 1 ? 'step' : 'steps'}, about ${formatDuration(totalSeconds(slides))} in all.`}
            action={<ShowButton onClick={() => setPlaying(true)} disabled={steps.length === 0} label="Start routine" icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={<ConfirmButton label="Start again" onConfirm={() => { setSaved({ ...DEFAULTS }); setActive(SETS[0]!.id); setShown(0); }} disabled={active === SETS[0]!.id && !saved.logo} />}
          />
        )}
      />
      {playing && <TimedPlayer slides={slides} label="Step-by-step routine" showTimer={saved.timer} sound={saved.sound} theme={saved.theme} sizes={saved.sizes} logo={saved.logo || undefined} onClose={close} />}
    </>
  );
};

export default RoutineDisplay;
