import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, ResultActions, SelectField, SimpleTable, SplitBar, Stat, StatGrid } from '../../common/CalcKit';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { compoundInterest, simpleInterest } from '../../../lib/utilities/interest';

const SimpleCompoundInterestCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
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

  const quick = useValueStarters(STARTERS.calc.interest, { principal: String(principal), rate: String(rate), years: String(years), perYear: String(perYear) }, { principal: setPrincipal, rate: setRate, years: setYears, perYear: setPerYear });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="interest-start" />
        <MakerSection step={2} title="Principal, rate and time" summary={`${formatInr(parseAmount(principal))} · ${rate}% · ${years} years`} openAlways openOnDesktop rememberAs="interest-numbers">
          <InputGrid>
            <NumberField label="Principal amount" prefix="₹" value={principal} onChange={setPrincipal} words />
            <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} />
            <NumberField label="Time in years" value={years} onChange={setYears} hint="Use decimals for part years, e.g. 2.5" />
            <SelectField label="Compounding (for compound interest)" value={perYear} onChange={setPerYear} options={[
              { value: '1', label: 'Yearly' }, { value: '2', label: 'Half-yearly' }, { value: '4', label: 'Quarterly' }, { value: '12', label: 'Monthly' }, { value: '365', label: 'Daily' },
            ]} />
          </InputGrid>
        </MakerSection>
        {result && (
          <MakerSection step={3} title="Year-wise totals" summary={'Simple and compound totals each year'} openOnDesktop rememberAs="interest-table">
            <div className="space-y-3">
              <SplitBar title="Compound total: principal and interest" format={formatInr} parts={[
                { label: 'Principal', value: result.p, className: 'bg-slate-400' },
                { label: 'Interest', value: result.compound.interest, className: 'bg-emerald-500' },
              ]} />
              <SimpleTable caption="Year-wise totals" head={['Year', 'Simple total', 'Compound total']} rows={result.rows} />
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={calcNotes(`Simple interest: P × R × T ÷ 100. Compound interest: P × (1 + R ÷ (100 × n))^(n × T). Banks may use day counts or rounding that differ slightly.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <>
              <h2 className="mt-5 text-sm font-bold text-slate-900">Simple interest</h2>
              <StatGrid>
                <Stat label="Interest" value={formatInr(result.simple.interest)} tone="good" />
                <Stat label="Total amount" value={formatInr(result.simple.total)} tone="strong" />
              </StatGrid>
              <h2 className="mt-5 text-sm font-bold text-slate-900">Compound interest</h2>
              <StatGrid>
                <Stat label="Interest" value={formatInr(result.compound.interest)} tone="good" />
                <Stat label="Total amount" value={formatInr(result.compound.total)} tone="strong" />
              </StatGrid>
              <p className="mt-3 text-xs text-slate-600">Compounding earns {formatInr(result.compound.interest - result.simple.interest)} more than simple interest over the same period.</p>
              <ResultActions summary={summary} />
            </>
          ) : <p className="mt-4 text-xs text-slate-500">Enter a principal and a period.</p>}

          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const SimpleCompoundInterestCalculator = withStartAgain('interest', SimpleCompoundInterestCalculatorInner);
export default SimpleCompoundInterestCalculator;
