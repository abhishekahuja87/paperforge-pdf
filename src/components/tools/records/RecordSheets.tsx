import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SelectField } from '../../common/CalcKit';
import { DateField, fieldClass } from '../../common/FieldKit';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import type { FontId } from '../../../lib/paper/geometry';
import { PAGE_SIZES, type PageSizeId, type ToneId, type Weight } from '../../../lib/paper/types';
import type { ThemeId } from '../../../lib/records/theme';
import type { Logo } from '../../../lib/paper/image';
import { canSave, clearSavedValues, loadSavedValues, saveValues } from '../../../lib/records/savedValues';
import { clearProfile, loadProfile, saveProfile } from '../../../lib/records/profile';
import { LogoPicker } from '../paper/LogoPicker';
import { LINE_LABEL, LinePicker, StylePicker } from '../paper/StylePicker';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerActions, MakerPreview, PREVIEW_HEIGHT, iconButton } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { kindLinkState, showPreviewSoon, useKindStep, useShowPreviewOnArrival } from '../../../lib/ui/makerScroll';
import { resolveTheme } from '../../../lib/paper/style';
import { FONTS, THEMES } from '../../../lib/records/theme';
import type { Common, Family, Field, SheetDef, Values } from '../../../lib/records';
import { LIST_CHARS_PER_LINE, MAX_TEXT, type SheetTemplate } from '../../../lib/records/types';
import { TemplatePicker } from './TemplatePicker';
import { Slider, Toggle } from '../../common/PanelKit';
import { SheetPreview } from '../paper/SheetPreview';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { printAs } from '../../../lib/pdf/printName';

/** What a page change carries over: the paper and ink, the name, and everything typed on each sheet, so picking another sheet keeps it. */
interface Carry { common: Omit<Common, 'landscape'>; valuesById: Record<string, Values> }

/** What a device remembers when the person ticks Remember: loaded once, only when the page was not opened from another sheet. */
const remembered = (familyKey: string): { look?: Partial<Common>; logo?: Logo | null } => {
  const saved = loadProfile();
  if (!saved) return {};
  return { look: { ...saved.look, heading: saved.headings?.[familyKey] ?? '' }, logo: saved.logo ?? null };
};

/** "A4 (210 × 297 mm)" becomes "A4", for one-line section summaries. */
const short = (label: string): string => label.replace(/\s*\(.*\)\s*$/, '');

const startValues = (family: Family): Record<string, Values> => Object.fromEntries(family.sheets.map((sheet) => [sheet.id, { ...sheet.defaults }]));

/** A family of printable record sheets. Each sheet has its own address; the buttons are links to them. Everything is typed and printed in the browser. */
export const RecordSheets: React.FC<{ family: Family; initialId: string }> = ({ family, initialId }) => {
  const location = useLocation();
  const kindStep = useKindStep();
  const make = () => {
    const carry = (location.state as { carry?: Carry } | null)?.carry;
    const saved: ReturnType<typeof remembered> = carry ? {} : remembered(family.key);
    return { remembered: Boolean(!carry && loadProfile()), values: { ...startValues(family), ...(carry ? {} : Object.fromEntries(family.sheets.flatMap((sheet) => { const kept = loadSavedValues(sheet); return kept ? [[sheet.id, kept]] : []; }))), ...carry?.valuesById }, common: { page: 'a4' as PageSizeId, margin: 10, tone: 'charcoal' as ToneId, weight: 'normal' as Weight, heading: '', theme: 'classic' as ThemeId, font: 'sans' as FontId, logo: (saved.logo ?? null) as Logo | null, ...saved.look, ...carry?.common } };
  };
  const initial = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [activeId, setActiveId] = useState(initialId);
  const def: SheetDef = family.sheets.find((sheet) => sheet.id === activeId) ?? family.sheets[0]!;
  const [valuesById, setValuesById] = useState<Record<string, Values>>(initial.values);
  const [paper, setPaper] = useState(initial.common);
  const [remember, setRemember] = useState(initial.remembered);
  useEffect(() => {
    if (!remember) return;
    const saved = loadProfile();
    saveProfile({ look: { page: paper.page, margin: paper.margin, binding: Boolean(paper.binding), tone: paper.tone, weight: paper.weight, theme: paper.theme ?? 'classic', font: paper.font ?? 'sans' }, logo: paper.logo ?? null, headings: { ...saved?.headings, [family.key]: paper.heading } });
  }, [remember, paper, family.key]);
  const [landscapeFor, setLandscapeFor] = useState<Record<string, boolean>>({});
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const values = valuesById[def.id] ?? def.defaults;
  const landscape = landscapeFor[def.id] ?? def.landscape;
  const common: Common = { ...paper, landscape };
  const pages = useMemo(() => def.build(values, common), [def, values, paper, landscape]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The template that matches the current look and options exactly, if any; changing anything afterwards un-highlights it. */
  const activeTemplate = def.templates?.find((template) => template.look.theme === paper.theme && template.look.font === (paper.font ?? 'sans') && template.look.weight === paper.weight && Object.entries(template.values).every(([key, value]) => values[key] === value))?.id;
  const current = pages[Math.min(index, pages.length - 1)]!;
  const setValue = (key: string, value: string | number | boolean) => { setValuesById((all) => { const next = { ...all[def.id]!, [key]: value }; saveValues(def, next); return { ...all, [def.id]: next }; }); setIndex(0); };
  const setPaperValue = (patch: Partial<typeof paper>) => { setPaper((p) => ({ ...p, ...patch })); setIndex(0); };
  /** Sets a template's colours, typeface and line weight, and its options for this sheet. Typed text is left alone. */
  const applyTemplate = (template: SheetTemplate) => {
    setPaper((p) => ({ ...p, ...template.look }));
    setValuesById((all) => { const next = { ...all[def.id]!, ...template.values }; saveValues(def, next); return { ...all, [def.id]: next }; });
    setIndex(0);
  };

  useShowPreviewOnArrival('rec-print');
  const themeId = resolveTheme({ tone: paper.tone, theme: paper.theme, font: paper.font }).id;
  const lookSummary = `${THEMES[themeId]?.label ?? 'Gray'} · ${short(FONTS[paper.font ?? 'sans']?.label ?? 'Sans')} · ${LINE_LABEL[paper.weight].toLowerCase()} lines`;
  /** Every setting a template can fill in, in words, so the person sees what a pick changed. */
  const optionWords = Object.keys(def.templates?.[0]?.values ?? {}).map((key) => {
    const field = def.fields.find((f) => f.key === key);
    return field?.type === 'select' ? field.options.find((o) => o.value === values[key])?.label : undefined;
  }).filter(Boolean);
  const currentLook = [lookSummary, ...optionWords].join(' · ');
  const pageSummary = `${short(PAGE_SIZES[paper.page].label)} ${landscape ? 'landscape' : 'portrait'} · ${paper.margin} mm margin`;
  const nameSummary = [def.noHeading ? '' : paper.heading.trim(), paper.logo ? 'logo' : ''].filter(Boolean).join(' · ') || 'Optional';
  const filled = def.fields.filter((field) => field.type === 'text' || field.type === 'list').filter((field) => String(values[field.key] ?? '').trim()).length;
  const fieldSummary = `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}${filled ? ` · ${filled} filled in` : ''}`;
  const startAgain = () => { const fresh = make(); clearSavedValues(family); setValuesById(startValues(family)); setPaper({ ...fresh.common, heading: '' }); setLandscapeFor({}); setIndex(0); setMessage(''); };

  /** Builds the PDF and its file name; Save and Share both use it, so they always give the same file. */
  const makePdf = async (): Promise<{ blob: Blob; name: string }> => ({ blob: pdfBlob(await buildPdfFromSheets(pages, def.label)), name: generateFileName(def.id.replace(/-printable$/, ''), 'pdf') });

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

  const renderField = (field: Field) => {
    const value = values[field.key];
    switch (field.type) {
      case 'text':
        return (
          <label key={field.key} className="block text-xs font-semibold text-slate-700">{field.label}
            <input type="text" maxLength={field.max ?? MAX_TEXT} value={String(value ?? '')} placeholder={field.placeholder} onChange={(event) => setValue(field.key, event.target.value)} className={fieldClass} />
          </label>
        );
      case 'number':
        return <Slider key={field.key} label={field.label} value={Number(value ?? field.min)} min={field.min} max={field.max} step={field.step ?? 1} unit={field.unit ?? ''} onChange={(next) => setValue(field.key, next)} />;
      case 'date':
        return <DateField key={field.key} label={field.label} value={String(value ?? '')} onChange={(next) => setValue(field.key, next)} />;
      case 'toggle':
        return <Toggle key={field.key} label={field.label} hint={field.hint} checked={Boolean(value)} onChange={(next) => setValue(field.key, next)} />;
      case 'select':
        return <SelectField key={field.key} label={field.label} value={String(value ?? '')} onChange={(next) => setValue(field.key, next)} options={field.options} />;
      case 'list':
        return (
          <label key={field.key} className="block text-xs font-semibold text-slate-700">{field.label}
            {field.hint && <span className="block text-xs font-normal text-slate-500">{field.hint}</span>}
            <textarea rows={4} value={String(value ?? '')} placeholder={field.placeholder} maxLength={(field.max ?? 20) * LIST_CHARS_PER_LINE} onChange={(event) => setValue(field.key, event.target.value)} className={fieldClass} />
          </label>
        );
    }
  };

  const nameSection = (
  <MakerSection step={3} title={def.noHeading ? 'Logo' : 'Name and logo'} summary={nameSummary} openOnDesktop rememberAs="rec-name">
    <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
      {!def.noHeading && (
        <label className="block text-xs font-semibold text-slate-700">{family.headingLabel}
          <input type="text" maxLength={MAX_TEXT} value={paper.heading} placeholder={family.headingPlaceholder} onChange={(event) => setPaperValue({ heading: event.target.value })} className={fieldClass} />
        </label>
      )}
      <LogoPicker logo={paper.logo ?? null} onChange={(logo) => setPaperValue({ logo })} />
      <label className="flex items-start gap-2 text-xs text-slate-700 md:col-span-2">
        <input type="checkbox" checked={remember} onChange={(event) => { setRemember(event.target.checked); if (!event.target.checked) clearProfile(); }} className="mt-0.5 h-4 w-4 accent-orange-700" />
        <span><span className="font-semibold">Remember the name, logo and look on this device.</span> <span className="text-slate-500">Saved only in this browser, never uploaded. Untick to forget.</span></span>
      </label>
    </div>
  </MakerSection>
  );

  return (
    <section className="mx-auto min-w-0">
      <style>{`@media print { html, body { margin: 0 !important; height: ${current.height}mm !important; max-height: ${current.height}mm !important; overflow: hidden !important; } body * { visibility: hidden !important; } #rec-print, #rec-print * { visibility: visible !important; } #rec-print { position: fixed; left: 0; top: 0; width: ${current.width}mm !important; height: ${current.height}mm !important; box-shadow: none !important; border: 0 !important; } #rec-print svg { width: ${current.width}mm !important; height: ${current.height}mm !important; max-height: none !important; } @page { size: ${current.width}mm ${current.height}mm; margin: 0; } }`}</style>
      {/* Same layout as the planner: options on the left in numbered sections, the sticky preview on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:m-0 print:block print:h-0 print:overflow-hidden">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start: which sheet" summary={def.label} openAlways openOnDesktop rememberAs={`rec-what-${family.key}`}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {family.sheets.map((item) => {
                const carry: Carry = { common: { page: paper.page, margin: paper.margin, binding: paper.binding, tone: paper.tone, weight: paper.weight, heading: paper.heading, theme: paper.theme, font: paper.font, logo: paper.logo }, valuesById };
                return (
                  <Link
                    key={item.id}
                    to={item.path}
                    state={kindLinkState(carry)}
                    aria-current={def.id === item.id ? 'true' : undefined}
                    onClick={(event) => {
                      // Same address: just switch the sheet here, without reloading the page.
                      if (item.path === location.pathname) { event.preventDefault(); setActiveId(item.id); setIndex(0); showPreviewSoon('rec-print'); return; }
                      kindStep(event, item.path, kindLinkState(carry), kindLinkState(carry));
                    }}
                    className={`rounded-lg border px-3 py-2 text-left transition ${def.id === item.id ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                  >
                    <span className="block text-xs font-bold text-slate-900">{item.label}</span>
                    <span className="block text-xs text-slate-500">{item.hint}</span>
                  </Link>
                );
              })}
            </div>
          </MakerSection>

          <MakerSection step={2} title={def.label} summary={fieldSummary} openOnDesktop rememberAs="rec-fields">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2 xl:grid-cols-3">
              {def.fields.map(renderField)}
            </div>
          </MakerSection>

          {nameSection}

          <MakerSection step={4} title="Colour, font and lines" summary={lookSummary} openOnDesktop rememberAs="rec-look">
            {def.templates && <TemplatePicker templates={def.templates} activeId={activeTemplate} current={currentLook} onPick={applyTemplate} />}
            <div>
              <StylePicker value={{ tone: paper.tone, theme: paper.theme, font: paper.font }} onChange={(patch) => setPaperValue(patch)} beside={<LinePicker value={paper.weight} onChange={(weight) => setPaperValue({ weight })} />} />
            </div>
          </MakerSection>

          <MakerSection step={5} title="Page" summary={pageSummary} openOnDesktop rememberAs="rec-page">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                <SelectField label="Page size" value={paper.page} onChange={(page) => setPaperValue({ page: page as PageSizeId })} options={Object.entries(PAGE_SIZES).map(([value, item]) => ({ value, label: item.label }))} />
                <SelectField label="Orientation" value={landscape ? 'landscape' : 'portrait'} onChange={(value) => { setLandscapeFor((all) => ({ ...all, [def.id]: value === 'landscape' })); setIndex(0); }} options={[{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
              </div>
              <div className="space-y-2">
                <Slider label="Margin" value={paper.margin} min={4} max={30} step={1} onChange={(margin) => setPaperValue({ margin })} />
                <Toggle label="Binding edge" checked={Boolean(paper.binding)} onChange={(binding) => setPaperValue({ binding })} hint={landscape ? 'Adds 12 mm at the top for spiral or wire binding' : 'Adds 12 mm on the left for punch holes or a file'} />
                {paper.margin < 5 && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Many home printers cannot print closer than about 5 mm to the edge. Use 5 mm or more to be safe.</p>}
              </div>
            </div>
          </MakerSection>

          <ToolNotes folded items={[
            canSave(def.id) ? 'What you type is printed on the sheet and kept in this browser only, so a refresh does not lose it. Start again removes it.' : 'What you type is printed on the sheet. It is not saved, so download or print before you leave the page.',
            'The name, logo and look are saved on this device only if you tick Remember.',
            'Print uses the page shown, at 100% scale. For several pages, download the PDF and print it at Actual size.',
            family.note ?? "These sheets help you keep records; check your own rules and your vet's or accountant's advice where it matters.",
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${short(PAGE_SIZES[paper.page].label)} ${current.width > current.height ? 'landscape' : 'portrait'}`}
            page={{ index: Math.min(index, pages.length - 1), count: pages.length, onChange: setIndex }}
            actions={(
              <MakerActions
                onDownload={() => void download()}
                busy={busy}
                pages={pages.length}
                onPrint={() => printAs(def.id.replace(/-printable$/, ''))}
                share={<ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await makePdf(); return toFile(blob, name); }} />}
              />
            )}
            fullView={<SheetPreview sheet={current} id="rec-full" pageLabel={null} fitHeight="calc(100vh - 4.5rem)" />}
            extras={<><PrintCreditToggle compact /><ClearSavedButton compact slim onClear={startAgain} />{message && <p role="status" className="w-full text-xs text-slate-700">{message}</p>}</>}
          >
            <div id="rec-print" className="mx-auto w-full max-w-3xl">
              <SheetPreview sheet={current} id="rec-svg" pageLabel={null} desktopHeight={PREVIEW_HEIGHT} />
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default RecordSheets;
