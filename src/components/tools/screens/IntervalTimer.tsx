import React, { useCallback, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { calcCard, Note } from '../../common/CalcKit';
import { bool, isRecord, num, str } from '../../../lib/screens/read';
import { buildIntervalSlides, clampInt, formatDuration, totalSeconds, type IntervalConfig } from '../../../lib/screens/timed';
import { readLook, type LookId } from '../../../lib/screens/timerLooks';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { LogoField } from './LogoField';
import { LookPicker } from './LookPicker';
import { PlanStrip } from './PlanStrip';
import { PresetGrid, type Preset } from './PresetGrid';
import { TimedPlayer } from './TimedPlayer';
import { CHECK, FIELD, LABEL, ORANGE } from './ui';

interface Settings { prepare: number; work: number; rest: number; rounds: number; sets: number; setRest: number; names: string; sound: boolean; timer: boolean; logo: string; look: LookId; compact: boolean }
const DEFAULTS: Settings = { prepare: 10, work: 40, rest: 20, rounds: 8, sets: 1, setRest: 60, names: '', sound: true, timer: true, logo: '', look: 'ring', compact: typeof window !== 'undefined' && window.innerWidth < 640 };

interface IntervalPreset extends Preset { values: Partial<Settings>; names: string[] }
/** Each ready timer brings its own round names, so the screen is useful at once. They are only a start: edit or clear them. */
const PRESETS: IntervalPreset[] = [
  { id: 'tabata', label: 'Tabata', blurb: '20 seconds work, 10 seconds rest, 8 rounds.', values: { work: 20, rest: 10, rounds: 8, sets: 1 }, names: ['Jumping jacks', 'High knees', 'Squats', 'Mountain climbers', 'Burpees', 'Skaters', 'Push-ups', 'Fast feet'] },
  { id: 'hiit', label: 'HIIT', blurb: '40 seconds work, 20 seconds rest, 10 rounds.', values: { work: 40, rest: 20, rounds: 10, sets: 1 }, names: ['Squat jumps', 'Push-ups', 'High knees', 'Lunges', 'Burpees', 'Plank', 'Mountain climbers', 'Jumping jacks', 'Bicycle crunches', 'Skaters'] },
  { id: 'circuit', label: 'Circuit', blurb: '45 seconds each, 15 seconds rest, 6 stations, 2 sets.', values: { work: 45, rest: 15, rounds: 6, sets: 2, setRest: 60 }, names: ['Squats', 'Push-ups', 'Lunges', 'Plank', 'Mountain climbers', 'Jumping jacks'] },
  { id: 'emom', label: 'Every minute (EMOM)', blurb: 'A new round every 60 seconds for 10 minutes.', values: { work: 60, rest: 0, rounds: 10, sets: 1 }, names: ['Burpees', 'Squats', 'Push-ups', 'Sit-ups', 'Lunges'] },
  { id: 'boxing', label: 'Boxing rounds', blurb: '3 minute rounds, 1 minute rest, 5 rounds.', values: { work: 180, rest: 60, rounds: 5, sets: 1 }, names: ['Jab and cross', 'Hooks', 'Footwork', 'Heavy bag', 'Combinations'] },
  { id: 'study', label: 'Study sprints', blurb: '25 minutes focus, 5 minutes break, 4 rounds.', values: { work: 1500, rest: 300, rounds: 4, sets: 1, prepare: 5 }, names: ['Maths', 'Science', 'English', 'Revision'] },
];

const readSettings = (value: unknown): Settings | null => (isRecord(value) ? {
  prepare: num(value.prepare, DEFAULTS.prepare), work: num(value.work, DEFAULTS.work), rest: num(value.rest, DEFAULTS.rest), rounds: num(value.rounds, DEFAULTS.rounds), sets: num(value.sets, DEFAULTS.sets),
  setRest: num(value.setRest, DEFAULTS.setRest), names: str(value.names), sound: bool(value.sound, true), timer: bool(value.timer, true), logo: str(value.logo), look: readLook(value.look), compact: bool(value.compact, DEFAULTS.compact),
} : null);

export const IntervalTimer: React.FC = () => {
  const [s, setS] = usePersisted<Settings>('mdu-interval-v1', DEFAULTS, readSettings);
  const [active, setActive] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const close = useCallback(() => setPlaying(false), []);

  const config: IntervalConfig = useMemo(() => ({
    prepare: clampInt(s.prepare, 0, 120, 10), work: clampInt(s.work, 3, 7200, 40), rest: clampInt(s.rest, 0, 3600, 20), rounds: clampInt(s.rounds, 1, 99, 8), sets: clampInt(s.sets, 1, 20, 1), setRest: clampInt(s.setRest, 0, 3600, 60),
    names: s.names.split(/\r?\n/),
  }), [s]);
  const slides = useMemo(() => buildIntervalSlides(config), [config]);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => { setS({ ...s, [key]: value }); setActive(null); };
  const pick = (id: string) => {
    const preset = PRESETS.find((entry) => entry.id === id);
    if (!preset) return;
    const rounds = preset.values.rounds ?? s.rounds;
    setS({ ...s, ...preset.values, names: preset.names.slice(0, rounds).join('\n') });
    setActive(id);
  };
  const compact = s.compact;
  const number = (key: 'prepare' | 'work' | 'rest' | 'rounds' | 'sets' | 'setRest', label: string, min: number, max: number) => (
    <label className={`${LABEL} min-w-0`}>{label}<input type="number" inputMode="numeric" min={min} max={max} value={s[key]} onChange={(event) => set(key, Number(event.target.value))} className={FIELD} /></label>
  );
  const summary = `${config.rounds * config.sets} work rounds, about ${formatDuration(totalSeconds(slides))} in all.`;
  const names = (
    <div className="space-y-1">
      <label className={LABEL}>Names for each round (filled in by the choice above, change them if you like)
        <textarea rows={4} value={s.names} onChange={(event) => set('names', event.target.value)} placeholder={'Squats\nPush-ups\nPlank'} className={FIELD} />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
        <span>One per line. They repeat if there are fewer names than rounds.</span>
        {s.names !== '' && <button type="button" onClick={() => set('names', '')} className="font-semibold text-orange-800 underline">Clear names</button>}
      </div>
    </div>
  );
  const switches = (
    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
      <label className={CHECK}><input type="checkbox" checked={s.sound} onChange={(event) => set('sound', event.target.checked)} className="h-4 w-4 accent-orange-700" />Beep for the last 3 seconds and at each change</label>
      <label className={CHECK}><input type="checkbox" checked={s.timer} onChange={(event) => set('timer', event.target.checked)} className="h-4 w-4 accent-orange-700" />Show the big countdown</label>
    </div>
  );
  const logo = <LogoField logo={s.logo} onChange={(value) => set('logo', value)} label="Logo or picture in the corner (optional, for example your gym)" />;
  const view = (
    <button type="button" aria-pressed={compact} onClick={() => setS({ ...s, compact: !compact })} className="rounded-full border border-stone-200 bg-white px-3 py-1 text-[11px] font-bold text-stone-700 hover:border-orange-300">{compact ? 'Compact view · show all options' : 'Full view · use compact'}</button>
  );
  const start = <button type="button" onClick={() => setPlaying(true)} className={`${ORANGE} ${compact ? 'w-full shadow-lg' : ''}`}><Play className="h-4 w-4" aria-hidden="true" />Start timer</button>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className={`${calcCard} space-y-4`}>
        <PresetGrid compact={compact} presets={PRESETS} active={active} hint="Pick a ready timer. It fills in the numbers and the round names, then change anything below." onPick={pick} onClear={() => { setS({ ...DEFAULTS, logo: s.logo, compact: s.compact }); setActive(null); }} clearLabel="Reset to the starting values" />
      </section>
      <section className={`${calcCard} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-black text-stone-900">Your timer</h2>{view}</div>
        {compact ? (
          <>
            <div className="grid grid-cols-3 items-end gap-2">
              {number('work', 'Work (s)', 3, 7200)}
              {number('rest', 'Rest (s)', 0, 3600)}
              {number('rounds', 'Rounds', 1, 99)}
            </div>
            <p className="rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-900">{summary}</p>
            <PlanStrip slides={slides} />
            <LookPicker value={s.look} onChange={(look) => setS({ ...s, look })} />
            <details className="rounded-xl border border-stone-200 bg-white">
              <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-bold text-stone-900 [&::-webkit-details-marker]:hidden">More options: sets, names, sound, logo</summary>
              <div className="space-y-3 border-t border-stone-200 p-3">
                <div className="grid grid-cols-3 items-end gap-2">
                  {number('sets', 'Sets', 1, 20)}
                  {number('setRest', 'Set rest (s)', 0, 3600)}
                  {number('prepare', 'Get ready (s)', 0, 120)}
                </div>
                <p className="-mt-1 text-[11px] text-stone-500">Set rest is the pause between sets. Get ready is the countdown before the first round. All in seconds.</p>
                {names}
                {switches}
                {logo}
              </div>
            </details>
            <div className="sticky bottom-3 z-10">{start}</div>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {number('work', 'Work (seconds)', 3, 7200)}
              {number('rest', 'Rest (seconds, 0 for none)', 0, 3600)}
              {number('rounds', 'Rounds', 1, 99)}
              {number('sets', 'Sets', 1, 20)}
              {number('setRest', 'Rest between sets (seconds)', 0, 3600)}
              {number('prepare', 'Get ready (seconds)', 0, 120)}
            </div>
            {names}
            <LookPicker value={s.look} onChange={(look) => setS({ ...s, look })} />
            {switches}
            {logo}
            <p className="text-sm font-semibold text-stone-800">{summary}</p>
            <PlanStrip slides={slides} />
            {start}
          </>
        )}
        <Note>The screen is green for work, blue for rest and orange while you get ready in the colour looks; the other looks use the same colours in their own way. Your settings are saved only in this browser. The timer fills the screen and tries to keep it awake; the sound needs the volume on. Use the arrow keys, space bar or the buttons to skip, pause and close. Exercise at a level that suits you and stop if something hurts.</Note>
      </section>
      {playing && <TimedPlayer slides={slides} label="Interval timer" showTimer={s.timer} sound={s.sound} theme={s.look === 'clean' ? 'light' : 'dark'} look={s.look} logo={s.logo || undefined} onClose={close} />}
    </div>
  );
};

export default IntervalTimer;
