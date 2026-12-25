import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { computeSip, inflationAdjusted, sipForTarget } from '../../../lib/finance/calculators';
import { formatInr, parseAmount } from '../../../lib/finance/format';

const SipCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [monthly, setMonthly] = useKeptState<string>('sip', 'monthly', '10000');
  const [rate, setRate] = useKeptState<string>('sip', 'rate', '12');
  const [years, setYears] = useKeptState<string>('sip', 'years', '15');
  const [stepUp, setStepUp] = useKeptState<string>('sip', 'stepUp', '0');
  const [inflation, setInflation] = useKeptState<string>('sip', 'inflation', '6');
  const [goal, setGoal] = useKeptState<string>('sip', 'goal', '');

  const result = useMemo(() => {
    const m = parseAmount(monthly);
    const y = parseAmount(years);
    if (m <= 0 || y <= 0) return null;
    return computeSip(m, parseAmount(rate), y, parseAmount(stepUp));
  }, [monthly, rate, years, stepUp]);

  const goalNeeded = useMemo(() => {
    const g = parseAmount(goal);
    const y = parseAmount(years);
    if (g <= 0 || y <= 0) return null;
    const monthlyNeeded = sipForTarget(g, parseAmount(rate), y, parseAmount(stepUp));
    return monthlyNeeded > 0 ? { monthlyNeeded, total: computeSip(monthlyNeeded, parseAmount(rate), y, parseAmount(stepUp)).invested } : null;
  }, [goal, years, rate, stepUp]);

  const inflationRate = parseAmount(inflation);

  const quick = useValueStarters(STARTERS.calc.sip, { monthly: String(monthly), rate: String(rate), years: String(years), stepUp: String(stepUp) }, { monthly: setMonthly, rate: setRate, years: setYears, stepUp: setStepUp });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="sip-start" />
        <MakerSection step={2} title="Your SIP" summary={`${formatInr(parseAmount(monthly))} a month · ${rate}% · ${years} years`} openAlways openOnDesktop rememberAs="sip-numbers">
          <InputGrid>
            <NumberField label="Monthly investment" prefix="₹" value={monthly} onChange={setMonthly} words />
            <NumberField label="Expected return (per year)" suffix="%" value={rate} onChange={setRate} hint="Returns are not guaranteed" />
            <NumberField label="Time period" suffix="years" value={years} onChange={setYears} />
            <NumberField label="Yearly step-up (optional)" suffix="%" value={stepUp} onChange={setStepUp} hint="Raise the SIP by this much every year" />
            <NumberField label="Expected inflation (per year)" suffix="%" value={inflation} onChange={setInflation} hint="An assumption you can change; set 0 to hide" />
            <NumberField label="Goal amount (optional)" prefix="₹" value={goal} onChange={setGoal} hint="See the monthly SIP that reaches it" words />
          </InputGrid>
        </MakerSection>
        {result && (
          <MakerSection step={3} title="Year-wise growth" summary={'Invested and value each year'} openOnDesktop rememberAs="sip-table">
            <div className="space-y-3">
              <SimpleTable
                caption="Year-wise SIP growth"
                head={['Year', 'Invested', 'Value']}
                rows={result.years.map((row) => [String(row.year), formatInr(row.invested), formatInr(row.value)])}
              />
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={calcNotes(`Assumes the instalment is invested at the start of each month and the return compounds monthly at one-twelfth of the yearly rate. Real mutual fund returns vary and are taxed; this does not include tax or expense changes.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <>
              <StatGrid>
                <Stat label="Expected value" value={formatInr(result.value)} tone="strong" />
                <Stat label="Amount invested" value={formatInr(result.invested)} />
                <Stat label="Estimated gains" value={formatInr(result.gains)} tone="good" />
                <Stat label="Gains as multiple of investment" value={`${(result.gains / result.invested).toFixed(2)}×`} />
                {inflationRate > 0 && <Stat label="Value in today's money" value={formatInr(inflationAdjusted(result.value, inflationRate, parseAmount(years)))} tone="strong" />}
              </StatGrid>
              {inflationRate > 0 && (
                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  At {inflationRate}% inflation, what {formatInr(result.value)} buys after {years} years is what {formatInr(inflationAdjusted(result.value, inflationRate, parseAmount(years)))} buys today. Judge your goal in today's money, not by the big number alone.
                </p>
              )}
            </>
          ) : <p className="mt-4 text-xs text-slate-500">Enter a monthly amount and a time period.</p>}
          {goalNeeded && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
              To reach {formatInr(parseAmount(goal))} in {years} years at {rate}% a year{parseAmount(stepUp) > 0 ? ` with a ${stepUp}% yearly step-up` : ''}, start a SIP of <strong>{formatInr(goalNeeded.monthlyNeeded)}</strong> a month. You would put in about {formatInr(goalNeeded.total)} in total.
            </div>
          )}

          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const SipCalculator = withStartAgain('sip', SipCalculatorInner);
export default SipCalculator;
