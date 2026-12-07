import React, { useState } from 'react';
import { Download, FileSpreadsheet, Image as ImageIcon, Maximize2, Plus, Printer, X } from 'lucide-react';
import { PositionTag } from './PositionTag';
import { eventDates } from '../../../lib/auction/dates';
import { Overview } from './Overview';
import { teamColour } from '../../../lib/auction/colours';
import { ShareFileButton } from '../../common/ShareFileButton';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { canvasToBlob, saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { fileStamp } from '../../../lib/pdf/naming';
import { poolCsv, squadsCsv } from '../../../lib/auction/engine';
import { finalSheets, fixtureSheets, sheetsToCanvas } from '../../../lib/auction/sheet';
import { FixturesPanel, FixturesPrint, useFixtures, type Scope } from './Fixtures';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { printAs } from '../../../lib/pdf/printName';
import ui from '../../../locales/packs/auction.ui.en.json';
import { addToTeam, boughtBy, moveRetained, moveToTeam, purseLeft, retainedNames, returnToPool, spentBy, swapPlayers, type AuctionState, type Team } from '../../../lib/auction/engine';

const t = ui.final;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
const money = (value: number) => value.toLocaleString('en-IN');
const iconBtn = 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-60';
const link = 'inline-flex items-center gap-1 text-xs font-semibold text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-orange-800 disabled:no-underline disabled:opacity-40';
const tool = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60';
const control = 'min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200';
const PRINT_ID = 'auction-final-sheet';

interface Common { state: AuctionState; change: (next: AuctionState) => void }

const AddPlayer: React.FC<{ team: Team } & Common> = ({ team, state, change }) => {
  const [pick, setPick] = useState('');
  const [name, setName] = useState('');
  const [price, setPrice] = useState(String(state.settings.base));
  const waiting = state.players.filter((player) => player.status !== 'sold');
  const amount = Number(price);
  const ready = (pick !== '' || name.trim() !== '') && price !== '' && Number.isFinite(amount) && amount >= 0;
  const add = () => {
    if (!ready) return;
    change(addToTeam(state, team.id, pick ? { id: pick } : { name }, amount));
    setPick(''); setName('');
  };
  return (
    <details className="mt-1.5 border-t border-dashed border-slate-300 pt-1 print:hidden">
    <summary className="cursor-pointer text-xs font-semibold text-orange-800 underline underline-offset-2">{t.addOpen}</summary>
    <form className="mt-1.5 flex flex-wrap items-end gap-1.5" onSubmit={(event) => { event.preventDefault(); add(); }}>
      <label className="min-w-0 flex-1 basis-36 text-[11px] font-semibold text-slate-600">{t.addFrom}
        <select value={pick} onChange={(event) => { setPick(event.target.value); if (event.target.value) setName(''); }} className={`${control} mt-0.5 w-full`}>
          <option value="">—</option>
          {waiting.map((player) => <option key={player.id} value={player.id}>{player.name}{player.set ? ` (${player.set})` : ''}</option>)}
        </select>
      </label>
      <label className="min-w-0 flex-1 basis-28 text-[11px] font-semibold text-slate-600">{t.addNew}
        <input value={name} maxLength={80} onChange={(event) => { setName(event.target.value); if (event.target.value) setPick(''); }} className={`${control} mt-0.5 w-full`} />
      </label>
      <label className="w-20 text-[11px] font-semibold text-slate-600">{t.addPrice}
        <input type="number" inputMode="numeric" min={0} value={price} onChange={(event) => setPrice(event.target.value)} className={`${control} mt-0.5 w-full`} />
      </label>
      <button type="submit" disabled={!ready} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-orange-600 px-3 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-40"><Plus className="h-4 w-4" aria-hidden="true" />{t.addGo}</button>
    </form>
    </details>
  );
};

export const FinalTab: React.FC<Common> = ({ state, change }) => {
  const others = (team: Team) => state.teams.filter((item) => item.id !== team.id);
  const teamName = (id: string | null) => state.teams.find((item) => item.id === id)?.name ?? '';
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const saveCsv = (text: string, kind: string) => saveBlob(bytesToBlob(new TextEncoder().encode(text), 'text/csv'), `${(state.title || 'auction').replace(/[^\w-]+/g, '-').toLowerCase()}-${kind}-${fileStamp()}.csv`);
  const fx = useFixtures(state);
  const sheets = () => [
    ...(fx.saved.scope === 'fixtures' ? [] : finalSheets(state, today)),
    ...(fx.saved.scope === 'teams' || (!fx.robin.length && !fx.bracket.length) ? [] : fixtureSheets(state, today, fx.data)),
  ];
  const pageCount = sheets().length;
  const makePdf = async () => {
    const blob = pdfBlob(await buildPdfFromSheets(sheets(), state.title || t.title));
    const name = generateFileName('auction-final-teams', 'pdf', { base: state.title });
    return { blob, name, file: toFile(blob, name) };
  };
  const download = async () => { setBusy(true); try { const out = await makePdf(); saveBlob(out.blob, out.name); } finally { setBusy(false); } };
  const saveImage = async () => {
    setBusy(true);
    try { saveBlob(await canvasToBlob(sheetsToCanvas(sheets())), generateFileName('auction-final-teams', 'png', { base: state.title })); } finally { setBusy(false); }
  };

  /** Apply the choice made in an Exchange box: "move:<team>" or "swap:<player>". */
  const exchange = (kind: 'player' | 'retained', id: string, owner: Team, value: string) => {
    const [action, target] = value.split(':') as ['move' | 'swap', string];
    if (kind === 'retained') { if (action === 'move') change(moveRetained(state, owner.id, id, target)); return; }
    change(action === 'move' ? moveToTeam(state, id, target) : swapPlayers(state, id, target));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl border border-slate-200 bg-white px-2.5 py-1.5 print:hidden">
        <button type="button" onClick={() => { void download(); }} disabled={busy} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-orange-700 px-3 text-xs font-bold text-white hover:bg-orange-800 disabled:opacity-60"><Download className="h-3.5 w-3.5" aria-hidden="true" />{busy ? t.building : t.pdf}{pageCount > 1 && <span className="rounded-full bg-white/20 px-1.5 text-[10px]">{pageCount}</span>}</button>
        <button type="button" onClick={() => { void saveImage(); }} disabled={busy} className={tool}><ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />{t.image}</button>
        <button type="button" onClick={() => printAs('auction-final-teams', { base: state.title })} title={t.print} aria-label={t.print} className={iconBtn}><Printer className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" onClick={() => setAll(true)} title={t.viewAll} aria-label={t.viewAll} className={iconBtn}><Maximize2 className="h-4 w-4" aria-hidden="true" /></button>
        <ShareFileButton getFile={async () => (await makePdf()).file} title={state.title} className={iconBtn} iconOnly />
        <label className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-700">{t.include}
          <select value={fx.saved.scope} onChange={(event) => fx.setSaved({ ...fx.saved, scope: event.target.value as Scope })} className="min-h-8 rounded-lg border border-slate-300 bg-white px-1.5 text-xs font-semibold outline-none focus:border-orange-500">
            <option value="both">{t.both}</option><option value="teams">{t.onlyTeams}</option><option value="fixtures">{t.onlyFixtures}</option>
          </select>
        </label>
        {fx.saved.scope !== 'teams' && <label className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700"><input type="checkbox" checked={fx.saved.showResults} onChange={(event) => fx.setSaved({ ...fx.saved, showResults: event.target.checked })} />{t.results}</label>}
        <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" onClick={() => saveCsv(squadsCsv(state), 'squads')} disabled={!state.players.length} title={ui.top.csvSquadsHelp} className={link}><FileSpreadsheet className="h-3 w-3" aria-hidden="true" />{t.excelSquads}</button>
        <button type="button" onClick={() => saveCsv(poolCsv(state), 'players')} disabled={!state.players.length} title={ui.top.csvPoolHelp} className={link}><FileSpreadsheet className="h-3 w-3" aria-hidden="true" />{t.excelPlayers}</button>
          <PrintCreditToggle compact />
        </span>
      </div>

      <div id={PRINT_ID} className="rounded-2xl bg-white p-3 text-slate-900 sm:p-4">
        <style>{`@media print { body * { visibility: hidden !important; } #${PRINT_ID}, #${PRINT_ID} * { visibility: visible !important; } #${PRINT_ID} { position: absolute; left: 0; top: 0; width: 100%; padding: 8mm; } .auction-team { break-inside: avoid; } @page { size: A4 landscape; margin: 8mm; } }`}</style>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
          <h2 className="text-2xl font-extrabold">{state.title || t.title}</h2>
          <p className="text-sm font-semibold text-slate-600">{[t.title, state.organisers, eventDates(state).line, today].filter(Boolean).join(' · ')}</p>
        </div>
        <div className={`grid gap-3 md:grid-cols-2 xl:grid-cols-3 print:grid-cols-3 ${fx.saved.scope === 'fixtures' ? 'print:hidden' : ''}`}>
          {state.teams.map((team, teamIndex) => {
            const bought = boughtBy(state, team.id);
            const retained = retainedNames(team);
            const total = retained.length + bought.length;
            const left = purseLeft(state, team.id);
            return (
              <article key={team.id} style={{ borderTopColor: teamColour(teamIndex), borderTopWidth: 4 }} className="auction-team rounded-xl border border-slate-300 p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="min-w-0 truncate text-lg font-extrabold">{team.name}</h3>
                  <span className="shrink-0 text-sm font-bold text-slate-600">{total} {total === 1 ? t.player : t.players.toLowerCase()}{total > state.settings.squad ? ` · ${fill(t.overLimit, { n: total - state.settings.squad })}` : ''}</span>
                </div>
                {team.manager && <p className="-mt-0.5 text-sm font-semibold text-slate-500">{team.manager}</p>}
                <div className="my-2 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg bg-slate-50 py-1"><p className="text-[11px] font-semibold text-slate-600">{t.spent}</p><p className="text-xl font-extrabold tabular-nums">{money(spentBy(state, team.id))}</p></div>
                  <div className={`rounded-lg py-1 ${left < 0 ? 'bg-red-50' : 'bg-orange-50'}`}><p className="text-[11px] font-semibold text-slate-600">{left < 0 ? t.over : t.purse}</p><p className={`text-xl font-extrabold tabular-nums ${left < 0 ? 'text-red-700' : 'text-orange-800'}`}>{money(left)}</p></div>
                </div>
                {total === 0 && <p className="py-2 text-sm text-slate-500">{t.noPlayers}</p>}
                <ul className="divide-y divide-slate-200">
                  {retained.map((name) => (
                    <li key={`r-${name}`} className="flex items-center gap-2 py-1.5">
                      <span className="min-w-0 flex-1 truncate text-base font-bold">{name}</span>
                      <span className="shrink-0 text-sm font-bold text-emerald-700">{t.retained}</span>
                      <select value="" aria-label={`${t.exchange} ${name}`} onChange={(event) => exchange('retained', name, team, event.target.value)} className={`${control} w-28 shrink-0 print:hidden`}>
                        <option value="">{t.exchange}</option>
                        <optgroup label={t.moveTo}>{others(team).map((item) => <option key={item.id} value={`move:${item.id}`}>{item.name}</option>)}</optgroup>
                      </select>
                      <button type="button" aria-label={`${t.remove} ${name}`} title={t.remove} onClick={() => change({ ...state, teams: state.teams.map((item) => (item.id === team.id ? { ...item, retained: item.retained.filter((x) => x !== name) } : item)) })} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 print:hidden"><X className="h-4 w-4" aria-hidden="true" /></button>
                    </li>
                  ))}
                  {bought.map((player) => (
                    <li key={player.id} className="flex items-center gap-2 py-1.5">
                      <span className="min-w-0 flex-1"><span className="block truncate text-base font-bold">{player.name}</span>{player.set && <PositionTag positions={state.positions} set={player.set} className="mt-0.5" />}</span>
                      <span className="shrink-0 text-base font-extrabold tabular-nums text-emerald-700">{money(player.price)}</span>
                      <select value="" aria-label={`${t.exchange} ${player.name}`} onChange={(event) => exchange('player', player.id, team, event.target.value)} className={`${control} w-28 shrink-0 print:hidden`}>
                        <option value="">{t.exchange}</option>
                        <optgroup label={t.moveTo}>{others(team).map((item) => <option key={item.id} value={`move:${item.id}`}>{item.name}</option>)}</optgroup>
                        {others(team).map((item) => {
                          const theirs = boughtBy(state, item.id);
                          return theirs.length ? <optgroup key={item.id} label={`${t.swapWith} ${item.name}`}>{theirs.map((other) => <option key={other.id} value={`swap:${other.id}`}>{other.name} ({teamName(other.team)})</option>)}</optgroup> : null;
                        })}
                      </select>
                      <button type="button" aria-label={`${t.remove} ${player.name}`} title={t.remove} onClick={() => change(returnToPool(state, player.id))} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 print:hidden"><X className="h-4 w-4" aria-hidden="true" /></button>
                    </li>
                  ))}
                </ul>
                <AddPlayer team={team} state={state} change={change} />
              </article>
            );
          })}
        </div>
        {fx.saved.scope !== 'teams' && <div className={fx.saved.scope === 'both' ? 'print:break-before-page' : ''}><FixturesPrint fx={fx} title={state.title || t.title} matches={eventDates(state).play} /></div>}
      </div>
      <FixturesPanel fx={fx} />
      {all && <Overview state={state} onClose={() => setAll(false)} />}
    </div>
  );
};
