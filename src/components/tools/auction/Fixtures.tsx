import React, { useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { knockoutRounds, pointsTable, roundRobin, type Result } from '../../../lib/sports/fixtures';
import type { FixtureData } from '../../../lib/auction/sheet';
import type { AuctionState } from '../../../lib/auction/engine';
import ui from '../../../locales/packs/auction.ui.en.json';

const t = ui.fixtures;
export type FixtureFormat = 'once' | 'twice' | 'knockout';
export type Scope = 'both' | 'teams' | 'fixtures';
interface Saved { format: FixtureFormat; scores: Record<string, [string, string]>; picks: Record<string, string>; scope: Scope; showResults: boolean }
const DEFAULT: Saved = { format: 'once', scores: {}, picks: {}, scope: 'both', showResults: true };
const read = (value: unknown): Saved | null => {
  const v = value as Partial<Saved> | null;
  if (!v || typeof v !== 'object') return null;
  return {
    format: v.format === 'twice' || v.format === 'knockout' ? v.format : 'once',
    scores: v.scores && typeof v.scores === 'object' ? v.scores : {}, picks: v.picks && typeof v.picks === 'object' ? v.picks : {},
    scope: v.scope === 'teams' || v.scope === 'fixtures' ? v.scope : 'both', showResults: v.showResults !== false,
  };
};
const score = (value: string) => Math.max(0, Math.floor(Number(value) || 0));
const key = (round: number, index: number) => `${round}-${index}`;
const input = 'min-h-8 w-12 rounded-md border border-slate-300 bg-white px-1 text-center text-sm outline-none focus:border-orange-500';

/** Fixtures for the auction's teams: made from the team names, saved in this browser, shared with the PDF, picture and print of Final teams. */
export function useFixtures(state: AuctionState) {
  const [saved, setSaved] = usePersisted<Saved>('mdu-auction-fixtures-v1', DEFAULT, read);
  const names = useMemo(() => state.teams.map((team) => team.name.trim()).filter(Boolean), [state.teams]);
  const robin = useMemo(() => (saved.format === 'knockout' ? [] : roundRobin(names, saved.format === 'twice' ? 2 : 1)), [names, saved.format]);
  const bracket = useMemo(() => (saved.format === 'knockout' ? knockoutRounds(names, saved.picks) : []), [names, saved.format, saved.picks]);
  const table = useMemo(() => {
    const results: Result[] = robin.flatMap((round, r) => round.flatMap(([home, away], i) => {
      const pair = saved.scores[key(r, i)];
      return pair && pair[0] !== '' && pair[1] !== '' ? [{ home, away, homeScore: score(pair[0]), awayScore: score(pair[1]) }] : [];
    }));
    return pointsTable(names, results, { win: 3, draw: 1, loss: 0 });
  }, [names, robin, saved.scores]);
  const data: FixtureData = { robin, scores: saved.scores, bracket, table, showResults: saved.showResults };
  return { saved, setSaved, names, robin, bracket, table, data };
}
export type FixturesApi = ReturnType<typeof useFixtures>;

export const FixturesPanel: React.FC<{ fx: FixturesApi }> = ({ fx }) => {
  const { saved, setSaved, names, robin, bracket, table } = fx;
  const setScore = (id: string, side: 0 | 1, value: string) => {
    const current = saved.scores[id] ?? ['', ''];
    const next: [string, string] = [current[0], current[1]];
    next[side] = value.replace(/\D/g, '').slice(0, 3);
    setSaved({ ...saved, scores: { ...saved.scores, [id]: next } });
  };
  const champion = bracket.length ? bracket[bracket.length - 1]!.ties[0]?.winner : '';
  return (
    <section aria-label={t.title} className="rounded-2xl border border-slate-200 bg-white p-3 print:hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-base font-extrabold text-slate-900">{t.title}</h3>
        <select aria-label={t.format} value={saved.format} onChange={(event) => setSaved({ ...saved, format: event.target.value as FixtureFormat, scores: {}, picks: {} })} className="min-h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold outline-none focus:border-orange-500">
          <option value="once">{t.once}</option>
          <option value="twice">{t.twice}</option>
          <option value="knockout">{t.knockout}</option>
        </select>
        <button type="button" onClick={() => setSaved({ ...saved, scores: {}, picks: {} })} disabled={!Object.keys(saved.scores).length && !Object.keys(saved.picks).length} className="text-xs font-semibold text-red-700 underline decoration-red-300 underline-offset-2 disabled:opacity-40">{t.clear}</button>
        <Link to="/tournament-fixtures-maker" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-orange-800 underline underline-offset-2">{t.fullTool}<ExternalLink className="h-3 w-3" aria-hidden="true" /></Link>
      </div>
      {names.length < 2 ? <p className="mt-2 text-sm text-slate-600">{t.needTeams}</p> : saved.format === 'knockout' ? (
        <div className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {bracket.map((round, r) => (
            <div key={round.name}>
              <p className="text-xs font-extrabold uppercase tracking-wide text-slate-600">{round.name}</p>
              <ul className="mt-1 space-y-1">
                {round.ties.map((tie, i) => (
                  <li key={i} className="rounded-lg border border-slate-200 p-1">
                    {tie.a && tie.b ? (
                      <div className="grid grid-cols-2 gap-1" role="group" aria-label={`${tie.a} against ${tie.b}`}>
                        {[tie.a, tie.b].map((team) => (
                          <button key={team} type="button" aria-pressed={tie.winner === team} onClick={() => setSaved({ ...saved, picks: { ...saved.picks, [key(r, i)]: tie.winner === team ? '' : team } })} className={`min-h-8 truncate rounded-md border px-1.5 text-xs font-bold ${tie.winner === team ? 'border-green-300 bg-green-50 text-green-900' : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'}`}>{team}{tie.winner === team ? ' ✓' : ''}</button>
                        ))}
                      </div>
                    ) : <p className="px-1 py-1 text-xs text-slate-600">{r === 0 && (tie.a || tie.b) ? `${tie.a || tie.b} — ${t.bye}` : t.waiting}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {champion && <p role="status" className="self-end rounded-lg bg-green-50 px-3 py-2 text-center text-sm font-black text-green-800">{t.champion}: {champion}</p>}
        </div>
      ) : (
        <div className="mt-2 grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
            {robin.map((round, r) => (
              <div key={r}>
                <p className="text-xs font-extrabold uppercase tracking-wide text-slate-600">{t.round} {r + 1}</p>
                <ul className="mt-0.5 space-y-0.5">
                  {round.map(([home, away], i) => {
                    const pair = saved.scores[key(r, i)] ?? ['', ''];
                    return (
                      <li key={i} className="grid grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-1 text-xs">
                        <span className="truncate text-right font-semibold text-slate-800">{home}</span>
                        <input aria-label={`${home} ${t.score}`} inputMode="numeric" value={pair[0]} onChange={(event) => setScore(key(r, i), 0, event.target.value)} className={input} />
                        <span aria-hidden="true" className="text-slate-400">-</span>
                        <input aria-label={`${away} ${t.score}`} inputMode="numeric" value={pair[1]} onChange={(event) => setScore(key(r, i), 1, event.target.value)} className={input} />
                        <span className="truncate font-semibold text-slate-800">{away}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <table className="h-fit w-full text-xs">
            <caption className="pb-1 text-left text-xs font-extrabold uppercase tracking-wide text-slate-600">{t.table}</caption>
            <thead><tr className="text-slate-500">{['', 'P', 'W', 'D', 'L', 'Pts'].map((label) => <th key={label} className="px-1 text-right font-semibold first:text-left">{label}</th>)}</tr></thead>
            <tbody>{table.map((row) => <tr key={row.team} className="border-t border-slate-100"><td className="max-w-[9rem] truncate px-1 py-0.5 font-bold">{row.team}</td>{[row.played, row.won, row.drawn, row.lost, row.points].map((value, i) => <td key={i} className="px-0.5 text-right tabular-nums">{row.played > 0 ? <span className={i === 4 ? 'font-extrabold' : ''}>{value}</span> : <span aria-hidden="true" className="inline-block h-4 w-6 rounded-sm border border-slate-300 align-middle" />}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-[11px] text-slate-500">{names.length % 2 === 1 && saved.format !== 'knockout' ? `${t.oddHelp} ` : ''}{t.help}</p>
    </section>
  );
};

/** The fixtures as they print: read only, drawn on the page next to the teams. */
export const FixturesPrint: React.FC<{ fx: FixturesApi; title: string; matches?: string }> = ({ fx, title, matches }) => {
  const { saved, robin, bracket, table } = fx;
  const show = saved.showResults;
  return (
    <div className="auction-fixtures hidden print:block">
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <p className="mb-2 text-sm font-semibold text-slate-600">{t.title}{matches ? ` · Matches ${matches}` : ''}</p>
      {bracket.length > 0 ? bracket.map((round) => (
        <div key={round.name} className="mb-2 break-inside-avoid">
          <p className="font-bold">{round.name}</p>
          {round.ties.map((tie, i) => <p key={i} className="border-b border-slate-300 py-0.5 text-sm"><span className="font-bold">{tie.a || t.bye}</span> vs <span className="font-bold">{tie.b || t.bye}</span> — {t.winner}: {show && tie.winner ? <strong>{tie.winner}</strong> : '____________'}</p>)}
        </div>
      )) : (
        <>
          <div className="columns-3 gap-6">
            {robin.map((round, r) => (
              <div key={r} className="mb-2 break-inside-avoid">
                <p className="font-bold">{t.round} {r + 1}</p>
                {round.map(([home, away], i) => {
                  const pair = show ? saved.scores[key(r, i)] : undefined;
                  const done = pair && pair[0] !== '' && pair[1] !== '';
                  return <p key={i} className="flex items-center justify-between gap-1 border-b border-slate-300 py-0.5 text-sm"><span className="flex-1 truncate text-right font-semibold">{home}</span><span className="inline-block h-5 w-7 border border-black text-center font-bold">{done ? pair[0] : ''}</span>-<span className="inline-block h-5 w-7 border border-black text-center font-bold">{done ? pair[1] : ''}</span><span className="flex-1 truncate font-semibold">{away}</span></p>;
                })}
              </div>
            ))}
          </div>
          <table className="mt-3 w-full max-w-md border-collapse text-sm">
            <caption className="pb-1 text-left font-bold">{t.table}</caption>
            <thead><tr>{['', 'P', 'W', 'D', 'L', 'Pts'].map((label) => <th key={label} className="border border-black px-1 text-left">{label}</th>)}</tr></thead>
            <tbody>{table.map((row) => <tr key={row.team}><td className="border border-black px-1 font-bold">{row.team}</td>{[row.played, row.won, row.drawn, row.lost, row.points].map((value, i) => <td key={i} className="h-6 w-10 border border-black px-1 text-center">{show && row.played > 0 ? value : ''}</td>)}</tr>)}</tbody>
          </table>
        </>
      )}
    </div>
  );
};
