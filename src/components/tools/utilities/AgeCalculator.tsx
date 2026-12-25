import React, { useMemo, useState } from 'react';
import { InputGrid, ResultActions, Stat, StatGrid } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain, type ValueStarter } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { DateField } from '../../common/FieldKit';
import { NumberField, SelectField } from '../../common/CalcKit';
import { checkEligibility, type UpperLimitRule } from '../../../lib/utilities/ageEligibility';
import { WEEKDAYS, diffYmd, formatDate, nextBirthday, parseDateInput, todayInput, totalDays, zodiacSign } from '../../../lib/utilities/dates';

/** The Quick start dates, filled in for this year: {today}, {jan1} and {mar31}. */
const fillDates = (starters: ValueStarter[]): ValueStarter[] => {
  const year = new Date().getFullYear();
  const dates: Record<string, string> = { '{today}': todayInput(), '{jan1}': `${year}-01-01`, '{mar31}': `${year}-03-31` };
  return starters.map((item) => ({ ...item, values: Object.fromEntries(Object.entries(item.values).map(([key, value]) => [key, dates[value] ?? value])) }));
};

const AgeCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [birth, setBirth] = useState('1995-08-15');
  const [asOf, setAsOf] = useState(todayInput);
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [relax, setRelax] = useState('0');
  const [rule, setRule] = useState<UpperLimitRule>('upTo');
  const year = new Date().getFullYear();
  const starters = useMemo(() => fillDates(STARTERS.age), []);
  const quick = useValueStarters(starters, { asOf, minAge, maxAge, relax, rule }, { asOf: setAsOf, minAge: setMinAge, maxAge: setMaxAge, relax: setRelax, rule: (value: string) => setRule(value === 'below' ? 'below' : 'upTo') });
  const changed = !quick.untouched || birth !== '1995-08-15';
  const limitSummary = minAge === '' && maxAge === '' ? 'No limit added' : `${minAge !== '' ? `at least ${minAge}` : ''}${minAge !== '' && maxAge !== '' ? ', ' : ''}${maxAge !== '' ? `at most ${maxAge}${Number(relax) > 0 ? ` + ${relax}` : ''}` : ''} years`;
  const presets = [
    { label: 'Today', value: todayInput() },
    { label: `1 Jan ${year}`, value: `${year}-01-01` },
    { label: `1 Jul ${year}`, value: `${year}-07-01` },
    { label: `31 Dec ${year}`, value: `${year}-12-31` },
  ];

  const result = useMemo(() => {
    const from = parseDateInput(birth);
    const to = parseDateInput(asOf);
    if (!from || !to) return { error: 'Enter both dates.' } as const;
    if (from.getTime() > to.getTime()) return { error: 'The date of birth is after the "age on" date.' } as const;
    const days = totalDays(from, to);
    const age = diffYmd(from, to);
    const next = nextBirthday(from, to);
    return { age, days, next, untilNext: totalDays(to, next), weekday: WEEKDAYS[from.getUTCDay()], nextWeekday: WEEKDAYS[next.getUTCDay()], zodiac: zodiacSign(from), months: age.years * 12 + age.months, weeks: Math.floor(days / 7) } as const;
  }, [birth, asOf]);

  const eligibility = useMemo(() => {
    const from = parseDateInput(birth);
    const to = parseDateInput(asOf);
    const min = minAge.trim() === '' ? null : Number(minAge);
    const max = maxAge.trim() === '' ? null : Number(maxAge);
    if (!from || !to || (min === null && max === null)) return null;
    if ((min !== null && !(min >= 0)) || (max !== null && !(max >= 0))) return null;
    return checkEligibility({ birth: from, asOf: to, minYears: min, maxYears: max, relaxation: Number(relax) || 0, rule });
  }, [birth, asOf, minAge, maxAge, relax, rule]);

  const summary = 'error' in result ? '' : `Age on ${formatDate(parseDateInput(asOf)!)}: ${result.age.years} years, ${result.age.months} months, ${result.age.days} days (${result.days.toLocaleString('en-IN')} days). Next birthday ${formatDate(result.next)}. mydailyutils.in`;

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="age-start" />
        <MakerSection step={2} title="Your dates" summary={`Born ${birth ? formatDate(parseDateInput(birth) ?? new Date()) : 'not added yet'} · age on ${asOf ? formatDate(parseDateInput(asOf) ?? new Date()) : 'not added yet'}`} openAlways openOnDesktop rememberAs="age-dates">
          <InputGrid>
            <DateField label="Date of birth" value={birth} onChange={setBirth} />
            <DateField label="Age on" value={asOf} onChange={setAsOf} />
          </InputGrid>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick dates for the Age on field">
            {presets.map((preset) => (
              <button key={preset.label} type="button" aria-pressed={asOf === preset.value} onClick={() => setAsOf(preset.value)} className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold ${asOf === preset.value ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{preset.label}</button>
            ))}
          </div>
        </MakerSection>
        <MakerSection step={3} title="Age limit for a form or exam (optional)" summary={limitSummary} rememberAs="age-limit">
          <InputGrid>
            <NumberField label="Minimum age" suffix="years" value={minAge} onChange={setMinAge} hint="Leave empty if there is none" />
            <NumberField label="Maximum age" suffix="years" value={maxAge} onChange={setMaxAge} hint="Leave empty if there is none" />
            <NumberField label="Relaxation (category or service)" suffix="years" value={relax} onChange={setRelax} hint="Added to the maximum age" />
            <SelectField label="The notice says" value={rule} onChange={(value) => setRule(value === 'below' ? 'below' : 'upTo')} options={[
              { value: 'upTo', label: '"Maximum 30 years": up to the day before turning 31' },
              { value: 'below', label: '"Below 30 years": must not have turned 30' },
            ]} />
          </InputGrid>
        </MakerSection>
        <ToolNotes folded items={[
          'Use the quick dates under Your dates to check age on an exam or form cut-off.',
          'A 29 February birthday is counted on 1 March in years that are not leap years.',
          'Notices word age limits in different ways. If yours counts completed years differently, choose the other wording in step 3. The result is a guide; the notice decides.',
          'The sun sign uses standard Western date ranges.',
          'Nothing you type is saved or sent anywhere. Everything is worked out in this browser.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          {'error' in result ? <p className="text-xs text-red-700" role="alert">{result.error}</p> : (
            <div className="space-y-3 [&>*]:mt-0">
              <StatGrid>
                <Stat label="Age" value={`${result.age.years} years, ${result.age.months} months, ${result.age.days} days`} tone="strong" />
                <Stat label="In months / weeks / days" value={`${result.months.toLocaleString('en-IN')} / ${result.weeks.toLocaleString('en-IN')} / ${result.days.toLocaleString('en-IN')}`} />
                <Stat label="Next birthday" value={`${formatDate(result.next)}, ${result.nextWeekday} (${result.untilNext === 0 ? 'today' : `in ${result.untilNext} days`})`} tone="good" />
                <Stat label="Born on a" value={result.weekday} />
                <Stat label="Sun sign" value={result.zodiac} />
              </StatGrid>
              {eligibility && (
                <div role="status" className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${eligibility.eligible ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900'}`}>
                  <strong>{eligibility.eligible ? 'Within the age limit on this date.' : eligibility.reason}</strong>
                  {eligibility.eligibleFrom && <> Old enough from {formatDate(eligibility.eligibleFrom)}.</>}
                  {eligibility.eligibleUntil && <> Still within the upper limit up to and including {formatDate(eligibility.eligibleUntil)}.</>}
                  {' '}Notices word the limit in different ways, so read yours: if it counts completed years differently, choose the other wording in step 3.
                </div>
              )}
              <ResultActions summary={summary} />
            </div>
          )}
          <StartAgainRow onStartAgain={onStartAgain} disabled={!changed} />
        </ResultPanel>
      )}
    />
  );
};

export const AgeCalculator = withStartAgain(null, AgeCalculatorInner);
export default AgeCalculator;
