import React, { useEffect, useState } from 'react';
import { Plus, Shuffle, Trash2, Users } from 'lucide-react';
import { positionTone } from '../../../lib/auction/colours';
import { ConfirmButton } from '../shared/ConfirmButton';
import { SPORTS, sportById } from '../../../lib/auction/sports';
import ui from '../../../locales/packs/auction.ui.en.json';
import { newId, newPlayer, parsePlayerList, emptyAuction, hasResults, resetResults, fillPool, placesToFill, playersMissing, sampleAuction, setSport, setsOf, setupWarnings, withPool, type AuctionSettings, type AuctionState, type Team } from '../../../lib/auction/engine';

const t = ui.setup;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
const field = 'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200';
const btn = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40';
const card = 'rounded-2xl border border-slate-200 bg-white p-3 sm:p-4';
const heading = 'mb-2 text-sm font-extrabold text-slate-900';

const Num: React.FC<{ label: string; value: number; min: number; onChange: (value: number) => void }> = ({ label, value, min, onChange }) => {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);
  return (
    <label className="text-xs font-semibold text-slate-700">{label}
      <input type="number" inputMode="numeric" min={min} value={text} onChange={(event) => { setText(event.target.value); const n = Number(event.target.value); if (event.target.value !== '' && Number.isFinite(n) && n >= min) onChange(Math.round(n)); }} className={`${field} mt-1`} />
    </label>
  );
};

/** `change` is for typing (not undone step by step); `replace` swaps the whole auction and can be undone. */
export const SetupTab: React.FC<{ state: AuctionState; change: (next: AuctionState) => void; replace: (next: AuctionState) => void }> = ({ state, change, replace }) => {
  const [paste, setPaste] = useState('');
  const [one, setOne] = useState({ name: '', set: '' });
  const [sort, setSort] = useState<'added' | 'name' | 'position'>('added');
  const sets = setsOf(state.players, state.setsOrder);
  const warnings = setupWarnings(state);
  const places = placesToFill(state);
  const setSettings = (patch: Partial<AuctionSettings>) => change({ ...state, settings: { ...state.settings, ...patch } });
  const setTeam = (id: string, patch: Partial<Team>) => change({ ...state, teams: state.teams.map((team) => (team.id === id ? { ...team, ...patch } : team)) });
  const addPlayers = (players: ReturnType<typeof parsePlayerList>) => { if (players.length) change(withPool(state, [...state.players, ...players])); };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 px-1 text-xs">
        <p className="mr-auto min-w-0 text-slate-600">{t.sampleHelp}</p>
        <button type="button" onClick={() => replace(sampleAuction())} className="inline-flex items-center gap-1 font-semibold text-sky-800 underline decoration-sky-300 underline-offset-2 hover:text-sky-950"><Shuffle className="h-3 w-3" aria-hidden="true" />{t.sample}</button>
        {hasResults(state) && <ConfirmButton link label={t.resetResults} confirmLabel={ui.top.resetConfirmKeep} onConfirm={() => replace(resetResults(state))} icon={<Shuffle className="h-3 w-3" aria-hidden="true" />} />}
        <ConfirmButton link label={t.clear} confirmLabel={ui.top.resetConfirm} onConfirm={() => replace(emptyAuction())} icon={<Trash2 className="h-3 w-3" aria-hidden="true" />} />
      </div>
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="space-y-3">
        <div className={card}>
          <h3 className={heading}>{t.sport}</h3>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
            <label className="text-xs font-semibold text-slate-700">{t.sportPick}
              <select value={state.sport} onChange={(event) => { const spec = sportById(event.target.value); change(spec ? setSport(state, spec.id, spec.positions) : { ...state, sport: '' }); }} className={`${field} mt-1`}>
                <option value="">{t.sportNone}</option>
                {SPORTS.map((spec) => <option key={spec.id} value={spec.id}>{spec.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">{t.positionsLabel}
              <textarea value={state.positions.join('\n')} rows={Math.min(6, Math.max(2, state.positions.length))} onChange={(event) => { const positions = event.target.value.split('\n').slice(0, 20); change(withPool({ ...state, positions, setsOrder: positions.map((item) => item.trim()).filter(Boolean) }, state.players)); }} className={`${field} mt-1 py-1.5`} />
            </label>
          </div>
          <p className="mt-1 text-xs text-slate-600">{t.positionsHelp}</p>
        </div>
        <div className={card}>
          <h3 className={heading}>{t.event}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">{t.title}<input value={state.title} maxLength={100} onChange={(event) => change({ ...state, title: event.target.value })} className={`${field} mt-1`} /></label>
            <label className="text-xs font-semibold text-slate-700">{t.organisers}<input value={state.organisers} maxLength={200} onChange={(event) => change({ ...state, organisers: event.target.value })} className={`${field} mt-1`} /></label>
            {([['auction', t.auctionDate, 'auctionFrom', 'auctionTo'], ['play', t.playDates, 'playFrom', 'playTo']] as const).map(([id, label, fromKey, toKey]) => (
              <fieldset key={id} className="min-w-0">
                <legend className="text-xs font-semibold text-slate-700">{label}</legend>
                <div className="mt-1 flex items-center gap-1.5">
                  <input type="date" aria-label={`${label}: ${t.dateFrom}`} value={state[fromKey]} onChange={(event) => change({ ...state, [fromKey]: event.target.value, ...(state[toKey] && event.target.value && state[toKey] < event.target.value ? { [toKey]: '' } : {}) })} className={`${field} min-w-0`} />
                  <span aria-hidden="true" className="text-xs text-slate-500">{t.dateTo}</span>
                  <input type="date" aria-label={`${label}: ${t.dateTo}`} value={state[toKey]} min={state[fromKey] || undefined} onChange={(event) => change({ ...state, [toKey]: event.target.value })} className={`${field} min-w-0`} />
                </div>
              </fieldset>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">{t.datesHelp}</p>
        </div>
        <div className={card}>
          <h3 className={heading}>{t.rules}</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Num label={t.squad} value={state.settings.squad} min={1} onChange={(squad) => setSettings({ squad })} />
            <Num label={t.purse} value={state.settings.purse} min={1} onChange={(purse) => setSettings({ purse })} />
            <Num label={t.base} value={state.settings.base} min={1} onChange={(base) => setSettings({ base })} />
            <Num label={t.step} value={state.settings.step} min={1} onChange={(step) => setSettings({ step })} />
            <Num label={t.retained} value={state.settings.retained} min={0} onChange={(retained) => setSettings({ retained })} />
          </div>
          <p className="mt-2 text-xs text-slate-600">{t.squadHelp} {t.rulesHelp}</p>
        </div>
        <div className={card}>
          <h3 className={heading}>{t.teams}<span className="ml-2 text-xs font-medium text-slate-500">{t.teamsHint}</span></h3>
          <ul className="space-y-2">
            {state.teams.map((team) => (
              <li key={team.id} className="grid grid-cols-[1fr_1fr_1.2fr_auto] items-start gap-1.5">
                <label className="text-[11px] font-semibold text-slate-600">{t.teamName}<input value={team.name} maxLength={60} onChange={(event) => setTeam(team.id, { name: event.target.value })} className={`${field} mt-0.5`} /></label>
                <label className="text-[11px] font-semibold text-slate-600">{t.manager}<input value={team.manager} maxLength={60} onChange={(event) => setTeam(team.id, { manager: event.target.value })} className={`${field} mt-0.5`} /></label>
                <label className="text-[11px] font-semibold text-slate-600">{t.captain}<textarea value={team.retained.join('\n')} rows={2} onChange={(event) => setTeam(team.id, { retained: event.target.value.split('\n').slice(0, 20) })} className={`${field} mt-0.5 py-1.5`} /></label>
                <button type="button" onClick={() => change({ ...state, teams: state.teams.filter((item) => item.id !== team.id), players: state.players.map((player) => (player.team === team.id ? { ...player, status: 'pending', team: null, price: 0, direct: false } : player)) })} disabled={state.teams.length <= 2} aria-label={t.removeTeam} className="mt-5 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => change({ ...state, teams: [...state.teams, { id: newId(), name: `Team ${state.teams.length + 1}`, manager: '', retained: [] }] })} disabled={state.teams.length >= 30} className={`${btn} mt-2`}><Plus className="h-4 w-4" aria-hidden="true" />{t.addTeam}</button>
        </div>
      </div>

      <div className="space-y-3">
        <div className={card}>
          <h3 className={heading}>{t.pool}</h3>
          <p className="mb-2 text-xs text-slate-600">{t.poolHelp}</p>
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-orange-50 p-2">
            <button type="button" onClick={() => change(fillPool(state))} disabled={playersMissing(state) === 0} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-3 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-40"><Users className="h-4 w-4" aria-hidden="true" />{playersMissing(state) ? fill(t.fillNeeded, { n: playersMissing(state) }) : t.fillDone}</button>
            <p className="min-w-0 flex-1 basis-48 text-xs text-slate-600">{fill(t.fillHelp, { places: places, teams: state.teams.length })}</p>
          </div>
          <label className="text-xs font-semibold text-slate-700">{t.paste}
            <textarea value={paste} onChange={(event) => setPaste(event.target.value)} rows={5} placeholder={'Dev, Attacker\nAjay, Setter'} className={`${field} mt-1 py-2`} />
          </label>
          <button type="button" onClick={() => { addPlayers(parsePlayerList(paste)); setPaste(''); }} disabled={!paste.trim()} className={`${btn} mt-2`}><Plus className="h-4 w-4" aria-hidden="true" />{t.addPasted}</button>
          <form className="mt-3 grid grid-cols-[1fr_1fr_auto] items-end gap-1.5" onSubmit={(event) => { event.preventDefault(); if (!one.name.trim()) return; addPlayers([newPlayer(one.name.trim(), one.set.trim())]); setOne({ name: '', set: one.set }); }}>
            <label className="text-[11px] font-semibold text-slate-600">{t.name}<input value={one.name} maxLength={80} onChange={(event) => setOne({ ...one, name: event.target.value })} className={`${field} mt-0.5`} /></label>
            <label className="text-[11px] font-semibold text-slate-600">{t.set}<input list="auction-sets" value={one.set} maxLength={40} onChange={(event) => setOne({ ...one, set: event.target.value })} className={`${field} mt-0.5`} /></label>
            <button type="submit" disabled={!one.name.trim()} className={`${btn} mb-0.5`}>{t.addOne}</button>
          </form>
          <datalist id="auction-sets">{[...state.positions, ...sets].filter((set, index, all) => set && all.indexOf(set) === index).map((set) => <option key={set} value={set} />)}</datalist>
          {state.players.length > 0 && (
            <div className="mt-3 rounded-lg border border-slate-200">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2">
                <p className="mr-auto text-sm font-bold text-slate-800">{fill(t.playersList, { n: state.players.length })}</p>
                <span className="text-xs font-semibold text-slate-500">{t.sortBy}</span>
                {(['added', 'name', 'position'] as const).map((key) => (
                  <button key={key} type="button" onClick={() => setSort(key)} aria-pressed={sort === key} className={`text-xs font-semibold underline underline-offset-2 ${sort === key ? 'text-orange-800' : 'text-slate-600 decoration-slate-300'}`}>{t[`sort_${key}` as 'sort_added']}</button>
                ))}
              </div>
              <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto px-3 pb-1">
                {[...state.players].sort((a, b) => {
                  if (sort === 'name') return a.name.localeCompare(b.name);
                  if (sort === 'position') { const rank = (set: string) => { const at = state.positions.indexOf(set); return at < 0 ? 999 : at; }; return rank(a.set) - rank(b.set) || a.set.localeCompare(b.set) || a.name.localeCompare(b.name); }
                  return 0;
                }).map((player) => (
                  <li key={player.id} className="flex items-center gap-2 py-1 text-sm">
                    <input value={player.name} maxLength={80} aria-label={t.name} onChange={(event) => change(withPool(state, state.players.map((item) => (item.id === player.id ? { ...item, name: event.target.value } : item))))} className="min-h-8 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1 text-sm font-semibold text-slate-900 hover:border-slate-300 focus:border-orange-500 focus:bg-white focus:outline-none" />
                    <select value={player.set} aria-label={t.set} onChange={(event) => change(withPool(state, state.players.map((item) => (item.id === player.id ? { ...item, set: event.target.value } : item))))} className={`min-h-7 w-28 shrink-0 rounded-full border px-2 text-xs font-bold outline-none focus:ring-2 focus:ring-orange-200 ${positionTone(state.positions, player.set)}`}>
                      <option value="">—</option>
                      {[...state.positions, ...(state.positions.includes(player.set) || !player.set ? [] : [player.set])].map((set) => <option key={set} value={set}>{set}</option>)}
                    </select>
                    <button type="button" onClick={() => change(withPool(state, state.players.filter((item) => item.id !== player.id)))} aria-label={`${t.removePlayer} ${player.name}`} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {warnings.length > 0 && (
            <ul className="mt-3 space-y-1">
              {warnings.map((warning) => (
                <li key={warning.kind} className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-900">
                  {warning.kind === 'noPlayers' ? t.warnNoPlayers : warning.kind === 'poolShort' ? fill(t.warnPoolShort, { detail: warning.detail ?? '' }) : warning.kind === 'dupes' ? fill(t.warnDupes, { detail: warning.detail ?? '' }) : t.warnBase}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
    </div>
  );
};
