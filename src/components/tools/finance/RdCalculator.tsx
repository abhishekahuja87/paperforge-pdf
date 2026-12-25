import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, ResultActions, SimpleTable, SplitBar, Stat, StatGrid } from '../../common/CalcKit';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { afterTaxInterest } from '../../../lib/finance/calculators';
import { recurringDeposit } from '../../../lib/utilities/interest';

const RdCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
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

  const quick = useValueStarters(STARTERS.calc.rd, { monthly: String(monthly), rate: String(rate), months: String(months) }, { monthly: setMonthly, rate: setRate, months: setMonths });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="rd-start" />
        <MakerSection step={2} title="Your deposit" summary={`${formatInr(parseAmount(monthly))} a month · ${rate}% · ${months} months`} openAlways openOnDesktop rememberAs="rd-numbers">
          <InputGrid>
            <NumberField label="Monthly deposit" prefix="₹" value={monthly} onChange={setMonthly} words />
            <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} />
            <NumberField label="Your tax rate on interest (optional)" suffix="%" value={taxRate} onChange={setTaxRate} hint="Your slab rate, such as 5, 20 or 30. Leave 0 to ignore tax" />
            <NumberField label="Period in months" value={months} onChange={setMonths} step="1" hint="Banks usually offer 6 to 120 months" />
          </InputGrid>
        </MakerSection>
        {result && (
          <MakerSection step={3} title="Growth over time" summary={'Deposited, interest and value by year'} openOnDesktop rememberAs="rd-table">
            <div className="space-y-3">
              <SplitBar title="Maturity: your deposits and interest" format={formatInr} parts={[
                { label: 'Deposited', value: result.deposited, className: 'bg-slate-400' },
                { label: 'Interest', value: result.interest, className: 'bg-emerald-500' },
              ]} />
              <SimpleTable caption="Growth over time" head={['Period', 'Deposited', 'Interest', 'Value']} rows={result.rows} />
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={calcNotes(`Interest is compounded quarterly, the usual method at Indian banks. Your bank may round differently or deduct TDS; check the RD terms.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <>
              <StatGrid>
                <Stat label="Maturity amount" value={formatInr(result.total)} tone="strong" />
                <Stat label="Interest earned" value={formatInr(result.interest)} tone="good" />
                <Stat label="Total deposited" value={formatInr(result.deposited)} />
                <Stat label="Interest as share of maturity" value={`${((result.interest / result.total) * 100).toFixed(1)}%`} />
                {parseAmount(taxRate) > 0 && <Stat label="Interest after tax" value={formatInr(afterTaxInterest(result.interest, parseAmount(taxRate)).net)} tone="good" />}
                {parseAmount(taxRate) > 0 && <Stat label="Maturity after tax" value={formatInr(result.deposited + afterTaxInterest(result.interest, parseAmount(taxRate)).net)} tone="strong" />}
              </StatGrid>
              <ResultActions summary={summary} />
            </>
          ) : <p className="mt-4 text-xs text-slate-500">Enter a monthly deposit and a period of 1 to 600 months.</p>}

          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const RdCalculator = withStartAgain('rd', RdCalculatorInner);
export default RdCalculator;
