import React, { useMemo } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { withKept } from '../../common/KeptTool';
import { InputGrid, NumberField, ResultActions, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { CalcLayout } from '../../common/CalcLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { formatInr, formatPercent, parseAmount } from '../../../lib/finance/format';
import { cagr } from '../../../lib/utilities/interest';

const CagrCalculatorInner: React.FC<{ clearSaved?: React.ReactNode }> = ({ clearSaved }) => {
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

  const table = (tall: boolean) => result && <SimpleTable tall={tall} caption="If the same growth continued" head={['From the final value', 'Would grow to']} rows={result.rows} />;
  return (
    <CalcLayout
      id="cagr"
      clearSaved={clearSaved}
      inputsSummary={joinSummary(formatInr(parseAmount(initial)), `to ${formatInr(parseAmount(final))}`, `${years} years`)}
      inputs={(
        <InputGrid>
          <NumberField label="Initial value" prefix="₹" value={initial} onChange={setInitial} words />
          <NumberField label="Final value" prefix="₹" value={final} onChange={setFinal} words />
          <NumberField label="Number of years" value={years} onChange={setYears} hint="Decimals allowed, e.g. 3.5" />
        </InputGrid>
      )}
      steps={[result && result.rate > 0 && { title: 'If the same growth continued', summary: '5, 10, 15 and 20 more years', children: table(false) }]}
      notes={['CAGR smooths growth into one steady yearly rate: (Final ÷ Initial)^(1 ÷ Years) − 1. It ignores money added or withdrawn along the way; use XIRR for that. Past growth does not predict future returns; the table only shows what the same rate would imply.']}
      result={result ? (
        <StatGrid>
          <Stat label="CAGR (per year)" value={formatPercent(result.rate, 2)} tone="strong" />
          <Stat label="Total gain" value={formatInr(result.gain)} tone={result.gain >= 0 ? 'good' : 'plain'} />
          <Stat label="Growth multiple" value={`${result.multiple.toFixed(2)}×`} />
          <Stat label="Time to double at this rate" value={result.doubling ? `${result.doubling.toFixed(1)} years` : 'Not growing'} />
        </StatGrid>
      ) : <p className="text-xs text-slate-500">Enter an initial value, a final value and a period, all above zero.</p>}
      actions={result && <ResultActions summary={summary} />}
    />
  );
};

export const CagrCalculator = withKept('cagr', CagrCalculatorInner, { inPanel: true });
export default CagrCalculator;
