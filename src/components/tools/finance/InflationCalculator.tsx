import React, { useMemo } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { withKept } from '../../common/KeptTool';
import { InputGrid, NumberField, ResultActions, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { CalcLayout } from '../../common/CalcLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { inflation } from '../../../lib/utilities/more';

const InflationCalculatorInner: React.FC<{ clearSaved?: React.ReactNode }> = ({ clearSaved }) => {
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
  const stats = result && (
    <StatGrid>
      <Stat label="Same things will cost" value={formatInr(result.futureCost)} tone="strong" />
      <Stat label="Buying power of this amount after these years" value={formatInr(result.todayValue)} tone="good" />
      <Stat label="Buying power lost" value={`${result.lost.toFixed(1)}%`} />
    </StatGrid>
  );
  const table = (tall: boolean) => result && <SimpleTable tall={tall} caption="Year-wise effect of inflation" head={['Year', 'Future cost', 'Buying power of amount']} rows={result.rows} />;
  return (
    <CalcLayout
      id="inflation"
      clearSaved={clearSaved}
      inputsSummary={joinSummary(formatInr(parseAmount(amount)), `${rate}%`, `${years} years`)}
      inputs={(
        <InputGrid>
          <NumberField label="Amount today" prefix="₹" value={amount} onChange={setAmount} words />
          <NumberField label="Inflation rate (per year)" suffix="%" value={rate} onChange={setRate} />
          <NumberField label="Years" value={years} onChange={setYears} />
        </InputGrid>
      )}
      steps={[result && { title: 'Year by year', summary: `${result.rows.length} years`, children: table(false) }]}
      notes={['Inflation varies by year and by what you buy (education and healthcare often rise faster than the headline rate). Use a rate that fits your own spending.']}
      result={stats || <p className="text-xs text-slate-500">Enter an amount and a period.</p>}
      actions={result && <ResultActions summary={summary} />}
      large={result && <>{stats}{table(true)}</>}
      largeTitle="Year-wise effect of inflation"
    />
  );
};

export const InflationCalculator = withKept('inflation', InflationCalculatorInner, { inPanel: true });
export default InflationCalculator;
