import React, { useMemo, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel } from '../devtools/DevLayout';
import { CopyButton, DateField, fieldClass } from '../../common/FieldKit';
import { zonedTimeToDate } from '../../../lib/utilities/dev';
import { dateFacts, formatWithOffset, parseEpoch, toRfc2822 } from '../../../lib/utilities/timestampTools';
import { LiveEpoch } from './timestamp/LiveEpoch';
import { TimestampBatch } from './timestamp/TimestampBatch';
import { TimestampMath } from './timestamp/TimestampMath';
import { ZoneSelect, realZone } from './timestamp/ZoneSelect';

function relative(date: Date): string {
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const units: [number, string][] = [[31_557_600, 'year'], [86_400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [size, name] of units) if (abs >= size) { const n = Math.floor(abs / size); return seconds < 0 ? `${n} ${name}${n > 1 ? 's' : ''} ago` : `in ${n} ${name}${n > 1 ? 's' : ''}`; }
  return seconds < 0 ? 'just now' : 'in a few seconds';
}

export const TimestampConverter: React.FC = () => {
  const [stamp, setStamp] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [showZone, setShowZone] = useState('Asia/Kolkata');
  const [date, setDate] = useState('2026-11-08');
  const [time, setTime] = useState('12:00');
  const [zone, setZone] = useState('local');

  const parsed = useMemo(() => parseEpoch(stamp), [stamp]);
  const shown = realZone(showZone);
  const rows = parsed ? (() => {
    const facts = dateFacts(parsed.date, shown);
    return [
      [`In ${shown.replace(/_/g, ' ')}`, formatWithOffset(parsed.date, shown)],
      ['UTC', formatWithOffset(parsed.date, 'UTC')],
      ['Your browser time zone', formatWithOffset(parsed.date, realZone('local'))],
      ['ISO 8601', parsed.date.toISOString()],
      ['RFC 2822 (email)', toRfc2822(parsed.date, shown)],
      ['Relative', relative(parsed.date)],
      ['Day of the week', facts.weekday],
      ['Day of the year', `${facts.dayOfYear} of ${facts.leapYear ? 366 : 365}`],
      ['ISO week', facts.isoWeek],
      ['Quarter', `Q${facts.quarter}`],
      ['Seconds', String(Math.floor(parsed.date.getTime() / 1000))],
      ['Milliseconds', String(parsed.date.getTime())],
    ];
  })() : [];

  const reverse = useMemo(() => {
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const t = /^(\d{2}):(\d{2})$/.exec(time);
    if (!d || !t) return null;
    const instant = zone === 'local' ? new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(t[1]), Number(t[2])) : zonedTimeToDate(date, time, zone);
    return instant && !Number.isNaN(instant.getTime()) ? instant : null;
  }, [date, time, zone]);

  const starters = STARTERS.timestamp;
  const [picked, setPicked] = useState<{ id: string; value: string }>(() => ({ id: 'now', value: stamp }));
  const starterValue = (id: string): string => {
    const fixed = starters.find((item) => item.id === id)?.value;
    if (fixed) return fixed;
    if (id === 'today') { const day = new Date(); day.setHours(0, 0, 0, 0); return String(Math.floor(day.getTime() / 1000)); }
    return String(Math.floor(Date.now() / 1000));
  };
  const activeStarter = picked.value === stamp ? picked.id : (starters.find((s) => s.value === stamp)?.id ?? '');
  const pickStarter = (id: string) => { const value = starterValue(id); setStamp(value); setPicked({ id, value }); };
  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="timestamp-start">
          <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={2} title="Timestamp to date" summary={parsed ? `${stamp} · read as ${parsed.unit}` : 'Enter a timestamp'} openAlways openOnDesktop rememberAs="timestamp-to-date">
          <div className="space-y-2">
            <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
              <label className="block min-w-0 text-xs font-semibold text-slate-700">Unix timestamp
                <span className="mt-1.5 flex gap-2">
                  <input value={stamp} onChange={(event) => setStamp(event.target.value)} inputMode="numeric" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm text-slate-900" />
                  <button type="button" onClick={() => setStamp(String(Math.floor(Date.now() / 1000)))} className="min-h-10 shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Use now</button>
                </span>
              </label>
              <ZoneSelect label="Show in time zone" value={showZone} onChange={setShowZone} />
            </div>
            <p className="text-xs text-slate-500">Up to 11 digits are read as seconds, 12 to 14 as milliseconds, 15 to 17 as microseconds and longer numbers as nanoseconds.</p>
          </div>
        </MakerSection>
        <MakerSection step={3} title="Date to timestamp" summary={reverse ? `${date} ${time} → ${Math.floor(reverse.getTime() / 1000)}` : 'Enter a date and time'} openOnDesktop rememberAs="timestamp-from-date">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <DateField label="Date" value={date} onChange={setDate} />
              <label className="block text-xs font-semibold text-slate-700">Time<input type="time" value={time} onChange={(event) => setTime(event.target.value)} className={fieldClass} /></label>
              <ZoneSelect label="Time zone" value={zone} onChange={setZone} />
            </div>
            {reverse ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {[['Seconds', String(Math.floor(reverse.getTime() / 1000))], ['Milliseconds', String(reverse.getTime())]].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="font-mono text-sm font-bold">{value}</p></div><CopyButton text={value!} label="Copy" /></div>
                ))}
              </div>
            ) : <p className="text-xs text-red-700" role="alert">Enter a valid date and time.</p>}
          </div>
        </MakerSection>
        <MakerSection step={4} title="Right now" summary="The current Unix time, ticking" openOnDesktop rememberAs="timestamp-now">
          <LiveEpoch />
        </MakerSection>
        <MakerSection step={5} title="Timestamp maths" summary="Add or subtract time, or find the time between two" openOnDesktop rememberAs="timestamp-maths">
          <TimestampMath start={stamp} />
        </MakerSection>
        <MakerSection step={6} title="Many timestamps at once" summary="Paste a list, get a table" openOnDesktop rememberAs="timestamp-batch">
          <TimestampBatch />
        </MakerSection>
        <ToolNotes folded items={[
          'Everything is worked out in this browser from your device’s clock and its time zone list. Nothing is uploaded.',
          'A Unix timestamp counts seconds since 1 January 1970 at midnight UTC. It is the same moment everywhere; only how it is written changes with the time zone.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="The date" status={parsed ? `Read as ${parsed.unit}` : ''} error={parsed ? undefined : 'Enter a whole number such as 1700000000.'}>
          {parsed && (
            <>
              <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-xs">
                {rows.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2 px-3 py-1.5">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="break-words font-mono text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex"><CopyMain text={parsed.date.toISOString()} label="Copy ISO 8601" /></div>
            </>
          )}
        </ResultPanel>
      )}
    />
  );
};

export default TimestampConverter;
