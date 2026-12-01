import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ChoiceButtons, CopyButton } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { crackTime, entropyBits, generatePassword, generatePin, type PasswordOptions } from '../../../lib/utilities/password';
import { CopyMain, DevLayout, ResultPanel, panelSecond } from '../devtools/DevLayout';

/** Strong random passwords or PINs with a strength meter and a guess-time estimate. Made with the browser's secure random numbers. */
export const PasswordGenerator: React.FC = () => {
  const [mode, setMode] = useState<'password' | 'pin'>('password');
  const [count, setCount] = useState('1');
  const [pinLength, setPinLength] = useState(6);
  const [options, setOptions] = useState<PasswordOptions>({ length: 16, lower: true, upper: true, digits: true, symbols: true, avoidLookAlikes: false });
  const [list, setList] = useState<string[]>([]);

  const anySet = options.lower || options.upper || options.digits || options.symbols;
  const regenerate = useCallback(() => {
    const n = Number(count);
    setList(Array.from({ length: n }, () => (mode === 'pin' ? generatePin(pinLength) : generatePassword(options))));
  }, [count, mode, pinLength, options]);
  useEffect(() => { regenerate(); }, [regenerate]);

  const set = <K extends keyof PasswordOptions>(key: K, value: PasswordOptions[K]) => setOptions((current) => ({ ...current, [key]: value }));
  const bits = mode === 'pin' ? Math.floor(pinLength * Math.log2(10)) : entropyBits(options);
  const level = mode === 'pin' ? (bits >= 36 ? 2 : 1) : bits >= 100 ? 4 : bits >= 70 ? 3 : bits >= 50 ? 2 : 1;
  const label = mode === 'pin' ? 'A PIN is only safe where attempts are limited' : ['', 'Weak', 'Fair', 'Strong', 'Very strong'][level];
  const usable = mode === 'pin' || anySet;
  const shown = usable ? list : [];

  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="What to make" summary={`${mode === 'pin' ? `${pinLength}-digit PIN` : `${options.length}-character password`} · ${count}`} openAlways openOnDesktop rememberAs="password-mode">
          <div className="space-y-3">
            <ChoiceButtons label="What to generate" value={mode} onChange={(value) => setMode(value as 'password' | 'pin')} options={[{ value: 'password', label: 'Password' }, { value: 'pin', label: 'Numeric PIN' }]} />
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">How many</p>
              <ChoiceButtons label="How many to generate" value={count} onChange={setCount} options={[{ value: '1', label: '1' }, { value: '5', label: '5' }, { value: '10', label: '10' }]} />
            </div>
          </div>
        </MakerSection>
        <MakerSection step={2} title={mode === 'pin' ? 'PIN length' : 'Length and characters'} summary={mode === 'pin' ? `${pinLength} digits` : [options.lower && 'a-z', options.upper && 'A-Z', options.digits && '0-9', options.symbols && 'symbols', options.avoidLookAlikes && 'no look-alikes'].filter(Boolean).join(' · ')} openAlways openOnDesktop rememberAs="password-chars">
          {mode === 'password' ? (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Length: {options.length}
                <input type="range" min={6} max={64} value={options.length} onChange={(event) => set('length', Number(event.target.value))} className="mt-2 w-full accent-orange-700" />
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <Toggle label="Lowercase (a-z)" checked={options.lower} onChange={(v) => set('lower', v)} />
                <Toggle label="Uppercase (A-Z)" checked={options.upper} onChange={(v) => set('upper', v)} />
                <Toggle label="Numbers (0-9)" checked={options.digits} onChange={(v) => set('digits', v)} />
                <Toggle label="Symbols (!@#…)" checked={options.symbols} onChange={(v) => set('symbols', v)} />
                <Toggle label="Avoid look-alikes (0 O 1 l I)" hint="Easier to read out or type from paper." checked={options.avoidLookAlikes} onChange={(v) => set('avoidLookAlikes', v)} />
              </div>
            </div>
          ) : (
            <label className="block text-xs font-semibold text-slate-700">PIN length: {pinLength} digits
              <input type="range" min={4} max={12} value={pinLength} onChange={(event) => setPinLength(Number(event.target.value))} className="mt-2 w-full accent-orange-700" />
            </label>
          )}
        </MakerSection>
        <ToolNotes folded items={[
          'Made with the browser’s secure random numbers. Nothing is stored or sent.',
          'The guess-time estimate assumes 10 billion guesses a second against a fast, unprotected target and is only a guide.',
          'Use a different password for every account, and keep them in a password manager.',
        ]} />
      </>}
      panel={(
        <ResultPanel title={mode === 'pin' ? 'Your PIN' : shown.length > 1 ? 'Your passwords' : 'Your password'} status={usable ? label : ''} error={usable ? undefined : 'Tick at least one kind of character.'}>
          {usable && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <ul className="space-y-2" aria-live="polite">
                {shown.map((item, index) => (
                  <li key={`${index}-${item}`} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 break-all font-mono text-lg font-bold text-slate-900">{item}</span>
                    {shown.length > 1 && <CopyButton text={item} label="Copy" />}
                  </li>
                ))}
              </ul>
              <div>
                <div className="flex gap-1" role="img" aria-label={`Strength: ${label}`}>
                  {[1, 2, 3, 4].map((step) => <span key={step} className={`h-1.5 flex-1 rounded-full ${step <= level ? (level >= 3 ? 'bg-emerald-500' : level === 2 ? 'bg-amber-500' : 'bg-red-500') : 'bg-slate-200'}`} />)}
                </div>
                <p className="mt-2 text-xs text-slate-600">About {bits} bits of randomness. A fast attacker would need {crackTime(bits)} to guess it.</p>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <CopyMain text={shown.join('\n')} label={shown.length > 1 ? 'Copy all' : 'Copy'} />
            <button type="button" onClick={regenerate} disabled={!usable} className={panelSecond}><RefreshCw className="h-4 w-4" aria-hidden="true" />New</button>
          </div>
        </ResultPanel>
      )}
    />
  );
};

export default PasswordGenerator;
