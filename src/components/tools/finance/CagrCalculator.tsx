import React, { useMemo } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, ResultActions, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { formatInr, formatPercent, parseAmount } from '../../../lib/finance/format';
import { cagr } from '../../../lib/utilities/interest';

const CagrCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [initial, setInitial] = useKeptState<string>('cagr', 'initial', '100000');
  const [final, setFinal] = useKeptState<string>('cagr', 'final', '200000');
  const [years, setYears] = useKeptState<string>('cagr', 'years', '5');

  const result = useMemo(() => {
    const i = parseAmount(initial);
    const f = parseAmount(final);
    const rate = cagr(i, f, parseAmount(years));
    if (!Number.isFinite(rate)) return null;
    const doubling = rate > 0 ? Math.log(2) / Math.log(1 + rate / 100) : null;
    const rows = [5, 10, 15, 20].map((extra) => [`${extra} more years`, formatInr(f * (1 + rate / 100) ** extra)]);
    return { rate, gain: f - i, multiple: f / i, doubling, rows };
  }, [initial, final, years]);

  const summary = result ? `Growth from ${formatInr(parseAmount(initial))} to ${formatInr(parseAmount(final))} in ${years} years is a CAGR of ${formatPercent(result.rate, 2)} a year. mydailyutils.in` : '';

  const quick = useValueStarters(STARTERS.calc.cagr, { initial: String(initial), final: String(final), years: String(years) }, { initial: setInitial, final: setFinal, years: setYears });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="cagr-start" />
        <MakerSection step={2} title="Start and end values" summary={`${formatInr(parseAmount(initial))} to ${formatInr(parseAmount(final))} in ${years} years`} openAlways openOnDesktop rememberAs="cagr-numbers">
          <InputGrid>
            <NumberField label="Initial value" prefix="₹" value={initial} onChange={setInitial} words />
            <NumberField label="Final value" prefix="₹" value={final} onChange={setFinal} words />
            <NumberField label="Number of years" value={years} onChange={setYears} hint="Decimals allowed, e.g. 3.5" />
          </InputGrid>
        </MakerSection>
        {result && result.rate > 0 && (
          <MakerSection step={3} title="If the same growth continued" summary={'5, 10, 15 and 20 more years'} openOnDesktop rememberAs="cagr-table">
            <div className="space-y-3">
              <SimpleTable caption="If the same growth continued" head={['From the final value', 'Would grow to']} rows={result.rows} />
            </div>
          </MakerSection>
        )}
        <ToolNotes folded items={calcNotes(`CAGR smooths growth into one steady yearly rate: (Final ÷ Initial)^(1 ÷ Years) − 1. It ignores money added or withdrawn along the way; use XIRR for that. Past growth does not predict future returns; the table only shows what the same rate would imply.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div className="space-y-3 [&>*]:mt-0">
          {result ? (
            <>
              <StatGrid>
                <Stat label="CAGR (per year)" value={formatPercent(result.rate, 2)} tone="strong" />
                <Stat label="Total gain" value={formatInr(result.gain)} tone={result.gain >= 0 ? 'good' : 'plain'} />
                <Stat label="Growth multiple" value={`${result.multiple.toFixed(2)}×`} />
                <Stat label="Time to double at this rate" value={result.doubling ? `${result.doubling.toFixed(1)} years` : 'Not growing'} />
              </StatGrid>
              <ResultActions summary={summary} />
            </>
          ) : <p className="mt-4 text-xs text-slate-500">Enter an initial value, a final value and a period, all above zero.</p>}

          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const CagrCalculator = withStartAgain('cagr', CagrCalculatorInner);
export default CagrCalculator;
