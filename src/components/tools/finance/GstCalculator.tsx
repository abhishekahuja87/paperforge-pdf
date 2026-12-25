import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, SelectField, Stat, StatGrid } from '../../common/CalcKit';
import { computeGst, impliedGstRate } from '../../../lib/finance/calculators';
import { formatInrPaise, formatPercent, parseAmount } from '../../../lib/finance/format';

const QUICK_RATES = [0, 3, 5, 18, 40];

const GstCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [amount, setAmount] = useKeptState<string>('gst', 'amount', '1000');
  const [rate, setRate] = useKeptState<string>('gst', 'rate', '18');
  const [mode, setMode] = useKeptState<'add' | 'remove' | 'rate'>('gst', 'mode', 'add', ['add', 'remove', 'rate']);
  const [supply, setSupply] = useKeptState<'within' | 'between'>('gst', 'supply', 'within', ['within', 'between']);
  const [withGst, setWithGst] = useKeptState<string>('gst', 'withGst', '1180');

  const result = useMemo(() => {
    const value = parseAmount(amount);
    if (value <= 0 || mode === 'rate') return null;
    return computeGst(value, parseAmount(rate), mode);
  }, [amount, rate, mode]);
  const implied = mode === 'rate' ? impliedGstRate(parseAmount(amount), parseAmount(withGst)) : null;
  const nearest = implied === null ? null : QUICK_RATES.reduce((best, candidate) => (Math.abs(candidate - implied) < Math.abs(best - implied) ? candidate : best), 0);

  const quick = useValueStarters(STARTERS.calc.gst, { rate: String(rate), mode: String(mode), supply: String(supply) }, { rate: setRate, mode: (v: string) => setMode(v as 'add' | 'remove' | 'rate'), supply: (v: string) => setSupply(v === 'between' ? 'between' : 'within') });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="gst-start" />
        <MakerSection step={2} title="Price and rate" summary={`${formatInrPaise(parseAmount(amount))} · ${mode === 'rate' ? 'find the rate' : `${rate}% ${mode === 'add' ? 'added' : 'removed'}`}`} openAlways openOnDesktop rememberAs="gst-numbers">
          <InputGrid>
            <NumberField shareKey="amount" label={mode === 'remove' ? 'Price with GST included' : 'Price without GST'} prefix="₹" value={amount} onChange={setAmount} words />
            <SelectField label="What do you want to do?" value={mode} onChange={(value) => setMode(value === 'remove' ? 'remove' : 'add')} options={[
              { value: 'add', label: 'Add GST to a price' },
              { value: 'remove', label: 'Remove GST from a price' },
              { value: 'rate', label: 'Find the GST rate from two prices' },
            ]} />
            {mode === 'rate' ? (
              <NumberField label="Price with GST" prefix="₹" value={withGst} onChange={setWithGst} words />
            ) : (
              <>
                <NumberField label="GST rate" suffix="%" value={rate} onChange={setRate} />
                <SelectField label="Where is the sale?" value={supply} onChange={(value) => setSupply(value === 'between' ? 'between' : 'within')} options={[
                  { value: 'within', label: 'Within one state (CGST + SGST)' },
                  { value: 'between', label: 'Between states (IGST)' },
                ]} />
              </>
            )}
            {mode !== 'rate' && <div>
              <p className="text-xs font-semibold text-slate-700">Quick rates</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {QUICK_RATES.map((quick) => (
                  <button key={quick} type="button" onClick={() => setRate(String(quick))} aria-pressed={parseAmount(rate) === quick} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${parseAmount(rate) === quick ? 'border-orange-700 bg-orange-50 text-orange-800' : 'border-slate-200 bg-white text-slate-700 hover:border-orange-200'}`}>{quick}%</button>
                ))}
              </div>
            </div>}
          </InputGrid>
        </MakerSection>
        <ToolNotes folded items={calcNotes(`For sales within a state, GST is split equally into CGST and SGST; for sales between states the whole amount is IGST. Check the GST rate for your product or service on the official GST rate schedule, as rates are revised from time to time.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <StatGrid>
              <Stat label="Price without GST" value={formatInrPaise(result.base)} />
              <Stat label="GST amount" value={formatInrPaise(result.gst)} tone="strong" />
              <Stat label="Price with GST" value={formatInrPaise(result.total)} tone="good" />
              {supply === 'within'
                ? <Stat label={`CGST ${formatPercent(parseAmount(rate) / 2, 2)} and SGST ${formatPercent(parseAmount(rate) / 2, 2)}, each`} value={formatInrPaise(result.half)} />
                : <Stat label={`IGST ${formatPercent(parseAmount(rate), 2)}`} value={formatInrPaise(result.gst)} />}
            </StatGrid>
          ) : mode === 'rate' ? (
            implied === null
              ? <p className="mt-4 text-xs text-slate-500">Enter the price without GST and the larger price with GST.</p>
              : (
                <StatGrid>
                  <Stat label="GST rate" value={formatPercent(implied, 2)} tone="strong" />
                  <Stat label="GST amount" value={formatInrPaise(parseAmount(withGst) - parseAmount(amount))} />
                  <Stat label="Closest standard slab" value={nearest !== null && Math.abs((nearest ?? 0) - implied) < 0.05 ? `${nearest}%` : 'None: the prices may be rounded or not at a standard rate'} tone="good" />
                </StatGrid>
              )
          ) : <p className="mt-4 text-xs text-slate-500">Enter a price.</p>}

          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const GstCalculator = withStartAgain('gst', GstCalculatorInner);
export default GstCalculator;
