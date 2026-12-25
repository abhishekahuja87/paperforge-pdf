import React, { useCallback, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton, SlidePreview } from './ScreenLayout';
import { isRecord, num, oneOf, str } from '../../../lib/screens/read';
import { BOARD_LAYOUTS, THEMES, buildMenuSlides, clampInt, themeLabel, type BoardLayout, type MenuItem, type Theme } from '../../../lib/screens/timed';
import { readSizes, type ScreenSizes } from '../../../lib/screens/sizes';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { useScrollTo } from '../../../lib/screens/useScrollTo';
import { ConfirmButton } from '../shared/ConfirmButton';
import { PictureButton } from '../shared/PictureButton';
import { ThemePicker } from '../shared/ThemePicker';
import { LogoField } from './LogoField';
import { makeRow, readRows, RowsEditor, sameRows, type Column, type FormRow } from './RowsEditor';
import { SizePicker } from './SizePicker';
import { TimedPlayer } from './TimedPlayer';
import { FIELD, LABEL } from './ui';

interface Saved { shop: string; rows: FormRow[]; perPage: number; seconds: number; currency: string; theme: Theme; layout: BoardLayout; backdrop: string; logo: string; sizes: ScreenSizes }
const KEYS = ['section', 'icon', 'name', 'price', 'note', 'image'];
const COLUMNS: Column[] = [
  { key: 'section', label: 'Section', placeholder: 'For example Tea', size: 'mid' },
  { key: 'name', label: 'Item', placeholder: 'For example Masala chai', size: 'wide' },
  { key: 'price', label: 'Price', placeholder: '20', size: 'narrow' },
  { key: 'icon', label: 'Icon (optional emoji)', placeholder: '☕', size: 'narrow' },
  { key: 'note', label: 'Note (optional)', placeholder: 'For example Fresh', size: 'mid' },
  { key: 'image', label: 'Picture (optional)', type: 'image', size: 'mid' },
];

type Item = { section: string; icon: string; name: string; price: string; note: string };
const item = (section: string, icon: string, name: string, price: string, note = ''): Item => ({ section, icon, name, price, note });

/** Ready-made boards: each brings its own items, colours and layout. They are only a start: every word and price can be changed. */
interface Template { id: string; label: string; shop: string; theme: Theme; layout: BoardLayout; perPage: number; items: Item[] }
const TEMPLATES: Template[] = [
  { id: 'cafe', label: 'Cafe', shop: 'Our Cafe', theme: 'kraft', layout: 'list', perPage: 6, items: [
    item('Hot drinks', '☕', 'Masala chai', '20'), item('Hot drinks', '☕', 'Filter coffee', '30'), item('Hot drinks', '🍫', 'Hot chocolate', '60'),
    item('Cold drinks', '🧋', 'Cold coffee', '70'), item('Cold drinks', '🍋', 'Lemon soda', '40'), item('Cold drinks', '🥭', 'Mango shake', '80'),
    item('Snacks', '🥟', 'Samosa', '15', 'Served hot'), item('Snacks', '🥪', 'Veg sandwich', '50'), item('Snacks', '🍟', 'French fries', '60')] },
  { id: 'restaurant', label: 'Restaurant', shop: 'The Family Kitchen', theme: 'gold', layout: 'columns', perPage: 8, items: [
    item('Starters', '', 'Paneer tikka', '220', 'Grilled in the tandoor'), item('Starters', '', 'Veg spring rolls', '160'), item('Starters', '', 'Hara bhara kebab', '180'), item('Starters', '', 'Crispy corn', '170'),
    item('Main course', '', 'Dal makhani', '210'), item('Main course', '', 'Paneer butter masala', '250'), item('Main course', '', 'Veg biryani', '230'), item('Main course', '', 'Kadai vegetables', '220'),
    item('Breads and desserts', '', 'Butter naan', '50'), item('Breads and desserts', '', 'Tandoori roti', '30'), item('Breads and desserts', '', 'Gulab jamun', '80', 'Two pieces'), item('Breads and desserts', '', 'Kulfi', '90')] },
  { id: 'juice', label: 'Juice and shake bar', shop: 'Fresh Juice Bar', theme: 'mint', layout: 'cards', perPage: 6, items: [
    item('', '🍊', 'Orange juice', '60', 'Fresh pressed'), item('', '🍉', 'Watermelon juice', '50'), item('', '🍍', 'Pineapple juice', '60'),
    item('', '🥭', 'Mango shake', '80'), item('', '🍓', 'Strawberry shake', '90'), item('', '🍌', 'Banana shake', '70')] },
  { id: 'bakery', label: 'Bakery and cakes', shop: 'Sweet Crumbs Bakery', theme: 'blush', layout: 'cards', perPage: 6, items: [
    item('', '🎂', 'Chocolate cake', '550', 'Half kg'), item('', '🧁', 'Cupcake', '60'), item('', '🍪', 'Butter cookies', '120', '250 g'),
    item('', '🥐', 'Croissant', '70'), item('', '🍩', 'Doughnut', '50'), item('', '🍞', 'Brown bread', '45')] },
  { id: 'sweets', label: 'Sweet shop', shop: 'Mithai Ghar', theme: 'maroon', layout: 'list', perPage: 7, items: [
    item('', '', 'Kaju katli', '1100', 'per kg'), item('', '', 'Motichoor laddoo', '480', 'per kg'), item('', '', 'Rasgulla', '360', 'per kg'),
    item('', '', 'Soan papdi', '400', 'per kg'), item('', '', 'Milk cake', '520', 'per kg'), item('', '', 'Dry fruit barfi', '1200', 'per kg'), item('', '', 'Namkeen mix', '300', 'per kg')] },
  { id: 'pizza', label: 'Pizza and fast food', shop: 'Pizza Corner', theme: 'orange', layout: 'cards', perPage: 6, items: [
    item('', '🍕', 'Margherita pizza', '199'), item('', '🍕', 'Farmhouse pizza', '299'), item('', '🍔', 'Veg burger', '99'),
    item('', '🌮', 'Veg tacos', '149'), item('', '🍝', 'White sauce pasta', '179'), item('', '🥤', 'Cold drink', '40')] },
  { id: 'tea', label: 'Tea stall', shop: 'Chai Point', theme: 'chalk', layout: 'list', perPage: 6, items: [
    item('', '☕', 'Cutting chai', '10'), item('', '☕', 'Ginger chai', '15'), item('', '🍵', 'Green tea', '20'),
    item('', '🥛', 'Hot milk', '20'), item('', '🍪', 'Bun maska', '25'), item('', '🥟', 'Kachori', '15')] },
  { id: 'icecream', label: 'Ice cream parlour', shop: 'Scoops', theme: 'lavender', layout: 'cards', perPage: 6, items: [
    item('', '🍨', 'Vanilla', '50', 'One scoop'), item('', '🍫', 'Chocolate', '60', 'One scoop'), item('', '🍓', 'Strawberry', '60', 'One scoop'),
    item('', '🥭', 'Mango', '70', 'One scoop'), item('', '🍦', 'Softy cone', '40'), item('', '🍧', 'Sundae', '120')] },
  { id: 'salon', label: 'Salon price list', shop: 'Glow Salon', theme: 'purple', layout: 'list', perPage: 7, items: [
    item('', '✂️', 'Haircut', '250'), item('', '💇', 'Hair spa', '800'), item('', '🎨', 'Hair colour', '1200', 'From'),
    item('', '🧖', 'Facial', '900'), item('', '💅', 'Manicure', '500'), item('', '🦶', 'Pedicure', '600'), item('', '🧔', 'Beard trim', '150')] },
  { id: 'thali', label: 'Tiffin and thali', shop: 'Ghar Ka Khana', theme: 'lemon', layout: 'list', perPage: 5, items: [
    item('', '🍛', 'Mini thali', '90', 'Dal, sabzi, 3 rotis, rice'), item('', '🍛', 'Full thali', '140', 'Dal, two sabzis, 4 rotis, rice, sweet'), item('', '🍚', 'Rajma chawal', '100'),
    item('', '🥘', 'Chole bhature', '110'), item('', '🥗', 'Salad bowl', '80')] },
  { id: 'specials', label: 'Daily specials', shop: 'Today’s specials', theme: 'cream', layout: 'list', perPage: 4, items: [
    item('', '🍛', 'Thali of the day', '120', 'Rice, dal, two sabzis, roti'), item('', '🌯', 'Paneer wrap', '90', 'With mint chutney'), item('', '🍓', 'Fresh fruit bowl', '70'), item('', '🍮', 'Sweet of the day', '30', 'Ask at the counter')] },
  { id: 'price-list', label: 'Price list', shop: 'Price list', theme: 'light', layout: 'columns', perPage: 8, items: [
    item('', '', 'Item one', '100'), item('', '', 'Item two', '150'), item('', '', 'Item three', '200'), item('', '', 'Item four', '250'),
    item('', '', 'Item five', '300'), item('', '', 'Item six', '350')] },
];
const FIRST = TEMPLATES[0]!;

const CURRENCIES: Array<[string, string]> = [['', 'No symbol'], ['₹', '₹ rupee'], ['$', '$ dollar'], ['€', '€ euro'], ['£', '£ pound']];
const DEFAULTS: Saved = { shop: FIRST.shop, rows: FIRST.items.map(makeRow), perPage: FIRST.perPage, seconds: 10, currency: '₹', theme: FIRST.theme, layout: FIRST.layout, backdrop: '', logo: '', sizes: readSizes(undefined) };
const read = (value: unknown): Saved | null => (isRecord(value) ? {
  shop: str(value.shop, 'Our Menu'), rows: readRows(value.rows, KEYS) ?? [], perPage: num(value.perPage, 6), seconds: num(value.seconds, 10), currency: str(value.currency, '₹'),
  theme: oneOf(value.theme, THEMES.map((entry) => entry.id), 'dark'), layout: oneOf(value.layout, BOARD_LAYOUTS.map((entry) => entry.id), 'list'), backdrop: str(value.backdrop), logo: str(value.logo), sizes: readSizes(value.sizes),
} : null);

/** Menu items as the board shows them: empty names left out, and the currency symbol added before prices that are only numbers. */
const toItems = (rows: Array<Record<string, string>>, currency: string): MenuItem[] => rows.filter((row) => (row.name ?? '').trim()).map((row) => ({
  section: row.section ?? '', name: row.name ?? '', price: /^\d/.test((row.price ?? '').trim()) ? `${currency}${(row.price ?? '').trim()}` : (row.price ?? ''), note: row.note ?? '', image: row.image ?? '', icon: row.icon ?? '',
}));

/** One ready-made board as a small live picture, so people pick a look by seeing it. */
const TemplateCard: React.FC<{ template: Template; currency: string; active: boolean; onPick: () => void }> = ({ template, currency, active, onPick }) => {
  const slide = useMemo(() => ({ ...buildMenuSlides(toItems(template.items, currency), template.shop, template.perPage, 10)[0]!, theme: template.theme, layout: template.layout }), [template, currency]);
  return (
    <button type="button" onClick={onPick} aria-pressed={active} className={`group min-w-0 rounded-xl border bg-white p-1.5 text-left transition ${active ? 'border-orange-500 ring-2 ring-orange-500' : 'border-stone-200 hover:border-orange-300'}`}>
      <span className="pointer-events-none relative block aspect-video w-full overflow-hidden rounded-lg" style={{ containerType: 'inline-size' }} aria-hidden="true"><SlidePreview slide={slide} theme={template.theme} /></span>
      <span className="mt-1 block truncate px-0.5 text-xs font-bold text-stone-800">{template.label}</span>
    </button>
  );
};

export const MenuBoard: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-menu-v1', DEFAULTS, read);
  const [active, setActive] = useState<string | null>(() => TEMPLATES.find((template) => sameRows(saved.rows, template.items, ['section', 'name', 'price', 'note']))?.id ?? null);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(0);
  const [pictureError, setPictureError] = useState('');
  const { ref, scroll } = useScrollTo<HTMLDivElement>();
  const close = useCallback(() => setPlaying(false), []);
  const items = useMemo(() => toItems(saved.rows, saved.currency), [saved.rows, saved.currency]);
  const slides = useMemo(() => buildMenuSlides(items, saved.shop, clampInt(saved.perPage, 2, 12, 6), clampInt(saved.seconds, 3, 300, 10)).map((slide) => ({ ...slide, theme: saved.theme, layout: saved.layout, backdrop: saved.backdrop || undefined })), [items, saved.shop, saved.perPage, saved.seconds, saved.theme, saved.layout, saved.backdrop]);
  const update = (patch: Partial<Saved>) => setSaved({ ...saved, ...patch });
  const pick = (template: Template) => {
    update({ shop: template.shop, rows: template.items.map(makeRow), theme: template.theme, layout: template.layout, perPage: template.perPage });
    setActive(template.id);
    setShown(0);
  };

  const seconds = clampInt(saved.seconds, 3, 300, 10);
  const shownIndex = Math.min(shown, Math.max(0, slides.length - 1));

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start: pick a ready board" summary={TEMPLATES.find((template) => template.id === active)?.label ?? 'Your own board'} openAlways openOnDesktop rememberAs="menu-start">
            <div className="space-y-3">
              <p className="text-xs text-stone-500">Each board brings its own items, colours and layout. Pick one, then change the names and prices to your own.</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {TEMPLATES.map((template) => <TemplateCard key={template.id} template={template} currency={saved.currency} active={active === template.id} onPick={() => pick(template)} />)}
              </div>
              <label className={LABEL}>Shop or board name<input type="text" value={saved.shop} onChange={(event) => update({ shop: event.target.value })} className={FIELD} /></label>
            </div>
          </MakerSection>
          <div ref={ref} className="scroll-mt-[69px]">
            <MakerSection step={2} title="Items" summary={`${items.length} ${items.length === 1 ? 'item' : 'items'}`} openOnDesktop rememberAs="menu-items">
              <div className="space-y-2">
                <RowsEditor bare title="Items" columns={COLUMNS} rows={saved.rows} onChange={(rows) => { update({ rows }); setActive(null); }} blank={{ section: '', icon: '', name: '', price: '', note: '', image: '' }} addLabel="Add an item" empty="No items yet. Pick a ready board above, add an item, or paste many at once." bulk={{ keys: ['name', 'price', 'note'], hint: 'One item per line: name | price | note. Items you paste go in no section, so set the Section afterwards if you use sections.', example: 'Masala chai | 20\nSamosa | 15 | Served hot' }} />
                <p className="text-[11px] text-stone-500">Tip: each Section gets its own screen. A picture shows in place of the icon; on Picture cards pictures are shown big.</p>
              </div>
            </MakerSection>
          </div>
          <MakerSection step={3} title="Look and layout" summary={`${BOARD_LAYOUTS.find((entry) => entry.id === saved.layout)?.label ?? ''} · ${themeLabel(saved.theme)}${saved.backdrop ? ' · background picture' : ''}`} openOnDesktop rememberAs="menu-look">
            <div className="space-y-4">
              <div role="radiogroup" aria-label="Layout" className="grid grid-cols-3 gap-2">
                {BOARD_LAYOUTS.map((entry) => (
                  <label key={entry.id} className={`cursor-pointer rounded-xl border p-2.5 transition ${saved.layout === entry.id ? 'border-orange-700 bg-orange-50' : 'border-stone-200 bg-white hover:border-orange-300'}`}>
                    <input type="radio" name="menu-layout" value={entry.id} checked={saved.layout === entry.id} onChange={() => update({ layout: entry.id })} className="sr-only" />
                    <span className="block text-sm font-bold text-stone-900">{entry.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-4 text-stone-600">{entry.blurb}</span>
                  </label>
                ))}
              </div>
              <div className="grid items-start gap-4 md:grid-cols-2">
                <ThemePicker name="menu-theme" value={saved.theme} onChange={(theme) => update({ theme })} />
                <SizePicker value={saved.sizes} onChange={(sizes) => update({ sizes })} show={['text', 'picture']} />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-stone-700">Background picture (optional, shown faded)</p>
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <PictureButton image={saved.backdrop || undefined} label="Add a background picture" onPick={(image) => { update({ backdrop: image ?? '' }); setPictureError(''); }} onError={setPictureError} />
                    {saved.backdrop && <button type="button" onClick={() => update({ backdrop: '' })} className="text-[11px] font-semibold text-stone-600 underline">Remove</button>}
                  </span>
                  {pictureError && <p role="alert" className="text-xs font-semibold text-red-700">{pictureError}</p>}
                </div>
                <LogoField logo={saved.logo} onChange={(logo) => update({ logo })} label="Shop logo in the corner (optional)" />
              </div>
            </div>
          </MakerSection>
          <MakerSection step={4} title="Screens and prices" summary={`${clampInt(saved.perPage, 2, 12, 6)} items a screen · ${seconds} s each`} openOnDesktop rememberAs="menu-screen">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={LABEL}>Items on each screen
                <select value={saved.perPage} onChange={(event) => update({ perPage: Number(event.target.value) })} className={FIELD}>{[3, 4, 5, 6, 7, 8, 10, 12].map((count) => <option key={count} value={count}>{count}</option>)}</select>
              </label>
              <label className={LABEL}>Seconds on each screen<input type="number" inputMode="numeric" min={3} max={300} value={saved.seconds} onChange={(event) => update({ seconds: Number(event.target.value) })} className={FIELD} /></label>
              <label className={LABEL}>Before prices that are only numbers
                <select value={saved.currency} onChange={(event) => update({ currency: event.target.value })} className={FIELD}>{CURRENCIES.map(([value, label]) => <option key={label} value={value}>{label}</option>)}</select>
              </label>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Open this page on the screen by your counter and tap Show on screen. The board loops until you close it.',
            'Your menu is saved only in this browser. Pictures are shrunk in your browser and kept on this device.',
            'Icons are emoji, so they look a little different on each phone, TV or computer.',
            'Prices are shown exactly as typed, so check them before you show the board.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<SlidePreview slide={slides[shownIndex]} theme={saved.theme} sizes={saved.sizes} empty="Add some items to see the board." />}
            page={{ index: shownIndex, count: slides.length, onChange: setShown }}
            summary={items.length === 0 ? 'Add some items to start.' : `${items.length} ${items.length === 1 ? 'item' : 'items'} on ${slides.length} ${slides.length === 1 ? 'screen' : 'screens'}, about ${slides.length * seconds} seconds a round. It keeps looping.`}
            action={<ShowButton onClick={() => setPlaying(true)} disabled={items.length === 0} icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={<ConfirmButton label="Start again" onConfirm={() => { setSaved({ ...DEFAULTS, logo: saved.logo }); setActive(FIRST.id); setShown(0); scroll(); }} disabled={active === FIRST.id && saved.shop === FIRST.shop} />}
          />
        )}
      />
      {playing && <TimedPlayer slides={slides} label="Menu and price board" loop showTimer={false} sound={false} theme={saved.theme} sizes={saved.sizes} logo={saved.logo || undefined} onClose={close} />}
    </>
  );
};

export default MenuBoard;
