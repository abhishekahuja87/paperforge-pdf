import React, { useEffect, useRef, useState } from 'react';
import { Maximize, RotateCcw, Shuffle } from 'lucide-react';
import { Toggle } from '../../common/PanelKit';
import { fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel, panelMain, panelSecond } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { parseList, randomInt, shuffled } from '../../../lib/toolkit/pick';
import { THEME_STYLES } from '../../../lib/screens/themes';
import type { Theme } from '../../../lib/screens/timed';
import { ScreenShell } from '../screens/ScreenShell';
import { ThemePicker } from '../shared/ThemePicker';

/** Pick one or more names fairly, with a short spin, and keep the ones already picked out of the next round. */
const Picker: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const first = STARTERS.namepicker[0]!.values;
  const [text, setText] = useState(first.names);
  const [count, setCount] = useState(first.count);
  const [skipPicked, setSkipPicked] = useState(first.skip === 'yes');
  const [picked, setPicked] = useState<string[]>([]);
  const [shown, setShown] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState('');
  const [full, setFull] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  const all = parseList(text);
  const pool = skipPicked ? all.filter((name) => !picked.includes(name)) : all;
  const wanted = Math.max(1, Math.min(20, Math.floor(Number(count)) || 1));

  const pick = () => {
    setMessage('');
    if (pool.length === 0) { setMessage(all.length ? 'Everyone has been picked. Press Put everyone back to use the whole list again.' : 'Add some names first, one per line.'); return; }
    const take = Math.min(wanted, pool.length);
    const winners = shuffled(pool).slice(0, take);
    setSpinning(true);
    let ticks = 0;
    timer.current = window.setInterval(() => {
      ticks += 1;
      setShown(pool[randomInt(pool.length)]!);
      if (ticks >= 18) {
        if (timer.current) window.clearInterval(timer.current);
        timer.current = null;
        setShown(winners.join(', '));
        setPicked((list) => [...list, ...winners]);
        setSpinning(false);
      }
    }, 80);
  };

  const quick = useValueStarters(STARTERS.namepicker, { names: text, count, skip: skipPicked ? 'yes' : 'no' }, {
    names: (v) => { setText(v); setPicked([]); setShown(''); },
    count: setCount,
    skip: (v) => setSkipPicked(v === 'yes'),
  });

  return (
    <>
      <DevLayout
        options={<>
          <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="picker-start" />
          <MakerSection step={2} title="Names" summary={`${all.length} name${all.length === 1 ? '' : 's'} · pick ${wanted}${skipPicked ? ' · no repeats' : ''}`} openAlways openOnDesktop rememberAs="picker-names">
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Names, one per line (or separated by commas)
                <textarea value={text} onChange={(event) => { setText(event.target.value); setPicked([]); setShown(''); }} rows={6} placeholder={'Asha\nRahul\nMeera'} className={fieldClass} />
              </label>
              <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                <label className="text-xs font-semibold text-slate-700">How many to pick
                  <input type="number" min={1} max={20} value={count} onChange={(event) => setCount(event.target.value)} className={`${fieldClass} w-24`} />
                </label>
                <Toggle label="Do not pick the same name twice" checked={skipPicked} onChange={setSkipPicked} />
              </div>
            </div>
          </MakerSection>
          <MakerSection step={3} title="Big screen" summary={`Screen colour: ${theme}`} openOnDesktop rememberAs="picker-screen">
            <p className="mb-3 text-xs text-slate-600">Fill a projector or TV with the name, and pick with the space bar or the button.</p>
            <ThemePicker name="picker-theme" label="Screen colour" value={theme} onChange={setTheme} />
          </MakerSection>
          <ToolNotes folded items={[
            "Names are picked with your browser's secure random numbers, so every name has the same chance.",
            'Everything stays on this page and nothing is saved or sent.',
          ]} />
        </>}
        panel={(
          <ResultPanel
            title="Your result"
            status={`${all.length} name${all.length === 1 ? '' : 's'}${skipPicked && picked.length ? `, ${pool.length} left` : ''}`}
            error={message || undefined}
            actions={<>
              <button type="button" disabled={spinning} onClick={pick} className={panelMain}><Shuffle className="h-4 w-4" aria-hidden="true" />{spinning ? 'Picking...' : 'Pick now'}</button>
              <button type="button" onClick={() => setFull(true)} className={panelSecond}><Maximize className="h-4 w-4" aria-hidden="true" />Big screen</button>
            </>}
            extras={<div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" disabled={spinning || picked.length === 0} onClick={() => { setPicked([]); setShown(''); setMessage(''); }} className={panelSecond}><RotateCcw className="h-4 w-4" aria-hidden="true" />Put everyone back</button>
              <StartAgainRow onStartAgain={onStartAgain} />
            </div>}
          >
            <div role="status" aria-live="polite" className="flex min-h-24 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-4 text-center text-2xl font-extrabold text-slate-900 sm:text-3xl">{shown || 'Ready'}</div>
            {picked.length > 0 && <p className="text-xs text-slate-600"><span className="font-semibold">Picked so far:</span> {picked.join(', ')}</p>}
          </ResultPanel>
        )}
      />
      {full && (
        <ScreenShell
          surface={THEME_STYLES[theme].surface}
          label="Random name picker"
          onClose={() => setFull(false)}
          onKey={(event) => { if (event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight') { event.preventDefault(); if (!spinning) pick(); } }}
          bar={<button type="button" disabled={spinning} onClick={pick} className="flex h-14 items-center gap-2 rounded-full bg-orange-700 px-8 text-base font-bold text-white hover:bg-orange-800 disabled:opacity-50">{spinning ? 'Picking…' : 'Pick'}</button>}
        >
          <div className="m-auto flex w-full max-w-6xl flex-col items-center gap-4 px-6 text-center">
            <p aria-live="polite" className="max-w-full break-words text-[clamp(3rem,13vw,11rem)] font-black leading-none">{shown || '?'}</p>
            {message && <p role="status" className="text-[clamp(1rem,2.4vw,1.8rem)] opacity-80">{message}</p>}
            <p className="text-[clamp(0.9rem,2vw,1.5rem)] opacity-80">{pool.length} {pool.length === 1 ? 'name' : 'names'} left</p>
          </div>
        </ScreenShell>
      )}
    </>
  );
};

export const RandomPicker = withStartAgain(null, Picker);

export default RandomPicker;
