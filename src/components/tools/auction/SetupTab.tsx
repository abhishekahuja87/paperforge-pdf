import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Shuffle, Trash2 } from 'lucide-react';
import { ConfirmButton } from '../shared/ConfirmButton';
import ui from '../../../locales/packs/auction.ui.en.json';
import { newId, newPlayer, parsePlayerList, emptyAuction, reshuffle, sampleAuction, setsOf, setupWarnings, withPool, assignDirect, returnToPool, type AuctionSettings, type AuctionState, type Team } from '../../../lib/auction/engine';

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
  const sets = setsOf(state.players, state.setsOrder);
  const warnings = setupWarnings(state);
  const setSettings = (patch: Partial<AuctionSettings>) => change({ ...state, settings: { ...state.settings, ...patch } });
  const setTeam = (id: string, patch: Partial<Team>) => change({ ...state, teams: state.teams.map((team) => (team.id === id ? { ...team, ...patch } : team)) });
  const addPlayers = (players: ReturnType<typeof parsePlayerList>) => { if (players.length) change(withPool(state, [...state.players, ...players])); };
  const moveSet = (index: number, step: -1 | 1) => {
    const next = [...sets];
    const other = next[index + step];
    if (other === undefined) return;
    [next[index], next[index + step]] = [other, next[index]!];
    change(reshuffle({ ...state, setsOrder: next }));
  };
  const [assign, setAssign] = useState<Record<string, { team: string; price: string }>>({});

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <button type="button" onClick={() => replace(sampleAuction())} className={btn}><Shuffle className="h-4 w-4" aria-hidden="true" />{t.sample}</button>
        <ConfirmButton label={t.clear} confirmLabel={ui.top.resetConfirm} onConfirm={() => replace(emptyAuction())} icon={<Trash2 className="h-4 w-4" aria-hidden="true" />} />
        <p className="min-w-0 flex-1 basis-60 text-xs text-slate-600">{t.sampleHelp}</p>
      </div>
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="space-y-3">
        <div className={card}>
          <h3 className={heading}>{t.event}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">{t.title}<input value={state.title} maxLength={100} onChange={(event) => change({ ...state, title: event.target.value })} className={`${field} mt-1`} /></label>
            <label className="text-xs font-semibold text-slate-700">{t.organisers}<input value={state.organisers} maxLength={200} onChange={(event) => change({ ...state, organisers: event.target.value })} className={`${field} mt-1`} /></label>
          </div>
        </div>
        <div className={card}>
          <h3 className={heading}>{t.rules}</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Num label={t.purse} value={state.settings.purse} min={1} onChange={(purse) => setSettings({ purse })} />
            <Num label={t.base} value={state.settings.base} min={1} onChange={(base) => setSettings({ base })} />
            <Num label={t.step} value={state.settings.step} min={1} onChange={(step) => setSettings({ step })} />
            <Num label={t.squad} value={state.settings.squad} min={1} onChange={(squad) => setSettings({ squad })} />
            <Num label={t.retained} value={state.settings.retained} min={0} onChange={(retained) => setSettings({ retained })} />
          </div>
          <p className="mt-2 text-xs text-slate-600">{t.rulesHelp}</p>
        </div>
        <div className={card}>
          <h3 className={heading}>{t.teams}</h3>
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
          <label className="text-xs font-semibold text-slate-700">{t.paste}
            <textarea value={paste} onChange={(event) => setPaste(event.target.value)} rows={5} placeholder={'Dev, Attacker\nAjay, Setter'} className={`${field} mt-1 py-2`} />
          </label>
          <button type="button" onClick={() => { addPlayers(parsePlayerList(paste)); setPaste(''); }} disabled={!paste.trim()} className={`${btn} mt-2`}><Plus className="h-4 w-4" aria-hidden="true" />{t.addPasted}</button>
          <form className="mt-3 grid grid-cols-[1fr_1fr_auto] items-end gap-1.5" onSubmit={(event) => { event.preventDefault(); if (!one.name.trim()) return; addPlayers([newPlayer(one.name.trim(), one.set.trim())]); setOne({ name: '', set: one.set }); }}>
            <label className="text-[11px] font-semibold text-slate-600">{t.name}<input value={one.name} maxLength={80} onChange={(event) => setOne({ ...one, name: event.target.value })} className={`${field} mt-0.5`} /></label>
            <label className="text-[11px] font-semibold text-slate-600">{t.set}<input list="auction-sets" value={one.set} maxLength={40} onChange={(event) => setOne({ ...one, set: event.target.value })} className={`${field} mt-0.5`} /></label>
            <button type="submit" disabled={!one.name.trim()} className={`${btn} mb-0.5`}>{t.addOne}</button>
          </form>
          <datalist id="auction-sets">{sets.map((set) => <option key={set} value={set} />)}</datalist>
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
        {state.players.length > 0 && (
          <div className={card}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h3 className="mr-auto text-sm font-extrabold text-slate-900">{fill(t.count, { n: state.players.length, sets: sets.length })}</h3>
              <button type="button" onClick={() => change(reshuffle(state))} className={btn}><Shuffle className="h-4 w-4" aria-hidden="true" />{t.shuffle}</button>
            </div>
            <div className="mb-3">
              <p className="text-xs font-bold text-slate-700">{t.setsTitle}</p>
              <p className="mb-1 text-[11px] text-slate-500">{t.setsHelp}</p>
              <ol className="space-y-1">
                {sets.map((set, index) => (
                  <li key={set || 'none'} className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-sm font-semibold text-slate-800">
                    <span className="w-5 text-xs text-slate-500">{index + 1}</span><span className="min-w-0 flex-1 truncate">{set || '—'}</span>
                    <button type="button" onClick={() => moveSet(index, -1)} disabled={index === 0} aria-label={t.up} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white disabled:opacity-30"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" onClick={() => moveSet(index, 1)} disabled={index === sets.length - 1} aria-label={t.down} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white disabled:opacity-30"><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                  </li>
                ))}
              </ol>
            </div>
            <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
              {state.players.map((player) => {
                const entry = assign[player.id] ?? { team: '', price: String(state.settings.base) };
                const teamName = state.teams.find((team) => team.id === player.team)?.name ?? '';
                return (
                  <li key={player.id} className="space-y-1 py-2">
                    <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
                      <input value={player.name} maxLength={80} aria-label={t.name} onChange={(event) => change(withPool(state, state.players.map((item) => (item.id === player.id ? { ...item, name: event.target.value } : item))))} className={field} />
                      <input list="auction-sets" value={player.set} maxLength={40} aria-label={t.set} onChange={(event) => change(withPool(state, state.players.map((item) => (item.id === player.id ? { ...item, set: event.target.value } : item))))} className={field} />
                      <button type="button" onClick={() => change(withPool(state, state.players.filter((item) => item.id !== player.id)))} aria-label={t.remove} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                    </div>
                    {player.status === 'pending' ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-slate-500">{t.assign}</span>
                        <select value={entry.team} aria-label={t.assignTeam} onChange={(event) => setAssign({ ...assign, [player.id]: { ...entry, team: event.target.value } })} className="min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs">
                          <option value="">{t.assignTeam}</option>
                          {state.teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                        </select>
                        <input type="number" inputMode="numeric" value={entry.price} aria-label={t.assignPrice} onChange={(event) => setAssign({ ...assign, [player.id]: { ...entry, price: event.target.value } })} className="min-h-9 w-20 rounded-lg border border-slate-300 bg-white px-2 text-xs" />
                        <button type="button" disabled={!entry.team} onClick={() => change(assignDirect(state, player.id, entry.team, Number(entry.price)))} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40">{t.assignGo}</button>
                      </div>
                    ) : player.status === 'sold' ? (
                      <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700">{fill(t.assigned, { team: teamName, price: player.price })}
                        <button type="button" onClick={() => change(returnToPool(state, player.id))} className="rounded-md border border-slate-200 px-2 py-0.5 text-slate-700 hover:bg-slate-50">{ui.live.putBack}</button></p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
    </div>
  );
};
