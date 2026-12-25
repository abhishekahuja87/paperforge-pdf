import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, Note, NumberField, SelectField, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { computePpf } from '../../../lib/finance/calculators';
import { formatInr, parseAmount } from '../../../lib/finance/format';

const MAX_YEARLY = 150000;

const PpfCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [deposit, setDeposit] = useKeptState<string>('ppf', 'deposit', '150000');
  const [rate, setRate] = useKeptState<string>('ppf', 'rate', '7.1');
  const [years, setYears] = useKeptState<string>('ppf', 'years', '15');

  const yearly = Math.min(parseAmount(deposit), MAX_YEARLY);
  const result = useMemo(() => (yearly > 0 ? computePpf(yearly, parseAmount(rate), Number(years)) : null), [yearly, rate, years]);

  const quick = useValueStarters(STARTERS.calc.ppf, { deposit: String(deposit), rate: String(rate), years: String(years) }, { deposit: setDeposit, rate: setRate, years: setYears });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="ppf-start" />
        <MakerSection step={2} title="Your PPF" summary={`${formatInr(parseAmount(deposit))} a year · ${rate}% · ${years} years`} openAlways openOnDesktop rememberAs="ppf-numbers">
          <InputGrid>
            <NumberField label="Yearly deposit" prefix="₹" value={deposit} onChange={setDeposit} hint="Between ₹500 and ₹1,50,000 a year" words />
            <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} hint="Set by the government every quarter" />
            <SelectField label="Account period" value={years} onChange={setYears} options={[15, 20, 25, 30, 35].map((y) => ({ value: String(y), label: `${y} years${y === 15 ? ' (standard)' : ' (with extensions)'}` }))} />
          </InputGrid>
          {parseAmount(deposit) > MAX_YEARLY && <Note>Only ₹1,50,000 a year can be deposited in a PPF account, so that amount is used.</Note>}
        </MakerSection>
        {result && (
          <MakerSection step={3} title="Year-wise balance" summary={'Deposits, interest and balance each year'} openOnDesktop rememberAs="ppf-table">
            <div className="space-y-3">
              <SimpleTable
                caption="Year-wise PPF balance"
                head={['Year', 'Deposited so far', 'Interest this year', 'Balance']}
                rows={result.years.map((row) => [String(row.year), formatInr(row.deposited), formatInr(row.interest), formatInr(row.balance)])}
              />
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={calcNotes(`Assumes the whole year's deposit is made before the 5th of April, so it earns interest for the full year, and that the rate stays the same. Actual PPF interest is worked out monthly on the lowest balance and the rate can change; the maturity value can differ.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <>
              <StatGrid>
                <Stat label="Maturity value" value={formatInr(result.maturity)} tone="strong" />
                <Stat label="Total deposited" value={formatInr(result.deposited)} />
                <Stat label="Total interest" value={formatInr(result.interest)} tone="good" />
                <Stat label="Interest share of maturity" value={`${((result.interest / result.maturity) * 100).toFixed(1)}%`} />
              </StatGrid>
            </>
          ) : <p className="mt-4 text-xs text-slate-500">Enter a yearly deposit.</p>}

          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const PpfCalculator = withStartAgain('ppf', PpfCalculatorInner);
export default PpfCalculator;
