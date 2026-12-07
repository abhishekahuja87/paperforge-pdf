import React, { useMemo, useState } from 'react';
import { Gavel, SkipForward, Undo2 } from 'lucide-react';
import ui from '../../../locales/packs/auction.ui.en.json';
import {
  boughtBy, canStartSecondRound, checkBid, checkSellTo, currentBid, currentPlayer, isFinished, leaderId, markUnsold, maxBid, nextLot, bringToBlock, placeBid,
  playersStillNeeded, purseLeft, queue, returnToPool, sellTo, setsOf, slotsLeft, spentBy, startSecondRound, undoBid, type AuctionState, type Player,
} from '../../../lib/auction/engine';

const t = ui.live;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
const money = (value: number) => value.toLocaleString('en-IN');
const btn = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-40';
const fieldCls = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200';

export const LiveTab: React.FC<{ state: AuctionState; change: (next: AuctionState) => void }> = ({ state, change }) => {
  const player = currentPlayer(state);
  const leader = leaderId(state);
  const [team, setTeam] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  const teamName = (id: string | null) => state.teams.find((item) => item.id === id)?.name ?? '';
  const sets = useMemo(() => setsOf(state.players, state.setsOrder), [state.players, state.setsOrder]);
  const bids = state.bids.length > 0;
  const buyer = team || leader || '';
  const buyerPrice = price !== '' ? Number(price) : bids ? currentBid(state) : state.settings.base;
  const needed = playersStillNeeded(state);

  const act = (next: AuctionState) => { setError(''); setTeam(''); setPrice(''); change(next); };
  const bid = (id: string) => { setError(''); setTeam(''); setPrice(''); change(placeBid(state, id)); };
  const finish = () => {
    const check = checkSellTo(state, buyer, buyerPrice);
    if (!check.ok) {
      setError(check.reason === 'noTeam' ? t.errNoTeam : check.reason === 'full' ? t.errFull : check.reason === 'price' ? fill(t.errPrice, { price: money(state.settings.base) }) : fill(t.errLimit, { price: money(maxBid(state, buyer)) }));
      return;
    }
    act(sellTo(state, buyer, buyerPrice));
  };
  const statusOf = (item: Player) => item.status === 'sold' ? fill(t.sold, { team: teamName(item.team), price: money(item.price) }) : item.status === 'unsold' ? t.unsold : item.round === 2 ? t.round2 : t.pending;

  if (!state.players.length) return <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-600">{t.empty}</p>;

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1.1fr)]">
      {/* Players by position */}
      <section aria-label={t.players} className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h3 className="mr-auto text-sm font-extrabold text-slate-900">{t.players}</h3>
          <button type="button" onClick={() => act(nextLot(state))} disabled={queue(state).filter((item) => item.id !== state.current).length === 0 || bids} className={btn}><SkipForward className="h-4 w-4" aria-hidden="true" />{t.nextInOrder}</button>
        </div>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
          {sets.map((set) => {
            const inSet = state.order.map((id) => state.players.find((item) => item.id === id)).filter((item): item is Player => !!item && item.set === set);
            const left = inSet.filter((item) => item.status === 'pending').length;
            return (
              <div key={set || 'none'}>
                <p className="sticky top-0 z-10 flex items-center justify-between bg-slate-100 px-2 py-1 text-xs font-extrabold uppercase tracking-wide text-slate-700"><span>{set || '—'}</span><span className="font-semibold normal-case">{fill(t.left, { n: left })}</span></p>
                <ul className="divide-y divide-slate-100">
                  {inSet.map((item) => {
                    const onBlock = item.id === state.current;
                    return (
                      <li key={item.id} className={`flex items-center gap-2 px-2 py-1.5 ${onBlock ? 'bg-orange-50' : ''}`}>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm font-bold ${item.status === 'pending' ? 'text-slate-900' : 'text-slate-500'}`}>{item.name}</p>
                          <p className={`truncate text-[11px] ${item.status === 'sold' ? 'font-semibold text-emerald-700' : 'text-slate-500'}`}>{onBlock ? t.inBidding : statusOf(item)}</p>
                        </div>
                        {item.status === 'pending' ? (
                          <button type="button" onClick={() => act(bringToBlock(state, item.id))} disabled={onBlock || bids} title={bids ? t.finishFirst : undefined} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-orange-600 px-3 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-40"><Gavel className="h-3.5 w-3.5" aria-hidden="true" />{t.bid}</button>
                        ) : (
                          <button type="button" onClick={() => act(returnToPool(state, item.id))} disabled={bids} className="min-h-9 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">{t.putBack}</button>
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
          <div className="mt-3 rounded-xl border border-orange-200 bg-orange-50 p-3">
            <button type="button" onClick={() => act(startSecondRound(state))} className={`${primary} w-full`}>{t.secondRound}</button>
            <p className="mt-1 text-xs text-slate-600">{t.secondRoundHelp}</p>
          </div>
        )}
        {isFinished(state) && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">{t.finished}{needed > 0 ? ` ${fill(t.short, { n: needed })}` : ''}</p>}
      </section>

      {/* The bidding panel */}
      <section aria-label={t.block} className="rounded-2xl border border-orange-200 bg-white p-3">
        {!player ? (
          <p className="rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center text-sm text-slate-600">{t.none}</p>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl bg-slate-900 p-4 text-white">
              <p className="text-xs font-bold uppercase tracking-wide text-orange-300">{t.block}{player.set ? ` · ${player.set}` : ''}{state.round === 2 ? ` · ${t.round2}` : ''}</p>
              <p className="mt-1 text-3xl font-extrabold leading-tight">{player.name}</p>
              {player.notes && <p className="text-xs text-slate-300">{player.notes}</p>}
              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-300">{bids ? t.currentBid : fill(t.startsAt, { price: money(state.settings.base) })}</p>
                  <p className="text-5xl font-extrabold tabular-nums text-orange-300" aria-live="polite">{money(bids ? currentBid(state) : state.settings.base)}</p>
                </div>
                <p className="text-right text-sm font-bold">{leader ? fill(t.leading, { team: teamName(leader) }) : t.noBid}</p>
              </div>
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {state.teams.map((item) => {
                const check = checkBid(state, item.id);
                const why = check.ok ? '' : check.reason === 'leading' ? t.whyLeading : check.reason === 'full' ? t.whyFull : fill(t.whyLimit, { price: money(maxBid(state, item.id)) });
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => bid(item.id)} disabled={!check.ok} className={`flex min-h-14 w-full flex-col items-start justify-center rounded-xl border px-3 py-1.5 text-left disabled:opacity-50 ${leader === item.id ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50'}`}>
                      <span className="text-sm font-extrabold text-slate-900">{item.name}</span>
                      <span className="text-xs font-semibold text-slate-600">{check.ok ? fill(t.bidFor, { price: money(check.price) }) : why}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={() => act(undoBid(state))} disabled={!bids} className={btn}><Undo2 className="h-4 w-4" aria-hidden="true" />{t.undoBid}</button>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-sm font-extrabold text-slate-900">{t.finish}</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-700">{t.buyer}
                  <select value={buyer} onChange={(event) => { setTeam(event.target.value); setError(''); }} className={`${fieldCls} mt-1`}>
                    <option value="">{t.pick}</option>
                    {state.teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">{t.price}
                  <input type="number" inputMode="numeric" min={state.settings.base} step={state.settings.step} value={price !== '' ? price : String(buyerPrice)} onChange={(event) => { setPrice(event.target.value); setError(''); }} className={`${fieldCls} mt-1`} />
                </label>
              </div>
              {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={finish} className={primary}>{t.markSold}</button>
                <button type="button" onClick={() => act(markUnsold(state))} disabled={bids} className={btn}>{t.markUnsold}</button>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">{t.unsoldHelp}</p>
            </div>
          </div>
        )}
      </section>

      {/* Teams */}
      <section aria-label={t.teams} className="space-y-2">
        {state.teams.map((item) => {
          const squad = boughtBy(state, item.id);
          const slots = slotsLeft(state, item.id);
          const total = state.settings.squad - state.settings.retained;
          return (
            <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="truncate text-sm font-extrabold text-slate-900">{item.name}{item.manager ? <span className="font-semibold text-slate-500"> · {item.manager}</span> : null}</h3>
                <span className="shrink-0 text-xs font-semibold text-slate-600">{fill(t.slots, { done: squad.length, all: total })}</span>
              </div>
              <div className="mt-1 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-orange-50 py-1"><p className="text-[10px] font-semibold text-slate-600">{t.purse}</p><p className="text-lg font-extrabold tabular-nums text-orange-800">{money(purseLeft(state, item.id))}</p></div>
                <div className="rounded-lg bg-slate-50 py-1"><p className="text-[10px] font-semibold text-slate-600">{t.spent}</p><p className="text-lg font-extrabold tabular-nums text-slate-900">{money(spentBy(state, item.id))}</p></div>
                <div className="rounded-lg bg-slate-50 py-1"><p className="text-[10px] font-semibold text-slate-600">{t.maxBid}</p><p className="text-lg font-extrabold tabular-nums text-slate-900">{money(maxBid(state, item.id))}</p></div>
              </div>
              <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {Array.from({ length: state.settings.retained }, (_, index) => item.retained[index]).filter((name) => name).map((name) => (
                  <li key={name} className="flex justify-between gap-2 py-1"><span className="truncate font-semibold text-slate-900">{name}</span><span className="shrink-0 text-xs text-slate-500">{t.retained}</span></li>
                ))}
                {squad.map((bought) => <li key={bought.id} className="flex justify-between gap-2 py-1"><span className="truncate font-semibold text-slate-900">{bought.name}</span><span className="shrink-0 font-bold tabular-nums text-emerald-700">{money(bought.price)}</span></li>)}
              </ul>
              {squad.length === 0 && <p className="mt-1 text-xs text-slate-500">{t.noneYet}</p>}
              <p className="mt-1 text-xs font-semibold text-slate-600">{slots > 0 ? fill(t.toFill, { n: slots }) : t.squadFull}</p>
            </article>
          );
        })}
      </section>
    </div>
  );
};
