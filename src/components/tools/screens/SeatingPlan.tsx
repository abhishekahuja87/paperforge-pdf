import React, { useCallback, useEffect, useState } from 'react';
import { Copy, FileText, Maximize, Shuffle } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { SaveResult } from '../../common/SaveResult';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTER_PACK from '../../../locales/packs/toolstarters.en.json';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { seatingSheet } from '../../../lib/screens/seatingSheet';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton } from './ScreenLayout';
import { copyText } from '../../../lib/browserTools';
import { bool, isRecord, num, oneOf, str } from '../../../lib/screens/read';
import { aisleBefore, reflowSeats, seatGrid, seatNames, seatText, seatView, swapSeats, type SeatMode } from '../../../lib/screens/seating';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { readTheme, type Theme } from '../../../lib/screens/timed';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { parseList } from '../../../lib/toolkit/pick';
import { ThemePicker } from '../shared/ThemePicker';
import { themeLabel } from '../../../lib/screens/timed';
import { ConfirmButton } from '../shared/ConfirmButton';
import { LogoField } from './LogoField';
import { ScreenShell } from './ScreenShell';
import { SizePicker } from './SizePicker';
import { MEDIUM_SIZES, SIZE_FACTOR, readSize, type SizeId } from '../../../lib/screens/sizes';
import { CHECK, FIELD, LABEL, OUTLINE } from './ui';

interface Saved { title: string; names: string; columns: number; /** A walking space after every so many seats; 0 for none. */ aisle: number; /** Front of the class at the bottom, as the teacher sees it. */ flip: boolean; mode: SeatMode; grid: string[][]; theme: Theme; logo: string; textSize: SizeId }
/** A sample class of 16 already seated, so the board can go on screen at once. Replace the names with your own. */
const SAMPLE_NAMES = 'Aarav\nAnanya\nArjun\nDiya\nIshaan\nKavya\nKabir\nMeera\nNikhil\nPriya\nRohan\nSara\nTanvi\nVihaan\nYash\nZoya';
const DEFAULTS: Saved = { title: 'Seating plan', names: SAMPLE_NAMES, columns: 4, aisle: 0, flip: false, mode: 'shuffled', grid: seatGrid(seatNames(SAMPLE_NAMES.split('\n'), 'listed'), 4), theme: 'light', logo: '', textSize: 'm' };
const readBase = (value: unknown): Omit<Saved, 'textSize'> | null => {
  if (!isRecord(value)) return null;
  const grid = Array.isArray(value.grid) ? value.grid.filter(Array.isArray).slice(0, 60).map((row) => (row as unknown[]).slice(0, 12).map((cell) => str(cell))) : [];
  return { title: str(value.title, 'Seating plan'), names: str(value.names), columns: Math.max(1, Math.min(12, num(value.columns, 4))), aisle: Math.max(0, Math.min(6, num(value.aisle, 0))), flip: bool(value.flip, false), mode: oneOf(value.mode, ['listed', 'shuffled', 'alphabetical'] as const, 'shuffled'), grid, theme: readTheme(value.theme, undefined), logo: str(value.logo) };
};
const read = (value: unknown): Saved | null => { const base = readBase(value); return base ? { ...base, textSize: readSize(isRecord(value) ? value.textSize : undefined) } : null; };
const MODES: Array<[SeatMode, string]> = [['shuffled', 'Mix them up'], ['listed', 'Keep my order'], ['alphabetical', 'A to Z']];

const Grid: React.FC<{ grid: string[][]; big?: boolean; picked?: [number, number] | null; onPick?: (row: number, column: number) => void; cell: string; aisle?: number; flip?: boolean }> = ({ grid, big, picked, onPick, cell, aisle = 0, flip = false }) => (
  <div className="space-y-2" role="grid" aria-label="Seating plan">
    {grid.map((row, rowIndex) => (
      <div key={rowIndex} role="row" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
        {row.map((name, columnIndex) => {
          const chosen = picked?.[0] === rowIndex && picked?.[1] === columnIndex;
          const lane = aisleBefore(columnIndex, row.length, aisle, flip) ? (big ? 'ml-[3vw]' : 'ml-3') : '';
          const className = `${lane} flex min-h-12 items-center justify-center break-words rounded-xl border-2 px-2 py-2 text-center font-semibold ${big ? 'text-[clamp(0.9rem,2.2vw,1.8rem)]' : 'text-sm'} ${chosen ? 'border-orange-500 ring-2 ring-orange-300' : ''} ${name ? cell : 'border-dashed opacity-40'}`;
          return onPick
            ? <button key={columnIndex} type="button" role="gridcell" aria-label={`Row ${rowIndex + 1} seat ${columnIndex + 1}: ${name || 'empty'}`} aria-pressed={chosen} onClick={() => onPick(rowIndex, columnIndex)} className={className}>{name || '—'}</button>
            : <div key={columnIndex} role="gridcell" className={className}>{name || ''}</div>;
        })}
      </div>
    ))}
  </div>
);

/** The plan on one A4 page, to hang up or to keep on the desk. */
const SeatingPdf: React.FC<{ saved: Saved }> = ({ saved }) => {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [made, setMade] = useState<{ url: string; key: string } | null>(null);
  const key = JSON.stringify([saved.title, saved.grid, saved.aisle, saved.flip]), title = saved.title.trim() || 'Seating plan';
  useEffect(() => () => { if (made) URL.revokeObjectURL(made.url); }, [made]);
  const make = async () => {
    setBusy(true); setError('');
    try { setMade({ url: URL.createObjectURL(bytesToBlob(await buildPdfFromSheets([await seatingSheet({ title, grid: saved.grid, aisle: saved.aisle, flip: saved.flip })], title), 'application/pdf')), key }); }
    catch { setError('The PDF could not be made. Please try again.'); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-stone-600">One A4 page on its side, with the names in any language.</p>
      <PrintCreditToggle />
      {(!made || made.key !== key) && <button type="button" disabled={busy} onClick={() => void make()} className={OUTLINE}><FileText className="h-4 w-4" aria-hidden="true" />{busy ? 'Making the PDF…' : 'Make the PDF'}</button>}
      {error && <p role="alert" className="text-xs font-semibold text-red-700">{error}</p>}
      {made && <SaveResult href={made.url} name={`${title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Seating plan'}.pdf`} label="Your PDF is ready" saveLabel="Save PDF" outdated={made.key !== key} />}
    </div>
  );
};

/** A classroom seating plan: type the names, choose the columns, mix them up, swap seats by tapping two, and show it on the board. */
export const SeatingPlan: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-seating-v1', DEFAULTS, read);
  const [picked, setPicked] = useState<[number, number] | null>(null);
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const close = useCallback(() => setFull(false), []);
  const names = parseList(saved.names);
  const style = THEME_STYLES[saved.theme];
  const cellDark = 'border-white/20 bg-white/10';
  const cellLight = 'border-stone-200 bg-stone-50 text-stone-900';
  const cell = style.onLight ? cellLight : cellDark;

  const make = (mode: SeatMode = saved.mode) => { setSaved({ ...saved, mode, grid: seatGrid(seatNames(names, mode), saved.columns) }); setPicked(null); };
  // The plan on the page follows what is typed and chosen: the names or seats in a row change, the seats are laid out
  // again at once and keep any seat already chosen or swapped. "Make a new plan" is only for mixing everyone up again.
  const relayout = (nextNames: string, columns: number) => {
    const list = parseList(nextNames);
    const grid = saved.grid.length > 0 ? reflowSeats(saved.grid, list, columns) : seatGrid(seatNames(list, saved.mode), columns);
    setSaved({ ...saved, names: nextNames, columns, grid });
    setPicked(null);
  };
  const starters = STARTER_PACK.seating;
  const activeStarter = starters.find((item) => item.columns === saved.columns && item.aisle === saved.aisle)?.id ?? '';
  const pickStarter = (id: string) => { const item = starters.find((entry) => entry.id === id); if (!item) return; const list = parseList(saved.names); setSaved({ ...saved, columns: item.columns, aisle: item.aisle, grid: saved.grid.length > 0 ? reflowSeats(saved.grid, list, item.columns) : seatGrid(seatNames(list, saved.mode), item.columns) }); setPicked(null); };
  const shownGrid = seatView(saved.grid, saved.flip);
  const front = (className: string, size?: string) => <p className={className} style={size ? { fontSize: size } : undefined}>Front of the class</p>;

  const pick = (row: number, column: number) => {
    if (!picked) { setPicked([row, column]); return; }
    if (picked[0] === row && picked[1] === column) { setPicked(null); return; }
    setSaved({ ...saved, grid: swapSeats(saved.grid, picked, [row, column]) });
    setPicked(null);
  };
  const copy = async () => { try { await copyText(`${saved.title.trim() || 'Seating plan'}\n${seatText(saved.grid)}`); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* the plan is on the page to copy by hand */ } };

  const rows = saved.grid.length;
  const across = Math.max(1, ...saved.grid.map((row) => row.length));
  // Seat names in the small preview shrink with the number of seats in a row, so a full class still fits.
  const seatFont = `${Math.max(1.4, Math.min(3.2, 26 / across))}cqw`;

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start: pick a layout" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="seating-start">
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Student names" summary={`${names.length} ${names.length === 1 ? 'name' : 'names'}`} openAlways openOnDesktop rememberAs="seating-names">
            <label className={LABEL}>Student names, one per line
              <textarea rows={7} value={saved.names} onChange={(event) => relayout(event.target.value, saved.columns)} placeholder={'Asha\nRahul\nMeera'} className={FIELD} />
            </label>
            {names.length === 0 && <button type="button" onClick={() => relayout(SAMPLE_NAMES, saved.columns)} className={`${OUTLINE} mt-2`}>Fill with sample names</button>}
          </MakerSection>
          <MakerSection step={3} title="Rows and order" summary={`${saved.columns} seats a row${saved.aisle ? `, space after every ${saved.aisle}` : ''} · ${MODES.find(([id]) => id === saved.mode)?.[1] ?? ''}${names.length > 0 ? ` · about ${Math.ceil(names.length / saved.columns)} rows` : ''}`} openOnDesktop rememberAs="seating-rows">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={LABEL}>Heading<input type="text" value={saved.title} onChange={(event) => setSaved({ ...saved, title: event.target.value })} className={FIELD} /></label>
              <label className={LABEL}>Seats in each row
                <select value={saved.columns} onChange={(event) => relayout(saved.names, Number(event.target.value))} className={FIELD}>{Array.from({ length: 12 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count}</option>)}</select>
              </label>
              <label className={LABEL}>Order
                <select value={saved.mode} onChange={(event) => make(event.target.value as SeatMode)} className={FIELD}>{MODES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
              </label>
              <label className={LABEL}>Walking space
                <select value={saved.aisle} onChange={(event) => setSaved({ ...saved, aisle: Number(event.target.value) })} className={FIELD}>{[0, 1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count === 0 ? 'None' : count === 1 ? 'After every seat' : `After every ${count} seats`}</option>)}</select>
              </label>
              <label className={`${CHECK} sm:col-span-2`}><input type="checkbox" checked={saved.flip} onChange={(event) => setSaved({ ...saved, flip: event.target.checked })} className="h-4 w-4 accent-orange-700" />Teacher’s view: front of the class at the bottom</label>
            </div>
          </MakerSection>
          {saved.grid.length > 0 && (
            <MakerSection step={4} title="Swap seats" summary={picked ? 'Now tap the second seat' : 'Tap two seats to swap them'} openOnDesktop rememberAs="seating-swap">
              <div className="space-y-2">
                <p className="rounded-lg bg-stone-100 px-3 py-1.5 text-center text-xs font-bold uppercase tracking-widest text-stone-600">Front of the class</p>
                <Grid grid={saved.grid} picked={picked} onPick={pick} cell={cellLight} aisle={saved.aisle} />
                <p className="text-xs text-stone-600">To swap two students, tap one seat and then the other. {picked ? 'Now tap the second seat.' : ''}</p>
              </div>
            </MakerSection>
          )}
          <MakerSection step={saved.grid.length > 0 ? 5 : 4} title="Screen options" summary={`${themeLabel(saved.theme)}${saved.logo ? ' · logo' : ''}`} openOnDesktop rememberAs="seating-screen">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <ThemePicker name="seating-theme" label="Screen colour" value={saved.theme} onChange={(theme) => setSaved({ ...saved, theme })} />
              <SizePicker value={{ ...MEDIUM_SIZES, text: saved.textSize }} onChange={(sizes) => setSaved({ ...saved, textSize: sizes.text })} show={['text']} />
              <LogoField logo={saved.logo} onChange={(logo) => setSaved({ ...saved, logo })} />
            </div>
          </MakerSection>
          {saved.grid.length > 0 && (
            <MakerSection step={6} title="Print the plan (optional)" summary="One A4 page" openOnDesktop rememberAs="seating-print">
              <SeatingPdf saved={saved} />
            </MakerSection>
          )}
          <ToolNotes folded items={[
            'Seats are numbered from the front row.',
            'Your names and plan are saved only in this browser, so use first names or roll numbers if the device is shared. Nothing is sent anywhere.',
            'Mixing the order uses your browser’s secure random numbers.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={(
              <div className={`flex h-full flex-col gap-[1.2cqw] p-[3cqw] ${style.surface}`}>
                <p className="text-center font-black leading-tight" style={{ fontSize: '4.5cqw' }}>{saved.title.trim() || 'Seating plan'}</p>
                {!saved.flip && front(`text-center font-bold uppercase tracking-widest ${style.muted}`, '2cqw')}
                {rows === 0 ? <p className="m-auto text-center text-xs opacity-80">{names.length ? 'Press Make the plan to seat everyone.' : 'Add some names to make a plan.'}</p> : (
                  <div className="min-h-0 flex-1 space-y-[0.8cqw] overflow-hidden">
                    {shownGrid.map((row, rowIndex) => (
                      <div key={rowIndex} className="grid gap-[0.8cqw]" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
                        {row.map((name, columnIndex) => <div key={columnIndex} className={`${aisleBefore(columnIndex, row.length, saved.aisle, saved.flip) ? 'ml-[2.5cqw]' : ''} truncate rounded-[0.8cqw] border px-[0.6cqw] py-[0.4cqw] text-center font-semibold ${name ? cell : 'border-dashed opacity-40'}`} style={{ fontSize: seatFont }}>{name || ' '}</div>)}
                      </div>
                    ))}
                  </div>
                )}
                {saved.flip && rows > 0 && front(`text-center font-bold uppercase tracking-widest ${style.muted}`, '2cqw')}
              </div>
            )}
            summary={rows ? `${names.length} students in ${rows} ${rows === 1 ? 'row' : 'rows'} of up to ${across}.` : `${names.length} ${names.length === 1 ? 'name' : 'names'}${names.length > 0 ? `, about ${Math.ceil(names.length / saved.columns)} rows` : ''}.`}
            action={rows
              ? <ShowButton onClick={() => setFull(true)} label="Show on the board" icon={<Maximize className="h-4 w-4" aria-hidden="true" />} />
              : <ShowButton onClick={() => make()} disabled={names.length === 0} label="Make the plan" icon={<Shuffle className="h-4 w-4" aria-hidden="true" />} />}
            extras={rows > 0 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => make()} disabled={names.length === 0} className={`${OUTLINE} flex-1`}><Shuffle className="h-4 w-4" aria-hidden="true" />Make a new plan</button>
                <button type="button" onClick={() => void copy()} className={OUTLINE}><Copy className="h-4 w-4" aria-hidden="true" />{copied ? 'Copied' : 'Copy as text'}</button>
                <ConfirmButton label="Clear names and plan" confirmLabel="Tap again to clear" onConfirm={() => { setSaved({ ...saved, names: '', grid: [] }); setPicked(null); }} />
              </div>
            )}
          />
        )}
      />
      {full && (
        <ScreenShell surface={style.surface} label="Seating plan" onClose={close} logo={saved.logo || undefined} scale={SIZE_FACTOR[saved.textSize]}>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 sm:px-10">
            <h2 className="text-center text-[clamp(1.6rem,4.5vw,3.6rem)] font-black leading-tight">{saved.title.trim() || 'Seating plan'}</h2>
            {!saved.flip && front(`text-center text-xs font-bold uppercase tracking-widest ${style.muted}`)}
            <div className="m-auto w-full max-w-6xl"><Grid grid={shownGrid} big cell={cell} aisle={saved.aisle} flip={saved.flip} /></div>
            {saved.flip && front(`text-center text-xs font-bold uppercase tracking-widest ${style.muted}`)}
          </div>
        </ScreenShell>
      )}
    </>
  );
};

export default SeatingPlan;
