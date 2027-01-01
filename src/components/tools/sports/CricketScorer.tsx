import React, { useMemo, useRef, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { NumberField, SelectField } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerPreview, actionButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { ballLabel, chaseView, inningsView, overHistory, projected, type Ball, type BallKind } from '../../../lib/sports/cricketScoring';
import { ConfirmButton } from '../shared/ConfirmButton';
import { FullscreenButton, useBoardKeys } from '../shared/FullscreenButton';
import { chipClass, smallInput } from '../shared/toolStyles';

interface Saved { balls: Ball[]; oversLimit: number; target: number; /** Players in a team, 2 to 11. */ players: number; /** The one who stays may bat alone, so every wicket counts. */ lastMan: boolean; names: [string, string]; first: { runs: number; wickets: number; overs: string } | null }
const DEFAULT: Saved = { balls: [], oversLimit: 0, target: 0, players: 11, lastMan: false, names: ['', ''], first: null };

const KINDS = ['ok', 'wd', 'nb', 'bye', 'lb'] as const;
const read = (value: unknown): Saved | null => {
  const v = value as Partial<Saved> | null;
  if (!v || !Array.isArray(v.balls)) return null;
  const balls = v.balls.filter((b): b is Ball => !!b && (KINDS as readonly string[]).includes(b.kind) && typeof b.runs === 'number' && typeof b.wicket === 'boolean').slice(0, 3000);
  const first = v.first && typeof v.first.runs === 'number' ? { runs: v.first.runs, wickets: Number(v.first.wickets) || 0, overs: String(v.first.overs ?? '') } : null;
  return { balls, oversLimit: Math.max(0, Math.min(90, Number(v.oversLimit) || 0)), target: Math.max(0, Number(v.target) || 0), players: Math.max(2, Math.min(11, Math.round(Number(v.players)) || 11)), lastMan: v.lastMan === true, names: [String(v.names?.[0] ?? '').slice(0, 24), String(v.names?.[1] ?? '').slice(0, 24)], first };
};

const MODIFIERS: Array<{ id: BallKind; label: string; hint: string }> = [
  { id: 'ok', label: 'Normal', hint: 'Tap the runs scored off the bat.' },
  { id: 'wd', label: 'Wide', hint: 'The wide counts 1 run. Tap 0 for a plain wide, or the extra runs run.' },
  { id: 'nb', label: 'No-ball', hint: 'The no-ball counts 1 run. Tap 0, or the runs scored off the bat. The next ball is a free hit.' },
  { id: 'bye', label: 'Bye', hint: 'Tap the byes run. The ball counts.' },
  { id: 'lb', label: 'Leg bye', hint: 'Tap the leg byes run. The ball counts.' },
];
const RUN_BUTTONS = [0, 1, 2, 3, 4, 6];
const OVER_CHOICES = [{ value: '0', label: 'No limit' }, ...[2, 5, 6, 8, 10, 15, 20, 30, 40, 50].map((n) => ({ value: String(n), label: `${n} overs` }))];

const tone = (ball: Ball): string => (ball.wicket ? 'bg-red-50 text-red-800' : ball.kind === 'ok' && (ball.runs === 4 || ball.runs === 6) ? 'bg-orange-100 text-orange-900' : ball.kind !== 'ok' && ball.kind !== 'bye' && ball.kind !== 'lb' ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-800');

export const CricketScorer: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-cricket-scorer-v1', DEFAULT, read);
  const [modifier, setModifier] = useState<BallKind>('ok');
  const board = useRef<HTMLDivElement>(null);
  const wicketLimit = saved.players - (saved.lastMan ? 0 : 1);
  const view = useMemo(() => inningsView(saved.balls, saved.oversLimit, wicketLimit), [saved.balls, saved.oversLimit, wicketLimit]);
  const batting = saved.names[saved.first ? 1 : 0].trim();
  const chase = useMemo(() => (saved.target > 0 ? chaseView(view, saved.target, saved.oversLimit) : null), [view, saved.target, saved.oversLimit]);
  const finished = view.over || (chase?.won ?? false);
  const history = useMemo(() => overHistory(saved.balls).reverse(), [saved.balls]);
  const proj = projected(view, saved.oversLimit);
  const hint = MODIFIERS.find((entry) => entry.id === modifier)?.hint ?? '';

  const add = (runs: number, wicket = false) => {
    if (finished) return;
    setSaved({ ...saved, balls: [...saved.balls, { kind: modifier, runs: wicket ? 0 : runs, wicket }] });
    setModifier('ok');
  };
  const undo = () => setSaved({ ...saved, balls: saved.balls.slice(0, -1) });
  useBoardKeys(board, (key) => { if (RUN_BUTTONS.includes(Number(key)) && key.trim()) add(Number(key)); else if (key === 'w') add(0, true); else if (key === 'd') setModifier('wd'); else if (key === 'n') setModifier('nb'); else if (key === 'u') undo(); });
  const startChase = () => setSaved({ ...saved, first: { runs: view.runs, wickets: view.wickets, overs: view.overs }, target: view.runs + 1, balls: [] });
  const reset = () => setSaved({ ...DEFAULT, oversLimit: saved.oversLimit, players: saved.players, lastMan: saved.lastMan, names: saved.names });

  const active = STARTERS.cricketscorer.find((item) => Number(item.values.overs) === saved.oversLimit && Number(item.values.players) === saved.players && (item.values.lastMan === 'yes') === saved.lastMan)?.id ?? '';
  const startAgain = () => { setSaved(DEFAULT); setModifier('ok'); };

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={`order-2 lg:order-1 ${optionsColumn}`}>
          <MakerSection step={1} title="Quick start: match length" summary={starterSummary(STARTERS.cricketscorer, active)} openAlways openOnDesktop rememberAs="cscore-start">
            <StarterChoices starters={STARTERS.cricketscorer} active={active} onPick={(id) => { const item = STARTERS.cricketscorer.find((entry) => entry.id === id); if (item) setSaved({ ...saved, oversLimit: Number(item.values.overs), players: Number(item.values.players), lastMan: item.values.lastMan === 'yes' }); }} />
          </MakerSection>
          <MakerSection step={2} title="Over by over" summary={history.length ? `${history.length} ${history.length === 1 ? 'over' : 'overs'} · ${view.runs}/${view.wickets}` : 'Not added yet'} openAlways openOnDesktop rememberAs="cscore-overs">
            {history.length === 0 ? <p className="text-xs text-slate-500">Each over appears here as you score it, with its runs, wickets and running total.</p> : (
              <ol className="max-h-96 space-y-2 overflow-y-auto">
                {history.map((line) => (
                  <li key={line.over} className="rounded-lg bg-slate-50 px-3 py-2">
                    <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                      <span className="font-bold text-slate-900">Over {line.over}{line.complete ? '' : ' (in progress)'}</span>
                      <span className="text-slate-700">{line.runs} {line.runs === 1 ? 'run' : 'runs'}{line.wickets > 0 ? `, ${line.wickets} ${line.wickets === 1 ? 'wicket' : 'wickets'}` : ''} · total {line.total}/{line.totalWickets}</span>
                    </p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label={`Balls of over ${line.over}`}>
                      {line.balls.map((ball, index) => <li key={index} className={`min-w-8 rounded-full px-2 py-0.5 text-xs font-bold ${tone(ball)}`}>{ballLabel(ball)}</li>)}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </MakerSection>
          <MakerSection step={3} title="Overs, teams and target" summary={`${saved.oversLimit ? `${saved.oversLimit} overs` : 'No limit'} · ${saved.players} a side${saved.target ? ` · target ${saved.target}` : ' · batting first'}`} openOnDesktop rememberAs="cscore-target">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <SelectField label="Overs in the innings" value={String(saved.oversLimit)} onChange={(v) => setSaved({ ...saved, oversLimit: Number(v) })} options={OVER_CHOICES} />
              <NumberField label="Target to chase" value={saved.target ? String(saved.target) : ''} onChange={(v) => setSaved({ ...saved, target: Math.max(0, Math.floor(Number(v) || 0)) })} step="1" hint="Leave empty if you are batting first" />
              <SelectField label="Players in a team" value={String(saved.players)} onChange={(v) => setSaved({ ...saved, players: Number(v) })} options={Array.from({ length: 10 }, (_, i) => 11 - i).map((n) => ({ value: String(n), label: String(n) }))} />
              <label className="flex min-h-10 items-center gap-2 self-end text-sm text-slate-800"><input type="checkbox" checked={saved.lastMan} onChange={(event) => setSaved({ ...saved, lastMan: event.target.checked })} className="h-4 w-4 accent-orange-700" />The last batter may bat alone</label>
              {([0, 1] as const).map((side) => <label key={side} className="block text-xs font-semibold text-slate-700">{side === 0 ? 'Team batting first (optional)' : 'Team batting second (optional)'}<input value={saved.names[side]} maxLength={24} onChange={(event) => setSaved({ ...saved, names: side === 0 ? [event.target.value, saved.names[1]] : [saved.names[0], event.target.value] })} className={smallInput} /></label>)}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={startChase} disabled={saved.balls.length === 0} className={actionButton}>End innings and start the chase</button>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'The innings is saved on this device, so it is still here if you close the page. New match or Start again clears it.',
            'It does not record player names.',
            'Full screen shows only the scoreboard, for a phone or TV beside the ground. On a computer you can go on scoring there: 0 to 6 for runs, W for a wicket, D for a wide, N for a no-ball and U to undo.',
          ]} />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${view.overs} overs${saved.oversLimit > 0 ? ` of ${saved.oversLimit}` : ''}`}
            actions={finished ? (
              <div role="status" className="w-full space-y-2 rounded-lg bg-green-50 px-3 py-3 text-center">
                <p className="text-sm font-black text-green-800">{chase?.won ? `Chase complete: ${view.runs}/${view.wickets} in ${view.overs} overs` : `Innings over: ${view.runs}/${view.wickets} in ${view.overs} overs`}</p>
                {!saved.first && <button type="button" onClick={startChase} className="inline-flex min-h-10 items-center rounded-lg bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800">Start the chase, target {view.runs + 1}</button>}
              </div>
            ) : (
              <div className="w-full space-y-2">
                <div role="group" aria-label="Kind of ball" className="flex flex-wrap gap-2">
                  {MODIFIERS.map((entry) => <button key={entry.id} type="button" aria-pressed={modifier === entry.id} onClick={() => setModifier(entry.id)} className={chipClass(modifier === entry.id)}>{entry.label}</button>)}
                </div>
                <p className="text-xs text-slate-500">{hint}</p>
                <div className="grid grid-cols-6 gap-2">
                  {RUN_BUTTONS.map((runs) => <button key={runs} type="button" onClick={() => add(runs)} aria-label={`${runs} ${runs === 1 ? 'run' : 'runs'}`} className="min-h-10 rounded-lg border border-slate-300 bg-white py-2 text-xl font-black text-slate-900 hover:bg-slate-50 active:bg-slate-100">{runs}</button>)}
                </div>
                <button type="button" onClick={() => add(0, true)} className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800">Wicket</button>
              </div>
            )}
            extras={<>
              <button type="button" onClick={undo} disabled={saved.balls.length === 0} className={actionButton}><Undo2 className="h-4 w-4" aria-hidden="true" />Undo</button>
              <FullscreenButton target={board} />
              <ConfirmButton label="New match" confirmLabel="Tap again to start a new match" onConfirm={reset} disabled={saved.balls.length === 0 && !saved.first && !saved.target} />
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>
            </>}
          >
            <div ref={board} className="sb-board sb-many space-y-3 bg-[var(--theme-surface)] p-1">
              <div className="sb-card rounded-xl border border-slate-200 bg-white p-4 text-center">
                {batting && <p className="sb-name mb-1 truncate text-lg font-black text-slate-800">{batting}</p>}
                {saved.first && <p className="sb-small text-xs font-semibold text-slate-500">{saved.names[0].trim() || 'First innings'} {saved.first.runs}/{saved.first.wickets} ({saved.first.overs} overs)</p>}
                <p className="sb-score text-6xl font-black tabular-nums leading-none text-slate-900" aria-live="polite" aria-label={`Score ${view.runs} for ${view.wickets}`}>{view.runs}/{view.wickets}</p>
                <p className="sb-line mt-2 text-lg font-bold text-slate-700">{view.overs} overs{saved.oversLimit > 0 ? ` of ${saved.oversLimit}` : ''}</p>
                <p className="sb-small mt-1 text-sm text-slate-600">Run rate {view.runRate.toFixed(2)}{proj !== null ? ` · on course for ${proj}` : ''}</p>
                {chase && <p className="sb-note mt-2 rounded-lg bg-orange-50 px-3 py-2 text-sm font-bold text-orange-900">{chase.won ? 'Target reached' : saved.oversLimit > 0 ? `Need ${chase.needed} from ${chase.ballsLeft} balls · required rate ${chase.required.toFixed(2)}` : `Need ${chase.needed} to win`}</p>}
                {view.freeHit && !finished && <p className="sb-note mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-sm font-black text-amber-900">Free hit</p>}
                {view.thisOver.length > 0 && (
                  <ul className="mt-3 flex flex-wrap justify-center gap-1.5" aria-label="Balls of this over">
                    {view.thisOver.map((ball, index) => <li key={index} className={`sb-ball min-w-9 rounded-full px-2.5 py-1 text-sm font-bold ${tone(ball)}`}>{ballLabel(ball)}</li>)}
                  </ul>
                )}
              </div>
              <dl className="grid grid-cols-4 gap-2 text-center">
                {[['Extras', String(view.extras)], ['Fours and sixes', `${view.fours} and ${view.sixes}`], ['Partnership', `${view.partnership.runs} (${view.partnership.balls})`], ['Wickets left', String(Math.max(0, wicketLimit - view.wickets))]].map(([label, value]) => (
                  <div key={label} className="sb-box rounded-lg bg-slate-50 px-1 py-2"><dt className="sb-small text-xs font-semibold text-slate-500">{label}</dt><dd className="sb-line text-sm font-black text-slate-900">{value}</dd></div>
                ))}
              </dl>
              <p className="sb-only-big sb-keys">{modifier === 'ok' ? 'Keys: 0 to 6 runs · W wicket · D wide · N no-ball · U undo' : `${MODIFIERS.find((entry) => entry.id === modifier)?.label}: now press the extra runs, or 0`}</p>
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default CricketScorer;
