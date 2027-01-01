import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, Undo2 } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { MakerPreview, actionButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { beep } from '../../../lib/screens/beep';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { QUICK_GAMES, clockText, elapsed, gameInfo, leader, totals, type Entry, type Side } from '../../../lib/sports/quickScore';
import { ConfirmButton } from '../shared/ConfirmButton';
import { FullscreenButton } from '../shared/FullscreenButton';
import { smallInput } from '../shared/toolStyles';

/** A scoring pad: a big tap target, since it is pressed during play. */
const pad = 'inline-flex min-h-10 items-center justify-center rounded-lg bg-orange-700 px-2 py-3 text-lg font-bold text-white hover:bg-orange-800 disabled:opacity-50';

type ClockMode = 'up' | 'down';
interface Saved { clock: ClockMode; minutes: number; game: string; names: [string, string]; log: Entry[]; period: number; fouls: [number, number]; banked: number; startedAt: number | null }
const DEFAULT: Saved = { clock: 'up', minutes: 10, game: 'basketball', names: ['Home', 'Away'], log: [], period: 0, fouls: [0, 0], banked: 0, startedAt: null };

const cleanMinutes = (value: unknown): number => Math.max(1, Math.min(120, Math.round(Number(value)) || 10));

const read = (value: unknown): Saved | null => {
  const v = value as Partial<Saved> | null;
  if (!v || typeof v.game !== 'string' || !Array.isArray(v.log) || !Array.isArray(v.names)) return null;
  const log = v.log.filter((e): e is Entry => !!e && (e.side === 0 || e.side === 1) && typeof e.points === 'number').slice(0, 3000);
  const fouls = Array.isArray(v.fouls) ? [Math.max(0, Number(v.fouls[0]) || 0), Math.max(0, Number(v.fouls[1]) || 0)] as [number, number] : [0, 0] as [number, number];
  return { clock: v.clock === 'down' ? 'down' : 'up', minutes: cleanMinutes(v.minutes ?? gameInfo(v.game).minutes), game: gameInfo(v.game).id, names: [String(v.names[0] ?? 'Home').slice(0, 20), String(v.names[1] ?? 'Away').slice(0, 20)], log, period: Math.max(0, Math.floor(Number(v.period) || 0)), fouls, banked: Math.max(0, Number(v.banked) || 0), startedAt: typeof v.startedAt === 'number' ? v.startedAt : null };
};

export const QuickScoreboard: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-quick-scoreboard-v1', DEFAULT, read);
  const [now, setNow] = useState(() => Date.now());
  const board = useRef<HTMLDivElement>(null);
  const game = gameInfo(saved.game);
  const score = useMemo(() => totals(saved.log), [saved.log]);
  const ahead = leader(score);
  const running = saved.startedAt !== null;
  const period = game.periods[Math.min(saved.period, game.periods.length - 1)];

  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  const down = saved.clock === 'down', length = saved.minutes * 60;
  const played = elapsed(saved.banked, saved.startedAt, now), shownTime = down ? Math.ceil(Math.max(0, length - played)) : played, timeUp = down && played >= length;
  // A countdown stops by itself at zero and sounds once.
  useEffect(() => {
    if (!down || !running || played < length) return;
    setSaved((current) => ({ ...current, banked: length, startedAt: null }));
    beep(660, 1200);
  }, [down, running, played, length, setSaved]);

  const add = (side: Side, points: number) => setSaved({ ...saved, log: [...saved.log, { side, points }] });
  const setName = (side: Side, value: string) => { const names: [string, string] = [saved.names[0], saved.names[1]]; names[side] = value; setSaved({ ...saved, names }); };
  const setFouls = (side: Side, change: number) => { const fouls: [number, number] = [saved.fouls[0], saved.fouls[1]]; fouls[side] = Math.max(0, fouls[side] + change); setSaved({ ...saved, fouls }); };
  const toggleClock = () => {
    if (timeUp) return;
    const t = Date.now();
    setNow(t);
    setSaved(running ? { ...saved, banked: elapsed(saved.banked, saved.startedAt, t), startedAt: null } : { ...saved, startedAt: t });
  };
  const newGame = () => setSaved({ ...DEFAULT, clock: saved.clock, minutes: saved.minutes, game: saved.game, names: saved.names });
  const choose = (id: string) => setSaved({ ...DEFAULT, clock: saved.clock, minutes: gameInfo(id).minutes, game: id, names: saved.names });

  const starters = QUICK_GAMES.map((entry) => ({ id: entry.id, label: entry.label, hint: entry.help }));
  const startAgain = () => setSaved(DEFAULT);

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={`order-2 lg:order-1 ${optionsColumn}`}>
          <MakerSection step={1} title="Quick start: pick the game" summary={starterSummary(starters, game.id)} openAlways openOnDesktop rememberAs="qscore-start">
            <StarterChoices starters={starters} active={game.id} onPick={choose} />
          </MakerSection>
          <MakerSection step={2} title="Teams and period" summary={`${saved.names[0]} v ${saved.names[1]} · ${period}`} openAlways openOnDesktop rememberAs="qscore-teams">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
              {([0, 1] as const).map((side) => (
                <label key={side} className="block text-xs font-semibold text-slate-700">{side === 0 ? 'Home team' : 'Away team'}
                  <input value={saved.names[side]} maxLength={20} onChange={(event) => setName(side, event.target.value)} className={smallInput} />
                </label>
              ))}
              <label className="block text-xs font-semibold text-slate-700">Period
                <select value={saved.period} onChange={(event) => setSaved({ ...saved, period: Number(event.target.value), ...(down ? { banked: 0, startedAt: null } : {}) })} className={smallInput}>
                  {game.periods.map((name, index) => <option key={name} value={index}>{name}</option>)}
                </select>
              </label>
            </div>
          </MakerSection>
          <MakerSection step={3} title="Clock" summary={down ? `Counts down from ${saved.minutes} minutes` : 'Counts up'} openOnDesktop rememberAs="qscore-clock">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">The clock
                <select value={saved.clock} onChange={(event) => setSaved({ ...saved, clock: event.target.value === 'down' ? 'down' : 'up', banked: 0, startedAt: null })} className={smallInput}><option value="up">Counts up from 0</option><option value="down">Counts down and rings at 0</option></select>
              </label>
              {down && <label className="block text-xs font-semibold text-slate-700">Minutes in one period
                <input type="number" inputMode="numeric" min={1} max={120} value={saved.minutes || ''} onChange={(event) => setSaved({ ...saved, minutes: Math.max(0, Math.min(120, Math.round(Number(event.target.value)) || 0)), banked: 0, startedAt: null })} onBlur={() => setSaved({ ...saved, minutes: cleanMinutes(saved.minutes) })} className={smallInput} />
              </label>}
            </div>
          </MakerSection>
          <ToolNotes folded items={[game.help, 'A new period sets the countdown back to the full time. Changing the kind of clock sets it to the start.', 'The score, names and clock are saved on this device, so they are still here if you close the page. New game or Start again clears them.', 'Full screen shows only the scoreboard, for a phone or TV beside the court.']} />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${game.label} · ${period}`}
            actions={(
              <div className="flex gap-2">
                <button type="button" onClick={toggleClock} disabled={timeUp || (down && !saved.minutes)} className={`${actionButton} flex-1 justify-center`}>{running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}{running ? 'Pause clock' : timeUp ? 'Time is up' : 'Start clock'}</button>
                <FullscreenButton target={board} />
              </div>
            )}
            extras={<>
              <button type="button" onClick={() => setSaved({ ...saved, log: saved.log.slice(0, -1) })} disabled={saved.log.length === 0} className={actionButton}><Undo2 className="h-4 w-4" aria-hidden="true" />Undo</button>
              <button type="button" onClick={() => setSaved({ ...saved, banked: 0, startedAt: null })} disabled={!running && saved.banked === 0} className={actionButton}>Reset clock</button>
              <ConfirmButton label="New game" confirmLabel="Tap again to start a new game" onConfirm={newGame} disabled={saved.log.length === 0 && saved.banked === 0 && !running && saved.fouls[0] === 0 && saved.fouls[1] === 0} />
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>
            </>}
          >
            <div ref={board} className="sb-board space-y-3 bg-[var(--theme-surface)] p-1">
              <div className="flex flex-wrap items-center justify-center gap-3 text-center">
                <span className="sb-line sb-box rounded-lg bg-slate-100 px-3 py-1 text-sm font-bold text-slate-800">{period}</span>
                <span className={`sb-clock text-3xl font-black tabular-nums ${timeUp ? 'text-red-700' : 'text-slate-900'}`} aria-label="Game clock">{clockText(shownTime)}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {([0, 1] as const).map((side) => (
                  <div key={side} className={`sb-card rounded-xl border bg-white p-3 text-center ${ahead === side ? 'sb-lead border-orange-700' : 'border-slate-200'}`}>
                    <p className="sb-name truncate text-sm font-bold text-slate-800">{saved.names[side]}</p>
                    <p className="sb-score mt-2 text-7xl font-black tabular-nums leading-none text-slate-900" aria-label={`${saved.names[side]} score`} aria-live="polite">{score[side]}</p>
                    <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${game.buttons.length}, minmax(0, 1fr))` }}>
                      {game.buttons.map((points) => <button key={points} type="button" onClick={() => add(side, points)} aria-label={`Add ${points} to ${saved.names[side]}`} className={pad}>+{points}</button>)}
                    </div>
                    {game.fouls && (
                      <p className="sb-small mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-slate-700">
                        Fouls
                        <button type="button" onClick={() => setFouls(side, -1)} aria-label={`Remove a foul from ${saved.names[side]}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200"><Minus className="h-4 w-4" aria-hidden="true" /></button>
                        <span className="sb-line min-w-6 text-base font-black text-slate-900">{saved.fouls[side]}</span>
                        <button type="button" onClick={() => setFouls(side, 1)} aria-label={`Add a foul to ${saved.names[side]}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200"><Plus className="h-4 w-4" aria-hidden="true" /></button>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default QuickScoreboard;
