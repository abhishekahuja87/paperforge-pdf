import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton, SlidePreview } from './ScreenLayout';
import { clockText, nowMinutes, sortedTimings, time12, timingsNow } from '../../../lib/screens/clock';
import { bool, isRecord, oneOf, str } from '../../../lib/screens/read';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { useScrollTo } from '../../../lib/screens/useScrollTo';
import { ThemePicker } from '../shared/ThemePicker';
import { ConfirmButton } from '../shared/ConfirmButton';
import { themeLabel } from '../../../lib/screens/timed';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { readTheme, type Theme } from '../../../lib/screens/timed';
import { LogoField } from './LogoField';
import { PresetGrid, type Preset } from './PresetGrid';
import { makeRow, readRows, RowsEditor, sameRows, type Column, type FormRow } from './RowsEditor';
import { ScreenShell } from './ScreenShell';
import { SizePicker } from './SizePicker';
import { MEDIUM_SIZES, SIZE_FACTOR, readSize, type SizeId } from '../../../lib/screens/sizes';
import { CHECK, FIELD, LABEL } from './ui';

type Hours = '12' | '24';
interface Saved { title: string; rows: FormRow[]; hours: Hours; clock: boolean; hidePast: boolean; footer: string; theme: Theme; logo: string; textSize: SizeId }
const COLUMNS: Column[] = [
  { key: 'time', label: 'Time', type: 'time', size: 'narrow' },
  { key: 'title', label: 'What happens', placeholder: 'For example Morning aarti', size: 'wide' },
  { key: 'note', label: 'Note (optional)', placeholder: 'For example Main hall', size: 'mid' },
];
const t = (time: string, title: string, note = '') => ({ time, title, note });
const BOARDS: Array<Preset & { title: string; rows: Array<{ time: string; title: string; note: string }> }> = [
  { id: 'temple', label: 'Temple or prayer hall', blurb: 'Opening, prayers and closing times.', title: 'Daily timings', rows: [t('05:30', 'Doors open'), t('06:00', 'Morning prayer'), t('12:00', 'Afternoon prayer'), t('17:30', 'Evening prayer'), t('19:30', 'Doors close')] },
  { id: 'clinic', label: 'Clinic or office hours', blurb: 'Opening hours, breaks and closing.', title: 'Our timings', rows: [t('09:00', 'Open'), t('13:00', 'Lunch break', 'Closed'), t('14:00', 'Open again'), t('18:00', 'Closed for the day')] },
  { id: 'hall', label: 'Community hall or society', blurb: 'Activities through the day.', title: 'Today in the hall', rows: [t('07:00', 'Yoga class', 'Ground floor'), t('10:00', 'Senior citizens’ meet'), t('16:00', 'Kids’ activity hour'), t('19:00', 'Society meeting', 'First floor')] },
  { id: 'event', label: 'Event programme', blurb: 'A day’s programme for guests.', title: 'Programme', rows: [t('09:00', 'Registration'), t('10:00', 'Welcome and opening'), t('13:00', 'Lunch'), t('14:00', 'Main session'), t('17:00', 'Closing')] },
  { id: 'school', label: 'School day', blurb: 'Assembly, periods and breaks.', title: 'Our school day', rows: [t('07:45', 'Gate opens'), t('08:00', 'Morning assembly', 'Main ground'), t('08:20', 'Periods 1 to 3'), t('10:20', 'Short break'), t('10:40', 'Periods 4 to 6'), t('12:40', 'Lunch break'), t('13:15', 'Periods 7 and 8'), t('14:30', 'School is over')] },
  { id: 'gym', label: 'Gym or studio classes', blurb: 'Batches through the day with the room.', title: 'Classes today', rows: [t('06:00', 'Yoga', 'Studio 1'), t('07:00', 'Strength', 'Main floor'), t('08:00', 'Zumba', 'Studio 2'), t('17:30', 'Kids’ batch', 'Studio 1'), t('18:30', 'Spin', 'Studio 2'), t('19:30', 'Boxing', 'Main floor')] },
  { id: 'coaching', label: 'Coaching batches', blurb: 'Subjects, rooms and times.', title: 'Batches today', rows: [t('07:00', 'Maths, Class 10', 'Room 1'), t('08:30', 'Physics, Class 12', 'Room 2'), t('16:00', 'Science, Class 9', 'Room 1'), t('17:30', 'Chemistry, Class 11', 'Room 2'), t('19:00', 'Doubt hour', 'Room 3')] },
  { id: 'wedding', label: 'Wedding or function', blurb: 'The order of the day for guests.', title: 'Today’s functions', rows: [t('10:00', 'Haldi', 'Garden'), t('13:00', 'Lunch', 'Dining hall'), t('17:00', 'Welcome of guests', 'Main gate'), t('19:00', 'Ceremony', 'Main hall'), t('20:30', 'Dinner', 'Dining hall')] },
  { id: 'office', label: 'Meeting room or office', blurb: 'Who has the room, and when.', title: 'Meeting room 1', rows: [t('09:30', 'Team stand-up', 'Sales'), t('11:00', 'Interview', 'HR'), t('14:00', 'Client visit', 'Projects'), t('16:00', 'Weekly review', 'All teams'), t('17:30', 'Free')] },
  { id: 'travel', label: 'Bus or shuttle', blurb: 'Departures of the day.', title: 'Departures today', rows: [t('07:00', 'Railway station', 'Gate 1'), t('09:30', 'City centre', 'Gate 2'), t('12:30', 'Airport', 'Gate 1'), t('16:00', 'City centre', 'Gate 2'), t('19:00', 'Railway station', 'Gate 1')] },
];
const readBase = (value: unknown): Omit<Saved, 'textSize'> | null => (isRecord(value) ? { title: str(value.title, 'Daily timings'), rows: readRows(value.rows, ['time', 'title', 'note']) ?? [], hours: oneOf(value.hours, ['12', '24'] as const, '12'), clock: bool(value.clock, true), hidePast: bool(value.hidePast, false), footer: str(value.footer), theme: readTheme(value.theme, value.light), logo: str(value.logo) } : null);
/** The first sample board is ready, so Show on screen works at once. */
const DEFAULTS: Saved = { title: BOARDS[0]!.title, rows: BOARDS[0]!.rows.map(makeRow), hours: '12', clock: true, hidePast: false, footer: '', theme: 'dark', logo: '', textSize: 'm' };
const read = (value: unknown): Saved | null => { const base = readBase(value); return base ? { ...base, textSize: readSize(isRecord(value) ? value.textSize : undefined) } : null; };

const TimingsScreen: React.FC<{ saved: Saved; onClose: () => void }> = ({ saved, onClose }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(id); }, []);
  const rows = useMemo(() => sortedTimings(saved.rows.filter((row) => (row.title ?? '').trim()).map((row) => ({ time: row.time ?? '', title: row.title ?? '', note: row.note ?? '' }))), [saved.rows]);
  const { current, next } = timingsNow(rows, nowMinutes(now));
  const style = THEME_STYLES[saved.theme];
  const muted = style.muted;
  const shown = (time: string) => (saved.hours === '12' ? time12(time) : time);

  return (
    <ScreenShell surface={style.surface} label="Daily timings board" onClose={onClose} logo={saved.logo || undefined} scale={SIZE_FACTOR[saved.textSize]}>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 py-5 sm:px-12">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="break-words text-[clamp(1.8rem,5vw,4rem)] font-black leading-tight">{saved.title.trim() || 'Timings'}</h2>
          {saved.clock && <p className="text-[clamp(1.4rem,4vw,3.2rem)] font-bold tabular-nums">{clockText(now, false)}</p>}
        </div>
        <ul className="m-auto w-full max-w-6xl space-y-2">
          {rows.map((row, index) => {
            const isNow = index === current;
            const isNext = index === next;
            const past = index < current;
            if (past && saved.hidePast) return null;
            return (
              <li key={index} className={`flex items-center gap-4 rounded-2xl border-2 px-4 py-2 ${isNow ? style.now : isNext ? style.next : style.card} ${past ? 'opacity-50' : ''}`}>
                <span className="w-[7.5ch] shrink-0 text-[clamp(1.2rem,3.4vh,2.6rem)] font-black tabular-nums sm:w-[9ch]">{row.time ? shown(row.time) : ''}</span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[clamp(1.2rem,3.4vh,2.6rem)] font-bold leading-tight">{row.title}</span>
                  {row.note.trim() && <span className={`block text-[clamp(0.9rem,2vh,1.5rem)] ${isNow ? 'opacity-80' : muted}`}>{row.note}</span>}
                </span>
                {isNow && <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-black text-green-700 sm:text-sm">NOW</span>}
                {isNext && <span className="shrink-0 rounded-full bg-orange-500 px-3 py-1 text-xs font-black text-white sm:text-sm">NEXT</span>}
              </li>
            );
          })}
        </ul>
        {saved.footer.trim() && <p className={`break-words text-center text-[clamp(1rem,2.6vh,2rem)] font-semibold ${style.accent}`}>{saved.footer.trim()}</p>}
      </div>
    </ScreenShell>
  );
};

export const TimingsBoard: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-timings-v1', DEFAULTS, read);
  const [active, setActive] = useState<string | null>(() => BOARDS.find((board) => sameRows(saved.rows, board.rows, ['time', 'title', 'note']))?.id ?? null);
  const [playing, setPlaying] = useState(false);
  const { ref, scroll } = useScrollTo<HTMLDivElement>();
  const close = useCallback(() => setPlaying(false), []);
  const update = (patch: Partial<Saved>) => setSaved({ ...saved, ...patch });
  const count = saved.rows.filter((row) => (row.title ?? '').trim()).length;

  // The board as the screen will show it, sorted by time, for the small preview.
  const previewSlide = useMemo(() => {
    const rows = sortedTimings(saved.rows.filter((row) => (row.title ?? '').trim()).map((row) => ({ time: row.time ?? '', title: row.title ?? '', note: row.note ?? '' })));
    if (!rows.length) return undefined;
    return { key: 'timings', title: saved.title.trim() || 'Timings', chip: saved.clock ? clockText(new Date(), false) : undefined, rows: rows.map((row) => ({ left: row.title, sub: row.note, right: row.time ? (saved.hours === '12' ? time12(row.time) : row.time) : '' })), seconds: 0, tone: 'info' as const, theme: saved.theme };
  }, [saved]);

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start and heading" summary={saved.title} openAlways openOnDesktop rememberAs="timings-start">
            <div className="space-y-3">
              <PresetGrid compact presets={BOARDS} active={active} hint="Pick a sample, then change the times and names." onPick={(id) => { const board = BOARDS.find((entry) => entry.id === id); if (!board) return; update({ title: board.title, rows: board.rows.map(makeRow) }); setActive(id); scroll(); }} />
              <label className={LABEL}>Board heading<input type="text" value={saved.title} onChange={(event) => update({ title: event.target.value })} className={FIELD} /></label>
            </div>
          </MakerSection>
          <div ref={ref} className="scroll-mt-[69px]">
            <MakerSection step={2} title="Timings" summary={`${count} ${count === 1 ? 'timing' : 'timings'}`} openOnDesktop rememberAs="timings-rows">
              <RowsEditor bare title="Timings" columns={COLUMNS} rows={saved.rows} onChange={(rows) => { update({ rows }); setActive(null); }} blank={{ time: '', title: '', note: '' }} addLabel="Add a timing" empty="No timings yet. Pick a sample above or add your own." />
            </MakerSection>
          </div>
          <MakerSection step={3} title="Screen options" summary={`${saved.hours}-hour${saved.clock ? ' · clock' : ''} · ${themeLabel(saved.theme)}`} openOnDesktop rememberAs="timings-screen">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className={LABEL}>Show times as
                  <select value={saved.hours} onChange={(event) => update({ hours: oneOf(event.target.value, ['12', '24'] as const, '12') })} className={FIELD}><option value="12">12-hour (2:30 PM)</option><option value="24">24-hour (14:30)</option></select>
                </label>
                <label className={CHECK}><input type="checkbox" checked={saved.clock} onChange={(event) => update({ clock: event.target.checked })} className="h-4 w-4 accent-orange-700" />Show the clock</label>
                <label className={CHECK}><input type="checkbox" checked={saved.hidePast} onChange={(event) => update({ hidePast: event.target.checked })} className="h-4 w-4 accent-orange-700" />Hide what is over</label>
                <label className={LABEL}>Line at the bottom (optional)<input type="text" maxLength={120} value={saved.footer} onChange={(event) => update({ footer: event.target.value })} placeholder="For example Please keep your phone on silent" className={FIELD} /></label>
              </div>
              <ThemePicker name="timings-theme" value={saved.theme} onChange={(theme) => update({ theme })} />
              <SizePicker value={{ ...MEDIUM_SIZES, text: saved.textSize }} onChange={(sizes) => update({ textSize: sizes.text })} show={['text']} />
              <div className="md:col-span-2"><LogoField logo={saved.logo} onChange={(logo) => update({ logo })} label="Logo in the corner (optional, for example your temple, clinic or society)" /></div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'The board sorts the times for you and follows this device’s clock, so the current activity changes by itself.',
            'Your timings are saved only in this browser. Check the times before you put the board on display.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<SlidePreview slide={previewSlide} theme={saved.theme} sizes={{ ...MEDIUM_SIZES, text: saved.textSize }} empty="Add a timing to see the board." />}
            summary={count === 0 ? 'Add some timings to start.' : `${count} ${count === 1 ? 'timing' : 'timings'}. On the screen the one on now is highlighted and the next one is marked.`}
            action={<ShowButton onClick={() => setPlaying(true)} disabled={count === 0} icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={<ConfirmButton label="Start again" onConfirm={() => { setSaved({ ...DEFAULTS }); setActive(BOARDS[0]!.id); }} disabled={active === BOARDS[0]!.id && saved.title === DEFAULTS.title && !saved.logo && !saved.footer && !saved.hidePast} />}
          />
        )}
      />
      {playing && <TimingsScreen saved={saved} onClose={close} />}
    </>
  );
};

export default TimingsBoard;
