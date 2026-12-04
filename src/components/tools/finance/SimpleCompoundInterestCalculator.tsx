import React, { useMemo } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { withKept } from '../../common/KeptTool';
import { InputGrid, NumberField, ResultActions, SelectField, SimpleTable, SplitBar, Stat, StatGrid } from '../../common/CalcKit';
import { CalcLayout } from '../../common/CalcLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { compoundInterest, simpleInterest } from '../../../lib/utilities/interest';

const SimpleCompoundInterestCalculatorInner: React.FC<{ clearSaved?: React.ReactNode }> = ({ clearSaved }) => {
  const [principal, setPrincipal] = useKeptState<string>('interest', 'principal', '100000');
  const [rate, setRate] = useKeptState<string>('interest', 'rate', '8');
  const [years, setYears] = useKeptState<string>('interest', 'years', '3');
  const [perYear, setPerYear] = useKeptState<string>('interest', 'perYear', '4');

  const result = useMemo(() => {
    const p = parseAmount(principal);
    const r = parseAmount(rate);
    const t = parseAmount(years);
    if (p <= 0 || t <= 0) return null;
    const n = Number(perYear);
    const rows: string[][] = [];
    for (let year = 1; year <= Math.min(Math.ceil(t), 50); year += 1) {
      const at = Math.min(year, t);
      rows.push([String(year), formatInr(simpleInterest(p, r, at).total), formatInr(compoundInterest(p, r, at, n).total)]);
    }
    return { simple: simpleInterest(p, r, t), compound: compoundInterest(p, r, t, n), p, rows };
  }, [principal, rate, years, perYear]);

  const summary = result
    ? `Principal ${formatInr(result.p)} at ${rate}% for ${years} years. Simple interest: ${formatInr(result.simple.interest)} (total ${formatInr(result.simple.total)}). Compound interest (${perYear} times a year): ${formatInr(result.compound.interest)} (total ${formatInr(result.compound.total)}). mydailyutils.in`
    : '';

  const stats = result && (
    <>
      <h3 className="text-sm font-bold text-slate-900">Simple interest</h3>
      <StatGrid>
        <Stat label="Interest" value={formatInr(result.simple.interest)} tone="good" />
        <Stat label="Total amount" value={formatInr(result.simple.total)} tone="strong" />
      </StatGrid>
      <h3 className="mt-5 text-sm font-bold text-slate-900">Compound interest</h3>
      <StatGrid>
        <Stat label="Interest" value={formatInr(result.compound.interest)} tone="good" />
        <Stat label="Total amount" value={formatInr(result.compound.total)} tone="strong" />
      </StatGrid>
    </>
  );
  const table = (tall: boolean) => result && <SimpleTable tall={tall} caption="Year-wise totals" head={['Year', 'Simple total', 'Compound total']} rows={result.rows} />;
  return (
    <CalcLayout
      id="interest"
      clearSaved={clearSaved}
      inputsSummary={joinSummary(formatInr(parseAmount(principal)), `${rate}%`, `${years} years`)}
      inputs={(
        <InputGrid>
          <NumberField label="Principal amount" prefix="₹" value={principal} onChange={setPrincipal} words />
          <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} />
          <NumberField label="Time in years" value={years} onChange={setYears} hint="Use decimals for part years, e.g. 2.5" />
          <SelectField label="Compounding (for compound interest)" value={perYear} onChange={setPerYear} options={[
            { value: '1', label: 'Yearly' }, { value: '2', label: 'Half-yearly' }, { value: '4', label: 'Quarterly' }, { value: '12', label: 'Monthly' }, { value: '365', label: 'Daily' },
          ]} />
        </InputGrid>
      )}
      steps={[result && { title: 'Year by year', summary: `${result.rows.length} years`, children: table(false) }]}
      notes={['Simple interest: P × R × T ÷ 100. Compound interest: P × (1 + R ÷ (100 × n))^(n × T). Banks may use day counts or rounding that differ slightly.']}
      result={result ? (
        <>
          {stats}
          <p className="mt-3 text-xs text-slate-600">Compounding earns {formatInr(result.compound.interest - result.simple.interest)} more than simple interest over the same period.</p>
          <SplitBar title="Compound total: principal and interest" format={formatInr} parts={[
            { label: 'Principal', value: result.p, className: 'bg-slate-400' },
            { label: 'Interest', value: result.compound.interest, className: 'bg-emerald-500' },
          ]} />
        </>
      ) : <p className="text-xs text-slate-500">Enter a principal and a period.</p>}
      actions={result && <ResultActions summary={summary} />}
      large={result && <>{stats}{table(true)}</>}
      largeTitle="Year-wise totals"
    />
  );
};

export const SimpleCompoundInterestCalculator = withKept('interest', SimpleCompoundInterestCalculatorInner, { inPanel: true });
export default SimpleCompoundInterestCalculator;
