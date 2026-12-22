import React, { useMemo, useState } from 'react';
import { InputGrid, Note, NumberField, ResultActions, SelectField, Stat, StatGrid } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { ChoiceButtons, DateField } from '../../common/FieldKit';
import { WEEKDAYS, formatDate, parseDateInput, todayInput } from '../../../lib/utilities/dates';
import { computeNotice } from '../../../lib/careers/notice';
const money = (value: number) => value.toLocaleString('en-IN');

const day = (date: Date) => `${WEEKDAYS[date.getUTCDay()]}, ${formatDate(date)}`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const NoticePeriodCalculator: React.FC = () => {
  const [resignation, setResignation] = useState(todayInput);
  const [noticeValue, setNoticeValue] = useState('60');
  const [unit, setUnit] = useState('days');
  const [counting, setCounting] = useState('calendar');
  const [countFirstDay, setCountFirstDay] = useState('no');
  const [buyoutDays, setBuyoutDays] = useState('0');
  const [leaveDays, setLeaveDays] = useState('0');
  const [monthlyPay, setMonthlyPay] = useState('');
  const [joining, setJoining] = useState('');

  const result = useMemo(() => {
    const start = parseDateInput(resignation);
    if (!start) return { error: 'Enter the date you resign (or plan to resign).' } as const;
    const value = Number(noticeValue);
    if (!Number.isFinite(value) || value < 0 || value > 1000) return { error: 'Enter a notice period between 0 and 1000.' } as const;
    return {
      start,
      data: computeNotice({
        resignation: start,
        noticeValue: value,
        noticeUnit: unit === 'months' ? 'months' : 'days',
        counting: counting === 'working' && unit === 'days' ? 'working' : 'calendar',
        countFirstDay: countFirstDay === 'yes',
        buyoutDays: Number(buyoutDays) || 0,
        leaveDays: Number(leaveDays) || 0,
        monthlyPay: Number(monthlyPay) || 0,
        joining: parseDateInput(joining),
        asOf: parseDateInput(todayInput()) ?? start,
      }),
    } as const;
  }, [resignation, noticeValue, unit, counting, countFirstDay, buyoutDays, leaveDays, monthlyPay, joining]);

  const summary = 'error' in result ? '' : [
    `Resignation: ${formatDate(result.start)}`,
    `Notice: ${noticeValue} ${unit}${result.data.buyoutApplied > 0 ? `, buyout ${result.data.buyoutApplied} days` : ''}`,
    `Last working day: ${day(result.data.lastDay)}`,
    result.data.gapDays !== null ? (result.data.gapDays >= 0 ? `New job starts ${plural(result.data.gapDays, 'day')} after the last day` : `Need to cut ${plural(result.data.daysToCut, 'day')} of notice to join on time`) : '',
  ].filter(Boolean).join('\n');

  const panel = (
    <ResultPanel title="Live result" status={'error' in result ? undefined : day(result.data.lastDay)}>
      <div className="max-h-[calc(100vh-18rem)] overflow-y-auto pr-1">
      {'error' in result ? (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{result.error}</p>
        ) : (
          <>
            <StatGrid>
              <Stat tone="strong" label="Last working day" value={day(result.data.lastDay)} />
              <Stat label="Days left from today" value={result.data.daysFromNow >= 0 ? plural(result.data.daysFromNow, 'day') : `Passed ${plural(-result.data.daysFromNow, 'day')} ago`} />
              <Stat label="Notice served" value={plural(result.data.noticeDaysServed, 'calendar day')} />
              {result.data.buyoutApplied > 0 && <Stat label="Without the buyout your last day would be" value={day(result.data.fullNoticeLastDay)} />}
              {result.data.buyoutAmount > 0 && <Stat tone="good" label={`Estimated buyout (${plural(result.data.buyoutApplied, 'day')})`} value={money(result.data.buyoutAmount)} />}
              {result.data.gapDays !== null && result.data.gapDays >= 0 && <Stat tone="good" label="Gap before the new job" value={result.data.gapDays === 0 ? 'None: you start the next day' : plural(result.data.gapDays, 'day')} />}
              {result.data.gapDays !== null && result.data.gapDays < 0 && <Stat label="Notice to cut to join on time" value={plural(result.data.daysToCut, 'day')} />}
              {result.data.gapDays !== null && result.data.gapDays < 0 && result.data.cutAmount > 0 && <Stat label="Buyout cost to cut it" value={money(result.data.cutAmount)} />}
            </StatGrid>
            {result.data.buyoutLimited && <Note>A buyout cannot be longer than the notice itself, so it was reduced to {plural(result.data.buyoutApplied, 'day')}. Your last working day is the resignation date, which means leaving right away.</Note>}
            {result.data.weekend && <Note>This last day falls on a weekend. Companies often move it to the nearest working day, so confirm with HR.</Note>}
            {result.data.gapDays !== null && result.data.gapDays < 0 && <Note>Your new joining date is before this last day. You would need to shorten the notice by about {plural(result.data.daysToCut, 'day')}, by agreement with your manager or a buyout, or ask the new employer for a later joining date.</Note>}
            <ResultActions summary={summary} />
          </>
        )}
      </div>
    </ResultPanel>
  );
  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Your notice" summary={`${noticeValue} ${unit} from ${resignation}`} openAlways openOnDesktop rememberAs="notice-main">
          <div className="space-y-3">
            <InputGrid>
              <DateField label="Date you resign" value={resignation} onChange={setResignation} />
              <NumberField label="Notice period" value={noticeValue} onChange={setNoticeValue} step="1" />
              <SelectField label="Notice period unit" value={unit} onChange={setUnit} options={[{ value: 'days', label: 'Days' }, { value: 'months', label: 'Months' }]} />
              {unit === 'days' && <SelectField label="Count" value={counting} onChange={setCounting} options={[{ value: 'calendar', label: 'Every calendar day' }, { value: 'working', label: 'Working days (Mon to Fri)' }]} />}
            </InputGrid>
      <div>
        <ChoiceButtons label="Is the day you resign counted as day 1?" value={countFirstDay} onChange={setCountFirstDay} options={[{ value: 'no', label: 'No, notice starts the next day' }, { value: 'yes', label: 'Yes, resignation day is day 1' }]} />
      </div>
          </div>
        </MakerSection>
        <MakerSection step={2} title="Buyout and leave" summary={joinSummary(Number(buyoutDays) > 0 ? `${buyoutDays} days buyout` : '', Number(leaveDays) > 0 ? `${leaveDays} days leave` : '') || 'None'} openOnDesktop rememberAs="notice-buyout">
          <InputGrid>
            <NumberField label="Days of notice you will buy out" value={buyoutDays} onChange={setBuyoutDays} step="1" hint="0 if you serve the full notice" />
            <NumberField label="Leave you will take during notice (days)" value={leaveDays} onChange={setLeaveDays} step="1" hint="Many companies extend notice by the leave taken" />
            <NumberField label="Monthly pay for a buyout (optional)" value={monthlyPay} onChange={setMonthlyPay} hint="Use the pay your policy says: gross, basic or fixed" />
          </InputGrid>
        </MakerSection>
        <MakerSection step={3} title="New job" summary={joining || 'Optional'} openOnDesktop rememberAs="notice-new">
          <InputGrid><DateField label="New job joining date (optional)" value={joining} onChange={setJoining} /></InputGrid>
        </MakerSection>
        <ToolNotes folded items={['Companies count notice differently. Your offer letter, appointment letter or HR policy decides your real last day, buyout rules and what happens with leave, so treat this as a planning aid and confirm with HR in writing.', 'Results are estimates for planning, not financial, tax or legal advice.']} />
      </>}
      panel={panel}
    />
  );
};

export default NoticePeriodCalculator;
