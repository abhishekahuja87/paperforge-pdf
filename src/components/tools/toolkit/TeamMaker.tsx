import React, { useState } from 'react';
import { Shuffle } from 'lucide-react';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel, panelSecond } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { parseList, shuffled, splitTeams } from '../../../lib/toolkit/pick';

type Mode = 'teams' | 'order';

/** Split a class or group into fair random teams, or shuffle people into a numbered order for seats, turns or presentations. */
interface Made { teams: string[][]; order: string[]; message: string }

/** Makes the teams or the order from the current settings (random every time it is called). */
const make = (text: string, mode: Mode, by: 'teams' | 'size', amount: string): Made => {
  const people = parseList(text);
  if (people.length < 2) return { teams: [], order: [], message: 'Add at least two names, one per line.' };
  if (mode === 'order') return { teams: [], order: shuffled(people), message: '' };
  const n = Math.max(0, Math.floor(Number(amount)) || 0);
  if (!n) return { teams: [], order: [], message: 'Enter how many teams or how many people in each team.' };
  const count = by === 'teams' ? n : Math.ceil(people.length / n);
  if (count > people.length) return { teams: [], order: [], message: 'There are more teams than people. Lower the number.' };
  return { teams: splitTeams(people, count), order: [], message: '' };
};

const Teams: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const first = STARTERS.teammaker[0]!.values;
  const [text, setText] = useState(first.names);
  const [mode, setMode] = useState<Mode>(first.mode as Mode);
  const [by, setBy] = useState<'teams' | 'size'>(first.by as 'teams' | 'size');
  const [amount, setAmount] = useState(first.amount);
  // The page opens with a result to look at; Shuffle again makes a new one.
  const [made, setMade] = useState<Made>(() => make(first.names, first.mode as Mode, first.by as 'teams' | 'size', first.amount));
  const { teams, order, message } = made;
  const run = () => setMade(make(text, mode, by, amount));
  const quick = useValueStarters(STARTERS.teammaker, { names: text, mode, by, amount }, {
    names: setText, mode: (v) => setMode(v as Mode), by: (v) => setBy(v as 'teams' | 'size'), amount: setAmount,
  });
  const pickStarter = (id: string) => {
    quick.pick(id);
    const item = STARTERS.teammaker.find((entry) => entry.id === id);
    if (item) setMade(make(item.values.names, item.values.mode as Mode, item.values.by as 'teams' | 'size', item.values.amount));
  };
  const people = parseList(text).length;

  const asText = teams.length ? teams.map((team, i) => `Team ${i + 1}: ${team.join(', ')}`).join('\n') : order.map((name, i) => `${i + 1}. ${name}`).join('\n');

  return (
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
        <ToolNotes folded items={[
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
          extras={<StartAgainRow onStartAgain={onStartAgain} />}
        >
          <div className="max-h-[calc(100vh-18rem)] overflow-y-auto">
            {teams.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {teams.map((team, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-bold text-slate-800">Team {i + 1} <span className="font-normal text-slate-500">({team.length})</span></p>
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
  );
};

export const TeamMaker = withStartAgain(null, Teams);

export default TeamMaker;
