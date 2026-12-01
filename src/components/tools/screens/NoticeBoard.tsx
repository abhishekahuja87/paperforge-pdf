import React, { useCallback, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton, SlidePreview } from './ScreenLayout';
import { isRecord, num, oneOf, str } from '../../../lib/screens/read';
import { THEMES, buildNoticeSlides, clampInt, type Theme } from '../../../lib/screens/timed';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { useScrollTo } from '../../../lib/screens/useScrollTo';
import { ConfirmButton } from '../shared/ConfirmButton';
import { LogoField } from './LogoField';
import { PresetGrid, type Preset } from './PresetGrid';
import { SizePicker } from './SizePicker';
import { readSizes, type ScreenSizes } from '../../../lib/screens/sizes';
import { makeRow, readRows, RowsEditor, sameRows, type Column, type FormRow } from './RowsEditor';
import { TimedPlayer } from './TimedPlayer';
import { FIELD, LABEL } from './ui';

interface Saved { rows: FormRow[]; seconds: number; logo: string; sizes: ScreenSizes }
const COLUMNS: Column[] = [
  { key: 'title', label: 'Heading', placeholder: 'For example Happy Birthday, Riya!', size: 'wide' },
  { key: 'theme', label: 'Colour', type: 'select', options: THEMES.map((entry) => [entry.id, entry.label] as [string, string]), size: 'narrow' },
  { key: 'text', label: 'Message (optional)', type: 'area', placeholder: 'A line or two', size: 'wide' },
  { key: 'image', label: 'Picture (optional)', type: 'image', size: 'mid' },
  { key: 'video', label: 'Video (optional)', type: 'video', size: 'mid' },
];
const note = (title: string, text: string, theme: Theme) => ({ title, text, theme, image: '' });
const BOARDS: Array<Preset & { notices: Array<{ title: string; text: string; theme: Theme; image: string }> }> = [
  { id: 'welcome', label: 'Welcome board', blurb: 'A welcome, today’s timings and a thank you.', notices: [
    note('Welcome!', 'We are glad you are here.', 'orange'), note('Today’s timings', 'Open 9 AM to 6 PM. Lunch break 1 PM to 2 PM.', 'blue'), note('Please keep the place clean', 'Thank you for your help.', 'green')] },
  { id: 'birthdays', label: 'Birthdays and wishes', blurb: 'Birthday and anniversary greetings.', notices: [
    note('Happy Birthday, Name!', 'Wishing you a wonderful year ahead.', 'rose'), note('Happy Anniversary, Names!', 'Congratulations from all of us.', 'orange')] },
  { id: 'notices', label: 'Notices', blurb: 'Meeting, holiday and reminder notices.', notices: [
    note('Meeting today', 'Team meeting at 4 PM in the main hall.', 'blue'), note('Holiday notice', 'We will be closed on the date you choose. We reopen the next day.', 'dark'), note('Reminder', 'Please submit your forms by the end of the week.', 'green')] },
];
const DEFAULTS: Saved = { rows: BOARDS[0]!.notices.map(makeRow), seconds: 8, logo: '', sizes: readSizes(undefined) };
const read = (value: unknown): Saved | null => (isRecord(value) ? { sizes: readSizes(value.sizes), rows: readRows(value.rows, ['title', 'text', 'theme', 'image', 'video']) ?? [], seconds: num(value.seconds, 8), logo: str(value.logo) } : null);

export const NoticeBoard: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-notices-v1', DEFAULTS, read);
  const [active, setActive] = useState<string | null>(() => BOARDS.find((board) => sameRows(saved.rows, board.notices, ['title', 'text', 'theme']))?.id ?? null);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(0);
  const { ref, scroll } = useScrollTo<HTMLDivElement>();
  const close = useCallback(() => setPlaying(false), []);
  const notices = useMemo(() => saved.rows.filter((row) => (row.title ?? '').trim()).map((row) => ({ title: row.title ?? '', text: row.text ?? '', image: row.image ?? '', video: row.video ?? '', theme: oneOf(row.theme, THEMES.map((entry) => entry.id), 'dark') })), [saved.rows]);
  const slides = useMemo(() => buildNoticeSlides(notices, clampInt(saved.seconds, 3, 300, 8)), [notices, saved.seconds]);
  const update = (patch: Partial<Saved>) => setSaved({ ...saved, ...patch });

  const seconds = clampInt(saved.seconds, 3, 300, 8);
  const shownIndex = Math.min(shown, Math.max(0, slides.length - 1));

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start" summary={active ? BOARDS.find((entry) => entry.id === active)?.label : 'Your own messages'} openAlways openOnDesktop rememberAs="notice-start">
            <PresetGrid compact presets={BOARDS} active={active} hint="Pick a sample, then replace the words with your own." onPick={(id) => { const board = BOARDS.find((entry) => entry.id === id); if (!board) return; update({ rows: board.notices.map(makeRow) }); setActive(id); scroll(); }} />
          </MakerSection>
          <div ref={ref} className="scroll-mt-[69px]">
            <MakerSection step={2} title="Messages" summary={`${notices.length} ${notices.length === 1 ? 'message' : 'messages'}`} openOnDesktop rememberAs="notice-messages">
              <RowsEditor bare title="Messages" columns={COLUMNS} rows={saved.rows} onChange={(rows) => { update({ rows }); setActive(null); }} blank={{ title: '', text: '', theme: 'orange', image: '', video: '' }} addLabel="Add a message" empty="No messages yet. Pick a sample above or add your own." />
            </MakerSection>
          </div>
          <MakerSection step={3} title="Screen options" summary={`${seconds} s a message${saved.logo ? ' · logo' : ''}`} openOnDesktop rememberAs="notice-screen">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <label className={LABEL}>Seconds on each message<input type="number" inputMode="numeric" min={3} max={300} value={saved.seconds} onChange={(event) => update({ seconds: Number(event.target.value) })} className={FIELD} /></label>
              <LogoField logo={saved.logo} onChange={(logo) => update({ logo })} label="Logo in the corner (optional)" />
              <div className="md:col-span-2"><SizePicker value={saved.sizes} onChange={(sizes) => update({ sizes })} show={['text', 'picture']} /></div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Open this page on the screen and tap Show on screen. The messages loop until you close it.',
            'Your messages and pictures are saved only in this browser (if it is full, pictures may not be kept).',
            'A video plays muted and looping during its message. It comes from your device and is not uploaded, but it is not kept when you reload the page, so add it again next time. Keep videos short.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<SlidePreview slide={slides[shownIndex]} theme="dark" sizes={saved.sizes} empty="Add a message to see the board." />}
            page={{ index: shownIndex, count: slides.length, onChange: setShown }}
            summary={notices.length === 0 ? 'Add some messages to start.' : `${notices.length} ${notices.length === 1 ? 'message' : 'messages'}, about ${notices.length * seconds} seconds a round. It keeps looping.`}
            action={<ShowButton onClick={() => setPlaying(true)} disabled={notices.length === 0} icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={<ConfirmButton label="Start again" onConfirm={() => { setSaved({ ...DEFAULTS, logo: saved.logo }); setActive(BOARDS[0]!.id); setShown(0); }} disabled={active === BOARDS[0]!.id} />}
          />
        )}
      />
      {playing && <TimedPlayer slides={slides} label="Notice and greeting board" loop showTimer={false} sound={false} theme="dark" sizes={saved.sizes} logo={saved.logo || undefined} onClose={close} />}
    </>
  );
};

export default NoticeBoard;
