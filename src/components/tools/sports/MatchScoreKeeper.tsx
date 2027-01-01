import React, { useMemo, useRef } from 'react';
import { Undo2 } from 'lucide-react';
import { SelectField } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerPreview, actionButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { GAME_POINTS, SCORE_SPORTS, matchView, rulesFor, sportInfo, type MatchSetup, type ScoreSportId, type Side } from '../../../lib/sports/scoring';
import { ConfirmButton } from '../shared/ConfirmButton';
import { FullscreenButton, useBoardKeys } from '../shared/FullscreenButton';
import { smallInput } from '../shared/toolStyles';

/** The scoring pad: a big tap target, since it is pressed during play. */
const pad = 'inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-orange-700 px-4 py-3 text-lg font-bold text-white hover:bg-orange-800 disabled:opacity-50';

interface Saved extends MatchSetup { names: [string, string] }
const DEFAULT: Saved = { sport: 'badminton', bestOf: 3, points: [], names: ['Player 1', 'Player 2'] };

const read = (value: unknown): Saved | null => {
  const v = value as Partial<Saved> | null;
  if (!v || !SCORE_SPORTS.some((sport) => sport.id === v.sport) || !Array.isArray(v.points) || !Array.isArray(v.names) || typeof v.bestOf !== 'number') return null;
  return { sport: v.sport as ScoreSportId, bestOf: v.bestOf, to: typeof v.to === 'number' && GAME_POINTS[v.sport as ScoreSportId]?.includes(v.to) ? v.to : undefined, points: v.points.filter((p): p is Side => p === 0 || p === 1), names: [String(v.names[0] ?? 'Player 1').slice(0, 24), String(v.names[1] ?? 'Player 2').slice(0, 24)] };
};

export const MatchScoreKeeper: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-score-keeper-v1', DEFAULT, read);
  const sport = sportInfo(saved.sport);
  const view = useMemo(() => matchView(saved), [saved]);
  const isTennis = saved.sport === 'tennis';
  const finishedNote = view.finished.map(([a, b], index) => `${isTennis ? 'Set' : sport.rules?.unit === 'set' ? 'Set' : 'Game'} ${index + 1}: ${a}-${b}`).join('  ·  ');
  const add = (side: Side) => { if (view.winner === null) setSaved({ ...saved, points: [...saved.points, side] }); };
  const undo = () => setSaved({ ...saved, points: saved.points.slice(0, -1) });
  const reset = () => setSaved({ ...saved, points: [] });
  const board = useRef<HTMLDivElement>(null);
  useBoardKeys(board, (key) => { if (key === 'ArrowLeft') add(0); else if (key === 'ArrowRight') add(1); else if (key === 'u') undo(); });
  const choose = (id: ScoreSportId) => { const next = sportInfo(id); setSaved({ ...saved, sport: id, bestOf: next.defaultBestOf, to: undefined, points: [] }); };

  const rules = rulesFor(saved.sport, saved.to), lengths = GAME_POINTS[saved.sport] ?? [];
  const rulesText = isTennis ? 'Points go 15, 30, 40 with deuce. Sets are to 6 games with a tie-break at 6-6.' : `Games to ${rules?.to}${rules?.decidingTo ? `, deciding set to ${rules.decidingTo}` : ''}, win by ${rules?.winBy}${rules?.cap ? `, capped at ${rules.cap}` : ''}.`;
  const starters = SCORE_SPORTS.map((entry) => ({ id: entry.id, label: entry.label, hint: entry.id === 'tennis' ? 'Points 15, 30, 40 with deuce, sets to 6 games.' : `Games to ${entry.rules?.to}, win by ${entry.rules?.winBy}, best of ${entry.defaultBestOf}.` }));
  const startAgain = () => setSaved(DEFAULT);
  const setName = (side: Side, value: string) => { const names: [string, string] = [saved.names[0], saved.names[1]]; names[side] = value; setSaved({ ...saved, names }); };

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={`order-2 lg:order-1 ${optionsColumn}`}>
          <MakerSection step={1} title="Quick start: pick the sport" summary={starterSummary(starters, saved.sport)} openAlways openOnDesktop rememberAs="score-start">
            <StarterChoices starters={starters} active={saved.sport} onPick={(id) => choose(id as ScoreSportId)} />
          </MakerSection>
          <MakerSection step={2} title="Players and match length" summary={`${saved.names[0]} v ${saved.names[1]} · ${saved.bestOf === 1 ? 'single game' : `best of ${saved.bestOf}`}${saved.to ? ` · to ${saved.to}` : ''}`} openAlways openOnDesktop rememberAs="score-setup">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {([0, 1] as const).map((side) => (
                <label key={side} className="block text-xs font-semibold text-slate-700">{side === 0 ? 'First player or team' : 'Second player or team'}
                  <input value={saved.names[side]} maxLength={24} onChange={(event) => setName(side, event.target.value)} className={smallInput} />
                </label>
              ))}
              <SelectField label="Match length" value={String(saved.bestOf)} onChange={(v) => setSaved({ ...saved, bestOf: Number(v), points: [] })} options={sport.bestOfChoices.map((n) => ({ value: String(n), label: n === 1 ? 'Single game' : `Best of ${n}` }))} />
              {lengths.length > 1 && <SelectField label={rules?.unit === 'set' ? 'Points in a set' : 'Points in a game'} value={String(saved.to ?? lengths[0])} onChange={(v) => setSaved({ ...saved, to: Number(v) === lengths[0] ? undefined : Number(v), points: [] })} options={lengths.map((n, index) => ({ value: String(n), label: index === 0 ? `${n}, the usual` : String(n) }))} />}
            </div>
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{rulesText}</p>
          </MakerSection>
          <ToolNotes folded items={[
            'The score is kept on this device, so it survives a closed tab. New match or Start again clears it.',
            'It does not keep track of who is serving.',
            'Full screen shows only the scoreboard, for a TV or tablet beside the court. Tap +1 point there, or press the left and right arrow keys.',
            'Nothing is sent anywhere.',
          ]} />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={view.heading}
            actions={(
              <div className="grid grid-cols-2 gap-2">
                {([0, 1] as const).map((side) => <button key={side} type="button" onClick={() => add(side)} disabled={view.winner !== null} aria-label={`Add a point for ${saved.names[side]}`} className={pad}>+1 point</button>)}
              </div>
            )}
            extras={<>
              <button type="button" onClick={undo} disabled={saved.points.length === 0} className={actionButton}><Undo2 className="h-4 w-4" aria-hidden="true" />Undo</button>
              <FullscreenButton target={board} />
              <ConfirmButton label="New match" confirmLabel="Tap again to start a new match" onConfirm={reset} disabled={saved.points.length === 0} />
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>
            </>}
          >
            <div ref={board} className="sb-board space-y-3 bg-[var(--theme-surface)]">
            <p className="sb-line text-center text-xs font-semibold uppercase tracking-wide text-slate-500" aria-live="polite">{view.heading}</p>
            <div className="grid grid-cols-2 gap-3">
              {([0, 1] as const).map((side) => (
                <div key={side} className="sb-card rounded-xl border border-slate-200 bg-white p-3 text-center">
                  <p className="sb-name truncate text-sm font-bold text-slate-800">{saved.names[side]}</p>
                  <p className="sb-score mt-2 text-6xl font-black tabular-nums leading-none text-slate-900" aria-label={`${saved.names[side]} score`}>{view.now[side]}</p>
                  <p className="sb-line mt-2 text-xs text-slate-600">{isTennis ? `Games ${view.inSet?.[side] ?? 0} · ` : ''}{sport.rules?.unit === 'set' || isTennis ? 'Sets' : 'Games'} {view.won[side]}</p>
                  <button type="button" onClick={() => add(side)} disabled={view.winner !== null} aria-label={`Add a point for ${saved.names[side]}`} className={`sb-only-big mt-3 ${pad.replace('inline-flex ', '')}`}>+1 point</button>
                </div>
              ))}
            </div>
            {view.winner !== null && <p role="status" className="sb-note rounded-lg bg-green-50 px-3 py-3 text-center text-base font-black text-green-800">{saved.names[view.winner]} wins the match {view.won[view.winner]}-{view.won[(1 - view.winner) as Side]}</p>}
            {view.winner === null && view.hint && <p role="status" className="sb-note rounded-lg bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-900">{view.hint}</p>}
            {finishedNote && <p className="sb-small text-center text-xs text-slate-600">{finishedNote}</p>}
            <p className="sb-only-big sb-keys">Keys: left and right arrow for a point · U undo</p>
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default MatchScoreKeeper;
