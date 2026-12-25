import React, { useMemo, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { InputGrid, NumberField, ResultActions, SelectField, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { CURRENCIES, formatMoney } from '../../../lib/freelancers/currency';
import { computeRate, incomeAtRate, projectPrice, type RateInput } from '../../../lib/freelancers/rate';

/** Someone in India starts with rupees and rupee-sized sample numbers, so the first result already means something to them. */
const inIndia = (): boolean => { try { return /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { return false; } };
/** Yearly GST registration limit for services, in rupees. The limit is lower in some states, so the note says to check. */
const GST_SERVICES_LIMIT = 2_000_000;

export const FreelanceRateCalculator: React.FC = () => {
  const india = useMemo(inIndia, []);
  const [currency, setCurrency] = useState(india ? 'INR' : 'USD');
  const [income, setIncome] = useState(india ? '1200000' : '60000');
  const [overhead, setOverhead] = useState(india ? '60000' : '6000');
  const [benefits, setBenefits] = useState(india ? '50000' : '4000');
  const [tax, setTax] = useState(india ? '20' : '25');
  const [weeksOff, setWeeksOff] = useState('6');
  const [daysPerWeek, setDaysPerWeek] = useState('5');
  const [hoursPerWeek, setHoursPerWeek] = useState('40');
  const [billable, setBillable] = useState('60');
  const [buffer, setBuffer] = useState('10');
  const [myRate, setMyRate] = useState('');
  const [projectHours, setProjectHours] = useState('20');
  const [cushion, setCushion] = useState('15');

  const input: RateInput = useMemo(() => ({
    targetIncome: Number(income), overhead: Number(overhead), benefits: Number(benefits), taxPercent: Number(tax), weeksOff: Number(weeksOff),
    daysPerWeek: Number(daysPerWeek), hoursPerWeek: Number(hoursPerWeek), billablePercent: Number(billable), bufferPercent: Number(buffer),
  }), [income, overhead, benefits, tax, weeksOff, daysPerWeek, hoursPerWeek, billable, buffer]);
  const result = useMemo(() => computeRate(input), [input]);
  const money = (value: number, digits = 0) => formatMoney(value, currency, digits);
  const current = myRate.trim() === '' ? null : incomeAtRate(Number(myRate), input);
  const project = result ? projectPrice(Number(projectHours), result.hourly, Number(cushion)) : null;
  /** The hourly rate if you could bill a different share of your working hours: the number that moves the rate most. */
  const sensitivity = useMemo(() => [40, 50, 60, 70, 80].map((share) => ({ share, result: computeRate({ ...input, billablePercent: share }) })), [input]);
  const summary = result ? `To take home ${money(Number(income))} a year you need ${money(result.hourly, 2)} per hour, ${money(result.daily)} per day, or ${money(result.monthly)} per month (${Math.round(result.billableHours)} billable hours a year).` : '';

  const panel = (
    <ResultPanel title="Live result" status={result ? `${money(result.hourly, 2)} per hour` : undefined}>
      <div className="max-h-[calc(100vh-18rem)] overflow-y-auto pr-1">
      {!result ? (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">Check the numbers: tax must be under 100%, weeks off under 52, and hours and billable share above zero.</p>
        ) : (
          <>
            <StatGrid>
              <Stat tone="strong" label="Hourly rate to charge" value={money(result.hourly, 2)} />
              <Stat label="Day rate" value={money(result.daily)} />
              <Stat label="Weekly" value={money(result.weekly)} />
              <Stat label="Monthly revenue needed" value={money(result.monthly)} />
              <Stat label="Revenue needed per year" value={money(result.revenueNeeded)} />
              <Stat label="Billable hours per year" value={String(Math.round(result.billableHours))} />
            </StatGrid>
            <SimpleTable caption="How the yearly revenue is built up" head={['Part', 'Per year']} rows={[
              ['Take-home income you want', money(Number(income))],
              ['Tax to set aside', money(Number(income) / (1 - Number(tax) / 100) - Number(income))],
              ['Business costs', money(Number(overhead))],
              ['Benefits', money(Number(benefits))],
              ['Buffer', money(result.revenueNeeded - result.revenueNeeded / (1 + Number(buffer) / 100))],
              ['Revenue to bring in', money(result.revenueNeeded)],
            ]} />
            <ResultActions summary={summary} />
            <SimpleTable caption="If you could bill more or fewer of your hours" head={['Billable share', 'Hourly rate', 'Billable hours a year']} rows={sensitivity.map(({ share, result: row }) => [`${share}%${share === Number(billable) ? ' (yours)' : ''}`, row ? money(row.hourly, 2) : '-', row ? String(Math.round(row.billableHours)) : '-'])} />
            <p className="mt-2 text-xs text-slate-500">Most freelancers bill fewer hours than they work. Each extra 10% you can bill lowers the rate you need, so raising your billable share is often easier than raising your price.</p>
            {currency === 'INR' && result.revenueNeeded > GST_SERVICES_LIMIT && (
              <p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">You need to bring in about {money(result.revenueNeeded)} a year, which is above the usual {money(GST_SERVICES_LIMIT)} limit for GST registration on services (lower in some states). If you register, you add GST to your invoices on top of these rates. Check the current limit and rate with an accountant.</p>
            )}
        </>
        )}
      </div>
    </ResultPanel>
  );
  const starters = STARTERS.rate;
  const activeStarter = starters.find((s) => s.currency === currency && s.income === income && s.overhead === overhead && s.benefits === benefits && s.tax === tax
    && s.hours === hoursPerWeek && s.weeksOff === weeksOff && s.days === daysPerWeek && s.billable === billable && s.buffer === buffer)?.id ?? '';
  const pickStarter = (id: string) => {
    const s = starters.find((item) => item.id === id);
    if (!s) return;
    setCurrency(s.currency); setIncome(s.income); setOverhead(s.overhead); setBenefits(s.benefits); setTax(s.tax);
    setHoursPerWeek(s.hours); setWeeksOff(s.weeksOff); setDaysPerWeek(s.days); setBillable(s.billable); setBuffer(s.buffer);
  };
  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="rate-start">
          <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={2} title="Your income goal" summary={joinSummary(money(Number(income)), `${tax}% tax`)} openAlways openOnDesktop rememberAs="rate-income">
          <InputGrid>
            <SelectField label="Currency" value={currency} onChange={setCurrency} options={CURRENCIES.map((item) => ({ value: item.code, label: `${item.code} - ${item.name}` }))} />
            <NumberField label="Take-home income you want per year" value={income} onChange={setIncome} hint="After tax" />
            <NumberField label="Business costs per year" value={overhead} onChange={setOverhead} hint="Software, equipment, insurance, accountant, co-working" />
            <NumberField label="Benefits you pay for yourself per year" value={benefits} onChange={setBenefits} hint="Health cover, retirement saving, training" />
            <NumberField label="Tax to set aside" value={tax} onChange={setTax} suffix="%" hint="Share of revenue; ask an accountant for your figure" />
          </InputGrid>
        </MakerSection>
        <MakerSection step={3} title="Your working time" summary={`${daysPerWeek} days · ${hoursPerWeek} h a week · ${billable}% billable`} openOnDesktop rememberAs="rate-time">
          <InputGrid>
            <NumberField label="Weeks off per year" value={weeksOff} onChange={setWeeksOff} hint="Holidays, public holidays, sick days" />
            <NumberField label="Working days per week" value={daysPerWeek} onChange={setDaysPerWeek} />
            <NumberField label="Working hours per week" value={hoursPerWeek} onChange={setHoursPerWeek} />
            <NumberField label="Share of hours you can bill" value={billable} onChange={setBillable} suffix="%" hint="The rest is admin, sales and learning. 50 to 70 is typical" />
            <NumberField label="Buffer for slow months and growth" value={buffer} onChange={setBuffer} suffix="%" />
          </InputGrid>
        </MakerSection>
        <MakerSection step={4} title="Check the rate you charge today" summary={myRate.trim() ? money(Number(myRate), 2) : 'Optional'} openOnDesktop rememberAs="rate-current">
            <div className="mt-3"><InputGrid><NumberField label="Your current hourly rate" value={myRate} onChange={setMyRate} /></InputGrid></div>
            {current !== null && (
              <p className="mt-3 text-sm text-slate-800">At {money(Number(myRate), 2)} per hour you would take home about <strong>{money(current)}</strong> a year, {current >= Number(income) ? 'which meets your goal.' : `which is ${money(Number(income) - current)} short of your goal.`}</p>
            )}

        </MakerSection>
        <MakerSection step={5} title="Price a project" summary={project !== null ? money(project) : 'Optional'} openOnDesktop rememberAs="rate-project">
            <div className="mt-3"><InputGrid>
              <NumberField label="Hours you expect the project to take" value={projectHours} onChange={setProjectHours} />
              <NumberField label="Cushion for changes and revisions" value={cushion} onChange={setCushion} suffix="%" />
            </InputGrid></div>
            {project !== null && <p className="mt-3 text-sm text-slate-800">Quote about <strong>{money(project)}</strong> for the project, covering {Math.round(Number(projectHours) * (1 + Number(cushion) / 100) * 10) / 10} hours at your rate.</p>}

        </MakerSection>
        <ToolNotes folded items={['This is a planning tool. Tax rules, self-employment contributions and what counts as a business cost differ by country, so confirm your tax figure with an accountant. Market rates and client budgets also matter, so compare the result with what others in your field charge.', 'Results are estimates for planning, not financial, tax or legal advice.']} />
      </>}
      panel={panel}
    />
  );
};

export default FreelanceRateCalculator;
