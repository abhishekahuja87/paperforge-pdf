import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from 'lucide-react';
import type { ArtGroup } from '../../../lib/board/art';
import { lookById } from '../../../lib/board/looks';
import type { Mark, Scene } from '../../../lib/board/paint';
import { BREAK, sharesScreen, isExample, LIST_GROUPS, MARK_LABEL, OFFICE_GROUPS, OFFICE_STYLES, MARKS, menuScenes, newId, newItem, newSection, PLACES, READY_LISTS, readList, readMenu, STARTERS, withList, withReady, withStyle, writeList, type MenuBoard as Board, type MenuItem, type MenuSection } from '../../../lib/board/menu';
import type { Show } from '../../../lib/board/show';
import { guessArt } from '../../../lib/board/words';
import { nowMinutes } from '../../../lib/screens/clock';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { PrivateFields } from '../../../lib/shareState';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { ColourFields } from '../board/ColourFields';
import { VideoTile } from '../../common/HowToVideo';
import { MakerSection } from '../../common/MakerSection';
import { Toggle } from '../../common/PanelKit';
import { starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { BoardPanel, readTv, TV_START, TvFields, tvSummary, type TvChoice } from '../board/BoardPanel';
import { BoardScreen } from '../board/BoardScreen';
import { ExtraFields, extraSummary } from '../board/ExtraFields';
import { DRESS } from '../../../lib/board/menuDress';
import { ConfirmButton } from '../shared/ConfirmButton';
import { LookPicker, TemplateGallery, type GalleryItem } from '../board/LookPicker';
import { flowLabel, PageFields } from '../board/PageFields';
import { BoardScenes } from '../board/PhotoEditor';
import { usePicturePick } from '../board/PicturePick';
import { MediaLayout, mediaSecond } from '../media/MediaLayout';

interface Saved { board: Board; tv: TvChoice }
const read = (value: unknown): Saved | null => { const kept = value as { board?: unknown; tv?: unknown } | null, board = readMenu(kept?.board ?? value); return board && { board, tv: readTv(kept?.tv) }; };
const LISTS = new Map(READY_LISTS.map((list) => [list.id, list]));
/** Painted only when its kind is opened, so the scenes of about a hundred boards are not worked out at the start. */
const later = (item: Omit<GalleryItem, 'scene'>, make: () => Scene): GalleryItem => { let scene: Scene | undefined; return { ...item, get scene() { return (scene ??= make()); } }; };
interface Kind { key: string; first: Saved; gallery: GalleryItem[]; groups: string[]; lists: string[] }
/** The menu board and the office board are one tool with other ready boards, other words and their own saved copy. */
const kindOf = (office: boolean): Kind => {
  const styles = STARTERS.filter((starter) => OFFICE_STYLES.includes(starter.id) === office), lists = office ? OFFICE_GROUPS : LIST_GROUPS, ready = READY_LISTS.filter((list) => lists.includes(list.group)), STYLES = `${styles.length} styles`;
  return { key: office ? 'mdu-office-v1' : 'mdu-menu-v1', first: { board: office ? withReady(ready.find((list) => list.group === lists[0])!) : withStyle(styles[0]!), tv: TV_START }, lists, groups: office ? [...lists, STYLES] : [STYLES, ...lists], gallery: [
  ...styles.map((starter) => later({ id: starter.id, label: starter.label, hint: starter.hint, group: STYLES }, () => menuScenes(withStyle(starter), false)[0]!)),
  ...ready.map((list) => later({ id: `list:${list.id}`, label: list.label, group: list.group, hint: `${list.label}, in the style ${STARTERS.find((s) => s.id === DRESS[list.id]?.style)?.label ?? ''}.` }, () => menuScenes(withReady(list), false)[0]!)),
  ] };
};
const MENU = kindOf(false), OFFICE = kindOf(true);
const ALL_ART: ArtGroup[] = ['food', 'drink', 'sweet', 'shop', 'home', 'wear', 'work', 'travel', 'sign', 'festival', 'notice'];
const CAPTION = 'mb-1.5 text-xs font-semibold text-slate-700', FIELD = `${fieldClass} !mt-0 !px-2.5`, ICON = 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-30';

/** What the boxes of a row are called, for the styles where they are not an item and a price. */
interface Names { item: string; price: string; was: string; note: string }
const OFFICE_MARKS: Mark[] = ['', 'new'];
const PLAIN_NAMES: Names = { item: 'Item', price: 'Price', was: 'Old', note: 'Note' };
const ROW_NAMES: Partial<Record<Board['layout'], Names>> = { numbers: { item: 'Happy clients', price: '500+', was: 'Goal', note: 'Note' }, dashboard: { item: 'Name', price: 'Number', was: 'Goal', note: 'Note' }, clients: { item: 'Client', price: 'Since', was: '', note: 'Note' }, quotes: { item: 'Name, company', price: 'Stars', was: '', note: 'What they said' } };
const ROW_HELP: Partial<Record<Board['layout'], string>> = { duo: 'Type an old price and the saving shows by itself. Leave it empty for no sale.', sale: 'Type an old price for each item; the largest saving is shown in big letters.', highlight: 'Type an old price and the saving shows by itself. Leave it empty for no sale.', dashboard: 'Every section draws itself: the first as large numbers, short names such as Jan and Feb as columns, a row with a goal as a bar, a long note as what a client said, logos as a wall.', numbers: 'Write the number as people should read it: 500+, 98%, 20 lakh. With a goal, a bar shows how far you are. They count up on the live screen, and in a video with two or more screens.', clients: 'Tap the picture of a row to put in the logo. Without one the name is shown large.', quotes: 'Stars from 1 to 5. Ask your client before you show their words.' };
const WORD_LABEL: Partial<Record<Board['layout'], [string, string]>> = { duo: ['Sign between the two (optional)', '+, or, vs'], sale: ['The huge word', 'Sale, Offer, Clearance'] };

const ItemRow: React.FC<{ /** The marks that make sense here: no food marks in an office. */ marks: Mark[]; names: Names; item: MenuItem; onChange: (changes: Partial<MenuItem>) => void; onRemove: () => void; onLook: () => void; /** The person chooses where a new screen starts, and this item may be such a place. */ cuts: boolean }> = ({ marks, names, item, onChange, onRemove, onLook, cuts }) => {
  const name = item.name || 'this item', { button, tray } = usePicturePick(item.picture, (picture) => onChange({ picture }), ALL_ART, name);
  return (
    <li onFocus={onLook} className="space-y-2">
      {cuts && <button type="button" aria-pressed={!!item.fresh} aria-label={`New screen before ${name}`} onClick={() => onChange({ fresh: !item.fresh })} className="group flex h-9 w-full items-center gap-2 text-xs font-semibold"><span className={`h-px flex-1 ${item.fresh ? 'bg-orange-700' : 'bg-slate-200'}`} /><span className={`inline-flex h-9 items-center rounded-lg border px-3 ${item.fresh ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-500 group-hover:bg-slate-50'}`}>{item.fresh ? 'New screen starts here' : 'New screen'}</span><span className={`h-px flex-1 ${item.fresh ? 'bg-orange-700' : 'bg-slate-200'}`} /></button>}
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_4.5rem_2.5rem] gap-2 lg:grid-cols-[2.5rem_minmax(0,1.5fr)_4.25rem_4.25rem_minmax(0,1fr)_6.5rem_2.5rem]">
        {button}
        <input value={item.name} maxLength={80} aria-label="Item" placeholder={names.item} dir="auto" onChange={(event) => onChange({ name: event.target.value })} onBlur={() => { if (!item.picture && item.name) { const picture = guessArt(item.name); if (picture && !item.price) onChange({ picture }); } }} className={FIELD} />
        <input value={item.price} maxLength={40} aria-label={`${names.price === 'Price' ? 'Price' : names.price === '500+' ? 'Number' : names.price} of ${name}`} placeholder={names.price} onChange={(event) => onChange({ price: event.target.value })} className={FIELD} />
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={`${ICON} lg:order-last`}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
        <div className="col-span-4 grid grid-cols-[4.5rem_minmax(0,1fr)_7rem] gap-2 lg:contents">
          <input value={item.was} maxLength={20} disabled={!names.was} aria-label={names.was === 'Goal' ? `Goal for ${name}` : `Old price of ${name}`} placeholder={names.was} title={names.was === 'Goal' ? 'Goal, shown as a bar' : 'Old price, shown crossed out'} onChange={(event) => onChange({ was: event.target.value })} className={`${FIELD} !text-xs disabled:bg-slate-50`} />
          <input value={item.note} maxLength={names.note === 'Note' ? 140 : 240} aria-label={`Note for ${name}`} placeholder={names.note} dir="auto" onChange={(event) => onChange({ note: event.target.value })} className={`${FIELD} !text-xs`} />
          <select value={item.sold ? 'sold' : item.mark} aria-label={`Mark for ${name}`} onChange={(event) => { const value = event.target.value; onChange(value === 'sold' ? { sold: true } : { sold: false, mark: value as Mark }); }} className={`${FIELD} !text-xs`}>{marks.map((mark) => <option key={mark} value={mark}>{MARK_LABEL[mark]}</option>)}{(marks.length === MARKS.length || item.sold) && <option value="sold">Sold out</option>}</select>
        </div>
      </div>
      {tray}
    </li>
  );
};

/** One large picture of the style. */
const Place: React.FC<{ at: number; value: string; auto: string; onChange: (value: string) => void }> = ({ at, value, auto, onChange }) => {
  const { button, tray } = usePicturePick(value, (next) => onChange(next || 'none'), ALL_ART, `large picture ${at + 1}`, { auto, big: true });
  return <div className="contents"><div className="space-y-1 text-center text-xs text-slate-600">{button}<span className="block">{at + 1}</span></div>{tray && <div className="order-last w-full empty:hidden">{tray}</div>}</div>;
};
/** The picture beside a section. */
const SectionPicture: React.FC<{ section: MenuSection; onChange: (picture: string) => void }> = ({ section, onChange }) => {
  const { button, tray } = usePicturePick(section.picture, onChange, ALL_ART, `section ${section.title}`); return <><div className="flex items-center gap-2 text-xs text-slate-600">{button}Picture beside this section</div>{tray}</>;
};

const MenuDesk: React.FC<{ office?: boolean }> = ({ office = false }) => {
  const { key: KEY, first, gallery: GALLERY, groups, lists: LIST_KINDS } = office ? OFFICE : MENU;
  const [saved, setSaved] = usePersisted<Saved>(KEY, first, read), { board, tv } = saved, setTv = (next: TvChoice) => setSaved((now) => ({ ...now, tv: next }));
  const [index, setIndex] = useState(0), [full, setFull] = useState(false), [asList, setAsList] = useState(false), [list, setList] = useState(''), [ask, setAsk] = useState(''), [minute, setMinute] = useState(() => nowMinutes(new Date()));
  useEffect(() => { const timer = window.setInterval(() => setMinute(nowMinutes(new Date())), 15000); return () => window.clearInterval(timer); }, []);
  const patch = useCallback((changes: Partial<Board>) => setSaved((now) => ({ ...now, board: { ...now.board, ...changes } })), [setSaved]);
  const setSections = (change: (sections: MenuSection[]) => MenuSection[]) => setSaved((now) => ({ ...now, board: { ...now.board, sections: change(now.board.sections) } }));
  const fillWith = (id: string) => { const pick = READY_LISTS.find((l) => l.id === id); if (pick) setSaved((now) => ({ ...now, board: withList(pick, now.board) })); setAsk(''); setAsList(false); setIndex(0); };
  const setSection = (id: string, changes: Partial<MenuSection>) => setSections((all) => all.map((s) => (s.id === id ? { ...s, ...changes } : s)));
  const setItem = (section: string, id: string, changes: Partial<MenuItem>) => setSections((all) => all.map((s) => (s.id === section ? { ...s, items: s.items.map((item) => (item.id === id ? { ...item, ...changes } : item)) } : s)));
  const tall = tv.hang !== 'wide', style = STARTERS.find((t) => t.id === board.layout) ?? STARTERS[0]!, places = PLACES[board.layout] ?? {}, example = isExample(board), ready = LISTS.get(board.from), active = ready && DRESS[ready.id]?.style === board.layout ? `list:${ready.id}` : style.id, items = board.sections.flatMap((s) => s.items).filter((item) => item.name.trim());
  const show = useMemo<Show>(() => ({ scenes: menuScenes(board, tall), ticker: board.ticker.trim(), clock: board.clock }), [board, tall]);
  // On the live screen, sections with hours come and go by the clock. When nothing is open, the whole menu is shown instead of an empty screen.
  const nowKey = board.hours ? minute : 0;
  const live = useMemo<Show>(() => { if (!board.hours) return show; const scenes = menuScenes(board, tall, nowKey); return scenes.length ? { ...show, scenes } : show; }, [board, tall, nowKey, show]);
  const sample = show.scenes[Math.min(index, show.scenes.length - 1)];

  const place = useMemo(() => ({ scenes: show.scenes, tall }), [show, tall]), spots = places.photos?.[tall ? 1 : 0] ?? 0, shownPhotos = sample?.kind === 'menu' ? sample.photos ?? [] : [], paintCount = Object.values(board.paint).filter(Boolean).length;
  const setPhoto = (at: number, value: string) => patch({ photos: Array.from({ length: Math.max(board.photos.length, at + 1) }, (_, i) => (i === at ? value : board.photos[i] ?? '')) });

  return (
    <BoardScenes.Provider value={place}>
      <div className="mb-2.5 empty:hidden"><VideoTile /></div>
      <MediaLayout panelFirst
        options={<>
          <MakerSection step={1} title="Quick start: pick a board" summary={starterSummary(GALLERY, active)} openAlways>
            <TemplateGallery items={GALLERY} order={groups} active={active} onPick={(id) => { const list = LISTS.get(id.replace(/^list:/, '')), pick = STARTERS.find((t) => t.id === id); if (id.startsWith('list:') ? !list : !pick) return; setSaved((now) => ({ ...now, board: id.startsWith('list:') ? withReady(list!, now.board) : withStyle(pick!, now.board) })); setAsList(false); setIndex(0); }} />
            {!example && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600"><span className="mr-auto">{office ? 'Your own names, numbers' : 'Your own items, prices'} and pictures stay when you pick another board.</span>{ready && active.startsWith('list:') && <ConfirmButton compact label="Use its items instead" confirmLabel="Tap again, my items go" onConfirm={() => { setSaved((now) => ({ ...now, board: withReady(ready, now.board, true) })); setAsList(false); setIndex(0); }} />}</div>}
          </MakerSection>
          <MakerSection step={2} title="Colours, look and festivals" summary={`${lookById(board.look).label}${paintCount ? ' · Your own colours' : ''}`}>
            <div className="space-y-4">
              {sample && <LookPicker value={board.look} onChange={(look) => patch({ look, paint: {} })} scene={sample} tall={tall} about={style.label} keeps={office ? 'The style, your words and your numbers stay.' : 'The style, your items and your prices stay.'} />}
              <ColourFields look={board.look} paint={board.paint} onChange={(paint) => patch({ paint })} />
            </div>
          </MakerSection>
          <MakerSection step={3} title="Name and large pictures" summary={[board.shop.trim() || 'No name', spots ? `${shownPhotos.filter(Boolean).length} large ${shownPhotos.filter(Boolean).length === 1 ? 'picture' : 'pictures'}` : ''].filter(Boolean).join(' · ')}>
            <div className="space-y-4">
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-700">Name on the board<input value={board.shop} maxLength={60} dir="auto" onChange={(event) => patch({ shop: event.target.value })} className={fieldClass} /></label>
                {places.word && <label className="block text-xs font-semibold text-slate-700">{WORD_LABEL[board.layout]?.[0] ?? 'Word under the name'}<input value={board.word} maxLength={board.layout === 'duo' ? 4 : 24} dir="auto" placeholder={WORD_LABEL[board.layout]?.[1] ?? (office ? 'This year, January' : 'Menu, Offers, Rates')} onChange={(event) => patch({ word: event.target.value })} className={fieldClass} /></label>}
              </div>
              {places.tagline && <label className="block text-xs font-semibold text-slate-700">A few words (optional)<input value={board.tagline} maxLength={180} dir="auto" placeholder={office ? 'For example Thank you for your trust' : 'For example Freshly cooked, open until 11 pm'} onChange={(event) => patch({ tagline: event.target.value })} className={fieldClass} /></label>}
              {spots > 0 && <div><p className={CAPTION}>{spots === 1 ? 'Large picture' : `${spots} large pictures`}</p><p className="mb-2 text-xs text-slate-600">Tap a picture to use your own photo. You can crop, turn and zoom it, and see it on the board.</p><div className="flex flex-wrap items-start gap-3">{Array.from({ length: spots }, (_, i) => <Place key={i} at={i} value={board.photos[i] ?? ''} auto={shownPhotos[i] ?? ''} onChange={(value) => setPhoto(i, value)} />)}</div></div>}
              {places.box && <Toggle label="Number the items" hint="Customers can order by number." checked={board.numbers} onChange={(numbers) => patch({ numbers })} />}
            </div>
          </MakerSection>
          <MakerSection step={4} title={office ? 'Numbers, names and charts' : 'Items and prices'} summary={`${items.length} items in ${board.sections.length} ${board.sections.length === 1 ? 'section' : 'sections'}`} openAlways>
            <div className="space-y-4">
              <div className={office ? '' : 'grid grid-cols-[minmax(0,1fr)_6rem] gap-x-6 gap-y-3'}>
                <label className="block text-xs font-semibold text-slate-700">Fill with a ready list (optional)<select value="" onChange={(event) => { const list = READY_LISTS.find((l) => l.id === event.target.value); if (!list) return; if (example) fillWith(list.id); else setAsk(list.id); }} className={fieldClass}><option value="">{office ? 'Choose your office: real estate, builder, clinic...' : 'Choose your trade: tea stall, salon, grocery...'}</option>{LIST_KINDS.map((group) => <optgroup key={group} label={group}>{READY_LISTS.filter((l) => l.group === group).map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</optgroup>)}</select></label>
                {!office && <label className="block text-xs font-semibold text-slate-700">Currency<input value={board.currency} maxLength={5} onChange={(event) => patch({ currency: event.target.value })} className={fieldClass} /></label>}
              </div>
              {ask && <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"><span className="mr-auto">This replaces the items you have typed.</span><button type="button" onClick={() => fillWith(ask)} className={mediaSecond}>Replace my items</button><button type="button" onClick={() => setAsk('')} className={mediaSecond}>Keep my items</button></div>}
              <div><p className={CAPTION}>How do you want to type it?</p><ChoiceButtons label="How to type" value={asList ? 'list' : 'rows'} onChange={(value) => { if (value === 'list') setList(writeList(board.sections, board.flow === 'own')); setAsList(value === 'list'); }} options={[{ value: 'rows', label: 'Item by item' }, { value: 'list', label: 'Paste or type a whole list' }]} /></div>
              {asList ? (
                <label className="block text-xs font-semibold text-slate-700">{office ? 'One name on each line, the number at the end' : 'One item on each line, the price at the end'}
                  <textarea value={list} rows={14} dir="auto" spellCheck={false} onChange={(event) => { const text = event.target.value; setList(text); if (text.split('\n').some((line) => BREAK.test(line))) patch({ flow: 'own' }); setSections((before) => { const next = readList(text, before); return next.length ? next : [newSection({ id: newId(), title: before[0]?.title ?? '' })]; }); setIndex(0); }} placeholder={office ? 'So far:\nHappy clients 500\nCities 25\n\nOrders:\nJan 640\nFeb 710' : 'Hot drinks:\nMasala chai 20\nFilter coffee 40\n\nSnacks:\nSamosa 15'} className={`${fieldClass} font-mono leading-relaxed`} />
                  <span className="mt-1.5 block font-normal text-slate-500">A line without a {office ? 'number' : 'price'} is the title of a section. A line with --- starts a new screen. Lists from WhatsApp and Excel work. Matching drawings are added by themselves.</span>
                </label>
              ) : <>{ROW_HELP[board.layout] && <p className="text-xs text-slate-600">{ROW_HELP[board.layout]}</p>}{board.sections.map((section, at) => (
                <div key={section.id} className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <input value={section.title} maxLength={50} dir="auto" aria-label={`Title of section ${at + 1}`} placeholder={office ? 'Section, for example This month' : 'Section, for example Hot drinks'} onChange={(event) => { const title = event.target.value; setSections((all) => all.map((s) => (s.id === section.id ? { ...s, title } : s))); }} className={`${FIELD} min-w-0 flex-1 font-bold`} />
                    {board.sections.length > 1 && <>
                      <button type="button" disabled={at === 0} aria-label={`Move ${section.title} up`} onClick={() => setSections((all) => { const next = [...all]; [next[at - 1], next[at]] = [next[at]!, next[at - 1]!]; return next; })} className={ICON}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                      <button type="button" disabled={at === board.sections.length - 1} aria-label={`Move ${section.title} down`} onClick={() => setSections((all) => { const next = [...all]; [next[at + 1], next[at]] = [next[at]!, next[at + 1]!]; return next; })} className={ICON}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                      <button type="button" aria-label={`Remove section ${section.title}`} onClick={() => setSections((all) => all.filter((s) => s.id !== section.id))} className={ICON}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                    </>}
                  </div>
                  {places.sectionPicture && <SectionPicture section={section} onChange={(picture) => setSection(section.id, { picture })} />}
                  {places.sizes && <label className="block text-xs text-slate-600">Sizes for a price table (optional). Then write the prices as 99/149/199<input value={section.sizes} maxLength={80} placeholder="Small, Medium, Large" onChange={(event) => setSection(section.id, { sizes: event.target.value })} className={fieldClass} /></label>}
                  {places.box && <Toggle label="Show this section in the white box" checked={section.boxed} onChange={(boxed) => setSections((all) => all.map((s) => ({ ...s, boxed: s.id === section.id ? boxed : boxed ? false : s.boxed })))} />}
                  {board.hours && <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">Show from<input type="time" value={section.from} aria-label={`${section.title}: show from`} onChange={(event) => { const from = event.target.value; setSections((all) => all.map((s) => (s.id === section.id ? { ...s, from } : s))); }} className={`${FIELD} !w-32`} />to<input type="time" value={section.to} aria-label={`${section.title}: show until`} onChange={(event) => { const to = event.target.value; setSections((all) => all.map((s) => (s.id === section.id ? { ...s, to } : s))); }} className={`${FIELD} !w-32`} /></div>}
                  <ul className="space-y-3 lg:space-y-2">{section.items.map((item, i) => <ItemRow key={item.id} marks={office ? OFFICE_MARKS : MARKS} names={ROW_NAMES[board.layout] ?? PLAIN_NAMES} item={item} cuts={board.flow === 'own' && !(at === 0 && i === 0) && !(i === 0 && !sharesScreen(board.layout))} onLook={() => { const place = show.scenes.findIndex((s) => s.kind === 'menu' && s.items.some((x) => x.id === item.id)); if (place >= 0) setIndex(place); }} onChange={(changes) => setItem(section.id, item.id, changes)} onRemove={() => setSections((all) => all.map((s) => (s.id === section.id ? { ...s, items: s.items.filter((x) => x.id !== item.id).map((x, j) => (j === i && item.fresh ? { ...x, fresh: true } : x)) } : s)))} />)}</ul>
                  <button type="button" onClick={() => setSections((all) => all.map((s) => (s.id === section.id ? { ...s, items: [...s.items, newItem()] } : s)))} className={mediaSecond}><Plus className="h-4 w-4" aria-hidden="true" />Add an item</button>
                </div>
              ))}</>}
              {!asList && <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setSections((all) => [...all, newSection({ title: 'New section', items: [newItem()] })])} className={mediaSecond}><Plus className="h-4 w-4" aria-hidden="true" />Add a section</button>
                <button type="button" onClick={() => setSections((all) => all.map((s) => ({ ...s, items: s.items.map((item) => ({ ...item, picture: item.picture || guessArt(item.name) })) })))} className={mediaSecond}><ImagePlus className="h-4 w-4" aria-hidden="true" />Find drawings for all items</button>
                {items.some((item) => item.picture) && <button type="button" onClick={() => setSections((all) => all.map((s) => ({ ...s, items: s.items.map((item) => ({ ...item, picture: '' })) })))} className={mediaSecond}>Remove all pictures</button>}
              </div>}
              <Toggle label="Show sections at their own hours" hint={office ? 'For example visitors’ information until 5 pm. On the live screen only; a pen drive file holds every section.' : 'For example breakfast until 11:30, then lunch. On the live screen only; a pen drive file holds every section.'} checked={board.hours} onChange={(hours) => patch({ hours })} />
            </div>
          </MakerSection>
          <MakerSection step={5} title="Long lists and pages" summary={[flowLabel(board.flow), `${show.scenes.length} ${show.scenes.length === 1 ? 'screen' : 'screens'}`, board.screens.some((own) => own.seconds) ? 'Own times' : board.pace === 'same' ? `${board.seconds} seconds each` : 'More items, more time'].join(' · ')}>
            <PageFields board={board} tall={tall} index={index} onIndex={setIndex} onChange={patch} />
          </MakerSection>
          <MakerSection step={6} title="Moving line, clock and logo" summary={extraSummary(board, true)}><ExtraFields ownTime value={board} onChange={patch} hint={office ? 'For example Welcome to our office' : 'For example Free home delivery above ₹300'} /></MakerSection>
          <MakerSection step={7} title="On the TV" summary={tvSummary(tv)}><TvFields tv={tv} onChange={setTv} /></MakerSection>
          <ToolNotes folded items={office ? [
            'All names, numbers and words of clients are examples. Put in your own real ones.',
            'Ask your clients before you show their name, logo or words.',
            'Some professions may not advertise. In India that is so for advocates, so the law office board only gives information.',
            'The numbers are typed by you. The board is not joined to Excel or any other program.',
            'Keys on the full screen: left and right arrow change the screen, Space holds it, Esc closes.',
            'Your board, photos and logos are saved only in this browser. Nothing is uploaded.',
          ] : [
            'Prices changed? Change them here, make the file again and copy it over the old one on the pen drive.',
            'The green dot and the brown triangle are the veg and non-veg marks used on food in India.',
            'Keys on the full screen: left and right arrow change the screen, Space holds it, Esc closes.',
            'Your menu, photos and logo are saved only in this browser. Very many large photos may not fit; the board still works, but is not kept.',
          ]} />
        </>}
        panel={<BoardPanel show={show} index={index} onIndex={setIndex} tv={tv} onTv={setTv} copy={{ kind: office ? 'office' : 'menu', saved, onOpen: ({ board: value }) => { const opened = read(value); if (opened) { setSaved(opened); setAsList(false); setIndex(0); } return !!opened; } }} name={board.shop.trim() || (office ? 'Office board' : 'Menu')} empty="Type an item to see your board." onShow={() => setFull(true)} count={`${items.length} ${items.length === 1 ? 'item' : 'items'}`} onClear={() => { try { window.localStorage.removeItem(KEY); } catch { /* nothing was saved */ } }} />}
      />
      {full && <BoardScreen show={live} hang={tv.hang} label={office ? 'Office TV display' : 'Menu board'} onClose={() => setFull(false)} />}
    </BoardScenes.Provider>
  );
};

/** A menu or price board for a TV: ready menus, many designs, a live screen, and a video or pictures for a pen drive. */
export const MenuBoard: React.FC = () => <PrivateFields><MenuDesk /></PrivateFields>;
/** Numbers, charts, clients and information for an office. It stands at /tv-display-maker#office. */
export const OfficeBoard: React.FC = () => <PrivateFields><MenuDesk office /></PrivateFields>;

export default MenuBoard;
