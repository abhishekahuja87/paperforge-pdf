import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { PositionTag } from './PositionTag';
import { boughtBy, purseLeft, retainedNames, spentBy, type AuctionState } from '../../../lib/auction/engine';
import { teamColour } from '../../../lib/auction/colours';
import ui from '../../../locales/packs/auction.ui.en.json';

const t = ui.final;
const money = (value: number) => value.toLocaleString('en-IN');

/** Every team side by side in one window, with just names and prices, so the whole auction can be seen without scrolling. */
export const Overview: React.FC<{ state: AuctionState; onClose: () => void }> = ({ state, onClose }) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const count = state.teams.length;
  const cols = count <= 6 ? count : Math.ceil(count / 2);
  // Drawn on the page itself: the board is shifted sideways to use the width, and a shifted parent would trap a fixed window.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 print:hidden" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t.overview} onClick={(event) => event.stopPropagation()} className="max-h-full w-full max-w-[1500px] overflow-auto rounded-2xl bg-white p-3 shadow-2xl">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="mr-auto text-lg font-extrabold text-slate-900">{state.title || t.title}<span className="ml-2 text-sm font-semibold text-slate-500">{t.overview}</span></h2>
          <button type="button" onClick={onClose} autoFocus className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-bold text-slate-800 hover:bg-slate-50"><X className="h-4 w-4" aria-hidden="true" />{t.close}</button>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(cols, 6))}, minmax(0, 1fr))` }}>
          {state.teams.map((team, index) => {
            const rows = [...retainedNames(team).map((name) => ({ key: `r-${name}`, name, set: '', price: null as number | null })), ...boughtBy(state, team.id).map((player) => ({ key: player.id, name: player.name, set: player.set, price: player.price as number | null }))];
            const left = purseLeft(state, team.id);
            return (
              <article key={team.id} style={{ borderTopColor: teamColour(index), borderTopWidth: 4 }} className="min-w-0 rounded-xl border border-slate-300 p-2">
                <h3 className="truncate text-base font-extrabold text-slate-900">{team.name}</h3>
                {team.manager && <p className="-mt-0.5 truncate text-xs font-semibold text-slate-500">{team.manager}</p>}
                <p className="my-1 flex justify-between text-xs font-semibold text-slate-600"><span>{t.spent} <b className="text-slate-900">{money(spentBy(state, team.id))}</b></span><span>{left < 0 ? t.over : t.purse} <b className={left < 0 ? 'text-red-700' : 'text-orange-800'}>{money(left)}</b></span></p>
                <ul className="divide-y divide-slate-100 text-sm">
                  {rows.map((row) => <li key={row.key} className="flex justify-between gap-2 py-0.5"><span className="flex min-w-0 items-center gap-1"><span className="truncate font-semibold">{row.name}</span><PositionTag positions={state.positions} set={row.set} /></span><span className="shrink-0 font-bold tabular-nums text-emerald-700">{row.price === null ? t.retained : money(row.price)}</span></li>)}
                  {rows.length === 0 && <li className="py-1 text-xs text-slate-500">{t.noPlayers}</li>}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
};
