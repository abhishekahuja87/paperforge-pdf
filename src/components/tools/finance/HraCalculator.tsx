import { useShared } from '../../../lib/shareState';
import React, { useMemo, useState } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from './CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { InputGrid, NumberField, Stat, StatGrid } from '../../common/CalcKit';
import { computeHra } from '../../../lib/finance/calculators';
import { formatInr, parseAmount } from '../../../lib/finance/format';

const HraCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [basic, setBasic] = useState('50000');
  const [hra, setHra] = useState('25000');
  const [rent, setRent] = useState('22000');
  const [metro, setMetro] = useState(true);
  useShared('Metro city', metro ? '1' : '0', (text) => setMetro(text === '1'), (text) => text === '0' || text === '1');

  const result = useMemo(() => computeHra({ monthlyBasic: parseAmount(basic), monthlyHra: parseAmount(hra), monthlyRent: parseAmount(rent), metro }), [basic, hra, rent, metro]);

  const quick = useValueStarters(STARTERS.calc.hra, { basic, hra, rent, metro: metro ? '1' : '0' }, { basic: setBasic, hra: setHra, rent: setRent, metro: (v: string) => setMetro(v === '1') });

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="hra-start" />
        <MakerSection step={2} title="Salary and rent" summary={`${formatInr(parseAmount(rent))} rent a month · ${metro ? 'metro city' : 'other city'}`} openAlways openOnDesktop rememberAs="hra-numbers">
    <InputGrid>
            <NumberField label="Basic salary (including DA), per month" prefix="₹" value={basic} onChange={setBasic} words />
            <NumberField label="HRA received, per month" prefix="₹" value={hra} onChange={setHra} words />
            <NumberField label="Rent paid, per month" prefix="₹" value={rent} onChange={setRent} words />
            <label className="flex items-center gap-2 self-end pb-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={metro} onChange={(event) => setMetro(event.target.checked)} className="h-4 w-4 accent-orange-600" />
              I live in a metro city (50% of basic)
            </label>
          </InputGrid>
        </MakerSection>
        <MakerSection step={3} title="How the exemption is worked out" summary="The least of three amounts, each month" openOnDesktop rememberAs="hra-working">
    <div className="text-xs text-slate-700">
            <p className="font-semibold text-slate-800">The exemption is the least of these three (per month)</p>
            <ul className="mt-2 space-y-1">
              <li>Actual HRA received: {formatInr(result.monthly.actual)}</li>
              <li>Rent paid minus 10% of basic: {formatInr(result.monthly.rentOverTenPercent)}</li>
              <li>{metro ? '50%' : '40%'} of basic: {formatInr(result.monthly.basicShare)}</li>
            </ul>
          </div>
        </MakerSection>
        <ToolNotes folded items={calcNotes(`HRA exemption is available only in the old tax regime, and only if you actually pay rent. Which cities count as metro is set by the tax rules, so confirm yours. Rent above ₹1 lakh a year generally needs your landlord's PAN. Use the yearly exempt amount in the Income Tax Calculator's HRA field.`)} />
      </>}
      panel={(
        <ResultPanel title="Live result">
    <StatGrid>
            <Stat label="HRA exempt from tax (per year)" value={formatInr(result.yearlyExempt)} tone="good" />
            <Stat label="HRA taxable (per year)" value={formatInr(result.yearlyTaxable)} tone="strong" />
            <Stat label="Exempt per month" value={formatInr(result.monthly.exempt)} />
            <Stat label="Taxable per month" value={formatInr(result.monthly.taxable)} />
          </StatGrid>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const HraCalculator = withStartAgain(null, HraCalculatorInner);
export default HraCalculator;
