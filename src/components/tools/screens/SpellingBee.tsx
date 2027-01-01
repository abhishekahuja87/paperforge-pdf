import React, { useCallback, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton, SlidePreview } from './ScreenLayout';
import { bool, isRecord, num, oneOf, str } from '../../../lib/screens/read';
import { buildBeeSlides, clampInt, readTheme, type BeeMode, type Theme } from '../../../lib/screens/timed';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { useScrollTo } from '../../../lib/screens/useScrollTo';
import { ThemePicker } from '../shared/ThemePicker';
import { ConfirmButton } from '../shared/ConfirmButton';
import { LogoField } from './LogoField';
import { PresetGrid, type Preset } from './PresetGrid';
import { SizePicker } from './SizePicker';
import { readSizes, type ScreenSizes } from '../../../lib/screens/sizes';
import { makeRow, readRows, RowsEditor, sameRows, type Column, type FormRow } from './RowsEditor';
import { TimedPlayer } from './TimedPlayer';
import { CHECK, FIELD, LABEL } from './ui';

interface Saved { rows: FormRow[]; mode: BeeMode; auto: boolean; think: number; reveal: number; shuffle: boolean; theme: Theme; logo: string; sizes: ScreenSizes }
const COLUMNS: Column[] = [
  { key: 'word', label: 'Word', placeholder: 'For example library', size: 'mid' },
  { key: 'hint', label: 'Meaning, clue or sentence', placeholder: 'For example a place with many books', size: 'wide' },
  { key: 'image', label: 'Picture clue (optional)', type: 'image', size: 'mid' },
];
const LISTS: Array<Preset & { words: Array<[string, string]> }> = [
  { id: 'animals', label: 'Animals', blurb: '8 animal words for younger classes.', words: [['elephant', 'the biggest land animal, with a trunk'], ['giraffe', 'a tall animal with a long neck'], ['kangaroo', 'an animal that hops and carries its baby in a pouch'], ['butterfly', 'an insect with colourful wings'], ['crocodile', 'a large reptile that lives in rivers'], ['penguin', 'a bird that swims but cannot fly'], ['dolphin', 'a clever animal that lives in the sea'], ['squirrel', 'a small animal that collects nuts']] },
  { id: 'school', label: 'School words', blurb: '8 everyday school words.', words: [['library', 'a place with many books'], ['calendar', 'it shows the days and months of the year'], ['homework', 'work from school that you do at home'], ['dictionary', 'a book that gives the meanings of words'], ['playground', 'where children play at school'], ['notebook', 'a book to write in'], ['teacher', 'a person who teaches in a class'], ['science', 'the study of nature and how things work']] },
  { id: 'tricky', label: 'Tricky spellings', blurb: '8 words many people spell wrongly.', words: [['necessary', 'needed; you must have it'], ['separate', 'to keep apart'], ['definitely', 'without any doubt'], ['receive', 'to get something that is given'], ['environment', 'the world around us'], ['beautiful', 'very pleasing to look at'], ['calendar', 'a chart of the days of the year'], ['occasion', 'a special event or time']] },
  { id: 'first', label: 'First words', blurb: '8 short words for small children.', words: [['cat', 'a pet that says meow'], ['sun', 'it gives us light in the day'], ['fish', 'it swims in water'], ['tree', 'it has leaves and branches'], ['milk', 'a white drink'], ['ball', 'you throw it and catch it'], ['bird', 'it has wings and can sing'], ['book', 'you read it']] },
  { id: 'body', label: 'My body', blurb: '8 parts of the body.', words: [['elbow', 'the middle of your arm, where it bends'], ['shoulder', 'where your arm joins your body'], ['stomach', 'where your food goes'], ['finger', 'you have five on each hand'], ['ankle', 'it joins your foot to your leg'], ['tongue', 'you taste with it'], ['knee', 'the middle of your leg, where it bends'], ['eyebrow', 'the hair above your eye']] },
  { id: 'space', label: 'Space', blurb: '8 words about the sky and space.', words: [['planet', 'a large round body that goes around a star'], ['astronaut', 'a person who travels into space'], ['telescope', 'it makes far things look nearer'], ['gravity', 'the pull that brings things down to the ground'], ['satellite', 'it goes around a planet'], ['galaxy', 'a huge group of stars'], ['rocket', 'it carries people and machines into space'], ['eclipse', 'when one body in space blocks the light of another']] },
  { id: 'office', label: 'Office English', blurb: '8 words for work and letters that are often spelt wrongly.', words: [['committee', 'a small group chosen to decide something'], ['schedule', 'a plan with times'], ['colleague', 'a person you work with'], ['maintenance', 'keeping something in good condition'], ['guarantee', 'a firm promise'], ['questionnaire', 'a list of questions for many people'], ['accommodate', 'to make room for someone'], ['recommend', 'to say that something is good']] },
  { id: 'hard', label: 'Spelling champions', blurb: '8 hard words for older classes.', words: [['conscientious', 'careful to do work well'], ['rhythm', 'a regular beat'], ['mischievous', 'playful in a naughty way'], ['pronunciation', 'the way a word is said'], ['bureaucracy', 'a system with many rules and offices'], ['entrepreneur', 'a person who starts a business'], ['miscellaneous', 'of many different kinds'], ['archaeology', 'the study of the past by digging things up']] },
];
const listRows = (list: (typeof LISTS)[number]) => list.words.map(([word, hint]) => ({ word, hint }));
const DEFAULTS: Saved = { rows: listRows(LISTS[0]!).map(makeRow), mode: 'spell', auto: false, think: 15, reveal: 6, shuffle: false, theme: 'dark', logo: '', sizes: readSizes(undefined) };
const read = (value: unknown): Saved | null => (isRecord(value) ? { sizes: readSizes(value.sizes), rows: readRows(value.rows, ['word', 'hint', 'image']) ?? [], mode: oneOf(value.mode, ['spell', 'read'] as const, 'spell'), auto: bool(value.auto, false), think: num(value.think, 15), reveal: num(value.reveal, 6), shuffle: bool(value.shuffle, false), theme: readTheme(value.theme, value.light), logo: str(value.logo) } : null);

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    const held = copy[index] as T;
    copy[index] = copy[other] as T;
    copy[other] = held;
  }
  return copy;
}

export const SpellingBee: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-bee-v1', DEFAULTS, read);
  const [active, setActive] = useState<string | null>(() => LISTS.find((list) => sameRows(saved.rows, listRows(list), ['word', 'hint']))?.id ?? null);
  const [slides, setSlides] = useState<ReturnType<typeof buildBeeSlides> | null>(null);
  const { ref, scroll } = useScrollTo<HTMLDivElement>();
  const close = useCallback(() => setSlides(null), []);
  const [shown, setShown] = useState(0);
  const words = useMemo(() => saved.rows.filter((row) => (row.word ?? '').trim()).map((row) => ({ word: row.word ?? '', hint: row.hint ?? '', image: row.image || undefined })), [saved.rows]);
  const update = (patch: Partial<Saved>) => setSaved({ ...saved, ...patch });
  const start = () => setSlides(buildBeeSlides(saved.shuffle ? shuffled(words) : words, saved.mode, saved.auto ? clampInt(saved.think, 3, 600, 15) : 0, saved.auto ? clampInt(saved.reveal, 1, 120, 6) : 0));

  // The slides as they will show (in list order) for the small preview: the question and then its answer.
  const previewSlides = useMemo(() => buildBeeSlides(words, saved.mode, 0, 0), [words, saved.mode]);
  const shownIndex = Math.min(shown, Math.max(0, previewSlides.length - 1));

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start" summary={active ? LISTS.find((entry) => entry.id === active)?.label : 'Your own words'} openAlways openOnDesktop rememberAs="bee-start">
            <PresetGrid compact presets={LISTS} active={active} hint="Pick a ready word list, then change, add or remove words." onPick={(id) => { const list = LISTS.find((entry) => entry.id === id); if (!list) return; update({ rows: list.words.map(([word, hint]) => makeRow({ word, hint })) }); setActive(id); scroll(); }} />
          </MakerSection>
          <div ref={ref} className="scroll-mt-[69px]">
            <MakerSection step={2} title="Words" summary={`${words.length} ${words.length === 1 ? 'word' : 'words'}`} openOnDesktop rememberAs="bee-words">
              <RowsEditor bare title="Words" columns={COLUMNS} rows={saved.rows} onChange={(rows) => { update({ rows }); setActive(null); }} blank={{ word: '', hint: '', image: '' }} addLabel="Add a word" empty="No words yet. Pick a list above, add a word, or paste many at once." bulk={{ keys: ['word', 'hint'], hint: 'One word per line: word | meaning or clue. You can also use a tab or " - " between them.', example: 'library | a place with many books\nelephant - the biggest land animal' }} />
            </MakerSection>
          </div>
          <MakerSection step={3} title="How to play and screen" summary={`${saved.mode === 'spell' ? 'Spell it' : 'Read it'} · ${saved.auto ? 'moves by itself' : 'click to move'}${saved.shuffle ? ' · shuffled' : ''}`} openOnDesktop rememberAs="bee-screen">
            <div className="space-y-4">
              <div role="radiogroup" aria-label="Game type" className="grid gap-2 sm:grid-cols-2">
                {([['spell', 'Spell it', 'The clue shows first. Reveal shows the word and its letters.'], ['read', 'Read it', 'The word shows first. Reveal shows its meaning.']] as const).map(([id, label, blurb]) => (
                  <label key={id} className={`cursor-pointer rounded-xl border p-3 transition ${saved.mode === id ? 'border-orange-700 bg-orange-50' : 'border-stone-200 bg-white hover:border-orange-300'}`}>
                    <input type="radio" name="bee-mode" value={id} checked={saved.mode === id} onChange={() => update({ mode: id })} className="sr-only" />
                    <span className="block text-sm font-bold text-stone-900">{label}</span>
                    <span className="mt-0.5 block text-xs leading-4 text-stone-600">{blurb}</span>
                  </label>
                ))}
              </div>
              <div className="grid items-start gap-4 md:grid-cols-2">
                <div className="space-y-1">
                  <label className={CHECK}><input type="checkbox" checked={saved.auto} onChange={(event) => update({ auto: event.target.checked })} className="h-4 w-4 accent-orange-700" />Move on by itself (otherwise you click)</label>
                  <label className={CHECK}><input type="checkbox" checked={saved.shuffle} onChange={(event) => update({ shuffle: event.target.checked })} className="h-4 w-4 accent-orange-700" />Shuffle the words</label>
                  {saved.auto && (
                    <div className="grid gap-3 pt-2 sm:grid-cols-2">
                      <label className={LABEL}>Seconds to think<input type="number" inputMode="numeric" min={3} max={600} value={saved.think} onChange={(event) => update({ think: Number(event.target.value) })} className={FIELD} /></label>
                      <label className={LABEL}>Seconds to show the answer<input type="number" inputMode="numeric" min={1} max={120} value={saved.reveal} onChange={(event) => update({ reveal: Number(event.target.value) })} className={FIELD} /></label>
                    </div>
                  )}
                </div>
                <ThemePicker name="bee-theme" value={saved.theme} onChange={(theme) => update({ theme })} />
                <SizePicker value={saved.sizes} onChange={(sizes) => update({ sizes })} show={saved.auto ? ['text', 'picture', 'timer'] : ['text', 'picture']} />
                <div className="md:col-span-2"><LogoField logo={saved.logo} onChange={(logo) => update({ logo })} label="Logo in the corner (optional, for example your school)" /></div>
              </div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Your word list is saved only in this browser.',
            'Click, press space or the right arrow to reveal and move on; the left arrow goes back. Escape or Close leaves.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<SlidePreview slide={previewSlides[shownIndex]} theme={saved.theme} sizes={saved.sizes} empty="Add a word to see the bee." />}
            page={{ index: shownIndex, count: previewSlides.length, onChange: setShown }}
            summary={words.length === 0 ? 'Add some words to start.' : `${words.length} ${words.length === 1 ? 'word' : 'words'}, ${saved.auto ? 'moves on by itself' : 'moves when you click'}.`}
            action={<ShowButton onClick={start} disabled={words.length === 0} label="Start the bee" icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={<ConfirmButton label="Start again" onConfirm={() => { setSaved({ ...DEFAULTS }); setActive(LISTS[0]!.id); setShown(0); }} disabled={active === LISTS[0]!.id && saved.mode === DEFAULTS.mode && !saved.logo} />}
          />
        )}
      />
      {slides && <TimedPlayer slides={slides} label="Spelling and vocabulary bee" showTimer={saved.auto} sound={false} theme={saved.theme} sizes={saved.sizes} logo={saved.logo || undefined} onClose={close} />}
    </>
  );
};

export default SpellingBee;
