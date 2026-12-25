import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { SelectField } from '../../common/CalcKit';
import { DateField, fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel, panelSecond } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { acceptTime, useShared } from '../../../lib/shareState';
import { shiftDate } from '../../../lib/utilities/timeZoneVisual';
import TimeZoneVisual, { TimeZoneClocks } from './TimeZoneVisual';
import { COMMON_ZONES, formatInZone, zonedTimeToDate } from '../../../lib/utilities/dev';

function allZones(): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone');
    if (list && list.length > 0) return Array.from(new Set(['UTC', ...list]));
  } catch { /* fall back below */ }
  return COMMON_ZONES;
}
const zoneLabel = (zone: string) => (zone === 'Asia/Kolkata' ? 'India (Asia/Kolkata)' : zone.replace(/_/g, ' '));
function localZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'; } catch { return 'Asia/Kolkata'; }
}
const pad = (value: number) => String(value).padStart(2, '0');
const todayHere = () => { const d = new Date(); return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }; };

/** The same moment in several time zones: clocks in the result panel, and the day as half-hour strips with a line to drag. */
const TimeZoneConverterInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const zones = useMemo(allZones, []);
  const [opened] = useState(todayHere);
  const [from, setFrom] = useState(localZone);
  const [date, setDate] = useState(opened.date);
  const [time, setTime] = useState(opened.time);
  const [targetText, setTargetText] = useState(STARTERS.timezone[0]!.values.targets);
  const targets = targetText.split(',').filter(Boolean);
  const setTargets = (next: string[]) => setTargetText(next.join(','));
  const [extra, setExtra] = useState('');
  useShared('Time', time, setTime, acceptTime);
  useShared('Also show', targetText, setTargetText, (text) => text.split(',').every((zone) => zones.includes(zone)));
  const quick = useValueStarters(STARTERS.timezone, { targets: targetText }, { targets: setTargetText });
  const changed = !quick.untouched || date !== opened.date || time !== opened.time || from !== localZone();

  const instant = useMemo(() => { try { return zonedTimeToDate(date, time, from); } catch { return null; } }, [date, time, from]);
  const options = zones.map((zone) => ({ value: zone, label: zoneLabel(zone) }));
  const remove = (zone: string) => setTargets(targets.filter((item) => item !== zone));
  const setNow = () => { const now = todayHere(); setDate(now.date); setTime(now.time); setFrom(localZone()); };
  const rows = instant ? targets.map((zone) => {
    const formatted = formatInZone(instant, zone);
    const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).format(instant));
    return { zone, label: zoneLabel(zone), ...formatted, working: hour >= 9 && hour < 18 };
  }) : [];
  const summary = rows.map((row) => `${row.label}: ${row.time}, ${row.date}`).join('\n');

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="tz-start" />
        <MakerSection step={2} title="Date, time and where" summary={`${date} ${time} · ${zoneLabel(from)}`} openAlways openOnDesktop rememberAs="tz-when">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-3 sm:grid-cols-3">
            <DateField label="Date" value={date} onChange={setDate} />
            <label className="block text-xs font-semibold text-slate-700">Time<input type="time" value={time} onChange={(event) => setTime(event.target.value)} className={fieldClass} /></label>
            <SelectField label="In this time zone" value={from} onChange={setFrom} options={options} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setDate(shiftDate(date, -1))} className={panelSecond}>Previous day</button>
            <button type="button" onClick={() => setDate(shiftDate(date, 1))} className={panelSecond}>Next day</button>
            <button type="button" onClick={setNow} className={panelSecond}>Use current date and time here</button>
          </div>
          {!instant && <p className="mt-3 text-xs text-red-700" role="alert">Enter a valid date and time.</p>}
        </MakerSection>
        <MakerSection step={3} title="Time zones to show" summary={targets.length ? targets.map((zone) => zoneLabel(zone).replace(/ \(.*\)$/, '').split('/').pop()).join(', ') : 'Not added yet'} openOnDesktop rememberAs="tz-zones">
          <ul className="flex flex-wrap gap-2">
            {targets.map((zone) => (
              <li key={zone} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white pl-3 text-xs font-semibold text-slate-800">
                {zoneLabel(zone)}
                <button type="button" onClick={() => remove(zone)} aria-label={`Remove ${zoneLabel(zone)}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"><X className="h-4 w-4" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-3 sm:max-w-sm">
            <SelectField label="Add another time zone" value={extra} onChange={(value) => { setExtra(''); if (value && !targets.includes(value)) setTargets([...targets, value]); }} options={[{ value: '', label: 'Choose a time zone' }, ...options]} />
          </div>
        </MakerSection>
        {instant && rows.length > 0 && (
          <MakerSection step={4} title="The day, half an hour at a time" summary={`Drag the line to move the time · ${time} in ${zoneLabel(from)}`} openOnDesktop rememberAs="tz-day">
            <TimeZoneVisual
              instant={instant}
              dayStart={(() => { try { return zonedTimeToDate(date, '00:00', from) ?? instant; } catch { return instant; } })()}
              fromLabel={zoneLabel(from)}
              date={date}
              time={time}
              onTime={setTime}
              rows={rows.map((row) => ({ zone: row.zone, label: row.label, time: row.time, date: row.date }))}
              zones={rows.map((row) => row.zone)}
            />
          </MakerSection>
        )}
        <ToolNotes folded items={[
          'Daylight saving time is applied for the date you choose, using your browser\'s time zone data.',
          'If you pick a time that does not exist (when clocks jump forward), the result may be an hour off.',
          'Working hours are taken as 9 am to 6 pm on any day; weekends and holidays are not left out.',
          'Nothing you type is saved or sent anywhere. Everything is worked out in this browser.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result" status={`${date} ${time} in ${zoneLabel(from)}`}>
          {instant && rows.length > 0
            ? <TimeZoneClocks instant={instant} date={date} rows={rows} />
            : <p className="text-xs text-slate-500">{instant ? 'Add a time zone in step 3.' : 'Enter a valid date and time.'}</p>}
          <div className="flex gap-2"><CopyMain text={summary} label="Copy times" /></div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={!changed} />
        </ResultPanel>
      )}
    />
  );
};

export const TimeZoneConverter = withStartAgain(null, TimeZoneConverterInner);
export default TimeZoneConverter;
