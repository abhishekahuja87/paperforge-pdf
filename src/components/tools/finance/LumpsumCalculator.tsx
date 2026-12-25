import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, ResultActions, SimpleTable, SplitBar, Stat, StatGrid } from '../../common/CalcKit';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { inflation, lumpsum, yearlyGrowth } from '../../../lib/utilities/more';

const LumpsumCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [amount, setAmount] = useKeptState<string>('lumpsum', 'amount', '500000');
  const [rate, setRate] = useKeptState<string>('lumpsum', 'rate', '12');
  const [years, setYears] = useKeptState<string>('lumpsum', 'years', '10');
  const [infl, setInfl] = useKeptState<string>('lumpsum', 'infl', '6');
  const result = useMemo(() => {
    const a = parseAmount(amount);
    const t = parseAmount(years);
    if (a <= 0 || t <= 0) return null;
    const r = parseAmount(rate);
    const i = parseAmount(infl);
    const base = lumpsum(a, r, t);
    const real = inflation(base.total, i, t).todayValue;
    const rows = yearlyGrowth(a, r, t).map((row) => [String(row.year), formatInr(row.value), formatInr(row.value - a)]);
    return { ...base, a, real, rows };
  }, [amount, rate, years, infl]);
  const summary = result ? `Lumpsum ${formatInr(result.a)} at ${rate}% for ${years} years grows to ${formatInr(result.total)} (gain ${formatInr(result.gain)}); about ${formatInr(result.real)} in today's buying power at ${infl}% inflation. mydailyutils.in` : '';
  const quick = useValueStarters(STARTERS.calc.lumpsum, { amount: String(amount), rate: String(rate), years: String(years) }, { amount: setAmount, rate: setRate, years: setYears });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="lumpsum-start" />
        <MakerSection step={2} title="Your investment" summary={`${formatInr(parseAmount(amount))} · ${rate}% · ${years} years`} openAlways openOnDesktop rememberAs="lumpsum-numbers">
          <InputGrid>
            <NumberField label="One-time investment" prefix="₹" value={amount} onChange={setAmount} words />
            <NumberField label="Expected return (per year)" suffix="%" value={rate} onChange={setRate} />
            <NumberField label="Time in years" value={years} onChange={setYears} />
            <NumberField label="Inflation (optional)" suffix="%" value={infl} onChange={setInfl} hint="Shows what the future value is worth in today's money" />
          </InputGrid>
        </MakerSection>
        {result && (
          <MakerSection step={3} title="Year-wise growth" summary={'Value and gain each year'} openOnDesktop rememberAs="lumpsum-table">
            <div className="space-y-3">
              <SplitBar title="Future value: invested amount and gain" format={formatInr} parts={[
                { label: 'Invested', value: result.a, className: 'bg-slate-400' },
                { label: 'Gain', value: result.gain, className: 'bg-emerald-500' },
              ]} />
              <SimpleTable caption="Year-wise growth" head={['Year', 'Value', 'Gain so far']} rows={result.rows} />
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={calcNotes(`Market returns are not guaranteed and vary year to year; this assumes one steady rate. Taxes and charges are not included.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <>
              <StatGrid>
                <Stat label="Future value" value={formatInr(result.total)} tone="strong" />
                <Stat label="Estimated gain" value={formatInr(result.gain)} tone="good" />
                <Stat label="Amount invested" value={formatInr(result.a)} />
                <Stat label="Growth multiple" value={`${(result.total / result.a).toFixed(2)}×`} />
                <Stat label="Future value in today's buying power" value={formatInr(result.real)} />
              </StatGrid>
              <ResultActions summary={summary} />
            </>
          ) : <p className="mt-4 text-xs text-slate-500">Enter an amount and a period.</p>}

          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const LumpsumCalculator = withStartAgain('lumpsum', LumpsumCalculatorInner);
export default LumpsumCalculator;
