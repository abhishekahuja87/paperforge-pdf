import React, { useMemo } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { withKept } from '../../common/KeptTool';
import { InputGrid, Note, NumberField, SelectField, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { CalcLayout } from '../../common/CalcLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { computePpf } from '../../../lib/finance/calculators';
import { formatInr, parseAmount } from '../../../lib/finance/format';

const MAX_YEARLY = 150000;

const PpfCalculatorInner: React.FC<{ clearSaved?: React.ReactNode }> = ({ clearSaved }) => {
  const [deposit, setDeposit] = useKeptState<string>('ppf', 'deposit', '150000');
  const [rate, setRate] = useKeptState<string>('ppf', 'rate', '7.1');
  const [years, setYears] = useKeptState<string>('ppf', 'years', '15');

  const yearly = Math.min(parseAmount(deposit), MAX_YEARLY);
  const result = useMemo(() => (yearly > 0 ? computePpf(yearly, parseAmount(rate), Number(years)) : null), [yearly, rate, years]);

  const stats = result && (
    <StatGrid>
      <Stat label="Maturity value" value={formatInr(result.maturity)} tone="strong" />
      <Stat label="Total deposited" value={formatInr(result.deposited)} />
      <Stat label="Total interest" value={formatInr(result.interest)} tone="good" />
      <Stat label="Interest share of maturity" value={`${((result.interest / result.maturity) * 100).toFixed(1)}%`} />
    </StatGrid>
  );
  const table = (tall: boolean) => result && (
    <SimpleTable
      tall={tall}
      caption="Year-wise PPF balance"
      head={['Year', 'Deposited so far', 'Interest this year', 'Balance']}
      rows={result.years.map((row) => [String(row.year), formatInr(row.deposited), formatInr(row.interest), formatInr(row.balance)])}
    />
  );
  return (
    <CalcLayout
      id="ppf"
      clearSaved={clearSaved}
      inputsSummary={joinSummary(`${formatInr(yearly)} a year`, `${rate}%`, `${years} years`)}
      inputs={(
        <>
          <InputGrid>
            <NumberField label="Yearly deposit" prefix="₹" value={deposit} onChange={setDeposit} hint="Between ₹500 and ₹1,50,000 a year" words />
            <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} hint="Set by the government every quarter" />
            <SelectField label="Account period" value={years} onChange={setYears} options={[15, 20, 25, 30, 35].map((y) => ({ value: String(y), label: `${y} years${y === 15 ? ' (standard)' : ' (with extensions)'}` }))} />
          </InputGrid>
          {parseAmount(deposit) > MAX_YEARLY && <Note>Only ₹1,50,000 a year can be deposited in a PPF account, so that amount is used.</Note>}
        </>
      )}
      steps={[result && { title: 'Year by year', summary: `${result.years.length} years`, children: table(false) }]}
      notes={['Assumes the whole year\'s deposit is made before the 5th of April, so it earns interest for the full year, and that the rate stays the same. Actual PPF interest is worked out monthly on the lowest balance and the rate can change; the maturity value can differ.']}
      result={stats || <p className="text-xs text-slate-500">Enter a yearly deposit.</p>}
      large={result && <>{stats}{table(true)}</>}
      largeTitle="Year-wise PPF balance"
    />
  );
};

export const PpfCalculator = withKept('ppf', PpfCalculatorInner, { inPanel: true });
export default PpfCalculator;
