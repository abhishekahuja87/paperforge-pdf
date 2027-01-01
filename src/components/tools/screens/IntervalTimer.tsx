import React, { useCallback, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { bool, isRecord, num, str } from '../../../lib/screens/read';
import { buildIntervalSlides, clampInt, formatDuration, totalSeconds, type IntervalConfig } from '../../../lib/screens/timed';
import { readLook, type LookId } from '../../../lib/screens/timerLooks';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton, SlidePreview } from './ScreenLayout';
import { ConfirmButton } from '../shared/ConfirmButton';
import { LogoField } from './LogoField';
import { LookPicker } from './LookPicker';
import { PlanStrip } from './PlanStrip';
import { SizePicker } from './SizePicker';
import { readSizes, type ScreenSizes } from '../../../lib/screens/sizes';
import { PresetGrid, type Preset } from './PresetGrid';
import { TimedPlayer } from './TimedPlayer';
import { CHECK, FIELD, LABEL } from './ui';

interface Settings { prepare: number; work: number; rest: number; rounds: number; sets: number; setRest: number; names: string; sound: boolean; timer: boolean; logo: string; look: LookId; sizes: ScreenSizes }

interface IntervalPreset extends Preset { values: Partial<Settings>; names: string[] }
/** Each ready timer brings its own round names, so the screen is useful at once. They are only a start: edit or clear them. */
const PRESETS: IntervalPreset[] = [
  { id: 'tabata', label: 'Tabata', blurb: '20 seconds work, 10 seconds rest, 8 rounds.', values: { work: 20, rest: 10, rounds: 8, sets: 1 }, names: ['Jumping jacks', 'High knees', 'Squats', 'Mountain climbers', 'Burpees', 'Skaters', 'Push-ups', 'Fast feet'] },
  { id: 'hiit', label: 'HIIT', blurb: '40 seconds work, 20 seconds rest, 10 rounds.', values: { work: 40, rest: 20, rounds: 10, sets: 1 }, names: ['Squat jumps', 'Push-ups', 'High knees', 'Lunges', 'Burpees', 'Plank', 'Mountain climbers', 'Jumping jacks', 'Bicycle crunches', 'Skaters'] },
  { id: 'circuit', label: 'Circuit', blurb: '45 seconds each, 15 seconds rest, 6 stations, 2 sets.', values: { work: 45, rest: 15, rounds: 6, sets: 2, setRest: 60 }, names: ['Squats', 'Push-ups', 'Lunges', 'Plank', 'Mountain climbers', 'Jumping jacks'] },
  { id: 'emom', label: 'EMOM', blurb: 'Every minute on the minute: a new round every 60 seconds for 10 minutes.', values: { work: 60, rest: 0, rounds: 10, sets: 1 }, names: ['Burpees', 'Squats', 'Push-ups', 'Sit-ups', 'Lunges'] },
  { id: 'boxing', label: 'Boxing', blurb: '3 minute rounds, 1 minute rest, 5 rounds.', values: { work: 180, rest: 60, rounds: 5, sets: 1 }, names: ['Jab and cross', 'Hooks', 'Footwork', 'Heavy bag', 'Combinations'] },
  { id: 'study', label: 'Study', blurb: '25 minutes focus, 5 minutes break, 4 rounds.', values: { work: 1500, rest: 300, rounds: 4, sets: 1, prepare: 5 }, names: ['Maths', 'Science', 'English', 'Revision'] },
  { id: 'deep', label: 'Long focus', blurb: '50 minutes work, 10 minutes break, 3 rounds.', values: { work: 3000, rest: 600, rounds: 3, sets: 1, prepare: 5 }, names: ['First task', 'Second task', 'Third task'] },
  { id: 'warmup', label: 'Warm-up', blurb: '30 seconds each, 5 seconds to change, 8 moves.', values: { work: 30, rest: 5, rounds: 8, sets: 1 }, names: ['March on the spot', 'Arm circles', 'Side steps', 'Hip circles', 'Heel kicks', 'Torso twists', 'Slow squats', 'Ankle rolls'] },
  { id: 'kids', label: 'Kids’ movement break', blurb: '20 seconds each, 10 seconds rest, 6 fun moves, 3 minutes.', values: { work: 20, rest: 10, rounds: 6, sets: 1 }, names: ['Jump like a frog', 'Walk like a bear', 'Stand like a tree', 'Run on the spot', 'Star jumps', 'Shake it out'] },
  { id: 'speech', label: 'Debate or speeches', blurb: '3 minutes for each speaker, 30 seconds to change, 6 speakers.', values: { work: 180, rest: 30, rounds: 6, sets: 1 }, names: ['Speaker 1', 'Speaker 2', 'Speaker 3', 'Speaker 4', 'Speaker 5', 'Speaker 6'] },
  { id: 'meeting', label: 'Meeting, 5 topics', blurb: '10 minutes for each topic, no pause between them.', values: { work: 600, rest: 0, rounds: 5, sets: 1, prepare: 5 }, names: ['Last week', 'This week', 'Problems', 'Decisions', 'Who does what'] },
  { id: 'interview', label: 'Interviews or speed meeting', blurb: '5 minutes to talk, 1 minute to move, 8 rounds.', values: { work: 300, rest: 60, rounds: 8, sets: 1 }, names: ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6', 'Table 7', 'Table 8'] },
];

/** The timer a first-time visitor sees: HIIT, already filled in, so Start works at once. */
const HIIT = PRESETS.find((preset) => preset.id === 'hiit')!;
const DEFAULTS: Settings = { prepare: 10, work: 40, rest: 20, rounds: 10, sets: 1, setRest: 60, names: HIIT.names.join('\n'), sound: true, timer: true, logo: '', look: 'ring', sizes: readSizes(undefined) };
/** The ready timer whose numbers match the settings, so the right button stays marked after a reload. */
const matching = (settings: Settings): string | null => PRESETS.find((preset) => (Object.entries(preset.values) as Array<[keyof Settings, unknown]>).every(([key, value]) => settings[key] === value))?.id ?? null;

const readSettings = (value: unknown): Settings | null => (isRecord(value) ? {
  prepare: num(value.prepare, DEFAULTS.prepare), work: num(value.work, DEFAULTS.work), rest: num(value.rest, DEFAULTS.rest), rounds: num(value.rounds, DEFAULTS.rounds), sets: num(value.sets, DEFAULTS.sets),
  setRest: num(value.setRest, DEFAULTS.setRest), names: str(value.names), sound: bool(value.sound, true), timer: bool(value.timer, true), logo: str(value.logo), look: readLook(value.look), sizes: readSizes(value.sizes),
} : null);

export const IntervalTimer: React.FC = () => {
  const [s, setS] = usePersisted<Settings>('mdu-interval-v1', DEFAULTS, readSettings);
  const [playing, setPlaying] = useState(false);
  const close = useCallback(() => setPlaying(false), []);
  const [shown, setShown] = useState(0);

  const config: IntervalConfig = useMemo(() => ({
    prepare: clampInt(s.prepare, 0, 120, 10), work: clampInt(s.work, 3, 7200, 40), rest: clampInt(s.rest, 0, 3600, 20), rounds: clampInt(s.rounds, 1, 99, 8), sets: clampInt(s.sets, 1, 20, 1), setRest: clampInt(s.setRest, 0, 3600, 60),
    names: s.names.split(/\r?\n/),
  }), [s]);
  const slides = useMemo(() => buildIntervalSlides(config), [config]);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => { setS({ ...s, [key]: value }); };
  const pick = (id: string) => {
    const preset = PRESETS.find((entry) => entry.id === id);
    if (!preset) return;
    const rounds = preset.values.rounds ?? s.rounds;
    setS({ ...s, ...preset.values, names: preset.names.slice(0, rounds).join('\n') });
  };
  const number = (key: 'prepare' | 'work' | 'rest' | 'rounds' | 'sets' | 'setRest', label: string, min: number, max: number, hint?: string) => (
    <label className={`${LABEL} min-w-0`} title={hint}>{label}<input type="number" inputMode="numeric" min={min} max={max} value={s[key]} onChange={(event) => set(key, Number(event.target.value))} className={FIELD} /></label>
  );
  const summary = `${config.rounds * config.sets} work rounds, about ${formatDuration(totalSeconds(slides))} in all.`;

  const shownIndex = Math.min(shown, Math.max(0, slides.length - 1));
  const theme = s.look === 'clean' ? 'light' : 'dark';

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start: pick a ready timer" summary={PRESETS.find((preset) => preset.id === matching(s))?.label ?? 'Your own timer'} openAlways openOnDesktop rememberAs="interval-start">
            <PresetGrid compact presets={PRESETS} active={matching(s)} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title="Rounds and times" summary={`${config.work} s work · ${config.rest} s rest · ${config.rounds} rounds${config.sets > 1 ? ` × ${config.sets} sets` : ''}`} openOnDesktop rememberAs="interval-rounds">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div className="grid grid-cols-3 items-end gap-2">
                  {number('work', 'Work (s)', 3, 7200)}
                  {number('rest', 'Rest (s)', 0, 3600)}
                  {number('rounds', 'Rounds', 1, 99)}
                </div>
                <div className="grid grid-cols-3 items-end gap-2">
                  {number('sets', 'Sets', 1, 20)}
                  {number('setRest', 'Set rest (s)', 0, 3600, 'The pause between sets')}
                  {number('prepare', 'Get ready (s)', 0, 120, 'The countdown before the first round')}
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2"><label htmlFor="interval-names" className="text-xs font-bold text-stone-700">Round names (optional, one per line)</label>{s.names !== '' && <button type="button" onClick={() => set('names', '')} className="text-xs font-semibold text-stone-500 underline hover:text-orange-800">Clear</button>}</div>
                <textarea id="interval-names" rows={4} value={s.names} onChange={(event) => set('names', event.target.value)} placeholder={'Squats\nPush-ups\nPlank'} className={FIELD} />
              </div>
            </div>
          </MakerSection>
          <MakerSection step={3} title="Look and sound" summary={`${s.look}${s.sound ? ' · beeps' : ''}${s.timer ? ' · big countdown' : ''}`} openOnDesktop rememberAs="interval-look">
            <div className="space-y-3">
              <LookPicker value={s.look} onChange={(look) => setS({ ...s, look })} />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
                <label className={CHECK}><input type="checkbox" checked={s.sound} onChange={(event) => set('sound', event.target.checked)} className="h-4 w-4 accent-orange-700" />Beeps</label>
                <label className={CHECK}><input type="checkbox" checked={s.timer} onChange={(event) => set('timer', event.target.checked)} className="h-4 w-4 accent-orange-700" />Big countdown</label>
              </div>
              <SizePicker value={s.sizes} onChange={(sizes) => set('sizes', sizes)} show={['text', 'timer']} />
              <LogoField logo={s.logo} onChange={(value) => set('logo', value)} />
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Your timer is saved only in this browser.',
            'The timer fills the screen and keeps it awake; turn the volume up for beeps. Tap the screen, press space, or use the buttons to pause.',
            'Exercise at a level that suits you and stop if something hurts.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<SlidePreview slide={slides[shownIndex]} theme={theme} sizes={s.sizes} timer={s.timer} />}
            page={{ index: shownIndex, count: slides.length, onChange: setShown }}
            summary={summary}
            action={<ShowButton onClick={() => setPlaying(true)} label="Start timer" icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={(
              <div className="space-y-2">
                <PlanStrip slides={slides} />
                <ConfirmButton label="Start again" onConfirm={() => { setS({ ...DEFAULTS }); setShown(0); }} disabled={matching(s) === 'hiit' && s.names === DEFAULTS.names && !s.logo} />
              </div>
            )}
          />
        )}
      />
      {playing && <TimedPlayer slides={slides} label="Interval timer" showTimer={s.timer} sound={s.sound} theme={theme} look={s.look} sizes={s.sizes} logo={s.logo || undefined} onClose={close} />}
    </>
  );
};

export default IntervalTimer;
