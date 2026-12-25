import React, { useMemo, useState } from 'react';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { Link, useLocation } from 'react-router-dom';
import { SelectField } from '../../common/CalcKit';
import { DateField, fieldClass } from '../../common/FieldKit';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import { PAGE_SIZES, type PageSizeId } from '../../../lib/paper/types';
import { buildMealPages } from '../../../lib/mealplan/layout';
import { weekdayName, monthName } from '../../../lib/planner/dates';
import { COURSE_CHOICES, KINDS, MAX_COUNT, MAX_COURSE_TEXT, MAX_DISH, MEAL_CHOICES, defaultMeal, type MealKind, type MealSettings } from '../../../lib/mealplan/types';
import { Slider, Toggle } from '../../common/PanelKit';
import { LINE_LABEL, LinePicker, StylePicker, choiceButton } from '../paper/StylePicker';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerActions, MakerPreview, PREVIEW_HEIGHT, iconButton } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { kindLinkState, showPreviewSoon, useKindStep, useShowPreviewOnArrival } from '../../../lib/ui/makerScroll';
import { resolveTheme } from '../../../lib/paper/style';
import { FONTS, THEMES } from '../../../lib/records/theme';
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
import { useSavedSettings } from '../../../lib/persist/useSavedSettings';

/** "A4 (210 × 297 mm)" becomes "A4", for one-line section summaries. */
const short = (label: string): string => label.replace(/\s*\(.*\)\s*$/, '');

const clampInt = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number.isFinite(value) ? value : min)));

/** The address each kind of menu opens on. */
const KIND_PAGES: Record<MealKind, string> = { week: '/printable-meal-planner', day: '/daily-menu-planner-printable', month: '/monthly-menu-planner-printable', party: '/party-menu-planner-printable' };

/** What a page change carries over, so picking another kind keeps the meals, paper and style already chosen. */
type Carry = Pick<MealSettings, 'kind' | 'meals' | 'page' | 'landscape' | 'margin' | 'tone' | 'theme' | 'font' | 'weight' | 'weekStart' | 'title' | 'dishes' | 'courses' | 'courseDishes' | 'guests' | 'partyDate' | 'potluck'>;

/** A printable weekly, daily or monthly menu. Each kind has its own address; picking a kind goes to its address. Plain boxes to write in, or type the dishes first. */
export const MealPlanner: React.FC<{ initialKind?: MealKind }> = ({ initialKind }) => {
  const location = useLocation();
  const kindStep = useKindStep();
  const make = (): MealSettings => {
    const carry = (location.state as { carry?: Carry } | null)?.carry;
    return { ...defaultMeal(), ...carry, kind: carry?.kind ?? initialKind ?? 'week' };
  };
  // Kept in this browser. The kind comes from the address, and the dates start from today each visit.
  const [settings, setSettings, clearSaved] = useSavedSettings<MealSettings>('mdu_saved_meal_v1', make, ['kind', 'startDate', 'year', 'month']);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const update = (patch: Partial<MealSettings>) => { setSettings((current) => ({ ...current, ...patch })); setIndex(0); };

  const [brand, setBrand, clearBrand] = useBrand();
  const built = useMemo(() => buildMealPages(settings), [settings]);
  const pages = useMemo(() => applyBrand(built, brand), [built, brand]);
  const current = pages[Math.min(index, pages.length - 1)];
  const maxCount = MAX_COUNT[settings.kind];
  const countLabel = settings.kind === 'month' ? 'months' : settings.kind === 'week' ? 'weeks' : 'days';
  const isParty = settings.kind === 'party';
  const detailsOf = isParty ? `party-${settings.partyDate || 'menu'}` : `${settings.kind}-${settings.kind === 'month' ? `${settings.year}-${String(settings.month).padStart(2, '0')}` : settings.startDate}`;
  const weekdays = Array.from({ length: 7 }, (_, i) => (settings.weekStart + i) % 7);
  const hasDishes = Object.values(settings.dishes).some((row) => Object.values(row).some((value) => value.trim()));

  const toggleMeal = (meal: string) => {
    const on = settings.meals.includes(meal);
    if (on && settings.meals.length === 1) return;
    update({ meals: MEAL_CHOICES.filter((item) => (item === meal ? !on : settings.meals.includes(item))) });
  };
  const toggleCourse = (course: string) => {
    const on = settings.courses.includes(course);
    if (on && settings.courses.length === 1) return;
    update({ courses: COURSE_CHOICES.filter((item) => (item === course ? !on : settings.courses.includes(item))) });
  };
  // Store exactly what was typed; maxLength on the box keeps it short, so the cursor never jumps while editing.
  const setCourseDishes = (course: string, value: string) => update({ courseDishes: { ...settings.courseDishes, [course]: value } });
  const setDish = (weekday: number, meal: string, value: string) =>
    update({ dishes: { ...settings.dishes, [String(weekday)]: { ...settings.dishes[String(weekday)], [meal]: value } } });
  useShowPreviewOnArrival('meal-print');
  const kindLabel = KINDS.find((item) => item.id === settings.kind)?.label ?? '';
  const chosen = isParty ? settings.courses : settings.meals;
  const dateSummary = isParty ? [settings.partyDate, settings.guests ? `${settings.guests} guests` : ''].filter(Boolean).join(' · ') || 'Optional'
    : settings.kind === 'month' ? `From ${monthName(settings.year, settings.month, 'en')} ${settings.year} · ${settings.count} ${settings.count === 1 ? 'month' : 'months'}`
      : `From ${settings.startDate} · ${settings.count} ${settings.count === 1 ? countLabel.replace(/s$/, '') : countLabel}`;
  const themeId = resolveTheme({ tone: settings.tone, theme: settings.theme, font: settings.font }).id;
  const lookSummary = `${THEMES[themeId]?.label ?? 'Gray'} · ${short(FONTS[settings.font ?? 'sans']?.label ?? 'Sans')} · ${LINE_LABEL[settings.weight].toLowerCase()} lines`;
  const typedCount = isParty ? Object.values(settings.courseDishes).filter((value) => value.trim()).length : Object.values(settings.dishes).reduce((n, row) => n + Object.values(row).filter((value) => value.trim()).length, 0);
  const dishSummary = typedCount ? `${typedCount} typed` : 'Blank boxes to write in';
  const layoutSummary = `${short(PAGE_SIZES[settings.page].label)} ${settings.landscape ? 'landscape' : 'portrait'} · ${settings.margin} mm margin${settings.title ? ` · "${settings.title}"` : ''}`;
  const typesDishes = isParty || settings.kind !== 'month';

  /** Builds the PDF and its file name; Save and Share both use it, so they always give the same file. */
  const makePdf = async (): Promise<{ blob: Blob; name: string }> => ({ blob: pdfBlob(await buildPdfFromSheets(pages, `${settings.kind} menu`)), name: generateFileName('meal-planner', 'pdf', { details: detailsOf }) });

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

  return (
    <section className="mx-auto min-w-0">
      <style>{`@media print { html, body { margin: 0 !important; height: ${current.height}mm !important; max-height: ${current.height}mm !important; overflow: hidden !important; } body * { visibility: hidden !important; } #meal-print, #meal-print * { visibility: visible !important; } #meal-print { position: fixed; left: 0; top: 0; width: ${current.width}mm !important; height: ${current.height}mm !important; box-shadow: none !important; border: 0 !important; } #meal-print svg { width: ${current.width}mm !important; height: ${current.height}mm !important; max-height: none !important; } @page { size: ${current.width}mm ${current.height}mm; margin: 0; } }`}</style>
      {/* Same layout as the planner: options on the left in numbered sections, the sticky preview on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:m-0 print:block print:h-0 print:overflow-hidden">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start: what to make" summary={`${kindLabel} · ${chosen.join(', ')}`} openAlways openOnDesktop rememberAs="meal-what">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {KINDS.map((item) => {
                const target = KIND_PAGES[item.id];
                const carry: Carry = { kind: item.id, meals: settings.meals, page: settings.page, landscape: settings.landscape, margin: settings.margin, tone: settings.tone, theme: settings.theme, font: settings.font, weight: settings.weight, weekStart: settings.weekStart, title: settings.title, dishes: settings.dishes, courses: settings.courses, courseDishes: settings.courseDishes, guests: settings.guests, partyDate: settings.partyDate, potluck: settings.potluck };
                return (
                  <Link
                    key={item.id}
                    to={target}
                    state={kindLinkState(carry)}
                    aria-current={settings.kind === item.id ? 'true' : undefined}
                    onClick={(event) => {
                      // Same address: just switch the kind here, without reloading the page.
                      if (target === location.pathname) { event.preventDefault(); update({ kind: item.id as MealKind, count: 1 }); showPreviewSoon('meal-print'); return; }
                      kindStep(event, target, kindLinkState(carry), kindLinkState({ ...carry, kind: settings.kind, count: settings.count }));
                    }}
                    className={`rounded-lg border px-3 py-2 text-left transition ${settings.kind === item.id ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                  >
                    <span className="block text-xs font-bold text-slate-900">{item.label}</span>
                    <span className="block text-xs text-slate-500">{item.hint}</span>
                  </Link>
                );
              })}
            </div>
            <p className="mb-1.5 mt-4 text-xs font-bold text-slate-900">{isParty ? 'Courses to print' : 'Meals to print'}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={isParty ? 'Courses to print' : 'Meals to print'}>
              {(isParty ? COURSE_CHOICES : MEAL_CHOICES).map((meal) => {
                const on = chosen.includes(meal);
                return <button key={meal} type="button" aria-pressed={on} onClick={() => (isParty ? toggleCourse(meal) : toggleMeal(meal))} className={choiceButton(on)}>{meal}</button>;
              })}
            </div>
          </MakerSection>

          {/* Trial (meal planner only): every section uses the full width of the options column, and the choices inside
              sit side by side, so there is no empty space and each row of options lines up. */}
          <MakerSection step={2} title={isParty ? 'Party details' : 'Dates'} summary={dateSummary} openOnDesktop rememberAs="meal-dates">
            <div className="grid gap-x-5 gap-y-3 md:grid-cols-2 lg:grid-cols-3">
              {isParty ? (<>
                <label className="block text-xs font-semibold text-slate-700">Party date (optional)
                  <input type="date" value={settings.partyDate} onChange={(event) => update({ partyDate: event.target.value })} className={fieldClass} />
                </label>
                <label className="block text-xs font-semibold text-slate-700">Guests (optional)
                  <input type="text" inputMode="numeric" maxLength={4} value={settings.guests} placeholder="25" onChange={(event) => update({ guests: event.target.value.replace(/[^0-9]/g, '') })} className={fieldClass} />
                </label>
              </>) : settings.kind === 'month' ? (
                <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700">Year
                    <input type="number" inputMode="numeric" min={1900} max={2200} value={settings.year} onChange={(event) => update({ year: clampInt(Number(event.target.value), 1900, 2200) })} className={fieldClass} />
                  </label>
                  <SelectField label="Starting month" value={String(settings.month)} onChange={(value) => update({ month: Number(value) })} options={Array.from({ length: 12 }, (_, m) => ({ value: String(m + 1), label: monthName(2026, m + 1, 'en') }))} />
                </div>
              ) : (
                <DateField label={settings.kind === 'week' ? 'Any date in the first week' : 'First day'} value={settings.startDate} onChange={(startDate) => update({ startDate })} />
              )}
              {!isParty && <Slider label={`How many ${countLabel}`} value={Math.min(settings.count, maxCount)} min={1} max={maxCount} step={1} unit="" onChange={(count) => update({ count })} />}
              {!isParty && <SelectField label="Week starts on" value={String(settings.weekStart)} onChange={(value) => update({ weekStart: Number(value) as 0 | 1 | 6 })} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }, { value: '6', label: 'Saturday' }]} />}
            </div>
          </MakerSection>

          <MakerSection step={3} title="Colour, font and lines" summary={lookSummary} openOnDesktop rememberAs="meal-look">
            <StylePicker value={{ tone: settings.tone, theme: settings.theme, font: settings.font }} onChange={(patch) => update(patch)} beside={<LinePicker value={settings.weight} onChange={(weight) => update({ weight })} />} />
          </MakerSection>

          <MakerSection step={4} title="Page and extras" summary={layoutSummary} openOnDesktop rememberAs="meal-page">
            <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">{isParty ? 'Party or event name' : 'Heading on each page (optional)'}
                  <input type="text" maxLength={40} value={settings.title} placeholder={isParty ? "Riya's birthday dinner" : 'Our family menu'} onChange={(event) => update({ title: event.target.value })} className={fieldClass} />
                </label>
                {settings.kind === 'week' && <Toggle label="Shopping list beside the week" checked={settings.shopping} onChange={(shopping) => update({ shopping })} />}
                {isParty && <Toggle label="Column to write who is bringing each dish" checked={settings.potluck} onChange={(potluck) => update({ potluck })} />}
                {settings.kind !== 'week' && <Toggle label="Notes lines" checked={settings.notes} onChange={(notes) => update({ notes })} />}
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <SelectField label="Page size" value={settings.page} onChange={(page) => update({ page: page as PageSizeId })} options={Object.entries(PAGE_SIZES).map(([value, item]) => ({ value, label: item.label }))} />
                  <SelectField label="Orientation" value={settings.landscape ? 'landscape' : 'portrait'} onChange={(value) => update({ landscape: value === 'landscape' })} options={[{ value: 'landscape', label: 'Landscape' }, { value: 'portrait', label: 'Portrait' }]} />
                </div>
                <Slider label="Margin" value={settings.margin} min={4} max={30} step={1} onChange={(margin) => update({ margin })} />
                <Toggle label="Binding edge" checked={Boolean(settings.binding)} onChange={(binding) => update({ binding })} hint={settings.landscape ? 'Adds 12 mm at the top for spiral or wire binding' : 'Adds 12 mm on the left for punch holes or a file'} />
                {settings.margin < 5 && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Many home printers cannot print closer than about 5 mm to the edge. Use 5 mm or more to be safe.</p>}
              </div>
            </div>
          </MakerSection>

          <MakerSection step={5} title="Your name and logo (optional)" summary={brand.name.trim() || (brand.logo ? 'Logo' : 'Optional')} rememberAs="meal-brand">
            <BrandFields brand={brand} onChange={setBrand} fits={brandFits(built)} />
          </MakerSection>

          {typesDishes && (
            <MakerSection step={6} title="Type the dishes (optional)" summary={dishSummary} rememberAs="meal-dishes">
              {isParty ? (
                <>
                  <p className="text-xs text-slate-500">One dish per line. Leave a course empty to print lines to write on.</p>
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    {settings.courses.map((course) => (
                      <label key={course} className="block text-xs font-semibold text-slate-700">{course}
                        <textarea rows={2} maxLength={MAX_COURSE_TEXT * 6} value={settings.courseDishes[course] ?? ''} onChange={(event) => setCourseDishes(course, event.target.value)} className={fieldClass} />
                      </label>
                    ))}
                  </div>
                  {typedCount > 0 && <button type="button" onClick={() => update({ courseDishes: {} })} className="mt-3 min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Clear all dishes</button>}
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-500">Leave empty to print blank boxes to write in. The same menu repeats every week.</p>
                  <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {weekdays.map((weekday) => (
                      <fieldset key={weekday} className="rounded-lg border border-slate-200 p-2">
                        <legend className="px-1 text-xs font-bold text-slate-800">{weekdayName(weekday, 'en', 'long')}</legend>
                        <div className="grid gap-2">
                          {settings.meals.map((meal) => (
                            <label key={meal} className="block text-xs font-semibold text-slate-600">{meal}
                              <input type="text" maxLength={MAX_DISH} value={settings.dishes[String(weekday)]?.[meal] ?? ''} onChange={(event) => setDish(weekday, meal, event.target.value)} className={fieldClass} />
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                  </div>
                  {hasDishes && <button type="button" onClick={() => update({ dishes: {} })} className="mt-3 min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Clear all dishes</button>}
                </>
              )}
            </MakerSection>
          )}

          <ToolNotes folded items={[
            'What you type and choose is kept in this browser only, so a refresh keeps it. Start again removes it and goes back to the defaults.',
            'Print uses the page shown, at 100% scale. For several pages, download the PDF and print it at Actual size.',
            isParty ? 'The dishes you type are printed on the sheet, one per line under each course.' : 'The dishes you type are printed on the sheet; the same menu repeats every week.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${short(PAGE_SIZES[settings.page].label)} ${current.width > current.height ? 'landscape' : 'portrait'}`}
            page={{ index: Math.min(index, pages.length - 1), count: pages.length, onChange: setIndex }}
            actions={(
              <MakerActions
                onDownload={() => void download()}
                busy={busy}
                pages={pages.length}
                onPrint={() => printAs('meal-planner', { base: settings.title, details: detailsOf })}
                share={<ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await makePdf(); return toFile(blob, name); }} />}
              />
            )}
            fullView={<SheetPreview sheet={current} id="meal-full" pageLabel={null} fitHeight="calc(100vh - 4.5rem)" />}
            extras={<><PrintCreditToggle compact /><ClearSavedButton compact slim onClear={() => { clearSaved(); clearBrand(); setIndex(0); setMessage(''); }} />{message && <p role="status" className="w-full text-xs text-slate-700">{message}</p>}</>}
          >
            <div id="meal-print" className="mx-auto w-full max-w-3xl">
              <SheetPreview sheet={current} id="meal-svg" pageLabel={null} desktopHeight={PREVIEW_HEIGHT} />
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default MealPlanner;
