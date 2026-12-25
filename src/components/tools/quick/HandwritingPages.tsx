import React, { useEffect, useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { ToolNotes } from '../../common/ToolNotes';
import { useShowPreviewOnArrival } from '../../../lib/ui/makerScroll';
import { getOutline, loadOutline, type OutlineFace } from '../../../lib/paper/outlineFont';
import { DEFAULT_HANDWRITING, HAND_STYLES, INKS, MAX_CHARS, MAX_PAGES, buildHandwriting, type HandwritingSettings } from '../../../lib/quick/handwriting';
import { SheetsPanel } from './SheetsPanel';

const PAPERS = [{ value: 'ruled', label: 'Ruled lines' }, { value: 'squared', label: 'Squared' }, { value: 'plain', label: 'Plain' }];
const NEAT = [{ value: 'neat', label: 'Neat' }, { value: 'natural', label: 'Natural' }, { value: 'messy', label: 'Quick scribble' }];
const SIZES = [{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }];
const PAGES = [{ value: 'a4', label: 'A4' }, { value: 'a5', label: 'A5' }, { value: 'letter', label: 'US Letter' }];
const SPACING = [{ value: '7', label: 'Narrow (7 mm)' }, { value: '8', label: 'College (8 mm)' }, { value: '9', label: 'Wide (9 mm)' }, { value: '10', label: 'Extra wide (10 mm)' }];
const SAMPLE = 'Dear Nani,\nThank you for the lovely sweets you sent for Diwali. We lit many diyas and made a big rangoli outside the door. Everyone sends their love and we miss you a lot!\n\nWith love,\nAarav';
const STARTERS: { id: string; label: string; hint: string; text: string; header: string; change: Partial<HandwritingSettings> }[] = [
  { id: 'letter', label: 'Letter to family', hint: 'A warm letter on ruled paper in blue pen. Replace the words with your own.', text: SAMPLE, header: '', change: { font: 'hw-kalam', paper: 'ruled', page: 'a4', neatness: 'natural', size: 'medium', ink: 'blue', spacing: 8, marginLine: true } },
  { id: 'notes', label: 'Class notes', hint: 'Neat notes with a name and date line at the top, on college-ruled paper.', text: 'Chapter 4: Light\n\n1. Light travels in straight lines.\n2. A mirror reflects light.\n3. The angle of incidence equals the angle of reflection.\n\nRemember: draw a ray diagram for every question.', header: 'Name: …   Date: …', change: { font: 'hw-patrick', paper: 'ruled', page: 'a4', neatness: 'neat', size: 'medium', ink: 'black', spacing: 8, marginLine: true } },
  { id: 'practice', label: 'Practice page', hint: 'Big, tidy letters on wide lines for a child to copy and trace over.', text: 'The quick brown fox jumps over the lazy dog.\nThe quick brown fox jumps over the lazy dog.\nThe quick brown fox jumps over the lazy dog.', header: '', change: { font: 'hw-indie', paper: 'ruled', page: 'a4', neatness: 'neat', size: 'large', ink: 'pencil', spacing: 10, marginLine: false } },
  { id: 'card', label: 'Card message', hint: 'A short message on a small A5 page with plain paper.', text: 'Happy Birthday!\nWishing you a day full of laughter, cake and love. Have the best year yet.\n\nYours always,\nAarav', header: '', change: { font: 'hw-handlee', paper: 'plain', page: 'a5', neatness: 'natural', size: 'large', ink: 'navy', marginLine: false } },
  { id: 'quick', label: 'Quick scribble note', hint: 'A rushed, messy hand in black pen, like a note left on the fridge.', text: 'Gone to the market, back by 6.\nDal is on the stove, just heat it up.\nDon\'t forget to water the plants!', header: '', change: { font: 'hw-beanie', paper: 'ruled', page: 'a5', neatness: 'messy', size: 'medium', ink: 'black', spacing: 8, marginLine: false } },
];

/** Typed text as handwriting on ruled paper, for notes, practice pages, letters and cards. Made on your device; the text is never saved or sent. */
const HandwritingPages: React.FC = () => {
  const [settings, setSettings] = useState<HandwritingSettings>({ ...DEFAULT_HANDWRITING, text: SAMPLE });
  const [face, setFace] = useState<OutlineFace | undefined>(() => getOutline(DEFAULT_HANDWRITING.font)?.regular);
  const [failed, setFailed] = useState(false);
  useShowPreviewOnArrival('handwriting-print');
  const startId = STARTERS.find((item) => item.text === settings.text && item.header === settings.header && (Object.keys(item.change) as (keyof HandwritingSettings)[]).every((key) => settings[key] === item.change[key]))?.id ?? '';
  const pickStarter = (id: string) => { const found = STARTERS.find((item) => item.id === id); if (found) setSettings((old) => ({ ...old, ...found.change, text: found.text, header: found.header })); };
  const patch = (change: Partial<HandwritingSettings>) => setSettings((old) => ({ ...old, ...change }));

  useEffect(() => {
    let on = true;
    setFailed(false);
    const known = getOutline(settings.font);
    if (known) setFace(known.regular);
    void loadOutline(settings.font).then((font) => { if (!on) return; if (font) setFace(font.regular); else setFailed(true); });
    return () => { on = false; };
  }, [settings.font]);

  const built = useMemo(() => (face ? buildHandwriting(settings, face) : null), [settings, face]);
  const used = settings.text.length;
  return (
    <section className="mx-auto min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:m-0 print:block">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={STARTERS.find((item) => item.id === startId)?.label ?? 'Your own text'} openAlways openOnDesktop rememberAs="handwriting-start">
            <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Pick a ready-made page</p>
              <ChoiceButtons label="Ready-made page" value={startId} onChange={pickStarter} options={STARTERS.map((item) => ({ value: item.id, label: item.label }))} />
              <p className="text-[11px] text-slate-500">{STARTERS.find((item) => item.id === startId)?.hint ?? 'You changed the text or settings. Pick one again to go back to a ready-made page.'} Then change the words and anything else you like.</p></div>
          </MakerSection>
          <MakerSection step={2} title="Type or paste your text" summary={`${used} letters`} openAlways openOnDesktop rememberAs="handwriting-text">
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Your text
                <textarea rows={9} maxLength={MAX_CHARS} value={settings.text} onChange={(event) => patch({ text: event.target.value })} className={fieldClass} placeholder="Type or paste here" />
              </label>
              <p className="text-[11px] text-slate-500">Press Enter for a new line, and twice for a blank line. Up to {MAX_CHARS.toLocaleString('en-IN')} letters. English letters, numbers and common marks work. Hindi and other scripts cannot be drawn; write them in English letters.</p>
              <label className="block text-xs font-semibold text-slate-700">Top line (optional, first page only)
                <input type="text" maxLength={80} value={settings.header} onChange={(event) => patch({ header: event.target.value })} placeholder="Name: …   Date: …" className={fieldClass} />
              </label>
            </div>
          </MakerSection>
          <MakerSection step={3} title="The handwriting" summary={`${HAND_STYLES.find((item) => item.id === settings.font)?.label} · ${NEAT.find((item) => item.value === settings.neatness)?.label} · ${INKS.find((item) => item.id === settings.ink)?.label}`} openOnDesktop rememberAs="handwriting-hand">
            <div className="space-y-3">
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Handwriting style</p><ChoiceButtons label="Handwriting style" value={settings.font} onChange={(value) => patch({ font: value as HandwritingSettings['font'] })} options={HAND_STYLES.map((item) => ({ value: item.id, label: item.label }))} /></div>
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">How neat</p><ChoiceButtons label="How neat" value={settings.neatness} onChange={(value) => patch({ neatness: value as HandwritingSettings['neatness'] })} options={NEAT} /></div>
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Letter size</p><ChoiceButtons label="Letter size" value={settings.size} onChange={(value) => patch({ size: value as HandwritingSettings['size'] })} options={SIZES} /></div>
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Ink</p><ChoiceButtons label="Ink" value={settings.ink} onChange={(ink) => patch({ ink })} options={INKS.map((item) => ({ value: item.id, label: item.label }))} /></div>
              <button type="button" onClick={() => patch({ seed: settings.seed + 1 })} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"><Shuffle className="h-4 w-4" aria-hidden="true" />Write it again, a little differently</button>
            </div>
          </MakerSection>
          <MakerSection step={4} title="The paper" summary={`${PAGES.find((item) => item.value === settings.page)?.label} · ${PAPERS.find((item) => item.value === settings.paper)?.label}`} openOnDesktop rememberAs="handwriting-paper">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Paper</p><ChoiceButtons label="Paper" value={settings.paper} onChange={(value) => patch({ paper: value as HandwritingSettings['paper'] })} options={PAPERS} /></div>
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Page size</p><ChoiceButtons label="Page size" value={settings.page} onChange={(value) => patch({ page: value as HandwritingSettings['page'] })} options={PAGES} /></div>
              {settings.paper === 'ruled' && <div className="space-y-1 md:col-span-2"><p className="text-xs font-semibold text-slate-700">Space between lines</p><ChoiceButtons label="Line spacing" value={String(settings.spacing)} onChange={(value) => patch({ spacing: Number(value) })} options={SPACING} /></div>}
              {settings.paper !== 'plain' && <Toggle label="Margin line on the left" checked={settings.marginLine} onChange={(marginLine) => patch({ marginLine })} />}
            </div>
          </MakerSection>
          <ToolNotes folded items={['Your text stays in this page. It is not saved and not sent anywhere.', 'This makes handwriting-style pages for notes, practice, letters and cards. If a teacher or an exam asks for your own handwriting, write it yourself.']} />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <SheetsPanel sheets={built?.sheets ?? []} printId="handwriting-print" feature="handwriting-pages" details={settings.paper} title="Handwriting pages" empty={failed ? 'The handwriting could not be loaded. Check your connection and reload the page.' : 'Loading the handwriting…'} />
          {built && built.missing.length > 0 && <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">These letters cannot be drawn and print as a question mark: {built.missing.slice(0, 12).join(' ')}. Write them in English letters instead.</p>}
          {built?.cut && <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">Only the first {MAX_PAGES} pages are made. Split your text into two parts.</p>}
        </div>
      </div>
    </section>
  );
};

export default HandwritingPages;
