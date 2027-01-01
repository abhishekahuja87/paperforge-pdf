import React, { useState } from 'react';
import { autoPage, everyScreen, markBreaks, mostOnPage, type Flow, type MenuBoard, type ScreenChoice } from '../../../lib/board/menu';
import type { Change } from '../../../lib/board/paint';
import { Eye, EyeOff, RotateCcw } from 'lucide-react';
import { ChoiceButtons, fieldClass, NumberField } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';

const FLOWS: Array<{ value: Flow; label: string; hint: string }> = [
  { value: 'auto', label: 'Automatic', hint: 'The list goes on to a new screen before the words get small. You can set the number of items.' },
  { value: 'section', label: 'Each section on its own', hint: 'Starters, then mains, then drinks. A long section gets a second screen.' },
  { value: 'fewest', label: 'Fewest screens', hint: 'As many items as fit. The words get smaller, for people who stand close to the TV.' },
  { value: 'own', label: 'I choose', hint: 'Tap New screen above any item in step 4. In a typed list, put --- on a line of its own.' },
];
export const flowLabel = (flow: Flow): string => FLOWS.find((f) => f.value === flow)!.label;
const CHANGES: Array<{ value: Change; label: string }> = [{ value: 'soft', label: 'Soft, item by item' }, { value: 'slide', label: 'Slide' }, { value: 'cut', label: 'At once' }];
const PACES = [{ value: '0.5', label: 'Quick, half a second for each item' }, { value: '1', label: 'Normal, 1 second for each item' }, { value: '1.5', label: 'Slow, 1.5 seconds for each item' }, { value: '2', label: 'Very slow, 2 seconds for each item' }];
const CAPTION = 'mb-1.5 text-xs font-semibold text-slate-700';

const BOX = 'h-10 w-full min-w-0 rounded-lg border bg-white px-2 text-xs text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-orange-300 disabled:bg-slate-50 disabled:text-slate-400';
/** The seconds of one screen. An orange border says that it was set by hand; an emptied box goes back to the time for all screens. */
const SecondsBox: React.FC<{ label: string; value: number; own: boolean; disabled: boolean; onChange: (seconds: number | undefined) => void }> = ({ label, value, own, disabled, onChange }) => {
  const [text, setText] = useState<string | null>(null), take = (typed: string) => { const number = Number(typed); if (typed && number >= 3 && number <= 300) onChange(number); };
  return <span className="relative block"><input type="text" inputMode="numeric" aria-label={label} title="3 to 300 seconds. Empty it to follow the time for all screens." disabled={disabled} value={text ?? String(value)} maxLength={3} onFocus={(event) => { setText(String(value)); event.target.select(); }} onChange={(event) => { const typed = event.target.value.replace(/[^0-9]/g, ''); setText(typed); take(typed); }} onBlur={() => { if (text !== null) { if (!text.trim()) onChange(undefined); else if (Number(text) !== value) onChange(Math.min(300, Math.max(3, Number(text)))); } setText(null); }} className={`${BOX} pr-14 ${own ? 'border-orange-700' : 'border-slate-300'}`} /><span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-slate-500">seconds</span></span>;
};

/** What happens when the list is longer than one screen: where it is cut, how long each screen stays and how it changes. */
export const PageFields: React.FC<{ board: MenuBoard; tall: boolean; index: number; onIndex: (index: number) => void; onChange: (changes: Partial<MenuBoard>) => void }> = ({ board, tall, index, onIndex, onChange }) => {
  const all = everyScreen(board, tall), scenes = all.filter((s) => !s.off), auto = autoPage(board.layout, tall), full = Math.max(0, ...scenes.map((s) => s.items.length)), round = scenes.reduce((sum, s) => sum + s.seconds, 0), several = all.length > 1, touched = board.screens.some((own) => own && Object.values(own).some((x) => x !== undefined && x !== false));
  const set = (at: number, changes: ScreenChoice) => onChange({ screens: Array.from({ length: Math.max(board.screens.length, at + 1) }, (_, i) => (i === at ? { ...board.screens[i], ...changes } : board.screens[i] ?? {})) });
  const time = <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <div><p className={CAPTION}>{several ? 'Time for all screens' : 'Time for the screen'}</p><ChoiceButtons label="Time for all screens" value={board.pace} onChange={(pace) => onChange({ pace: pace as MenuBoard['pace'] })} options={[{ value: 'same', label: 'Same for all' }, { value: 'items', label: 'More items, more time' }]} /></div>
        {board.pace === 'same' ? <NumberField label="Seconds" value={board.seconds} min={3} max={300} onChange={(seconds) => onChange({ seconds })} /> : <label className="block text-xs font-semibold text-slate-700">How fast people read<select value={String(board.perItem)} onChange={(event) => onChange({ perItem: Number(event.target.value) })} className={fieldClass}>{PACES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></label>}
      </div>;
  return (
    <div className="space-y-4">
      <div>
        <p className={CAPTION}>When the list is long</p>
        <ChoiceButtons label="When the list is long" value={board.flow} onChange={(value) => onChange(value === 'own' && board.flow !== 'own' ? { flow: 'own', sections: markBreaks(board, tall) } : value === board.flow ? {} : { flow: value as Flow, screens: [] })} options={FLOWS.map(({ value, label }) => ({ value, label }))} />
        <p className="mt-1.5 text-xs text-slate-500">{FLOWS.find((f) => f.value === board.flow)!.hint}</p>
      </div>
      {(board.flow === 'auto' || board.flow === 'section') && <div className="w-48"><NumberField label="Most items on one screen" value={Math.min(mostOnPage(board.layout), board.perPage || auto)} min={1} max={mostOnPage(board.layout)} onChange={(perPage) => onChange({ perPage: perPage === auto ? 0 : perPage })} /></div>}
      {time}
      {all.length > 0 && <div>
        <div className="mb-1.5 flex min-h-9 flex-wrap items-center gap-2"><p className="mr-auto text-xs font-semibold text-slate-700">{several ? `Each screen: ${scenes.length} shown, ${round} seconds a round` : 'Everything is on 1 screen'}</p>
          {touched && <button type="button" onClick={() => onChange({ screens: [] })} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"><RotateCcw className="h-4 w-4" aria-hidden="true" />All screens the same again</button>}</div>
        {several && <ol className="max-h-96 space-y-2 overflow-y-auto">
          {all.map((scene, i) => { const shown = scene.off ? -1 : all.slice(0, i).filter((s) => !s.off).length, own = board.screens[i] ?? {}, last = scene.items.at(-1)?.name, on = shown === index; return (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_2.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_10rem_2.5rem]">
              <button type="button" disabled={scene.off} aria-pressed={on} onClick={() => onIndex(shown)} className={`min-h-10 min-w-0 rounded-lg border px-3 py-1 text-left text-xs ${on ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:bg-slate-50 disabled:text-slate-500'}`}>
                <span className="block font-semibold">Screen {i + 1}{scene.off ? ', left out' : `, ${scene.items.length} ${scene.items.length === 1 ? 'item' : 'items'}`}</span>
                <span className="block truncate" dir="auto">{scene.items[0]?.name}{last && scene.items.length > 1 ? ` … ${last}` : ''}</span>
              </button>
              <div className="col-span-2 row-start-2 grid grid-cols-[7rem_minmax(0,1fr)] gap-2 sm:contents">
                <SecondsBox label={`Seconds for screen ${i + 1}`} value={scene.seconds} own={own.seconds !== undefined} disabled={scene.off} onChange={(seconds) => set(i, { seconds })} />
                <select value={own.change ?? ''} disabled={scene.off} aria-label={`How screen ${i + 1} comes in`} onChange={(event) => set(i, { change: (event.target.value || undefined) as Change | undefined })} className={`${BOX} ${own.change ? 'border-orange-700' : 'border-slate-300'}`}><option value="">Like the others</option>{CHANGES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
              </div>
              <button type="button" disabled={!scene.off && scenes.length === 1} aria-pressed={scene.off} aria-label={scene.off ? `Show screen ${i + 1} again` : `Leave out screen ${i + 1}`} title={scene.off ? 'Show this screen again' : 'Leave this screen out'} onClick={() => { set(i, { off: !scene.off }); if (!scene.off && index >= scenes.length - 1) onIndex(Math.max(0, scenes.length - 2)); }} className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border bg-white hover:bg-slate-50 disabled:opacity-40 ${scene.off ? 'border-orange-700 text-orange-900' : 'border-slate-300 text-slate-600'}`}>{scene.off ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button>
            </li>
          ); })}
        </ol>}
        {full > auto * 1.5 && <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">{full} items on one screen: the words are small. Look at it from where your customers stand, or choose Automatic.</p>}
      </div>}
      <div><p className={CAPTION}>{several ? 'How the screens change' : 'How the screen comes in'}</p><ChoiceButtons label="How the screen changes" value={board.change} onChange={(change) => onChange({ change: change as Change })} options={CHANGES} /></div>
      <Toggle label="Show the page number on the board" hint="For example 1 / 3, when there is more than one screen." checked={board.pages} onChange={(pages) => onChange({ pages })} />
    </div>
  );
};
