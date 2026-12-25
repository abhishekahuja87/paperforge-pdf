import React, { useMemo, useState } from 'react';
import { Copy, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FIXTURE_PAGES } from '../../../config/fixturePages';
import { SimpleTable, SelectField, NumberField, InputGrid } from '../../common/CalcKit';
import { Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, actionButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { parseAmount } from '../../../lib/finance/format';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { knockoutRounds, parseTeams, pointsTable, roundRobin, type Result } from '../../../lib/sports/fixtures';
import { ConfirmButton } from '../shared/ConfirmButton';
import { smallInput } from '../shared/toolStyles';
import { FixturePrintSheet } from './FixturePrintSheet';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { printAs } from '../../../lib/pdf/printName';

export type Format = 'single' | 'double' | 'knockout';
interface Saved {
  teamsText: string; format: Format; win: string; draw: string; scores: Record<string, [string, string]>; picks: Record<string, string>;
  /** How many times each team plays each other team, 1 to 4. */
  meets: string;
  title: string; venue: string; players: Record<string, string>; lines: string; printPoints: boolean; printPlayers: boolean; printScores: boolean;
}
const DEFAULT: Saved = { teamsText: 'Team A\nTeam B\nTeam C\nTeam D', format: 'single', win: '3', draw: '1', scores: {}, picks: {}, meets: '1', title: '', venue: '', players: {}, lines: '8', printPoints: true, printPlayers: true, printScores: false };

const read = (value: unknown): Saved | null => {
  const v = value as Partial<Saved> | null;
  if (!v || typeof v.teamsText !== 'string' || !['single', 'double', 'knockout'].includes(String(v.format))) return null;
  const meets = ['1', '2', '3', '4'].includes(String(v.meets)) ? String(v.meets) : v.format === 'double' ? '2' : '1';
  return {
    ...DEFAULT, ...v, format: v.format === 'double' ? 'single' : v.format, meets, teamsText: v.teamsText.slice(0, 2000),
    title: typeof v.title === 'string' ? v.title.slice(0, 80) : '', venue: typeof v.venue === 'string' ? v.venue.slice(0, 120) : '',
    scores: v.scores && typeof v.scores === 'object' ? v.scores : {}, picks: v.picks && typeof v.picks === 'object' ? v.picks : {}, players: v.players && typeof v.players === 'object' ? v.players : {},
  } as Saved;
};

const MAX_TEAMS = 32;
const TIMES = ['First time', 'Second time', 'Third time', 'Fourth time'];

/** `preset` is used by the tournament size pages (for example round robin for 6 teams): the team count and format start set, and the work is kept under its own key so it does not replace the main tool's saved work. */
export interface FixturePreset { teams: number; format: Format; storageKey: string }

export const TournamentFixtures: React.FC<{ preset?: FixturePreset }> = ({ preset }) => {
  const start: Saved = preset ? { ...DEFAULT, format: preset.format, teamsText: Array.from({ length: preset.teams }, (_, i) => `Team ${i + 1}`).join('\n') } : DEFAULT;
  const [saved, setSaved] = usePersisted<Saved>(preset?.storageKey ?? 'mdu-fixtures-v1', start, read);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(false);
  /** What the Fill button writes when the team box is empty: the page's own number of teams, or 4 on the main tool. */
  const fillCount = preset?.teams ?? 4;
  const fillNames = Array.from({ length: fillCount }, (_, i) => `Team ${i + 1}`).join('\n');
  const teams = useMemo(() => parseTeams(saved.teamsText).slice(0, MAX_TEAMS), [saved.teamsText]);
  const meetings = Math.min(4, Math.max(1, parseInt(saved.meets, 10) || 1));
  const robin = useMemo(() => (saved.format === 'knockout' ? [] : roundRobin(teams, meetings)), [teams, saved.format, meetings]);
  const roundsPerMeeting = Math.max(1, Math.round(robin.length / meetings));
  const bracket = useMemo(() => (saved.format === 'knockout' ? knockoutRounds(teams, saved.picks) : []), [teams, saved.format, saved.picks]);

  const key = (round: number, index: number) => `${round}-${index}`;
  const setScore = (id: string, side: 0 | 1, value: string) => {
    const current = saved.scores[id] ?? ['', ''];
    const next: [string, string] = [current[0], current[1]];
    next[side] = value;
    setSaved({ ...saved, scores: { ...saved.scores, [id]: next } });
  };

  const results: Result[] = useMemo(() => robin.flatMap((round, r) => round.flatMap(([home, away], i) => {
    const pair = saved.scores[key(r, i)];
    if (!pair || pair[0] === '' || pair[1] === '') return [];
    return [{ home, away, homeScore: Math.max(0, Math.floor(parseAmount(pair[0]))), awayScore: Math.max(0, Math.floor(parseAmount(pair[1]))) }];
  })), [robin, saved.scores]);
  const table = useMemo(() => pointsTable(teams, results, { win: Math.max(0, parseAmount(saved.win)), draw: Math.max(0, parseAmount(saved.draw)), loss: 0 }), [teams, results, saved.win, saved.draw]);

  const asText = (): string => {
    if (saved.format === 'knockout') return bracket.map((round, ri) => `${round.name}\n${round.ties.map((tie) => `${tie.a || (ri === 0 ? 'Bye' : 'To be decided')} vs ${tie.b || (ri === 0 ? 'Bye' : 'To be decided')}`).join('\n')}`).join('\n\n');
    return robin.map((round, r) => `Round ${r + 1}\n${round.map(([a, b]) => `${a} vs ${b}`).join('\n')}`).join('\n\n');
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(asText()); setNotice('Copied the fixtures.'); } catch { setNotice('Could not copy here. Select the text and copy it by hand.'); }
  };

  const starterList = preset
    ? STARTERS.fixturesPreset.map((item) => ({ ...item, hint: item.hint.replace('{n}', String(preset.teams)), values: { ...item.values, teams: String(preset.teams) } }))
    : STARTERS.fixtures;
  const matchesStarter = (values: Record<string, string>) => teams.length === Number(values.teams) && saved.format === values.format && (values.format === 'knockout' || (saved.meets === values.meets && saved.win === values.win && saved.draw === values.draw));
  const activeStarter = starterList.find((item) => matchesStarter(item.values))?.id ?? '';
  const pickStarter = (id: string) => {
    const item = starterList.find((entry) => entry.id === id);
    if (!item) return;
    const n = Number(item.values.teams);
    // Keep the names already typed; add Team k for the rest.
    const names = Array.from({ length: n }, (_, i) => teams[i] ?? `Team ${i + 1}`).join('\n');
    setSaved({ ...saved, teamsText: names, format: item.values.format as Format, meets: item.values.meets, win: item.values.win, draw: item.values.draw, scores: {}, picks: {} });
  };
  const played = Object.values(saved.scores).filter((pair) => pair[0] !== '' && pair[1] !== '').length;
  const matchCount = saved.format === 'knockout' ? bracket.reduce((sum, round) => sum + round.ties.length, 0) : robin.reduce((sum, round) => sum + round.length, 0);
  const decided = bracket.reduce((sum, round) => sum + round.ties.filter((tie) => tie.winner).length, 0);
  const champion = saved.format === 'knockout' && bracket.length > 0 ? bracket[bracket.length - 1]!.ties[0]?.winner : '';
  const formatSummary = saved.format === 'knockout' ? 'Knockout bracket' : `Round robin · ${['once', 'twice', 'three times', 'four times'][meetings - 1]} · win ${saved.win}, draw ${saved.draw}`;
  const startAgain = () => { setSaved(start); setNotice(''); setPreview(false); };

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(starterList, activeStarter)} openAlways openOnDesktop rememberAs="fixtures-start">
            <StarterChoices starters={starterList} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Teams" summary={teams.length ? `${teams.length} ${teams.length === 1 ? 'team' : 'teams'}: ${teams.slice(0, 3).join(', ')}${teams.length > 3 ? '…' : ''}` : 'Not added yet'} openAlways openOnDesktop rememberAs="fixtures-teams">
            <label className="block text-xs font-semibold text-slate-700">
              Teams or players, one on each line (up to {MAX_TEAMS})
              <textarea value={saved.teamsText} onChange={(event) => setSaved({ ...saved, teamsText: event.target.value })} rows={6} className={smallInput} />
              <span className="mt-1 block font-normal text-slate-500">{teams.length} {teams.length === 1 ? 'team' : 'teams'}. For a knockout, list the strongest first so they are kept apart.</span>
            </label>
            {teams.length < 2 && (
              <div role="status" className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                <span>Add at least two teams to make the fixtures.</span>
                <button type="button" onClick={() => setSaved({ ...saved, teamsText: fillNames })} className={actionButton}>Fill with Team 1 to Team {fillCount}</button>
              </div>
            )}
          </MakerSection>
          <MakerSection step={3} title="Format and points" summary={formatSummary} openOnDesktop rememberAs="fixtures-format">
            <InputGrid>
              <SelectField label="Format" value={saved.format} onChange={(v) => setSaved({ ...saved, format: v as Format })} options={[
                { value: 'single', label: 'Round robin (league)' }, { value: 'knockout', label: 'Knockout bracket' },
              ]} />
              {saved.format !== 'knockout' && <SelectField label="Each team plays each other team" value={saved.meets} onChange={(v) => setSaved({ ...saved, meets: v })} options={[
                { value: '1', label: 'Once' }, { value: '2', label: 'Twice (home and away)' }, { value: '3', label: 'Three times' }, { value: '4', label: 'Four times' },
              ]} />}
              {saved.format !== 'knockout' && <NumberField label="Points for a win" value={saved.win} onChange={(v) => setSaved({ ...saved, win: v })} step="1" />}
              {saved.format !== 'knockout' && <NumberField label="Points for a draw" value={saved.draw} onChange={(v) => setSaved({ ...saved, draw: v })} step="1" />}
            </InputGrid>
          </MakerSection>
          <MakerSection step={4} title={saved.format === 'knockout' ? 'Matches: tap the winners' : 'Matches and scores'} summary={teams.length < 2 ? 'Not added yet' : saved.format === 'knockout' ? `${decided} of ${matchCount} decided` : `${played} of ${matchCount} played`} openOnDesktop rememberAs="fixtures-matches">
            {teams.length < 2 ? <p className="text-xs text-slate-500">Add at least two teams in step 2.</p> : saved.format === 'knockout' ? (
                <div className="space-y-4">
                  {bracket.map((round, r) => (
                    <div key={round.name}>
                      <h3 className="text-sm font-bold text-slate-900">{round.name}</h3>
                      <ul className="mt-2 space-y-2">
                        {round.ties.map((tie, i) => (
                          <li key={i} className="rounded-xl border border-slate-200 p-2">
                            {(tie.a && tie.b) ? (
                              <div className="grid grid-cols-2 gap-2" role="group" aria-label={`${tie.a} against ${tie.b}`}>
                                {[tie.a, tie.b].map((team) => (
                                  <button key={team} type="button" aria-pressed={tie.winner === team} onClick={() => setSaved({ ...saved, picks: { ...saved.picks, [key(r, i)]: tie.winner === team ? '' : team } })}
                                    className={`min-h-10 rounded-lg border px-2 py-2 text-sm font-semibold ${tie.winner === team ? 'border-green-300 bg-green-50 text-green-900' : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'}`}>{team}{tie.winner === team ? ' ✓' : ''}</button>
                                ))}
                              </div>
                            ) : <p className="px-1 py-2 text-sm text-slate-700">{r === 0 && (tie.a || tie.b) ? `${tie.a || tie.b} has a bye` : tie.a || tie.b ? `${tie.a || tie.b} is waiting for the other match to finish` : 'Waiting for the earlier round'}</p>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {bracket.length > 0 && bracket[bracket.length - 1].ties[0].winner && <p role="status" className="rounded-xl bg-green-50 px-3 py-3 text-center text-base font-black text-green-800">Champion: {bracket[bracket.length - 1].ties[0].winner}</p>}
                  <p className="text-xs text-slate-500">Tap the winner of each match. The winners move on to the next round.</p>
                </div>
            ) : (
              <>
                <div className="space-y-4">
                  {robin.map((round, r) => (
                    <div key={r}>
                      <h3 className="text-sm font-bold text-slate-900">Round {r + 1}{meetings > 1 ? <span className="ml-2 text-xs font-semibold text-slate-500">{TIMES[Math.floor(r / roundsPerMeeting)]}</span> : null}</h3>
                      <ul className="mt-2 space-y-2">
                        {round.map(([home, away], i) => {
                          const pair = saved.scores[key(r, i)] ?? ['', ''];
                          return (
                            <li key={i} className="grid grid-cols-[1fr_3.5rem_auto_3.5rem_1fr] items-center gap-2 rounded-xl border border-slate-200 p-2 text-sm">
                              <span className="truncate text-right font-semibold text-slate-800">{home}</span>
                              <input aria-label={`${home} score`} inputMode="numeric" value={pair[0]} onChange={(event) => setScore(key(r, i), 0, event.target.value)} className="min-h-10 rounded-lg border border-slate-200 px-1 text-center" />
                              <span aria-hidden="true" className="text-slate-400">-</span>
                              <input aria-label={`${away} score`} inputMode="numeric" value={pair[1]} onChange={(event) => setScore(key(r, i), 1, event.target.value)} className="min-h-10 rounded-lg border border-slate-200 px-1 text-center" />
                              <span className="truncate font-semibold text-slate-800">{away}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500">Teams level on points are ordered by score difference, then by scores for. Enter a score in both boxes of a match to count it.{teams.length % 2 === 1 ? ' With an odd number of teams, one team rests in each round.' : ''}</p>
              </>
            )}
          </MakerSection>
          <MakerSection step={5} title="Print the fixture sheet" summary={[saved.title || 'Fixtures', saved.printPoints && saved.format !== 'knockout' ? 'points table' : '', saved.printPlayers ? 'players page' : '', saved.printScores ? 'with scores' : 'empty boxes'].filter(Boolean).join(' · ')} openOnDesktop rememberAs="fixtures-print">
            <div className="space-y-3">
              <p className="text-xs text-slate-500">An A4 sheet with every match and score boxes, {saved.format === 'knockout' ? '' : 'a points table to fill in (played, won, drawn, lost, points), '}and a page to write the players of each team. Fill it in by hand during the tournament.</p>
              <InputGrid>
                <label className="block text-xs font-semibold text-slate-700">Tournament name<input value={saved.title} maxLength={80} onChange={(e) => setSaved({ ...saved, title: e.target.value })} placeholder="Inter-school Cup" className={smallInput} /></label>
                <label className="block text-xs font-semibold text-slate-700">Venue and dates (optional)<input value={saved.venue} maxLength={120} onChange={(e) => setSaved({ ...saved, venue: e.target.value })} className={smallInput} /></label>
              </InputGrid>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {saved.format !== 'knockout' && <Toggle label="Points table at the bottom" checked={saved.printPoints} onChange={(v) => setSaved({ ...saved, printPoints: v })} />}
                <Toggle label="Page to write the players of each team" checked={saved.printPlayers} onChange={(v) => setSaved({ ...saved, printPlayers: v })} />
                <Toggle label="Print the scores I have entered" hint="Off prints empty boxes to fill in by hand." checked={saved.printScores} onChange={(v) => setSaved({ ...saved, printScores: v })} />
              </div>
              {saved.printPlayers && <SelectField label="Blank lines for each team" value={saved.lines} onChange={(v) => setSaved({ ...saved, lines: v })} options={['5', '8', '11', '15', '20'].map((n) => ({ value: n, label: n }))} />}
            </div>
          </MakerSection>
          <MakerSection step={6} title="Player names (optional)" summary={`${Object.values(saved.players).filter((v) => v.trim()).length} of ${teams.length} teams`} rememberAs="fixtures-players">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {teams.map((team) => (
                <label key={team} className="block text-xs font-semibold text-slate-700">{team}
                  <input value={saved.players[team] ?? ''} maxLength={400} onChange={(e) => setSaved({ ...saved, players: { ...saved.players, [team]: e.target.value } })} placeholder="Names, separated by commas" className={smallInput} />
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">The names print on the players page when it is ticked in step 5.</p>
          </MakerSection>
          <ToolNotes folded items={[
            'Teams, scores and winners are kept in this browser only, so a refresh keeps them. Start again clears them.',
            'Print or save as PDF opens the print window; choose Save as PDF there for a file.',
            'Everything is made in this browser. Nothing is sent anywhere.',
          ]} />
          {!preset && (
            <p className="text-xs text-slate-600">
              Ready-made match lists:{' '}
              {FIXTURE_PAGES.map((page, index) => <React.Fragment key={page.path}><Link to={page.path} className="font-semibold text-orange-800 underline">{page.name}</Link>{index < FIXTURE_PAGES.length - 1 ? ', ' : '.'}</React.Fragment>)}
            </p>
          )}
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${teams.length} teams · ${matchCount} matches`}
            actions={(
              <MakerActions
                onDownload={() => printAs('fixtures', { base: saved.title || 'tournament', details: saved.venue || `${teams.length}-teams` })}
                disabled={teams.length < 2}
                mainIcon={Printer}
                mainLabel="Print or save as PDF"
              />
            )}
            extras={<>
              <PrintCreditToggle />
              <button type="button" disabled={teams.length < 2} onClick={() => void copy()} className={actionButton}><Copy className="h-4 w-4" aria-hidden="true" />Copy</button>
              <button type="button" disabled={teams.length < 2} onClick={() => setPreview(!preview)} aria-pressed={preview} className={actionButton}>{preview ? 'Hide the sheet' : 'Show the sheet'}</button>
              <ConfirmButton label="New tournament, same teams" confirmLabel="Tap again to clear the results" onConfirm={() => setSaved({ ...saved, scores: {}, picks: {} })} disabled={Object.keys(saved.scores).length === 0 && Object.keys(saved.picks).length === 0} />
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} /></span>
            </>}
          >
            {notice && <p role="status" className="text-xs text-slate-600">{notice}</p>}
            {teams.length < 2 ? <p className="py-8 text-center text-xs text-slate-500">Add at least two teams to see the fixtures.</p> : saved.format === 'knockout' ? (
              <div className="max-h-[calc(100vh-22rem)] space-y-3 overflow-y-auto">
                {champion && <p role="status" className="rounded-lg bg-green-50 px-3 py-3 text-center text-base font-black text-green-800">Champion: {champion}</p>}
                {bracket.map((round, r) => (
                  <div key={round.name}>
                    <p className="text-xs font-semibold text-slate-700">{round.name}</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                      {round.ties.map((tie, i) => (
                        <li key={i} className="flex justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
                          <span className="truncate">{tie.a || (r === 0 ? 'Bye' : 'To be decided')} vs {tie.b || (r === 0 ? 'Bye' : 'To be decided')}</span>
                          {tie.winner && <span className="shrink-0 font-semibold text-green-800">{tie.winner} ✓</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="[&>div]:mt-0">
                <SimpleTable caption="Points table" head={['Team', 'P', 'W', 'D', 'L', 'For', 'Against', 'Diff', 'Pts']}
                  rows={table.map((row) => [row.team, String(row.played), String(row.won), String(row.drawn), String(row.lost), String(row.for), String(row.against), (row.diff > 0 ? '+' : '') + row.diff, String(row.points)])} />
              </div>
            )}
          </MakerPreview>
        </div>
      </div>
      <FixturePrintSheet
        id="fixtures-print" visible={preview && teams.length >= 2} title={saved.title || 'Fixtures'} venue={saved.venue} teams={teams} rounds={robin} roundsPerMeeting={roundsPerMeeting} meetings={meetings}
        bracket={bracket} scores={saved.scores} table={table} rules={{ win: saved.win, draw: saved.draw }} players={saved.players}
        options={{ points: saved.printPoints, players: saved.printPlayers, scores: saved.printScores, lines: parseInt(saved.lines, 10) || 8 }}
        labels={{ round: 'Round', time: TIMES, fixtures: saved.format === 'knockout' ? 'Knockout' : 'Fixtures', pointsTable: 'Points table', players: 'Teams and players', winner: 'Winner', bye: 'Bye', rules: 'Win {win} points, draw {draw} point(s), loss 0.', date: 'Date' }}
      />
    </section>
  );
};

export default TournamentFixtures;
