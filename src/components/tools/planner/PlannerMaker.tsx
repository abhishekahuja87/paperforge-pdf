import React, { useEffect, useMemo, useState } from 'react';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { useSavedSettings } from '../../../lib/persist/useSavedSettings';
import { Link, useLocation } from 'react-router-dom';
import { useKindStep } from '../../../lib/ui/makerScroll';
import { SelectField } from '../../common/CalcKit';
import { ToolNotes } from '../../common/ToolNotes';
import { ChoiceButtons, DateField, NumberField, fieldClass } from '../../common/FieldKit';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import { WEIGHTS, type Weight } from '../../../lib/paper/types';
import { buildPlannerPages, monthKey } from '../../../lib/planner/layout';
import { decodeSettings, encodeSettings, photoToPng, svgToPng } from '../../../lib/planner/extras';
import { parseIcs } from '../../../lib/planner/ics';
import { nationalDayMarks } from '../../../lib/planner/marks';
import { copyText } from '../../../lib/browserTools';
import { monthName, weekdayName } from '../../../lib/planner/dates';
import { DESIGNS, KINDS, LANDSCAPE_ONLY, LOCALES, MARK_COLORS, MAX_COUNT, NUM_COLORS, PHOTO_DESIGNS, PLANNER_PAGES, STARTERS, STARTER_RESET, daysOff, NUM_SIZES, defaultPlanner, designOf, type NumPos, type NumShape, type NumSize, type Mark, type PlannerKind, type PlannerPage, type PlannerSettings } from '../../../lib/planner/types';
import { Image as ImageIcon, Link2 } from 'lucide-react';
import { Slider, Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, PREVIEW_HEIGHT, actionButton, iconButton } from '../../common/MakerPreview';
import { resolveTheme } from '../../../lib/paper/style';
import { FONTS, THEMES } from '../../../lib/records/theme';
import { StylePicker, choiceButton } from '../paper/StylePicker';
import { SheetPreview } from '../paper/SheetPreview';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { useBrand } from '../paper/useBrand';
import { BrandFields } from '../paper/BrandFields';
import { applyBrand, brandFits } from '../../../lib/paper/brand';
import { printAs } from '../../../lib/pdf/printName';

/** 2026-11-30 as "30 Nov 2026" for the section summary. */
const prettyDate = (iso: string): string => { const d = new Date(`${iso}T00:00:00Z`); return Number.isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d); };
/** True on screens narrower than the two-column layout (phones and tablets), where the preview sits above the options. */
const isNarrow = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && !window.matchMedia('(min-width: 1024px)').matches;

/** Brings the live preview just below the sticky site header, so a change made in the options below it can be seen. */
const showPreview = (): void => {
  const panel = document.getElementById('planner-print')?.closest('.rounded-xl');
  if (!panel) return;
  const header = document.querySelector('header')?.getBoundingClientRect().height ?? 60;
  window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - header - 8, behavior: 'smooth' });
};

/** Plain names for the line thickness choices. */
const LINE_LABEL: Record<Weight, string> = { hairline: 'Thin', normal: 'Normal', bold: 'Thick' };


/** The address each kind of planner opens on. Week and the year page share the main planner page. */
const KIND_PAGES: Record<PlannerKind, string> = { week: '/printable-planner-maker', month: '/printable-calendar-maker', day: '/daily-planner-printable', year: '/printable-planner-maker' };

/** What a page change carries over, so picking another kind keeps the paper and style already chosen. */
type Carry = Pick<PlannerSettings, 'kind' | 'page' | 'landscape' | 'margin' | 'tone' | 'theme' | 'font' | 'weight' | 'weekStart' | 'locale' | 'title'>;

/** One planner maker. Each kind has its own address; picking a kind goes to its address, and the heading, guide and FAQ on the page match it. */
export const PlannerMaker: React.FC<{ initialKind?: PlannerKind }> = ({ initialKind }) => {
  const location = useLocation();
  const kindStep = useKindStep();
  const make = (): PlannerSettings => {
    const carry = (location.state as { carry?: Carry } | null)?.carry;
    return { ...defaultPlanner(), ...carry, kind: carry?.kind ?? initialKind ?? 'month' };
  };
  // Kept in this browser. The kind comes from the address, and the dates start from today each visit.
  const [settings, setSettings, clearSaved] = useSavedSettings<PlannerSettings>('mdu_saved_planner_v1', make, ['kind', 'startDate', 'year', 'month']);
  const [index, setIndex] = useState(0);
  const arrivedToShow = Boolean((location.state as { showPreview?: boolean } | null)?.showPreview);
  useEffect(() => {
    if (!arrivedToShow) return undefined;
    const frame = window.requestAnimationFrame(() => showPreview());
  return () => window.cancelAnimationFrame(frame);
  }, [arrivedToShow]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  // The person's photo stays in memory only: it is never saved in the browser and never leaves the device.
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  // A different photo for each month of a wall calendar, in memory only like the single photo.
  const [monthPhotos, setMonthPhotos] = useState<Record<string, string>>({});
  const [perMonth, setPerMonth] = useState(false);
  // Marked dates can hold names (a birthday, a student), so they stay in memory only and are never saved or sent anywhere.
  const [marks, setMarks] = useState<Mark[]>([]);
  const [markDraft, setMarkDraft] = useState<{ start: string; end: string; label: string; color: string }>({ start: '', end: '', label: '', color: MARK_COLORS[0]!.id });
  // A link made by Copy link carries the choices; apply them once and take them out of the address bar.
  useEffect(() => {
    const fromLink = decodeSettings(window.location.search);
    if (!fromLink) return;
    setSettings((current) => ({ ...current, ...fromLink }));
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.hash}`);
  }, [setSettings]);
  const update = (patch: Partial<PlannerSettings>) => { setSettings((current) => ({ ...current, ...patch })); setIndex(0); };

  const [brand, setBrand] = useBrand();
  const built = useMemo(() => buildPlannerPages(settings, { photo, photos: perMonth ? monthPhotos : undefined, marks }), [settings, photo, monthPhotos, perMonth, marks]);
  const pages = useMemo(() => applyBrand(built, brand), [built, brand]);
  const current = pages[Math.min(index, pages.length - 1)];
  const maxCount = MAX_COUNT[settings.kind];
  const countLabel = settings.kind === 'month' ? 'months' : settings.kind === 'week' ? 'weeks' : settings.kind === 'day' ? 'days' : 'pages';

  /** Builds the PDF and its file name; Save and Share both use it, so they always give the same file. */
  const makePdf = async (): Promise<{ blob: Blob; name: string }> => ({ blob: pdfBlob(await buildPdfFromSheets(pages, `${settings.kind} planner`)), name: generateFileName('planner', 'pdf', { details: `${settings.kind}-${settings.kind === 'month' ? `${settings.year}-${String(settings.month).padStart(2, '0')}` : settings.kind === 'year' ? settings.year : settings.startDate}` }) });

  const addMarks = (list: Mark[]) => setMarks((current) => {
    const seen = new Set(current.map((item) => `${item.start}|${item.end ?? ''}|${item.label}`));
    return [...current, ...list.filter((item) => !seen.has(`${item.start}|${item.end ?? ''}|${item.label}`))].sort((a, b) => a.start.localeCompare(b.start)).slice(0, 400);
  });
  const addDraftMark = () => {
    const start = markDraft.start || `${settings.year}-${String(settings.month).padStart(2, '0')}-01`;
    const label = markDraft.label.trim();
    if (!label) { setMessage('Type a short label for the date first.'); return; }
    setMessage('');
    addMarks([{ start, end: markDraft.end && markDraft.end > start ? markDraft.end : undefined, label: label.slice(0, 30), color: markDraft.color }]);
    setMarkDraft((current) => ({ ...current, label: '', end: '' }));
    setIndex(0);
  };
  const importCalendarFile = async (file: File) => {
    setMessage('');
    try {
      const { marks: found, skipped } = parseIcs(await file.text(), markDraft.color, settings.year, settings.year + 1);
      addMarks(found);
      setIndex(0);
      setMessage(found.length === 0 ? 'No events were found in that file.' : `Added ${found.length} ${found.length === 1 ? 'event' : 'events'} from the file${skipped ? ` (${skipped} could not be read)` : ''}.`);
    } catch {
      setMessage('That file could not be read. Choose a calendar file ending in .ics.');
    }
  };

  /** Saves the page shown as a picture (PNG), good for sending in a chat. */
  const savePicture = async () => {
    const svg = document.getElementById('planner-svg');
    if (!(svg instanceof SVGSVGElement)) return;
    setMessage('');
    try {
      saveBlob(await svgToPng(svg, current.width < 100 ? 1170 : 1800), generateFileName('planner', 'png', { details: printDetails }));
    } catch {
      setMessage('Could not make the picture. Try again, or download the PDF.');
    }
  };

  /** Copies an address that opens this page with the same choices. Only the choices travel in it, not your photo. */
  const copyLink = async () => {
    const link = `${window.location.origin}${KIND_PAGES[settings.kind]}?s=${encodeSettings(settings, defaultPlanner())}`;
    try { await copyText(link); setMessage('Link copied. Anyone who opens it sees the same calendar choices.'); } catch { setMessage('Could not copy the link here. Try again.'); }
  };

  const download = async () => {
    setBusy(true);
    setMessage('');
    try {
      const { blob, name } = await makePdf();
      saveBlob(blob, name);
    } catch {
      setMessage('Could not build the PDF. Try fewer pages and try again.');
    } finally {
      setBusy(false);
    }
  };

  // One line per section, shown while it is closed, so the current choices are visible at a glance.
  // Summaries of closed sections stay short enough for one line on a phone: "A4 (210 × 297 mm)" becomes "A4".
  const short = (label: string) => label.replace(/\s*\(.*\)\s*$/, '');
  const kindLabel = KINDS.find((item) => item.id === settings.kind)?.label ?? '';
  const designLabel = DESIGNS[settings.kind].find((item) => item.id === designOf(settings))?.label;
  const dateSummary = settings.kind === 'year' ? ((settings.yearStart ?? 1) > 1 ? `${monthName(settings.year, settings.yearStart ?? 1, settings.locale)} ${settings.year} to ${monthName(settings.year + 1, ((settings.yearStart ?? 1) + 10) % 12 + 1, settings.locale)} ${settings.year + 1}` : String(settings.year))
    : settings.kind === 'month' ? `From ${monthName(settings.year, settings.month, settings.locale)} ${settings.year} · ${settings.count} ${settings.count === 1 ? 'month' : 'months'}`
      : `From ${prettyDate(settings.startDate)} · ${settings.count} ${settings.count === 1 ? countLabel.replace(/s$/, '') : countLabel}`;
  const themeId = resolveTheme({ tone: settings.tone, theme: settings.theme, font: settings.font }).id;
  const styleSummary = `${THEMES[themeId]?.label ?? 'Gray'} · ${short(FONTS[settings.font ?? 'sans']?.label ?? 'Sans')} · ${LINE_LABEL[settings.weight].toLowerCase()} lines`;
  // The date numbers apply to the calendars drawn as a grid; the habit tracker and the list have no day boxes.
  const numbersShown = settings.kind === 'month' && designOf(settings) !== 'tracker' && designOf(settings) !== 'list';
  const marksShown = settings.kind === 'month' && designOf(settings) !== 'tracker';
  const numbersSummary = `${NUM_SIZES.find((item) => item.id === (settings.numSize ?? 'medium'))?.label ?? 'Medium'}${settings.numColor ? ` · ${NUM_COLORS.find((item) => item.id === settings.numColor)?.label ?? 'your colour'}` : ''}${settings.numShape && settings.numShape !== 'none' ? ` · ${settings.numShape}` : ''}${settings.weekNumbers ? ' · week numbers' : ''}${settings.moon ? ' · moon' : ''}`;
  const layoutSummary = `${short(PLANNER_PAGES[settings.page].label)} ${settings.landscape ? 'landscape' : 'portrait'} · ${settings.margin} mm margin${settings.notes ? ' · notes' : ''}${settings.title ? ` · "${settings.title}"` : ''}`;
  const printDetails = `${settings.kind}-${settings.kind === 'month' ? `${settings.year}-${String(settings.month).padStart(2, '0')}` : settings.kind === 'year' ? settings.year : settings.startDate}`;

    /** The ready-made design whose settings are all in place now, if any. */
  const activePreset = STARTERS[settings.kind].find((item) => (Object.entries(item.patch) as [keyof PlannerSettings, unknown][]).every(([key, value]) => JSON.stringify(settings[key]) === JSON.stringify(value)) && (item.patch.design !== undefined || item.id === 'pack'))?.id;

  return (
    <section className="mx-auto min-w-0">
      <style>{`@media print { html, body { margin: 0 !important; height: ${current.height}mm !important; max-height: ${current.height}mm !important; overflow: hidden !important; } body * { visibility: hidden !important; } #planner-print, #planner-print * { visibility: visible !important; } #planner-print { position: fixed; left: 0; top: 0; width: ${current.width}mm !important; height: ${current.height}mm !important; box-shadow: none !important; border: 0 !important; } #planner-print svg { width: ${current.width}mm !important; height: ${current.height}mm !important; max-height: none !important; } @page { size: ${current.width}mm ${current.height}mm; margin: 0; } }`}</style>
      {/* minmax(0,1fr) on phones: an unsized column grows to its widest content, which pushed the page wider than the screen with large text. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:m-0 print:block print:h-0 print:overflow-hidden">
        {/* Sections one below the other, each as wide as the options column; the choices inside sit side by side. */}
        <div className="order-2 min-w-0 space-y-2.5 lg:order-1">
          <MakerSection step={1} title="Quick start: what to make" summary={designLabel ? `${kindLabel} · ${designLabel}` : kindLabel} openAlways openOnDesktop rememberAs="planner-what">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {KINDS.map((item) => {
                const target = KIND_PAGES[item.id];
                const carry: Carry = { kind: item.id, page: settings.page, landscape: settings.landscape, margin: settings.margin, tone: settings.tone, theme: settings.theme, font: settings.font, weight: settings.weight, weekStart: settings.weekStart, locale: settings.locale, title: settings.title };
                return (
                  <Link
                    key={item.id}
                    to={target}
                    state={{ carry, keepScroll: true, showPreview: isNarrow() }}
                    aria-current={settings.kind === item.id ? 'true' : undefined}
                    onClick={(event) => {
                      // Same address: just switch the kind here, without reloading the page.
                      if (target === location.pathname) { event.preventDefault(); update({ kind: item.id, count: 1 }); if (isNarrow()) window.requestAnimationFrame(() => showPreview()); return; }
                      kindStep(event, target, { carry, keepScroll: true, showPreview: isNarrow() }, { carry: { ...carry, kind: settings.kind, count: settings.count }, keepScroll: true });
                    }}
                    className={`rounded-lg border px-3 py-2 text-left transition ${settings.kind === item.id ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                  >
                    <span className="block text-xs font-bold text-slate-900">{item.label}</span>
                    <span className="block text-xs text-slate-500">{item.hint}</span>
                  </Link>
                );
              })}
            </div>
            {(DESIGNS[settings.kind].length > 1 || STARTERS[settings.kind].length > 0) && (
              <div className="mt-4">
                <p className="text-xs font-bold text-slate-900">Design</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 min-[480px]:grid-cols-4 sm:grid-cols-5 lg:grid-cols-8">
                  {DESIGNS[settings.kind].map((item) => {
                    const thumb = buildPlannerPages({ ...settings, design: item.id, count: 1, landscape: LANDSCAPE_ONLY.has(`${settings.kind}:${item.id}`) ? true : settings.landscape })[0]!;
                    const active = !activePreset && designOf(settings) === item.id;
                    return (
                      <button key={item.id} type="button" aria-pressed={active} onClick={() => update(LANDSCAPE_ONLY.has(`${settings.kind}:${item.id}`) ? { design: item.id, landscape: true } : { design: item.id })} title={item.hint} className={`flex flex-col justify-start rounded-lg border p-1 text-left transition ${active ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                        <span className="flex aspect-[1/1.42] items-center justify-center overflow-hidden rounded border border-slate-200 bg-white" aria-hidden="true"><SheetPreview sheet={thumb} id={`design-${settings.kind}-${item.id}`} pageLabel={null} /></span>
                        <span className="mt-1 line-clamp-2 block min-h-[2.5em] text-xs font-semibold leading-tight text-slate-800">{item.label}</span>
                      </button>
                    );
                  })}
                  {STARTERS[settings.kind].map((item) => {
                    const preset = { ...settings, ...STARTER_RESET, ...item.patch };
                    const thumb = buildPlannerPages({ ...preset, count: 1, cover: false, overview: false })[0]!;
                    const active = activePreset === item.id;
                    return (
                      <button key={`preset-${item.id}`} type="button" aria-pressed={active} onClick={() => update({ ...STARTER_RESET, ...item.patch })} title={item.hint} className={`flex flex-col justify-start rounded-lg border p-1 text-left transition ${active ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                        <span className="flex aspect-[1/1.42] items-center justify-center overflow-hidden rounded border border-slate-200 bg-white" aria-hidden="true"><SheetPreview sheet={thumb} id={`design-${settings.kind}-p-${item.id}`} pageLabel={null} /></span>
                        <span className="mt-1 line-clamp-3 block min-h-[2.5em] text-xs font-semibold leading-tight text-slate-800">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                {LANDSCAPE_ONLY.has(`${settings.kind}:${designOf(settings)}`) && !settings.landscape && <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">This design needs a landscape page. Switch to landscape under Page and layout, or this page prints with the classic design.</p>}
              </div>
            )}
            {PHOTO_DESIGNS.has(`${settings.kind}:${designOf(settings)}`) && (
              <div className="mt-4">
                <p className="text-xs font-bold text-slate-900">Your photo</p>
                <p className="mt-1 text-xs text-slate-500">Shown in the picture area of this design. It stays on your device and is not saved when you leave.</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label className={`${actionButton} cursor-pointer flex-none`}>
                    <ImageIcon className="h-4 w-4" aria-hidden="true" />{photo ? 'Change photo' : 'Add a photo'}
                    <input type="file" accept="image/*" className="sr-only" onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (!file) return;
                      setMessage('');
                      photoToPng(file).then((png) => { setPhoto(png); setIndex(0); }).catch(() => setMessage('That file could not be read as a picture. Try a JPG or PNG photo.'));
                    }} />
                  </label>
                  {photo && <button type="button" onClick={() => setPhoto(undefined)} className={`${actionButton} flex-none`}>Remove photo</button>}
                </div>
                {settings.kind === 'month' && (
                  <div className="mt-3">
                    <Toggle label="A different photo for each month" checked={perMonth} onChange={(on) => { setPerMonth(on); setIndex(0); }} hint="Make a wall calendar with your own picture on every month. Photos stay on your device." />
                    {perMonth && (
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2" aria-label="Photo for each month">
                        {Array.from({ length: Math.min(MAX_COUNT.month, Math.max(1, settings.count)) }, (_, i) => {
                          const at = settings.month - 1 + i;
                          const year = settings.year + Math.floor(at / 12);
                          const month = (at % 12) + 1;
                          const key = monthKey(year, month);
                          const name = new Date(Date.UTC(year, month - 1, 1)).toLocaleString(settings.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
                          return (
                            <li key={key} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                              {monthPhotos[key] ? <img src={monthPhotos[key]} alt="" className="h-10 w-10 shrink-0 rounded object-cover" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-400"><ImageIcon className="h-4 w-4" aria-hidden="true" /></span>}
                              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-800">{name}</span>
                              <label className="cursor-pointer rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">{monthPhotos[key] ? 'Change' : 'Add'}
                                <input type="file" accept="image/*" className="sr-only" onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  event.target.value = '';
                                  if (!file) return;
                                  setMessage('');
                                  photoToPng(file).then((png) => { setMonthPhotos((old) => ({ ...old, [key]: png })); setIndex(i); }).catch(() => setMessage('That file could not be read as a picture. Try a JPG or PNG photo.'));
                                }} />
                              </label>
                              {monthPhotos[key] && <button type="button" onClick={() => setMonthPhotos((old) => { const next = { ...old }; delete next[key]; return next; })} className="rounded-lg px-1.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100" aria-label={`Remove the photo for ${name}`}>Remove</button>}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </MakerSection>

          <MakerSection step={2} title="Dates" summary={dateSummary} openOnDesktop rememberAs="planner-dates">
            {/* One row on a computer: five fields for a calendar, four for week and day, three for the year page. */}
            <div className={`grid grid-cols-1 items-start gap-x-4 gap-y-3 min-[380px]:grid-cols-2 ${settings.kind === 'month' ? 'lg:grid-cols-5' : settings.kind === 'year' ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
              {(settings.kind === 'month' || settings.kind === 'year') && (
                <NumberField label="Year" value={settings.year} min={1900} max={2200} onChange={(year) => update({ year })} />
              )}
              {settings.kind === 'year' && (
                <SelectField label="Year starts in" value={String(settings.yearStart ?? 1)} onChange={(value) => update({ yearStart: Number(value) })} options={Array.from({ length: 12 }, (_, m) => ({ value: String(m + 1), label: monthName(2026, m + 1, settings.locale) }))} />
              )}
              {settings.kind === 'month' && (
                <SelectField label="Starting month" value={String(settings.month)} onChange={(value) => update({ month: Number(value) })} options={Array.from({ length: 12 }, (_, m) => ({ value: String(m + 1), label: monthName(2026, m + 1, settings.locale) }))} />
              )}
              {(settings.kind === 'week' || settings.kind === 'day') && <DateField label={settings.kind === 'week' ? 'Any date in the first week' : 'First day'} value={settings.startDate} onChange={(startDate) => update({ startDate })} />}
              {settings.kind !== 'year' && (
                <div>
                  <Slider label={`How many ${countLabel}`} value={Math.min(settings.count, maxCount)} min={1} max={maxCount} step={1} unit="" onChange={(count) => update({ count })} />
                  {settings.kind === 'month' && <p className="mt-1 text-xs text-slate-500">Choose 12 for a whole year in one PDF.</p>}
                </div>
              )}
              <SelectField label="Week starts on" value={String(settings.weekStart)} onChange={(value) => update({ weekStart: Number(value) as 0 | 1 | 6 })} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }, { value: '6', label: 'Saturday' }]} />
              <SelectField label="Language" value={settings.locale} onChange={(locale) => update({ locale })} options={LOCALES.map((item) => ({ value: item.id, label: item.label }))} />
            </div>
            <div className="mt-3">
              <p className="text-xs font-semibold text-slate-700">Days off (shaded)</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Days off">
                {Array.from({ length: 7 }, (_, i) => (settings.weekStart + i) % 7).map((weekday) => {
                  const off = daysOff(settings).includes(weekday);
                  return <button key={weekday} type="button" aria-pressed={off} onClick={() => update({ weekOff: off ? daysOff(settings).filter((day) => day !== weekday) : [...daysOff(settings), weekday] })} className={choiceButton(off)}>{weekdayName(weekday, settings.locale, 'short')}</button>;
                })}
              </div>
              <p className="mt-1 text-xs text-slate-500">Tap the days that are your weekend, such as Friday and Saturday, or none at all for a shift roster.</p>
            </div>
          </MakerSection>

          <MakerSection step={3} title="Colour, font and lines" summary={styleSummary} openOnDesktop rememberAs="planner-style">
            <StylePicker value={{ tone: settings.tone, theme: settings.theme, font: settings.font }} onChange={(patch) => update(patch)} beside={(
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">Lines</p>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Line thickness">
                  {(Object.keys(WEIGHTS) as Weight[]).map((value) => (
                    <button key={value} type="button" aria-pressed={settings.weight === value} onClick={() => update({ weight: value })} className={choiceButton(settings.weight === value)}>{LINE_LABEL[value]}</button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-500">Thin suits small handwriting; Thick shows up better on a light printer.</p>
              </div>
            )} />
          </MakerSection>

          {numbersShown && (
            <MakerSection step={4} title="Date numbers" summary={numbersSummary} openOnDesktop rememberAs="planner-numbers">
              <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-5 lg:gap-y-3 lg:space-y-0">
                <div><p className="mb-1.5 text-xs font-semibold text-slate-700">Size</p><ChoiceButtons label="Size" value={settings.numSize ?? 'medium'} onChange={(value) => update({ numSize: value as NumSize })} options={NUM_SIZES.map((item) => ({ value: item.id, label: item.label }))} /></div>
                <div><p className="mb-1.5 text-xs font-semibold text-slate-700">Weight</p><ChoiceButtons label="Weight" value={settings.numBold === undefined ? 'auto' : settings.numBold ? 'bold' : 'normal'} onChange={(value) => update({ numBold: value === 'auto' ? undefined : value === 'bold' })} options={[{ value: 'auto', label: 'Design' }, { value: 'bold', label: 'Bold' }, { value: 'normal', label: 'Normal' }]} /></div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">Colour</p>
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Number colour">
                    <button type="button" aria-pressed={!settings.numColor} onClick={() => update({ numColor: '' })} className={choiceButton(!settings.numColor)}>Design</button>
                    {NUM_COLORS.map((item) => (
                      <button key={item.id} type="button" aria-label={item.label} aria-pressed={settings.numColor === item.id} title={item.label} onClick={() => update({ numColor: item.id })} style={{ backgroundColor: item.id }} className={`h-9 w-9 rounded-full border-2 ${settings.numColor === item.id ? 'border-orange-500' : 'border-white ring-1 ring-slate-300'}`} />
                    ))}
                    <label className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700">Your colour
                      <input type="color" aria-label="Pick your own number colour" value={settings.numColor || '#111111'} onChange={(event) => update({ numColor: event.target.value })} className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0" />
                    </label>
                  </div>
                </div>
                <div><p className="mb-1.5 text-xs font-semibold text-slate-700">Position in the box</p><ChoiceButtons label="Position in the box" value={settings.numPos ?? 'auto'} onChange={(value) => update({ numPos: value === 'auto' ? undefined : (value as NumPos) })} options={[{ value: 'auto', label: 'Design' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'center', label: 'Centre' }]} /></div>
                <div><p className="mb-1.5 text-xs font-semibold text-slate-700">Shape behind</p><ChoiceButtons label="Shape behind" value={settings.numShape ?? 'none'} onChange={(value) => update({ numShape: value as NumShape })} options={[{ value: 'none', label: 'None' }, { value: 'circle', label: 'Circle' }, { value: 'box', label: 'Box' }]} /></div>
                <div className="space-y-2">
                  <Toggle label="Week numbers" checked={Boolean(settings.weekNumbers)} onChange={(weekNumbers) => update({ weekNumbers })} hint="A small Wk column beside the dates" />
                  <Toggle label="Moon phases" checked={Boolean(settings.moon)} onChange={(moon) => update({ moon })} hint="New, first quarter, full and last quarter" />
                </div>
              </div>
            </MakerSection>
          )}

          {marksShown && (
            <MakerSection step={numbersShown ? 5 : 4} title="Marked dates" summary={marks.length ? `${marks.length} marked` : 'None yet'} openOnDesktop rememberAs="planner-marks">
              <p className="text-xs text-slate-500">Print holidays, exams or birthdays in the date boxes. They are kept only while this page is open and are not saved or uploaded, because they can hold names.</p>
              <div className="mt-3 grid grid-cols-1 items-end gap-x-4 gap-y-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
                <DateField label="Date" value={markDraft.start || `${settings.year}-${String(settings.month).padStart(2, '0')}-01`} onChange={(start) => setMarkDraft((current) => ({ ...current, start }))} />
                <DateField label="To (optional)" value={markDraft.end} onChange={(end) => setMarkDraft((current) => ({ ...current, end }))} />
                <label className="block text-xs font-semibold text-slate-700 min-[380px]:col-span-2">Label
                  <input type="text" maxLength={30} value={markDraft.label} placeholder="For example Maths exam" onChange={(event) => setMarkDraft((current) => ({ ...current, label: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addDraftMark(); } }} className={fieldClass} />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="flex gap-1.5" role="group" aria-label="Colour of the mark">
                  {MARK_COLORS.map((item) => <button key={item.id} type="button" aria-label={item.label} aria-pressed={markDraft.color === item.id} title={item.label} onClick={() => setMarkDraft((current) => ({ ...current, color: item.id }))} style={{ backgroundColor: item.id }} className={`h-9 w-9 rounded-full border-2 ${markDraft.color === item.id ? 'border-slate-900' : 'border-white ring-1 ring-slate-300'}`} />)}
                </div>
                <button type="button" onClick={addDraftMark} className={`${actionButton} flex-none`}>Add date</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => { addMarks(nationalDayMarks(settings.year, markDraft.color)); setIndex(0); }} className={`${actionButton} flex-none`}>Add India national days for {settings.year}</button>
                <label className={`${actionButton} cursor-pointer flex-none`}>Import a calendar file (.ics)
                  <input type="file" accept=".ics,text/calendar" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void importCalendarFile(file); }} />
                </label>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">National days that fall on the same date every year are added for you. Festivals that move each year change by region, so import a holiday calendar (such as Holidays in India from Google Calendar) or add them by hand. Check the dates before you print.</p>
              {marks.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-xs">
                  {marks.slice(0, 40).map((item, i) => (
                    <li key={`${item.start}-${item.label}-${i}`} className="flex items-center gap-2 px-3 py-2">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate"><b>{prettyDate(item.start)}{item.end ? ` to ${prettyDate(item.end)}` : ''}</b> · {item.label}</span>
                      <button type="button" onClick={() => { setMarks((current) => current.filter((mark) => mark !== item)); setIndex(0); }} className="shrink-0 rounded-lg border border-slate-300 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50" aria-label={`Remove ${item.label}`}>Remove</button>
                    </li>
                  ))}
                  {marks.length > 40 && <li className="px-3 py-2 text-slate-500">and {marks.length - 40} more</li>}
                </ul>
              )}
              {marks.length > 0 && <button type="button" onClick={() => { setMarks([]); setIndex(0); }} className={`${actionButton} mt-2 flex-none`}>Remove all marked dates</button>}
            </MakerSection>
          )}

          <MakerSection step={4 + (numbersShown ? 1 : 0) + (marksShown ? 1 : 0)} title="Page and layout" summary={layoutSummary} openOnDesktop rememberAs="planner-layout">
            <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-5 lg:gap-y-3 lg:space-y-0">
              <label className="block text-xs font-semibold text-slate-700">Your title on every page (optional)
                <input type="text" maxLength={40} value={settings.title} placeholder="For example Asha's study plan" onChange={(event) => update({ title: event.target.value })} className={fieldClass} />
                <span className="mt-1 block text-xs font-normal text-slate-500">Printed large and bold at the top of every page.</span>
              </label>
              <Toggle label="Notes area" checked={settings.notes} onChange={(notes) => update({ notes })} hint={settings.kind === 'month' ? 'Ruled lines under the calendar' : settings.kind === 'day' ? 'A box for notes under the to-do list' : 'Ruled lines at the bottom of the page'} />
              <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                <SelectField label="Page size" value={settings.page} onChange={(page) => update({ page: page as PlannerPage })} options={Object.entries(PLANNER_PAGES).map(([value, item]) => ({ value, label: item.label }))} />
                {settings.page !== 'phone' && <SelectField label="Orientation" value={settings.landscape ? 'landscape' : 'portrait'} onChange={(value) => update({ landscape: value === 'landscape' })} options={[{ value: 'landscape', label: 'Landscape' }, { value: 'portrait', label: 'Portrait' }]} />}
              </div>
              <Slider label="Margin" value={settings.margin} min={4} max={30} step={1} onChange={(margin) => update({ margin })} />
              <BrandFields brand={brand} onChange={setBrand} fits={brandFits(built)} />
              <SelectField label="Binding" value={settings.binding ?? 'none'} onChange={(value) => update({ binding: value === 'none' ? undefined : (value as 'left' | 'top') })} options={[{ value: 'none', label: 'None' }, { value: 'left', label: 'Left, with punch hole marks' }, { value: 'top', label: 'Top, with spiral or wire marks' }]} />
              {settings.kind === 'month' && <Toggle label="Cover page" checked={Boolean(settings.cover)} onChange={(cover) => update({ cover })} hint="A front page with the year, your title and your photo" />}
              {settings.kind === 'month' && <Toggle label="Year page at the end" checked={Boolean(settings.overview)} onChange={(overview) => update({ overview })} hint="All twelve months on one page" />}
              {settings.page === 'a5' && !settings.landscape && <Toggle label="Two pages on one sheet" checked={Boolean(settings.twoUp)} onChange={(twoUp) => update({ twoUp })} hint="Two A5 pages side by side on A4 landscape, to print and cut in half" />}
              {settings.margin < 5 && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Many home printers cannot print closer than about 5 mm to the edge. Use 5 mm or more to be safe.</p>}
              {(settings.kind === 'day' || (settings.kind === 'week' && designOf(settings) === 'hours')) && (
                <>
                  <Slider label="Schedule starts at" value={settings.hours.from} min={0} max={20} step={1} unit=":00" onChange={(from) => update({ hours: { ...settings.hours, from, to: Math.max(settings.hours.to, from + 2) } })} />
                  <Slider label="Schedule ends at" value={settings.hours.to} min={2} max={24} step={1} unit=":00" onChange={(to) => update({ hours: { ...settings.hours, to, from: Math.min(settings.hours.from, to - 2) } })} />
                  <ChoiceButtons label="Time slots" value={String(settings.hours.step)} onChange={(value) => update({ hours: { ...settings.hours, step: value === '30' ? 30 : 60 } })} options={[{ value: '60', label: 'Every hour' }, { value: '30', label: 'Every 30 minutes' }]} />
                </>
              )}
            </div>
          </MakerSection>

          <ToolNotes folded items={[
            'Your choices are kept in this browser only, so a refresh keeps them. Start again removes them and goes back to the defaults.',
            'Print uses the page shown, at 100% scale. For several pages, download the PDF and print it at Actual size.',
            'Public holidays and school terms differ by country and year, so they are not printed; write them in by hand.',
            'Month and day names appear in the language you choose, for languages that use the Latin alphabet.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${short(PLANNER_PAGES[settings.page].label)} ${current.width > current.height ? 'landscape' : 'portrait'}`}
            page={{ index: Math.min(index, pages.length - 1), count: pages.length, onChange: setIndex }}
            actions={(
              <MakerActions
                onDownload={() => void download()}
                busy={busy}
                pages={pages.length}
                onPrint={() => printAs('planner', { base: settings.title, details: printDetails })}
                share={(
                  <>
                    <ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await makePdf(); return toFile(blob, name); }} />
                    <button type="button" onClick={() => void savePicture()} className={iconButton} aria-label="Save this page as a picture" title="Save this page as a picture (PNG)"><ImageIcon className="h-5 w-5" aria-hidden="true" /></button>
                  </>
                )}
              />
            )}
            fullView={<SheetPreview sheet={current} id="planner-full" pageLabel={null} fitHeight="calc(100vh - 4.5rem)" />}
            extras={<><PrintCreditToggle compact /><span className="ml-auto flex gap-2"><button type="button" onClick={() => void copyLink()} aria-label="Copy a link to these settings" title="Copy a link to these settings" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"><Link2 className="h-4 w-4" aria-hidden="true" /></button><ClearSavedButton compact slim label="Start again" onClear={() => { clearSaved(); setIndex(0); setMessage(''); }} /></span>{message && <p role="status" className="w-full text-xs text-slate-700">{message}</p>}</>}
          >
            <div id="planner-print" className="mx-auto w-full max-w-3xl">
              <SheetPreview sheet={current} id="planner-svg" pageLabel={null} desktopHeight={PREVIEW_HEIGHT} />
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default PlannerMaker;
