import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, ResultActions, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { inflation } from '../../../lib/utilities/more';

const InflationCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [amount, setAmount] = useKeptState<string>('inflation', 'amount', '100000');
  const [rate, setRate] = useKeptState<string>('inflation', 'rate', '6');
  const [years, setYears] = useKeptState<string>('inflation', 'years', '10');
  const result = useMemo(() => {
    const a = parseAmount(amount);
    const t = parseAmount(years);
    if (a <= 0 || t <= 0) return null;
    const r = parseAmount(rate);
    const rows: string[][] = [];
    for (let year = 1; year <= Math.min(Math.ceil(t), 50); year += 1) {
      const step = inflation(a, r, Math.min(year, t));
      rows.push([String(year), formatInr(step.futureCost), formatInr(step.todayValue)]);
    }
    const end = inflation(a, r, t);
    return { ...end, rows, lost: (1 - end.todayValue / a) * 100 };
  }, [amount, rate, years]);
  const summary = result ? `At ${rate}% inflation, what costs ${formatInr(parseAmount(amount))} today will cost ${formatInr(result.futureCost)} in ${years} years, and ${formatInr(parseAmount(amount))} then will buy only ${formatInr(result.todayValue)} worth of today's goods. mydailyutils.in` : '';
  const quick = useValueStarters(STARTERS.calc.inflation, { amount: String(amount), rate: String(rate), years: String(years) }, { amount: setAmount, rate: setRate, years: setYears });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="inflation-start" />
        <MakerSection step={2} title="Amount and years" summary={`${formatInr(parseAmount(amount))} · ${rate}% · ${years} years`} openAlways openOnDesktop rememberAs="inflation-numbers">
          <InputGrid>
            <NumberField label="Amount today" prefix="₹" value={amount} onChange={setAmount} words />
            <NumberField label="Inflation rate (per year)" suffix="%" value={rate} onChange={setRate} />
            <NumberField label="Years" value={years} onChange={setYears} />
          </InputGrid>
        </MakerSection>
        {result && (
          <MakerSection step={3} title="Year-wise effect" summary={'Future cost and buying power each year'} openOnDesktop rememberAs="inflation-table">
            <div className="space-y-3">
              <SimpleTable caption="Year-wise effect of inflation" head={['Year', 'Future cost', 'Buying power of amount']} rows={result.rows} />
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={calcNotes(`Inflation varies by year and by what you buy (education and healthcare often rise faster than the headline rate). Use a rate that fits your own spending.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <>
              <StatGrid>
                <Stat label="Same things will cost" value={formatInr(result.futureCost)} tone="strong" />
                <Stat label="Buying power of this amount after these years" value={formatInr(result.todayValue)} tone="good" />
                <Stat label="Buying power lost" value={`${result.lost.toFixed(1)}%`} />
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

export const InflationCalculator = withStartAgain('inflation', InflationCalculatorInner);
export default InflationCalculator;
