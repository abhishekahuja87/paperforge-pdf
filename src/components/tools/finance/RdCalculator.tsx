import React, { useMemo } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { withKept } from '../../common/KeptTool';
import { InputGrid, NumberField, ResultActions, SimpleTable, SplitBar, Stat, StatGrid } from '../../common/CalcKit';
import { CalcLayout } from '../../common/CalcLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { afterTaxInterest } from '../../../lib/finance/calculators';
import { recurringDeposit } from '../../../lib/utilities/interest';

const RdCalculatorInner: React.FC<{ clearSaved?: React.ReactNode }> = ({ clearSaved }) => {
  const [monthly, setMonthly] = useKeptState<string>('rd', 'monthly', '5000');
  const [rate, setRate] = useKeptState<string>('rd', 'rate', '6.5');
  const [months, setMonths] = useKeptState<string>('rd', 'months', '60');
  const [taxRate, setTaxRate] = useKeptState<string>('rd', 'taxRate', '0');

  const result = useMemo(() => {
    const m = parseAmount(monthly);
    const n = Math.round(parseAmount(months));
    if (m <= 0 || n <= 0 || n > 600) return null;
    const r = parseAmount(rate);
    const checkpoints = Array.from(new Set([...Array.from({ length: Math.floor(n / 12) }, (_, i) => (i + 1) * 12), n]));
    const rows = checkpoints.map((k) => {
      const part = recurringDeposit(m, r, k);
      return [k % 12 === 0 ? `${k / 12} yr` : `${k} mo`, formatInr(part.deposited), formatInr(part.interest), formatInr(part.total)];
    });
    return { ...recurringDeposit(m, r, n), rows, n, m };
  }, [monthly, rate, months]);

  const summary = result ? `Recurring deposit of ${formatInr(result.m)} a month for ${result.n} months at ${rate}%: deposited ${formatInr(result.deposited)}, interest ${formatInr(result.interest)}, maturity ${formatInr(result.total)}. mydailyutils.in` : '';

  const stats = result && (
    <StatGrid>
      <Stat label="Maturity amount" value={formatInr(result.total)} tone="strong" />
      <Stat label="Interest earned" value={formatInr(result.interest)} tone="good" />
      <Stat label="Total deposited" value={formatInr(result.deposited)} />
      <Stat label="Interest as share of maturity" value={`${((result.interest / result.total) * 100).toFixed(1)}%`} />
      {parseAmount(taxRate) > 0 && <Stat label="Interest after tax" value={formatInr(afterTaxInterest(result.interest, parseAmount(taxRate)).net)} tone="good" />}
      {parseAmount(taxRate) > 0 && <Stat label="Maturity after tax" value={formatInr(result.deposited + afterTaxInterest(result.interest, parseAmount(taxRate)).net)} tone="strong" />}
    </StatGrid>
  );
  const table = (tall: boolean) => result && <SimpleTable tall={tall} caption="Growth over time" head={['Period', 'Deposited', 'Interest', 'Value']} rows={result.rows} />;
  return (
    <CalcLayout
      id="rd"
      clearSaved={clearSaved}
      inputsSummary={joinSummary(`${formatInr(parseAmount(monthly))} a month`, `${rate}%`, `${months} months`)}
      inputs={(
        <InputGrid>
          <NumberField label="Monthly deposit" prefix="₹" value={monthly} onChange={setMonthly} words />
          <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} />
          <NumberField label="Your tax rate on interest (optional)" suffix="%" value={taxRate} onChange={setTaxRate} hint="Your slab rate, such as 5, 20 or 30. Leave 0 to ignore tax" />
          <NumberField label="Period in months" value={months} onChange={setMonths} step="1" hint="Banks usually offer 6 to 120 months" />
        </InputGrid>
      )}
      steps={[result && { title: 'Growth over time', summary: `${result.n} months`, children: table(false) }]}
      notes={['Interest is compounded quarterly, the usual method at Indian banks. Your bank may round differently or deduct TDS; check the RD terms.']}
      result={result ? (
        <>
          {stats}
          <SplitBar title="Maturity: your deposits and interest" format={formatInr} parts={[
            { label: 'Deposited', value: result.deposited, className: 'bg-slate-400' },
            { label: 'Interest', value: result.interest, className: 'bg-emerald-500' },
          ]} />
        </>
      ) : <p className="text-xs text-slate-500">Enter a monthly deposit and a period of 1 to 600 months.</p>}
      actions={result && <ResultActions summary={summary} />}
      large={result && <>{stats}{table(true)}</>}
      largeTitle="Growth over time"
    />
  );
};

export const RdCalculator = withKept('rd', RdCalculatorInner, { inPanel: true });
export default RdCalculator;
