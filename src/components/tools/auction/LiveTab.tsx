import React, { useMemo, useState } from 'react';
import { Gavel, SkipForward, Undo2, Users } from 'lucide-react';
import { PositionTag } from './PositionTag';
import { teamColour } from '../../../lib/auction/colours';
import ui from '../../../locales/packs/auction.ui.en.json';
import {
  boughtBy, canStartSecondRound, checkBid, checkSellTo, currentBid, currentPlayer, isFinished, leaderId, markUnsold, maxBid, nextLot, bringToBlock, placeBid,
  playersStillNeeded, purseLeft, queue, retainedNames, returnToPool, sellTo, setsOf, slotsLeft, spentBy, startSecondRound, startWithSet, undoBid, type AuctionState, type Player, type Team,
} from '../../../lib/auction/engine';

const t = ui.live;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
const money = (value: number) => value.toLocaleString('en-IN');
const btn = 'inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40';
const primary = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-40';
const fieldCls = 'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200';
const thin = '[scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]';
/** Three or fewer teams sit in one row above the block; more are split over a row above and a row below it. */
const colsFor = (count: number) => Math.max(1, count <= 6 ? count : Math.ceil(count / 2));

interface Common { state: AuctionState; act: (next: AuctionState) => void }

/** One team's seat at the table: its bid button, purse, highest bid allowed and the players it has. */
const Seat: React.FC<{ team: Team; index: number; narrow: boolean; dense: boolean } & Common> = ({ team, state, act, index, narrow, dense }) => {
  const leading = leaderId(state) === team.id;
  const check = checkBid(state, team.id);
  const squad = boughtBy(state, team.id);
  const slots = slotsLeft(state, team.id);
  const names = [...retainedNames(team).map((name) => ({ key: `r-${name}`, name, set: '', price: null as number | null })), ...squad.map((player) => ({ key: player.id, name: player.name, set: player.set, price: player.price as number | null }))];
  const why = check.ok ? '' : check.reason === 'leading' ? t.whyLeading : check.reason === 'full' ? t.whyFull : check.reason === 'noPlayer' ? t.bidNoPlayer : fill(t.whyLimit, { price: money(maxBid(state, team.id)) });
  if (dense) {
    return (
      <article style={{ borderTopColor: teamColour(index), borderTopWidth: 4 }} className={`min-w-0 rounded-lg border bg-white p-1.5 shadow-sm ${leading ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-slate-300'}`}>
        <div className="flex items-baseline justify-between gap-1">
          <h3 className="min-w-0 truncate text-[13px] font-extrabold leading-tight text-slate-900">{team.name}{team.manager ? <span className="ml-1 text-[10px] font-semibold text-slate-500">{team.manager}</span> : null}</h3>
          <span className={`shrink-0 rounded px-1 text-[10px] font-extrabold ${slots > 0 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'}`}>{squad.length}/{squad.length + slots}</span>
        </div>
        <button type="button" onClick={() => act(placeBid(state, team.id))} disabled={!check.ok} className="mt-0.5 flex min-h-8 w-full items-center justify-center rounded-md border-2 border-orange-500 bg-white px-1 text-[11px] font-bold text-orange-700 hover:bg-orange-50 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500">
          {check.ok ? fill(t.bidFor, { price: money(check.price) }) : why}
        </button>
        <p className="mt-0.5 flex justify-between gap-1 text-[10px] font-semibold text-slate-600"><span>{t.purse} <b className="text-orange-800">{money(purseLeft(state, team.id))}</b></span><span>{t.maxBidShort} <b className="text-slate-900">{money(maxBid(state, team.id))}</b></span></p>
        <ul className="mt-0.5 grid grid-cols-2 gap-x-1.5 text-[10px] leading-tight">
          {names.map((item) => (
            <li key={item.key} className="flex min-w-0 justify-between gap-0.5 border-b border-slate-100 py-px"><span className="flex min-w-0 items-center gap-1"><span className="truncate font-semibold text-slate-900">{item.name}</span><PositionTag positions={state.positions} set={item.set} /></span><span className="shrink-0 font-bold tabular-nums text-emerald-700">{item.price === null ? t.ret : money(item.price)}</span></li>
          ))}
        </ul>
      </article>
    );
  }
  return (
    <article style={{ borderTopColor: teamColour(index), borderTopWidth: 4 }} className={`min-w-0 rounded-xl border bg-white p-2 shadow-sm ${leading ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-slate-300'}`}>
      <div className="flex items-baseline justify-between gap-1">
        <h3 className="min-w-0 truncate text-sm font-extrabold leading-tight text-slate-900">{team.name}{team.manager ? <span className="block truncate text-[11px] font-semibold text-slate-500">{team.manager}</span> : null}</h3>
        <span className="shrink-0 text-[11px] font-semibold text-slate-600">{fill(t.slots, { done: squad.length, all: squad.length + slots })}</span>
      </div>
      <button type="button" onClick={() => act(placeBid(state, team.id))} disabled={!check.ok} className="mt-1 flex min-h-9 w-full items-center justify-center rounded-lg border-2 border-orange-500 bg-white px-2 text-xs font-bold text-orange-700 hover:bg-orange-50 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500">
        {check.ok ? fill(t.bidFor, { price: money(check.price) }) : why}
      </button>
      <div className="mt-1 grid grid-cols-3 gap-1 text-center">
        <div className="rounded-md bg-orange-50 py-0.5"><p className="text-[9px] font-semibold leading-tight text-slate-600">{t.purse}</p><p className="text-sm font-extrabold tabular-nums text-orange-800">{money(purseLeft(state, team.id))}</p></div>
        <div className="rounded-md bg-slate-50 py-0.5"><p className="text-[9px] font-semibold leading-tight text-slate-600">{t.spent}</p><p className="text-sm font-extrabold tabular-nums text-slate-900">{money(spentBy(state, team.id))}</p></div>
        <div className="rounded-md bg-slate-50 py-0.5"><p className="text-[9px] font-semibold leading-tight text-slate-600">{t.maxBidShort}</p><p className="text-sm font-extrabold tabular-nums text-slate-900">{money(maxBid(state, team.id))}</p></div>
      </div>
      {names.length > 0 ? (
        <ul className={`mt-1 grid gap-x-2 text-[11px] leading-snug ${narrow ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {names.map((item) => (
            <li key={item.key} className="flex min-w-0 justify-between gap-1 border-b border-slate-100 py-px">
              <span className="flex min-w-0 items-center gap-1"><span className="truncate font-semibold text-slate-900">{item.name}</span><PositionTag positions={state.positions} set={item.set} /></span>
              <span className="shrink-0 font-bold tabular-nums text-emerald-700">{item.price === null ? t.ret : money(item.price)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-[11px] text-slate-500">{t.noneYet}</p>}
      <p className="mt-1">{slots > 0 ? <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-900">{fill(t.toFill, { n: slots })}</span> : <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-800">{t.squadFull}</span>}</p>
    </article>
  );
};

/** The player on the block, the current bid and the form that finishes the sale. */
const Block: React.FC<Common> = ({ state, act }) => {
  const player = currentPlayer(state);
  const leader = leaderId(state);
  const bids = state.bids.length > 0;
  const [team, setTeam] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  const buyer = team || leader || '';
  const buyerPrice = price !== '' ? Number(price) : bids ? currentBid(state) : state.settings.base;
  const teamName = (id: string | null) => state.teams.find((item) => item.id === id)?.name ?? '';
  const done = (next: AuctionState) => { setError(''); setTeam(''); setPrice(''); act(next); };
  const finish = () => {
    const check = checkSellTo(state, buyer, buyerPrice);
    if (!check.ok) {
      setError(check.reason === 'noTeam' ? t.errNoTeam : check.reason === 'full' ? t.errFull : check.reason === 'price' ? fill(t.errPrice, { price: money(state.settings.base) }) : fill(t.errLimit, { price: money(maxBid(state, buyer)) }));
      return;
    }
    done(sellTo(state, buyer, buyerPrice));
  };
  const wrap = 'min-w-0 rounded-2xl border border-orange-200 bg-white p-2 shadow sm:col-span-2 xl:col-span-full xl:grid xl:h-[176px] xl:grid-cols-2 xl:gap-2 xl:overflow-hidden';
  if (!player) return <section aria-label={t.block} className={wrap}><p className="flex min-h-[120px] items-center justify-center px-3 text-center xl:col-span-2 xl:h-full text-sm text-slate-600">{t.none}</p></section>;
  return (
    <section aria-label={t.block} className={wrap}>
      <div className="rounded-xl bg-slate-900 p-3 text-white xl:flex xl:flex-col xl:justify-between">
        <p className="truncate text-[11px] font-bold uppercase tracking-wide text-orange-300">{t.block}{player.set ? ` · ${player.set}` : ''}{state.round === 2 ? ` · ${t.round2}` : ''}</p>
        <p className="truncate text-2xl font-extrabold leading-tight">{player.name}</p>
        <div className="mt-1 flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] text-slate-300">{bids ? t.currentBid : fill(t.startsAt, { price: money(state.settings.base) })}</p>
            <p className="text-4xl font-extrabold leading-none tabular-nums text-orange-300" aria-live="polite">{money(bids ? currentBid(state) : state.settings.base)}</p>
          </div>
          <p className="min-w-0 truncate text-right text-sm font-bold">{leader ? fill(t.leading, { team: teamName(leader) }) : t.noBid}</p>
        </div>
      </div>
      <div className="mt-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2 xl:mt-0">
        <p className="mb-1 text-xs font-extrabold text-slate-900">{t.finish}</p>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="text-[11px] font-semibold text-slate-700">{t.buyer}
            <select value={buyer} onChange={(event) => { setTeam(event.target.value); setError(''); }} className={`${fieldCls} mt-0.5`}>
              <option value="">{t.pick}</option>
              {state.teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-semibold text-slate-700">{t.price}
            <input type="number" inputMode="numeric" min={state.settings.base} step={state.settings.step} value={price !== '' ? price : String(buyerPrice)} onChange={(event) => { setPrice(event.target.value); setError(''); }} className={`${fieldCls} mt-0.5`} />
          </label>
        </div>
        {error && <p role="alert" className="mt-1 text-xs font-semibold text-red-700">{error}</p>}
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button type="button" onClick={finish} className={primary}>{t.markSold}</button>
          <button type="button" onClick={() => done(markUnsold(state))} disabled={bids} className={btn}>{t.markUnsold}</button>
          <button type="button" onClick={() => done(undoBid(state))} disabled={!bids} className={btn}><Undo2 className="h-4 w-4" aria-hidden="true" />{t.undoBid}</button>
        </div>
      </div>
    </section>
  );
};

export const LiveTab: React.FC<{ state: AuctionState; change: (next: AuctionState) => void }> = ({ state, change }) => {
  const [open, setOpen] = useState(false);
  const act = (next: AuctionState) => { if (next.current !== state.current || next.players !== state.players) setOpen(false); change(next); };
  const teamName = (id: string | null) => state.teams.find((item) => item.id === id)?.name ?? '';
  const sets = useMemo(() => setsOf(state.players, state.setsOrder), [state.players, state.setsOrder]);
  const bids = state.bids.length > 0;
  const needed = playersStillNeeded(state);
  const nothingNext = queue(state).filter((item) => item.id !== state.current).length === 0;
  const cols = colsFor(state.teams.length);
  const statusOf = (item: Player) => item.status === 'sold' ? fill(t.sold, { team: teamName(item.team), price: money(item.price) }) : item.status === 'unsold' ? t.unsold : item.round === 2 ? t.round2 : t.pending;

  if (!state.players.length) return <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-600">{t.empty}</p>;

  return (
    <div className="grid gap-3  xl:grid-cols-[56px_minmax(0,1fr)]">
      {/* Players by position. On a wide screen this is a narrow strip that opens over the table when the pointer is on it (or when tapped). */}
      <div className="relative min-h-0">
        <button type="button" onClick={() => act(nextLot(state))} disabled={nothingNext || bids} aria-label={t.nextInOrder} title={t.nextInOrder} className={`hidden xl:flex mb-1.5 min-h-12 w-14 flex-col items-center justify-center gap-0.5 rounded-lg bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-40`}><SkipForward className="h-4 w-4" aria-hidden="true" /><span className="text-[10px] font-bold leading-none">{t.next}</span></button>
        <section
          aria-label={t.players}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onFocus={() => setOpen(true)}
          className={`flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-2 xl:absolute xl:bottom-0 xl:left-0 xl:z-30 xl:transition-[width] xl:duration-150 ${open ? 'xl:top-0 xl:w-[320px] xl:shadow-2xl' : 'xl:top-[3.4rem] xl:w-14 xl:overflow-hidden'}`}
        >
          <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={t.players} title={t.players} className={`${open ? 'hidden' : 'hidden xl:flex'} flex-col items-center gap-2 rounded-lg py-1 text-slate-700 hover:bg-slate-50`}>
            <Users className="h-5 w-5" aria-hidden="true" />
            {sets.map((set) => {
              const left = state.players.filter((item) => item.set === set && item.status === 'pending').length;
              return <span key={set || 'none'} className="flex flex-col items-center leading-tight" title={set}><span className="max-w-[44px] truncate text-[9px] font-bold uppercase text-slate-500">{(set || '—').slice(0, 4)}</span><span className="text-xs font-extrabold tabular-nums text-slate-900">{left}</span></span>;
            })}
          </button>
          <div className={`flex min-h-0 flex-1 flex-col ${open ? '' : 'xl:hidden'}`}>
            <div className="mb-1 flex flex-wrap items-center gap-2 px-1">
              <h3 className="mr-auto text-sm font-extrabold text-slate-900">{t.players}</h3>
              <button type="button" onClick={() => act(nextLot(state))} disabled={nothingNext || bids} className={`${btn} xl:hidden`}><SkipForward className="h-4 w-4" aria-hidden="true" />{t.nextInOrder}</button>
            </div>
            {sets.length > 1 && (
              <div className="mb-1.5 flex flex-wrap items-center gap-1 px-1" title={t.startWithHelp}>
                <span className="text-[11px] font-semibold text-slate-600">{t.startWith}:</span>
                {sets.map((set, index) => (
                  <button key={set || 'none'} type="button" onClick={() => change(startWithSet(state, set))} disabled={bids || index === 0} aria-pressed={index === 0} className={`min-h-7 rounded-full border px-2 text-[11px] font-bold ${index === 0 ? 'border-orange-500 bg-orange-50 text-orange-800' : 'border-slate-300 bg-white text-slate-700 hover:border-orange-400'} disabled:opacity-60`}>{set || '—'}</button>
                ))}
              </div>
            )}
            <div className={`max-h-[60vh] min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 xl:max-h-none ${thin}`}>
              {sets.map((set) => {
                const inSet = state.order.map((id) => state.players.find((item) => item.id === id)).filter((item): item is Player => !!item && item.set === set);
                const left = inSet.filter((item) => item.status === 'pending').length;
                return (
                  <div key={set || 'none'}>
                    <p className="sticky top-0 z-10 flex items-center justify-between bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-700"><span>{set || '—'}</span><span className="font-semibold normal-case">{fill(t.left, { n: left })}</span></p>
                    <ul className="divide-y divide-slate-100">
                      {inSet.map((item) => {
                        const onBlock = item.id === state.current;
                        return (
                          <li key={item.id} className={`flex items-center gap-1.5 px-1.5 py-1 ${onBlock ? 'bg-orange-50' : ''}`}>
                            <div className="min-w-0 flex-1">
                              <p className={`truncate text-[13px] font-bold leading-tight ${item.status === 'pending' ? 'text-slate-900' : 'text-slate-500'}`}>{item.name}</p>
                              <p className={`truncate text-[10px] leading-tight ${item.status === 'sold' ? 'font-semibold text-emerald-700' : 'text-slate-500'}`}>{onBlock ? t.inBidding : statusOf(item)}</p>
                            </div>
                            {item.status === 'pending' ? (
                              <button type="button" onClick={() => act(bringToBlock(state, item.id))} disabled={onBlock || bids} title={bids ? t.finishFirst : undefined} className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800 hover:border-orange-400 hover:bg-orange-50 disabled:opacity-40"><Gavel className="h-3 w-3" aria-hidden="true" />{t.bid}</button>
                            ) : (
                              <button type="button" onClick={() => act(returnToPool(state, item.id))} disabled={bids} className="min-h-8 rounded-md border border-slate-200 px-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">{t.putBack}</button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
            {canStartSecondRound(state) && (
              <div className="mt-2 rounded-lg border border-orange-200 bg-orange-50 p-2">
                <button type="button" onClick={() => act(startSecondRound(state))} className={`${primary} w-full`}>{t.secondRound}</button>
                <p className="mt-1 text-[11px] text-slate-600">{t.secondRoundHelp}</p>
              </div>
            )}
            {isFinished(state) && <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs font-bold text-emerald-800">{t.finished}{needed > 0 ? ` ${fill(t.short, { n: needed })}` : ''}</p>}
          </div>
        </section>
      </div>

      {/* The table: the player on the block in the middle row, the teams in a row above and a row below it (so any number of teams fits) */}
      <div style={{ '--cols': cols } as React.CSSProperties} className="grid min-w-0 content-start gap-2 sm:grid-cols-2 xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))] ">
        <Block state={state} act={act} />
        {state.teams.map((team, index) => <Seat key={team.id} team={team} index={index} narrow={cols >= 4} dense={state.teams.length > 6} state={state} act={act} />)}
      </div>
    </div>
  );
};
