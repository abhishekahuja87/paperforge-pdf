import React, { useMemo, useState } from 'react';
import { NumberField, SelectField } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ChoiceButtons } from '../../common/FieldKit';
import { MAX_WORDS_VALUE, amountToRupeeWords, integerToIndianWords, integerToInternationalWords } from '../../../lib/utilities/numberToWords';
import { parseAmount } from '../../../lib/finance/format';

type Style = 'normal' | 'upper' | 'cheque';

const STYLE_LABEL: Record<Style, string> = { normal: 'Title Case', upper: 'UPPERCASE', cheque: 'cheque style' };

const NumberToWordsInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [amount, setAmount] = useState('1234567.50');
  const [system, setSystem] = useState<'indian' | 'international'>('indian');
  const [kind, setKind] = useState<'rupees' | 'plain'>('rupees');
  const [style, setStyle] = useState<Style>('normal');

  const base = useMemo(() => {
    if (amount.trim() === '') return null;
    const value = parseAmount(amount);
    if (kind === 'rupees') return amountToRupeeWords(value, system);
    if (!Number.isFinite(value) || value < 0 || value > MAX_WORDS_VALUE || value !== Math.floor(value)) return null;
    return system === 'indian' ? integerToIndianWords(value) : integerToInternationalWords(value);
  }, [amount, system, kind]);

  const words = base === null ? null : style === 'upper' ? base.toUpperCase() : style === 'cheque' ? `**${base.toUpperCase()}**` : base;
  const figure = amount.trim() === '' || !Number.isFinite(parseAmount(amount)) ? '' : parseAmount(amount).toLocaleString(system === 'indian' ? 'en-IN' : 'en-US', { minimumFractionDigits: kind === 'rupees' ? 2 : 0, maximumFractionDigits: 2 });

  const quick = useValueStarters(STARTERS.words, { kind, style, system, amount }, { kind: (v: string) => setKind(v === 'plain' ? 'plain' : 'rupees'), style: (v: string) => setStyle(v as Style), system: (v: string) => setSystem(v === 'international' ? 'international' : 'indian'), amount: setAmount });
  const changed = !quick.untouched || amount !== '1234567.50';

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="words-start" />
        <MakerSection step={2} title="Number or amount" summary={`${amount || 'Not added yet'} · ${system === 'indian' ? 'lakh and crore' : 'million and billion'}`} openAlways openOnDesktop rememberAs="words-number">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <NumberField label="Number or amount" prefix={kind === 'rupees' ? '₹' : undefined} value={amount} onChange={setAmount} hint={kind === 'rupees' ? `Up to ${MAX_WORDS_VALUE.toLocaleString('en-IN')}, with paise` : 'Whole numbers only'} />
            <SelectField label="Number system" value={system} onChange={(value) => setSystem(value as 'indian' | 'international')} options={[
              { value: 'indian', label: 'Indian (lakh, crore)' }, { value: 'international', label: 'International (million, billion)' },
            ]} />
          </div>
        </MakerSection>
        <MakerSection step={3} title="How to write it" summary={`${kind === 'rupees' ? 'Rupees and paise' : 'Plain number'} · ${STYLE_LABEL[style]}`} openOnDesktop rememberAs="words-style">
          <div className="space-y-3">
            <ChoiceButtons label="Write as" value={kind} onChange={(value) => setKind(value as 'rupees' | 'plain')} options={[{ value: 'rupees', label: 'Rupees and paise' }, { value: 'plain', label: 'Plain number' }]} />
            <ChoiceButtons label="Letter style" value={style} onChange={(value) => setStyle(value as Style)} options={[{ value: 'normal', label: 'Title Case' }, { value: 'upper', label: 'UPPERCASE' }, { value: 'cheque', label: '**CHEQUE STYLE**' }]} />
          </div>
        </MakerSection>
        <ToolNotes folded items={[
          'Amounts are rounded to the nearest paisa.',
          'Cheque style adds asterisks before and after the words to discourage alteration.',
          'Always check the wording against the figure before using it on a cheque or legal document.',
          'Nothing you type is saved or sent anywhere. Everything is worked out in this browser.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="rounded-xl border border-slate-200 bg-white p-4" aria-live="polite">
            {figure && <p className="text-xs font-semibold text-slate-500">{kind === 'rupees' ? '₹ ' : ''}{figure}</p>}
            <p className="mt-1 text-base font-bold leading-snug text-orange-900">{words ?? (kind === 'plain' ? 'Enter a whole number from 0 to 999,999,999,999.' : 'Enter an amount from 0 to 999,999,999,999.')}</p>
          </div>
          <div className="flex gap-2"><CopyMain text={words ?? ''} label="Copy words" /></div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={!changed} />
        </ResultPanel>
      )}
    />
  );
};

export const NumberToWords = withStartAgain(null, NumberToWordsInner);
export default NumberToWords;
