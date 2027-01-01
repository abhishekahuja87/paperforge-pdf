import React, { useCallback, useState } from 'react';
import { Maximize, Minus, Plus, Trash2 } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTER_PACK from '../../../locales/packs/toolstarters.en.json';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton } from './ScreenLayout';
import { ConfirmButton } from '../shared/ConfirmButton';
import { beep } from '../../../lib/screens/beep';
import { bool, isRecord, num, str } from '../../../lib/screens/read';
import { clampScore, ordered, ranks, type Team } from '../../../lib/screens/scores';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { readTheme, type Theme } from '../../../lib/screens/timed';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { WHEEL_COLOURS } from '../../../lib/screens/wheel';
import { ThemePicker } from '../shared/ThemePicker';
import { LogoField } from './LogoField';
import { rowId } from './RowsEditor';
import { ScreenShell } from './ScreenShell';
import { SizePicker } from './SizePicker';
import { MEDIUM_SIZES, SIZE_FACTOR, readSize, type SizeId } from '../../../lib/screens/sizes';
import { CHECK, FIELD, LABEL, OUTLINE, SMALL_BUTTON } from './ui';

interface Saved { title: string; teams: Team[]; step: number; /** The score that wins; 0 for none. */ goal: number; sort: boolean; sound: boolean; theme: Theme; logo: string; textSize: SizeId }
const team = (name: string): Team => ({ id: rowId(), name, score: 0 });
const STARTERS = STARTER_PACK.scoreboard;
/** Four house teams are ready, so the board can go on screen at once. */
const defaults = (): Saved => ({ title: STARTERS[0]!.title, teams: STARTERS[0]!.teams.map(team), step: 1, goal: 0, sort: false, sound: true, theme: 'dark', logo: '', textSize: 'm' });
const DEFAULTS = defaults();
const readBase = (value: unknown): Omit<Saved, 'textSize'> | null => {
  if (!isRecord(value)) return null;
  const teams = Array.isArray(value.teams) ? value.teams.filter(isRecord).slice(0, 12).map((entry) => ({ id: str(entry.id) || rowId(), name: str(entry.name), score: clampScore(num(entry.score, 0)) })) : [];
  return { title: str(value.title, 'Scoreboard'), teams, step: Math.max(1, Math.min(1000, num(value.step, 1))), goal: Math.max(0, Math.min(99999, Math.round(num(value.goal, 0)))), sort: bool(value.sort, false), sound: bool(value.sound, true), theme: readTheme(value.theme), logo: str(value.logo) };
};
const read = (value: unknown): Saved | null => { const base = readBase(value); return base ? { ...base, textSize: readSize(isRecord(value) ? value.textSize : undefined) } : null; };
const MAX_TEAMS = 12;
const ordinal = (rank: number) => (rank === 1 ? '1st' : rank === 2 ? '2nd' : rank === 3 ? '3rd' : `${rank}th`);

/** A scoreboard for team games, quizzes and sports days. Tap a team to add points; show it big on the class or hall screen. */
export const Scoreboard: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-scores-v1', DEFAULTS, read);
  const [full, setFull] = useState(false);
  const close = useCallback(() => setFull(false), []);
  const { teams, step, goal } = saved;
  const won = goal > 0 ? teams.filter((entry) => entry.score >= goal) : [];
  const activeStarter = STARTERS.find((item) => item.step === step && item.goal === goal && item.sort === saved.sort && item.teams.length === teams.length && item.teams.every((name, index) => name === teams[index]?.name))?.id ?? '';
  const style = THEME_STYLES[saved.theme];
  const rank = ranks(teams);
  const shown = ordered(teams, saved.sort);

  const change = useCallback((id: string, by: number) => {
    setSaved((current) => ({ ...current, teams: current.teams.map((entry) => (entry.id === id ? { ...entry, score: clampScore(entry.score + by) } : entry)) }));
    const before = teams.find((entry) => entry.id === id)?.score ?? 0;
    const wins = goal > 0 && before < goal && before + by >= goal;
    if (saved.sound) { beep(wins ? 1046 : by > 0 ? 880 : 440, wins ? 500 : 90); }
  }, [setSaved, saved.sound, teams, goal]);
  const rename = (id: string, name: string) => setSaved({ ...saved, teams: teams.map((entry) => (entry.id === id ? { ...entry, name } : entry)) });
  const add = () => teams.length < MAX_TEAMS && setSaved({ ...saved, teams: [...teams, team(`Team ${teams.length + 1}`)] });
  /** A starter brings its names, points and order. Points already scored stay with the team in the same place. */
  const pickStarter = (id: string) => { const item = STARTERS.find((entry) => entry.id === id); if (item) setSaved({ ...saved, title: item.title, step: item.step, goal: item.goal, sort: item.sort, teams: item.teams.map((name, index) => ({ ...team(name), score: teams[index]?.score ?? 0 })) }); };

  const onKey = useCallback((event: KeyboardEvent) => {
    const digit = Number(event.key);
    if (Number.isInteger(digit) && digit >= 1 && digit <= 9) { const target = teams[digit - 1]; if (target) change(target.id, step); }
  }, [teams, change, step]);

  const bar = <p className="rounded-full bg-black/25 px-4 py-2 text-sm font-semibold text-white">Tap a team to add {step}. Keys 1 to {Math.min(9, teams.length) || 1} add too.</p>;

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS, activeStarter)} openAlways openOnDesktop rememberAs="scores-start">
            <StarterChoices starters={STARTERS} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Teams and scores" summary={`${teams.length} ${teams.length === 1 ? 'team' : 'teams'}`} openAlways openOnDesktop rememberAs="scores-teams">
            <div className="space-y-3">
              <ul className="space-y-2">
                {teams.map((entry, index) => (
                  <li key={entry.id} className="flex items-center gap-1.5 rounded-xl border border-stone-200 p-2">
                    <span aria-hidden="true" className="h-6 w-2 shrink-0 rounded-full" style={{ background: WHEEL_COLOURS[index % WHEEL_COLOURS.length] }} />
                    <input type="text" aria-label={`Name of team ${index + 1}`} value={entry.name} onChange={(event) => rename(entry.id, event.target.value)} className={`${FIELD} min-w-0 flex-1`} />
                    <button type="button" aria-label={`Take ${step} from ${entry.name}`} onClick={() => change(entry.id, -step)} className={SMALL_BUTTON}><Minus className="h-4 w-4" aria-hidden="true" /></button>
                    <span className="w-12 shrink-0 text-center text-xl font-black tabular-nums text-stone-900" aria-label={`${entry.name} score`}>{entry.score}</span>
                    <button type="button" aria-label={`Add ${step} to ${entry.name}`} onClick={() => change(entry.id, step)} className={SMALL_BUTTON}><Plus className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" aria-label={`Remove ${entry.name}`} onClick={() => setSaved({ ...saved, teams: teams.filter((item) => item.id !== entry.id) })} className={SMALL_BUTTON}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={add} disabled={teams.length >= MAX_TEAMS} className={OUTLINE}><Plus className="h-4 w-4" aria-hidden="true" />Add a team</button>
            </div>
          </MakerSection>
          <MakerSection step={3} title="Board options" summary={`${saved.title.trim() || 'Scoreboard'} · ${step} a tap${goal ? ` · first to ${goal}` : ''}${saved.sort ? ' · highest first' : ''}`} openOnDesktop rememberAs="scores-options">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <label className={LABEL}>Heading<input type="text" value={saved.title} onChange={(event) => setSaved({ ...saved, title: event.target.value })} className={FIELD} /></label>
              <label className={LABEL}>Points for each tap<input type="number" inputMode="numeric" min={1} max={1000} value={step} onChange={(event) => setSaved({ ...saved, step: Math.max(1, Math.min(1000, Math.round(Number(event.target.value)) || 1)) })} className={FIELD} /></label>
              <label className={LABEL}>Score that wins (0 for none)<input type="number" inputMode="numeric" min={0} max={99999} value={goal} onChange={(event) => setSaved({ ...saved, goal: Math.max(0, Math.min(99999, Math.round(Number(event.target.value)) || 0)) })} className={FIELD} /></label>
              <div className="space-y-1">
                <label className={CHECK}><input type="checkbox" checked={saved.sort} onChange={(event) => setSaved({ ...saved, sort: event.target.checked })} className="h-4 w-4 accent-orange-700" />Show the highest score first</label>
                <label className={CHECK}><input type="checkbox" checked={saved.sound} onChange={(event) => setSaved({ ...saved, sound: event.target.checked })} className="h-4 w-4 accent-orange-700" />Small beep for each point</label>
              </div>
              <ThemePicker name="scores-theme" value={saved.theme} onChange={(theme) => setSaved({ ...saved, theme })} />
              <SizePicker value={{ ...MEDIUM_SIZES, text: saved.textSize }} onChange={(sizes) => setSaved({ ...saved, textSize: sizes.text })} show={['text']} />
              <div className="md:col-span-2"><LogoField logo={saved.logo} onChange={(logo) => setSaved({ ...saved, logo })} /></div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            `Up to ${MAX_TEAMS} teams. Teams on the same score share a place.`,
            'With a winning score, the team that reaches it is marked as the winner. You can play on.',
            'On the big screen tap a team to add points, or press keys 1 to 9.',
            'The scores are saved only in this browser, so a refresh keeps them. Nothing is sent anywhere.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={(
              <div className={`flex h-full flex-col gap-[2cqw] p-[3cqw] ${style.surface}`}>
                <p className="text-center font-black leading-tight" style={{ fontSize: '5cqw' }}>{saved.title.trim() || 'Scoreboard'}</p>
                {shown.length === 0 ? <p className="m-auto text-xs opacity-80">Add a team to see the board.</p> : (
                  <ul className={`m-auto grid w-full gap-[1.5cqw] ${shown.length > 4 ? 'grid-cols-3' : shown.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {shown.slice(0, 9).map((entry) => {
                      const index = teams.findIndex((item) => item.id === entry.id);
                      const first = rank[entry.id] === 1 && entry.score !== 0;
                      return (
                        <li key={entry.id} className={`rounded-[1.5cqw] border p-[1cqw] text-center ${first ? style.now : style.card}`} style={{ borderLeftColor: WHEEL_COLOURS[index % WHEEL_COLOURS.length], borderLeftWidth: '1.2cqw' }}>
                          <span className="block truncate font-bold" style={{ fontSize: '3cqw' }}>{entry.name || `Team ${index + 1}`}</span>
                          <span className="block font-black leading-none tabular-nums" style={{ fontSize: shown.length > 4 ? '6cqw' : '9cqw' }}>{entry.score}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
            summary={teams.length === 0 ? 'Pick a quick start or add a team.' : won.length ? <>{won.length === 1 ? 'Winner' : 'Winners'}: <strong>{won.map((entry) => entry.name).join(', ')}</strong></> : 'Change the scores here or tap the teams on the big screen.'}
            action={<ShowButton onClick={() => setFull(true)} disabled={teams.length === 0} label="Show on the big screen" icon={<Maximize className="h-4 w-4" aria-hidden="true" />} />}
            extras={<div className="flex flex-wrap justify-between gap-2"><ConfirmButton label="Reset scores" onConfirm={() => setSaved({ ...saved, teams: teams.map((entry) => ({ ...entry, score: 0 })) })} disabled={teams.every((entry) => entry.score === 0)} /><ConfirmButton label="Start again" onConfirm={() => setSaved(defaults())} disabled={activeStarter === STARTERS[0]!.id && teams.every((entry) => entry.score === 0) && saved.title === STARTERS[0]!.title && !saved.logo} /></div>}
          />
        )}
      />
      {full && (
        <ScreenShell surface={style.surface} label="Scoreboard" onClose={close} bar={bar} onKey={onKey} logo={saved.logo || undefined} scale={SIZE_FACTOR[saved.textSize]}>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 sm:px-10">
            <h2 className="text-center text-[clamp(1.6rem,4.5vw,3.6rem)] font-black leading-tight">{saved.title.trim() || 'Scoreboard'}</h2>
            <ul className={`m-auto grid w-full max-w-6xl gap-3 ${shown.length > 4 ? 'grid-cols-2 lg:grid-cols-3' : shown.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
              {shown.map((entry) => {
                const index = teams.findIndex((item) => item.id === entry.id);
                const first = rank[entry.id] === 1 && entry.score !== 0;
                return (
                  <li key={entry.id} className={`flex flex-col items-center rounded-3xl border-2 p-3 text-center ${first ? style.now : style.card}`} style={{ borderLeftColor: WHEEL_COLOURS[index % WHEEL_COLOURS.length], borderLeftWidth: 12 }}>
                    <button type="button" onClick={() => change(entry.id, step)} aria-label={`Add ${step} to ${entry.name}`} className="w-full rounded-2xl py-1">
                      <span className="block break-words text-[clamp(1.2rem,3.4vw,2.6rem)] font-bold leading-tight">{entry.name || `Team ${index + 1}`}{saved.sort && entry.score !== 0 && <span className="ml-2 text-[0.6em] opacity-80">{ordinal(rank[entry.id]!)}</span>}{goal > 0 && entry.score >= goal && <span className="ml-2 inline-block rounded-full bg-white px-3 py-0.5 align-middle text-[0.5em] font-black text-green-800">WINNER</span>}</span>
                      <span className="block text-[clamp(3.5rem,12vw,9rem)] font-black leading-none tabular-nums">{entry.score}</span>
                    </button>
                    <button type="button" onClick={() => change(entry.id, -step)} aria-label={`Take ${step} from ${entry.name}`} className={`mt-1 flex h-10 w-16 items-center justify-center rounded-full ${style.btn}`}><Minus className="h-5 w-5" aria-hidden="true" /></button>
                  </li>
                );
              })}
            </ul>
          </div>
        </ScreenShell>
      )}
    </>
  );
};

export default Scoreboard;
