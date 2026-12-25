import React from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { acceptNumber, useShared } from '../../../lib/shareState';

const fmt = (value: number) => (Number.isFinite(value) ? Number(value.toFixed(4)).toLocaleString('en-IN', { maximumFractionDigits: 4 }) : '—');
const num = (text: string) => (text.trim() === '' ? NaN : Number(text));

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; share: string }> = ({ label, value, onChange, share }) => {
  useShared(label, value, onChange, acceptNumber, share);
  return (
    <label className="block text-xs font-semibold text-slate-700">
      {label}
      <input type="number" inputMode="decimal" step="any" value={value} onChange={(e) => onChange(e.target.value)} className={fieldClass} />
    </label>
  );
};

const MODES = ['of', 'what', 'change', 'updown', 'whole'] as const;

/**
 * Five percentage questions. Quick start picks the question; each question keeps its own two numbers, so switching
 * back and forth loses nothing, and every number is kept in this browser.
 */
const PercentageCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [mode, setMode] = useKeptState<string>('percent', 'mode', 'of', MODES);
  const [a1, setA1] = useKeptState<string>('percent', 'a1', '15');
  const [b1, setB1] = useKeptState<string>('percent', 'b1', '2400');
  const [a2, setA2] = useKeptState<string>('percent', 'a2', '45');
  const [b2, setB2] = useKeptState<string>('percent', 'b2', '180');
  const [a3, setA3] = useKeptState<string>('percent', 'a3', '80');
  const [b3, setB3] = useKeptState<string>('percent', 'b3', '100');
  const [a4, setA4] = useKeptState<string>('percent', 'a4', '20');
  const [b4, setB4] = useKeptState<string>('percent', 'b4', '500');
  const [a5, setA5] = useKeptState<string>('percent', 'a5', '25');
  const [b5, setB5] = useKeptState<string>('percent', 'b5', '60');
  const quick = useValueStarters(STARTERS.percent, { mode }, { mode: setMode });
  const changed = mode !== 'of' || a1 !== '15' || b1 !== '2400' || a2 !== '45' || b2 !== '180' || a3 !== '80' || b3 !== '100' || a4 !== '20' || b4 !== '500' || a5 !== '25' || b5 !== '60';

  const r1 = (num(a1) / 100) * num(b1);
  const r2 = (num(a2) / num(b2)) * 100;
  const change = ((num(b3) - num(a3)) / Math.abs(num(a3))) * 100;
  const up = num(b4) * (1 + num(a4) / 100);
  const down = num(b4) * (1 - num(a4) / 100);
  const whole = (num(b5) / num(a5)) * 100;

  const QUESTIONS = {
    of: { title: 'What is X% of Y?', fields: <><Field label="Percentage (X)" value={a1} onChange={setA1} share="a1" /><Field label="Of the number (Y)" value={b1} onChange={setB1} share="b1" /></>, result: Number.isFinite(r1) ? `${fmt(num(a1))}% of ${fmt(num(b1))} = ${fmt(r1)}` : '—', working: `${fmt(num(a1))} ÷ 100 × ${fmt(num(b1))}` },
    what: { title: 'X is what percent of Y?', fields: <><Field label="Number (X)" value={a2} onChange={setA2} share="a2" /><Field label="Out of (Y)" value={b2} onChange={setB2} share="b2" /></>, result: Number.isFinite(r2) ? `${fmt(num(a2))} is ${fmt(r2)}% of ${fmt(num(b2))}` : '—', working: `${fmt(num(a2))} ÷ ${fmt(num(b2))} × 100` },
    change: { title: 'Percentage change from X to Y', fields: <><Field label="From (X)" value={a3} onChange={setA3} share="a3" /><Field label="To (Y)" value={b3} onChange={setB3} share="b3" /></>, result: Number.isFinite(change) ? `${change >= 0 ? '+' : ''}${fmt(change)}% (${change >= 0 ? 'increase' : 'decrease'})` : '—', working: `(${fmt(num(b3))} − ${fmt(num(a3))}) ÷ ${fmt(Math.abs(num(a3)))} × 100` },
    updown: { title: 'Increase or decrease Y by X%', fields: <><Field label="Percentage (X)" value={a4} onChange={setA4} share="a4" /><Field label="Number (Y)" value={b4} onChange={setB4} share="b4" /></>, result: Number.isFinite(up) ? `Increased: ${fmt(up)} · Decreased: ${fmt(down)}` : '—', working: `${fmt(num(b4))} × (1 ± ${fmt(num(a4))} ÷ 100)` },
    whole: { title: 'Reverse: Y is X% of what number?', fields: <><Field label="Percentage (X)" value={a5} onChange={setA5} share="a5" /><Field label="Known part (Y)" value={b5} onChange={setB5} share="b5" /></>, result: Number.isFinite(whole) ? `${fmt(num(b5))} is ${fmt(num(a5))}% of ${fmt(whole)}` : '—', working: `${fmt(num(b5))} ÷ ${fmt(num(a5))} × 100` },
  } as const;
  const question = QUESTIONS[(MODES as readonly string[]).includes(mode) ? (mode as keyof typeof QUESTIONS) : 'of'];

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="percent-start" />
        <MakerSection step={2} title={question.title} summary={question.result} openAlways openOnDesktop rememberAs="percent-numbers">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">{question.fields}</div>
        </MakerSection>
        <ToolNotes folded items={[
          'A rise of 25% followed by a fall of 25% does not return to the start, because the second percentage applies to a different base.',
          'Each question keeps its own numbers, so you can switch between them in Quick start without losing anything.',
          'What you type is kept in this browser only, so a refresh keeps it. Start again clears it.',
          'Everything is worked out in this browser. Nothing is sent anywhere.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">{question.title}</p>
            <p className="mt-1 text-lg font-black text-orange-800">{question.result}</p>
            {question.result !== '—' && <p className="mt-1 text-xs text-slate-500">Working: {question.working}</p>}
          </div>
          <div className="flex gap-2"><CopyMain text={question.result === '—' ? '' : question.result} label="Copy answer" disabled={question.result === '—'} /></div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={!changed} />
        </ResultPanel>
      )}
    />
  );
};

export const PercentageCalculator = withStartAgain('percent', PercentageCalculatorInner);
export default PercentageCalculator;
