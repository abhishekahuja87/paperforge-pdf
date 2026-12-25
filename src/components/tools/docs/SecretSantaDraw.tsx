import React, { useState } from 'react';
import { Eye, EyeOff, Shuffle } from 'lucide-react';
import { fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel, panelMain, panelSecond } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import { MAX_PEOPLE, MIN_PEOPLE, drawSanta, parseNames, parsePairs } from '../../../lib/fun/santa';
import STARTERS from '../../../locales/packs/toolstarters.en.json';

/** Draw names for Secret Santa on one phone: pass it around and each person taps their own name. Nothing is sent anywhere. */
const Santa: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const first = STARTERS.santa[0]!.values;
  const [names, setNamesRaw] = useState(first.names);
  const [pairs, setPairsRaw] = useState(first.pairs);
  const [event, setEvent] = useState(first.event);
  const [budget, setBudget] = useState(first.budget);
  const [result, setResult] = useState<Record<string, string> | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [organiser, setOrganiser] = useState(false);
  const [message, setMessage] = useState('');

  // A change to who is playing makes the old draw wrong, so it is dropped.
  const setNames = (value: string) => { setNamesRaw(value); setResult(null); };
  const setPairs = (value: string) => { setPairsRaw(value); setResult(null); };
  const quick = useValueStarters(STARTERS.santa, { names, pairs, event, budget }, { names: setNames, pairs: setPairs, event: setEvent, budget: setBudget });
  const list = parseNames(names);
  const rules = parsePairs(pairs, list);

  const run = () => {
    setMessage('');
    if (list.length < MIN_PEOPLE) { setMessage(`Add at least ${MIN_PEOPLE} different names, one per line.`); return; }
    const draw = drawSanta(list, rules);
    if (!draw) { setMessage('These "must not draw each other" rules leave no way to draw. Remove a rule and try again.'); return; }
    setResult(draw); setOrder(list); setSeen(new Set()); setOpen(null); setOrganiser(false);
  };

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="santa-start" />
        <MakerSection step={2} title="Who is playing?" summary={`${list.length} ${list.length === 1 ? 'person' : 'people'}${rules.length ? ` · ${rules.length} rule${rules.length === 1 ? '' : 's'}` : ''}`} openAlways openOnDesktop rememberAs="santa-names">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">Names, one per line ({MIN_PEOPLE} to {MAX_PEOPLE})
              <textarea rows={6} value={names} onChange={(e) => setNames(e.target.value)} placeholder={'Asha\nRohan\nMeera\nKabir'} className={fieldClass} />
            </label>
            <label className="block text-xs font-semibold text-slate-700">Must not draw each other (optional)
              <span className="block text-xs font-normal text-slate-500">One pair per line, such as a couple: Asha - Rohan</span>
              <textarea rows={2} value={pairs} onChange={(e) => setPairs(e.target.value)} className={fieldClass} />
            </label>
          </div>
        </MakerSection>
        <MakerSection step={3} title="Event and budget" summary={[event.trim(), budget.trim()].filter(Boolean).join(' · ') || 'Not added yet'} openOnDesktop rememberAs="santa-event">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-700">Event (optional)<input type="text" maxLength={40} value={event} onChange={(e) => setEvent(e.target.value)} placeholder="Office party" className={fieldClass} /></label>
            <label className="block text-xs font-semibold text-slate-700">Gift budget (optional)<input type="text" maxLength={30} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Rs. 500" className={fieldClass} /></label>
          </div>
        </MakerSection>
        <ToolNotes folded items={[
          'The draw happens on this phone only. Closing or reloading the page forgets it, so finish before you leave.',
          'Nobody draws their own name, and pairs you list never draw each other.',
          'Nothing is saved or sent.',
        ]} />
      </>}
      panel={(
        <ResultPanel
          title="Your result"
          status={result ? `${seen.size} of ${order.length} have looked` : `${list.length} ${list.length === 1 ? 'person' : 'people'}`}
          error={message || undefined}
          actions={result ? (
            <button type="button" onClick={run} className={`${panelSecond} flex-1`}><Shuffle className="h-4 w-4" aria-hidden="true" />Draw again</button>
          ) : (
            <button type="button" onClick={run} className={panelMain}><Shuffle className="h-4 w-4" aria-hidden="true" />Draw the names</button>
          )}
          extras={<StartAgainRow onStartAgain={onStartAgain} />}
        >
          {!result ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
              <p className="text-sm font-bold text-slate-900">{event.trim() || 'Secret Santa'}</p>
              {budget.trim() && <p>Gift budget: {budget.trim()}</p>}
              <p className="mt-2">Press Draw the names, then pass the phone around. Each person taps their own name to see who they got.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-bold text-slate-900">{event.trim() ? `${event.trim()}: ` : ''}Pass the phone around</p>
              {budget.trim() && <p className="text-xs text-slate-600">Gift budget: {budget.trim()}</p>}
              {open ? (
                <div role="status" className="rounded-lg border border-orange-700 bg-orange-50 p-5 text-center">
                  <p className="text-xs text-slate-600">Hello {open}, your Secret Santa person is</p>
                  <p className="my-3 text-3xl font-extrabold text-slate-900">{result[open]}</p>
                  <p className="mb-3 text-xs text-slate-500">Remember it, then hide this before you pass the phone on.</p>
                  <button type="button" onClick={() => { setSeen((s) => new Set(s).add(open)); setOpen(null); }} className={`${panelMain} flex-none`}><EyeOff className="h-4 w-4" aria-hidden="true" />Hide and pass on</button>
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-600">Tap your own name to see who you got. Each name can be opened once.</p>
                  <ul className="grid max-h-[calc(100vh-26rem)] grid-cols-2 gap-2 overflow-y-auto">
                    {order.map((name) => (
                      <li key={name}><button type="button" disabled={seen.has(name)} onClick={() => setOpen(name)} className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:line-through">{name}</button></li>
                    ))}
                  </ul>
                </>
              )}
              <button type="button" onClick={() => setOrganiser((v) => !v)} className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-700"><Eye className="h-4 w-4" aria-hidden="true" />{organiser ? 'Hide the full list' : 'Organiser: show everyone (spoils the surprise)'}</button>
              {organiser && <ul className="grid gap-1 text-xs text-slate-700">{order.map((n) => <li key={n}>{n} gives to <strong>{result[n]}</strong></li>)}</ul>}
            </div>
          )}
        </ResultPanel>
      )}
    />
  );
};

export const SecretSantaDraw = withStartAgain(null, Santa);

export default SecretSantaDraw;
