import React, { useMemo, useState } from 'react';
import { InputGrid, NumberField, ResultActions, Stat, StatGrid } from '../../common/CalcKit';
import { ChoiceButtons, DateField } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, fillDateTokens, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { WEEKDAYS, addDays, addMonths, diffYmd, formatDate, parseDateInput, todayInput, totalDays, weekdaysBetween } from '../../../lib/utilities/dates';

/** Days between two dates, or a date plus or minus some time. Both modes keep their own fields, so switching loses nothing. */
const DateDifferenceInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const today = todayInput();
  const [mode, setMode] = useState('difference');
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(`${today.slice(0, 4)}-12-31`);
  const [inclusive, setInclusive] = useState('no');
  const [addStart, setAddStart] = useState(today);
  const [direction, setDirection] = useState('add');
  const [years, setYears] = useState('0');
  const [months, setMonths] = useState('0');
  const [days, setDays] = useState('30');

  const starters = useMemo(() => fillDateTokens(STARTERS.datediff, today), [today]);
  const quick = useValueStarters(starters, { mode, start, end, inclusive, addStart, direction, years, months, days }, { mode: setMode, start: setStart, end: setEnd, inclusive: setInclusive, addStart: setAddStart, direction: setDirection, years: setYears, months: setMonths, days: setDays });

  const difference = useMemo(() => {
    const a = parseDateInput(start);
    const b = parseDateInput(end);
    if (!a || !b) return null;
    const [from, to] = a.getTime() <= b.getTime() ? [a, b] : [b, a];
    const extra = inclusive === 'yes' ? 1 : 0;
    const count = totalDays(from, to) + extra;
    return { ymd: diffYmd(from, to), days: count, weeks: Math.floor(count / 7), remainder: count % 7, weekdays: weekdaysBetween(from, addDays(to, extra)), hours: count * 24, reversed: a.getTime() > b.getTime() };
  }, [start, end, inclusive]);

  const moved = useMemo(() => {
    const base = parseDateInput(addStart);
    if (!base) return null;
    const sign = direction === 'add' ? 1 : -1;
    const y = Math.floor(Number(years) || 0);
    const m = Math.floor(Number(months) || 0);
    const d = Math.floor(Number(days) || 0);
    const date = addDays(addMonths(base, sign * (y * 12 + m)), sign * d);
    return { date, weekday: WEEKDAYS[date.getUTCDay()] };
  }, [addStart, direction, years, months, days]);

  const isDifference = mode === 'difference';
  const stepSummary = isDifference
    ? `${start || 'start'} to ${end || 'end'}${inclusive === 'yes' ? ' · both dates counted' : ''}`
    : `${direction === 'add' ? 'Add' : 'Take away'} ${years} y, ${months} m, ${days} d ${direction === 'add' ? 'to' : 'from'} ${addStart || 'a date'}`;

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="datediff-start" />
        <MakerSection step={2} title={isDifference ? 'Your two dates' : 'Your date and the time to add'} summary={stepSummary} openAlways openOnDesktop rememberAs="datediff-dates">
          <div className="mb-3"><ChoiceButtons label="What do you want to do?" value={mode} onChange={setMode} options={[{ value: 'difference', label: 'Days between two dates' }, { value: 'add', label: 'Add or subtract time from a date' }]} /></div>
          {isDifference ? (
            <>
              <InputGrid>
                <DateField label="Start date" value={start} onChange={setStart} />
                <DateField label="End date" value={end} onChange={setEnd} />
              </InputGrid>
              <div className="mt-3"><ChoiceButtons label="Count the end date?" value={inclusive} onChange={setInclusive} options={[{ value: 'no', label: 'Do not count end date' }, { value: 'yes', label: 'Count both dates' }]} /></div>
              {difference?.reversed && <p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">The end date is earlier than the start date, so the dates were swapped.</p>}
            </>
          ) : (
            <InputGrid>
              <DateField label="Start date" shareKey="add-start-date" value={addStart} onChange={setAddStart} />
              <div className="flex items-end"><ChoiceButtons label="Add or subtract" value={direction} onChange={setDirection} options={[{ value: 'add', label: 'Add' }, { value: 'sub', label: 'Subtract' }]} /></div>
              <NumberField label="Years" value={years} onChange={setYears} step="1" />
              <NumberField label="Months" value={months} onChange={setMonths} step="1" />
              <NumberField label="Days" value={days} onChange={setDays} step="1" hint="e.g. 90 days for a notice period" />
            </InputGrid>
          )}
        </MakerSection>
        <ToolNotes folded items={[
          'Working days count Monday to Friday. They leave out public holidays and local weekly offs, so take those away yourself.',
          'Count both dates when the first and last day both count, as for leave or a hotel stay.',
          'When adding, months are added before days. If the day does not exist in the new month, the last day of that month is used (31 January plus 1 month is 28 or 29 February).',
          'Nothing you type is saved or sent anywhere. Everything is worked out in this browser.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          {isDifference ? (difference ? (
            <div className="space-y-3 [&>*]:mt-0">
              <StatGrid>
                <Stat label="Difference" value={`${difference.ymd.years} years, ${difference.ymd.months} months, ${difference.ymd.days} days`} tone="strong" />
                <Stat label="Total days" value={difference.days.toLocaleString('en-IN')} />
                <Stat label="In weeks" value={`${difference.weeks} weeks, ${difference.remainder} days`} />
                <Stat label="Working days (Mon-Fri)" value={difference.weekdays.toLocaleString('en-IN')} tone="good" />
                <Stat label="In hours" value={difference.hours.toLocaleString('en-IN')} />
              </StatGrid>
              <ResultActions summary={`From ${start} to ${end}: ${difference.days} days (${difference.weekdays} working days). mydailyutils.in`} />
            </div>
          ) : <p className="text-xs text-slate-500">Enter both dates.</p>) : (moved ? (
            <div className="space-y-3 [&>*]:mt-0">
              <StatGrid>
                <Stat label="Resulting date" value={formatDate(moved.date)} tone="strong" />
                <Stat label="Day of the week" value={moved.weekday} />
              </StatGrid>
              <ResultActions summary={`${direction === 'add' ? 'Adding' : 'Subtracting'} ${years} years, ${months} months and ${days} days ${direction === 'add' ? 'to' : 'from'} ${addStart} gives ${formatDate(moved.date)} (${moved.weekday}). mydailyutils.in`} />
            </div>
          ) : <p className="text-xs text-slate-500">Enter a start date.</p>)}
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const DateDifferenceCalculator = withStartAgain(null, DateDifferenceInner);
export default DateDifferenceCalculator;
