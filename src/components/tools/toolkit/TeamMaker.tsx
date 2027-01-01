import React, { useState } from 'react';
import { Maximize, Shuffle } from 'lucide-react';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel, panelSecond } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { groupsOf, parseList, shuffled, splitTeams, splitTeamsWith } from '../../../lib/toolkit/pick';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { themeLabel, type Theme } from '../../../lib/screens/timed';
import { WHEEL_COLOURS } from '../../../lib/screens/wheel';
import { ScreenShell } from '../screens/ScreenShell';
import { ThemePicker } from '../shared/ThemePicker';

type Mode = 'teams' | 'order';

/** Split a class or group into fair random teams, or shuffle people into a numbered order for seats, turns or presentations. */
interface Made { teams: string[][]; order: string[]; message: string; /** Something to know that did not stop the split. */ note?: string }

/** Makes the teams or the order from the current settings (random every time it is called). */
const make = (text: string, mode: Mode, by: 'teams' | 'size', amount: string, together = '', apart = ''): Made => {
  const people = parseList(text);
  if (people.length < 2) return { teams: [], order: [], message: 'Add at least two names, one per line.' };
  if (mode === 'order') return { teams: [], order: shuffled(people), message: '' };
  const n = Math.max(0, Math.floor(Number(amount)) || 0);
  if (!n) return { teams: [], order: [], message: 'Enter how many teams or how many people in each team.' };
  const count = by === 'teams' ? n : Math.ceil(people.length / n);
  if (count > people.length) return { teams: [], order: [], message: 'There are more teams than people. Lower the number.' };
  const keep = groupsOf(together, people), part = groupsOf(apart, people), missing = [...new Set([...keep.missing, ...part.missing])];
  const note = missing.length ? `Not in the list of names: ${missing.slice(0, 5).join(', ')}.` : undefined;
  if (!keep.groups.length && !part.groups.length) return { teams: splitTeams(people, count), order: [], message: '', note };
  const teams = splitTeamsWith(people, count, keep.groups, part.groups);
  return teams ? { teams, order: [], message: '', note } : { teams: [], order: [], message: 'No fair split fits these rules. Take out a name from Keep together or Keep apart, or change the number of teams.' };
};

const Teams: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const first = STARTERS.teammaker[0]!.values;
  const [text, setText] = useState(first.names);
  const [mode, setMode] = useState<Mode>(first.mode as Mode);
  const [by, setBy] = useState<'teams' | 'size'>(first.by as 'teams' | 'size');
  const [amount, setAmount] = useState(first.amount);
  const [together, setTogether] = useState('');
  const [apart, setApart] = useState('');
  const [teamNames, setTeamNames] = useState('');
  const [theme, setTheme] = useState<Theme>('dark');
  const [full, setFull] = useState(false);
  // The page opens with a result to look at; Shuffle again makes a new one.
  const [made, setMade] = useState<Made>(() => make(first.names, first.mode as Mode, first.by as 'teams' | 'size', first.amount));
  const { teams, order, message } = made;
  const run = () => setMade(make(text, mode, by, amount, together, apart));
  const quick = useValueStarters(STARTERS.teammaker, { names: text, mode, by, amount }, {
    names: setText, mode: (v) => setMode(v as Mode), by: (v) => setBy(v as 'teams' | 'size'), amount: setAmount,
  });
  const pickStarter = (id: string) => {
    quick.pick(id);
    const item = STARTERS.teammaker.find((entry) => entry.id === id);
    if (item) setMade(make(item.values.names, item.values.mode as Mode, item.values.by as 'teams' | 'size', item.values.amount, together, apart));
  };
  const people = parseList(text).length;
  const given = parseList(teamNames), nameOf = (index: number) => given[index] ?? `Team ${index + 1}`;
  const rules = together.split(/\r?\n/).filter((line) => line.trim()).length + apart.split(/\r?\n/).filter((line) => line.trim()).length;
  const close = React.useCallback(() => setFull(false), []);
  const style = THEME_STYLES[theme];

  const asText = teams.length ? teams.map((team, i) => `${nameOf(i)}: ${team.join(', ')}`).join('\n') : order.map((name, i) => `${i + 1}. ${name}`).join('\n');

  return (
    <>
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={pickStarter} rememberAs="teams-start" />
        <MakerSection step={2} title="Names and what to make" summary={`${people} name${people === 1 ? '' : 's'} · ${mode === 'order' ? 'shuffled order' : by === 'teams' ? `${amount} teams` : `${amount} per team`}`} openAlways openOnDesktop rememberAs="teams-names">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">Names, one per line (or separated by commas)
              <textarea value={text} onChange={(event) => setText(event.target.value)} rows={7} placeholder={'Asha\nRahul\nMeera\nKabir'} className={fieldClass} />
            </label>
            <ChoiceButtons label="Make" value={mode} onChange={(v) => setMode(v as Mode)} options={[{ value: 'teams', label: 'Random teams' }, { value: 'order', label: 'A shuffled order' }]} />
            {mode === 'teams' && (
              <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                <ChoiceButtons label="Split by" value={by} onChange={(v) => setBy(v as 'teams' | 'size')} options={[{ value: 'teams', label: 'Number of teams' }, { value: 'size', label: 'People per team' }]} />
                <label className="text-xs font-semibold text-slate-700">{by === 'teams' ? 'Teams' : 'People in each team'}
                  <input type="number" min={1} value={amount} onChange={(event) => setAmount(event.target.value)} className={`${fieldClass} w-24`} />
                </label>
              </div>
            )}
          </div>
        </MakerSection>
        {mode === 'teams' && (
          <MakerSection step={3} title="Team rules and names (optional)" summary={rules || given.length ? [rules ? `${rules} ${rules === 1 ? 'rule' : 'rules'}` : '', given.length ? `${given.length} team names` : ''].filter(Boolean).join(' · ') : 'Not added yet'} openOnDesktop rememberAs="teams-rules">
            <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">Keep together, one group on each line
                <textarea value={together} onChange={(event) => setTogether(event.target.value)} rows={3} placeholder={'Diya, Kavya'} className={fieldClass} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Keep apart, one group on each line
                <textarea value={apart} onChange={(event) => setApart(event.target.value)} rows={3} placeholder={'Arjun, Rohan, Yash'} className={fieldClass} />
              </label>
              <label className="block text-xs font-semibold text-slate-700 md:col-span-2">Names of the teams
                <input type="text" value={teamNames} onChange={(event) => setTeamNames(event.target.value)} placeholder="Red, Blue, Green" className={fieldClass} />
              </label>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Then press Make teams again.</p>
          </MakerSection>
        )}
        <MakerSection step={mode === 'teams' ? 4 : 3} title="Big screen" summary={themeLabel(theme)} openOnDesktop rememberAs="teams-screen">
          <ThemePicker name="teams-theme" label="Screen colour" value={theme} onChange={setTheme} />
        </MakerSection>
        <ToolNotes folded items={[
          'To spread your best players, write their names on one Keep apart line: no two of them land in the same team, as long as there are enough teams.',
          "Teams and orders are shuffled with your browser's secure random numbers, so nobody is favoured.",
          'Team sizes differ by one at most when the names do not split evenly.',
          'The names stay on this page and are never saved or sent.',
        ]} />
      </>}
      panel={(
        <ResultPanel
          title="Your result"
          status={teams.length ? `${teams.length} teams` : order.length ? `${order.length} in order` : ''}
          error={message || undefined}
          actions={<>
            <button type="button" onClick={run} className={`${panelSecond} flex-1`}><Shuffle className="h-4 w-4" aria-hidden="true" />{mode === 'teams' ? 'Make teams again' : 'Shuffle again'}</button>
            <CopyMain text={asText} label="Copy result" disabled={!asText} />
          </>}
          extras={<div className="flex flex-wrap items-center justify-between gap-2"><button type="button" onClick={() => setFull(true)} disabled={!asText} className={panelSecond}><Maximize className="h-4 w-4" aria-hidden="true" />Big screen</button><StartAgainRow onStartAgain={onStartAgain} /></div>}
        >
          {made.note && <p role="status" className="text-xs font-semibold text-amber-800">{made.note}</p>}
          <div className="max-h-[calc(100vh-21rem)] overflow-y-auto">
            {teams.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {teams.map((team, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-bold text-slate-800">{nameOf(i)} <span className="font-normal text-slate-500">({team.length})</span></p>
                    <ul className="mt-1 space-y-0.5 text-sm text-slate-900">{team.map((name, j) => <li key={`${name}-${j}`}>{name}</li>)}</ul>
                  </div>
                ))}
              </div>
            )}
            {order.length > 0 && <ol className="list-decimal space-y-0.5 pl-6 text-sm text-slate-900">{order.map((name, i) => <li key={`${name}-${i}`}>{name}</li>)}</ol>}
            {!teams.length && !order.length && !message && <p className="py-6 text-center text-xs text-slate-500">Press {mode === 'teams' ? 'Make teams again' : 'Shuffle again'} to see the result.</p>}
          </div>
        </ResultPanel>
      )}
    />
    {full && (
      <ScreenShell surface={style.surface} label="Teams" onClose={close} onKey={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); run(); } }} bar={<button type="button" onClick={run} className="flex h-14 items-center gap-2 rounded-full bg-orange-700 px-8 text-base font-bold text-white hover:bg-orange-800">{mode === 'teams' ? 'Make teams again' : 'Shuffle again'}</button>}>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-10">
          {teams.length > 0 ? (
            <ul className={`m-auto grid w-full gap-4 ${teams.length > 6 ? 'sm:grid-cols-3 xl:grid-cols-4' : teams.length > 2 ? 'sm:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2'}`}>
              {teams.map((team, i) => (
                <li key={i} className={`rounded-3xl border-2 p-4 ${style.card}`} style={{ borderLeftColor: WHEEL_COLOURS[i % WHEEL_COLOURS.length], borderLeftWidth: 12 }}>
                  <p className="text-[clamp(1.2rem,3vw,2.4rem)] font-black leading-tight">{nameOf(i)}</p>
                  <p className="mt-1 text-[clamp(1rem,2.2vw,1.8rem)] leading-snug">{team.join(', ')}</p>
                </li>
              ))}
            </ul>
          ) : (
            <ol className="m-auto columns-1 gap-10 text-[clamp(1.2rem,3vw,2.4rem)] font-bold sm:columns-2">{order.map((name, i) => <li key={i} className="break-inside-avoid py-1">{i + 1}. {name}</li>)}</ol>
          )}
          {message && <p role="status" className="m-auto text-center text-xl font-bold">{message}</p>}
        </div>
      </ScreenShell>
    )}
    </>
  );
};

export const TeamMaker = withStartAgain(null, Teams);

export default TeamMaker;
