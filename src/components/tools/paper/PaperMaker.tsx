import React, { useMemo, useRef, useState } from 'react';
import { AdvancedOptions } from '../../common/AdvancedOptions';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FolderOpen, Save } from 'lucide-react';
import { SelectField } from '../../common/CalcKit';
import { ChoiceButtons, CopyButton, fieldClass } from '../../common/FieldKit';
import { buildSheet, hasBackSide } from '../../../lib/paper/geometry';
import { buildPaperPdf } from '../../../lib/paper/pdf';
import { forStyle, parseSettingsFile, serializeSettings } from '../../../lib/paper/settings';
import { encodeShare, decodeShare } from '../../../lib/paper/share';
import { DEFAULT_SETTINGS, HEADER_LABELS, MARGIN_COLORS, PAGE_SIZES, STORY_RATIOS, STYLES, canTwoUp, type HeaderField, type MarginColor, type PaperSettings, type PaperStyle } from '../../../lib/paper/types';
import { SheetPreview } from './SheetPreview';
import { Slider, Toggle } from '../../common/PanelKit';
import { LINE_LABEL, LinePicker, StylePicker, choiceButton } from './StylePicker';
import { MakerSection } from '../../common/MakerSection';
import { ONE_SCREEN_HEIGHT, useToolTrial } from '../../../lib/ui/pageWidth';
import { MakerStepNav, MakerStepsProvider, useWide } from '../../common/MakerSteps';
import { CompactContext, compactLabel, compactRow, compactSelect } from '../../common/compact';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerActions, MakerPreview, PREVIEW_HEIGHT, iconButton } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { kindLinkState, showPreviewSoon, useShowPreviewOnArrival } from '../../../lib/ui/makerScroll';
import { resolveTheme } from '../../../lib/paper/style';
import { FONTS, THEMES } from '../../../lib/records/theme';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { useSavedLook } from '../../../lib/persist/useSavedLook';
import { printAs } from '../../../lib/pdf/printName';

const presetButtons = (compact: boolean, spacings: { label: string; value: number }[], current: number, onPick: (value: number) => void) => compact ? (
  <label className={compactRow}><span className={compactLabel}>Preset</span>
    <select value={spacings.find((item) => item.value === current)?.label ?? ''} onChange={(event) => { const item = spacings.find((s) => s.label === event.target.value); if (item) onPick(item.value); }} className={compactSelect}>
      {!spacings.some((item) => item.value === current) && <option value="">Your own</option>}
      {spacings.map((item) => <option key={item.label} value={item.label}>{item.label}</option>)}
    </select>
  </label>
) : (
  <div className="flex flex-wrap gap-1.5">
    {spacings.map((item) => (
      <button key={item.label} type="button" aria-pressed={current === item.value} onClick={() => onPick(item.value)} className={choiceButton(current === item.value)}>{item.label}</button>
    ))}
  </div>
);

/** What is kept in this browser: how the sheet looks. Margins and orientation are not kept, because some paper styles start with their own. */
const LOOK_KEYS = ['page', 'binding', 'bindingAlternate', 'tone', 'theme', 'font', 'weight', 'header', 'headerFields', 'stamp'] as const;

/** Small outlined buttons for the settings file row. */
const smallButton = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50';

/** "A4 (210 × 297 mm)" becomes "A4", for one-line section summaries. */
const short = (label: string): string => label.replace(/\s*\(.*\)\s*$/, '');

/** One line describing the chosen style's main setting, shown while section 2 is closed. */
const styleLine = (s: PaperSettings): string => {
  switch (s.style) {
    case 'dot': return `${s.dot.spacing} mm apart · ${s.dot.size} dots`;
    case 'graph': return `${s.graph.size} mm squares${s.graph.major ? ` · darker every ${s.graph.major}` : ''}`;
    case 'lined': return `${s.lined.spacing} mm lines${s.lined.marginLine ? ' · margin line' : ''}`;
    case 'cornell': return `Cue column ${s.cornell.cuePercent}% · ${s.cornell.body} notes`;
    case 'isometric': return `${s.isometric.pitch} mm ${s.isometric.mode}`;
    case 'music': return s.music.mode === 'tab' ? 'Guitar TAB' : '5-line staff';
    case 'hex': return `${s.hex.radius} mm · ${s.hex.orientation} top`;
    case 'calligraphy': return `${s.calligraphy.slant}° slant · x-height ${s.calligraphy.xHeight} mm`;
    case 'crossstitch': return `${s.crossstitch.count} count`;
    case 'storyboard': return `${s.storyboard.cols} × ${s.storyboard.rows} panels · ${s.storyboard.ratio}`;
    case 'tracker': return `${s.tracker.rows} habits · ${s.tracker.days} days`;
    default: return '';
  }
};

/** The address each paper style opens on. Styles without a page of their own open on the main maker. */
const STYLE_PAGES: Partial<Record<PaperStyle, string>> = {
  dot: '/dot-grid-paper-generator', graph: '/graph-paper-generator', cornell: '/cornell-notes-template',
  hex: '/hexagon-graph-paper-generator', calligraphy: '/calligraphy-practice-sheet-generator', crossstitch: '/cross-stitch-pattern-grid-generator',
};
const MAIN_PAGE = '/printable-paper-maker';
const CompactColumns: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="columns-2 gap-2.5 [&>*]:mb-2.5 [&>*]:break-inside-avoid">{children}</div>;

/** What a page change carries over, so picking another paper keeps the page size, count and orientation already chosen. */
interface Carry { style: PaperStyle; page: PaperSettings['page']; pages: number; landscape: boolean; binding: boolean; bindingAlternate: boolean }

/** One paper maker. Every paper style has an address; picking a style goes to its address, and the heading, guide and FAQ on the page match it. */
export const PaperMaker: React.FC<{ initialStyle?: PaperStyle }> = ({ initialStyle }) => {
  const location = useLocation();
  const trial = useToolTrial();
  const oneScreen = trial !== 'today';
  const wide = useWide();
  const compact = trial === 'print' && wide;
  const navigate = useNavigate();
  // Print window: each section is half as wide (two columns of sections), so its rows go one under the other.
  // Print window: two columns of sections inside the scrolling box (a box of its own, so the columns never spill sideways).
  const OptionsWrap = compact ? CompactColumns : React.Fragment;
  const oneCol = compact || (trial === 'icons' && wide);
  const twoCol = compact ? 'space-y-2' : oneCol ? 'space-y-3' : 'grid items-start gap-x-6 gap-y-3 md:grid-cols-2';
  const arrivedByLink = typeof window !== 'undefined' && decodeShare(window.location.hash) !== null;
  // Page size, colour, font, line weight, binding and header are kept in this browser; a shared link always wins.
  const [settings, setSettings, clearLook] = useSavedLook<PaperSettings, (typeof LOOK_KEYS)[number]>('mdu_saved_paper_look_v1', () => {
    const shared = typeof window !== 'undefined' ? decodeShare(window.location.hash) : null;
    if (shared) return shared;
    const carry = (location.state as { carry?: Carry } | null)?.carry;
    const base = carry ? { ...DEFAULT_SETTINGS, page: carry.page, pages: carry.pages, landscape: carry.landscape, binding: carry.binding, bindingAlternate: carry.bindingAlternate } : DEFAULT_SETTINGS;
    return forStyle(base, carry?.style ?? initialStyle ?? DEFAULT_SETTINGS.style);
  }, LOOK_KEYS, !arrivedByLink);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Quick starts belong to the paper style that is chosen, so picking one never changes the style.
  const update = (patch: Partial<PaperSettings>) => setSettings((current) => ({ ...current, ...patch }));
  const sheet = useMemo(() => buildSheet(settings, hasBackSide(settings) ? side : 'front'), [settings, side]);
  const margins = settings.margins;
  const tightMargin = Math.min(margins.top, margins.bottom, margins.left, margins.right) < 5;
  const isCornell = settings.style === 'cornell';
  const headerApplies = settings.style !== 'cornell' && settings.style !== 'tracker';
  const shareLink = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}#${encodeShare(settings)}` : '';
  const twoUpOk = canTwoUp(settings);
  /** The paper in words beside Live preview, for example "A4 portrait". */
  const sizeLabel = `${short(PAGE_SIZES[settings.page].label)} ${sheet.width > sheet.height ? 'landscape' : 'portrait'}${settings.twoUp && twoUpOk ? ' · two A5' : ''}`;
  useShowPreviewOnArrival('paper-print');
  const styleLabel = STYLES.find((item) => item.id === settings.style)?.label ?? 'Paper';
  const styleSummary = styleLine(settings);
  const themeId = resolveTheme({ tone: settings.tone, theme: settings.theme, font: settings.font }).id;
  const lookSummary = `${THEMES[themeId]?.label ?? 'Gray'} · ${short(FONTS[settings.font ?? 'sans']?.label ?? 'Sans')} · ${LINE_LABEL[settings.weight].toLowerCase()} lines`;
  const evenMargin = [12, 6, 0].includes(margins.top) && margins.top === margins.bottom && margins.top === margins.left && margins.top === margins.right ? String(margins.top) : 'custom';
  const pageSummary = `${settings.pages} ${settings.pages === 1 ? 'page' : 'pages'} · ${short(PAGE_SIZES[settings.page].label)} ${settings.landscape ? 'landscape' : 'portrait'} · ${evenMargin === 'custom' ? 'custom' : `${evenMargin} mm`} margins${settings.holes !== 'none' ? ` · ${settings.holes} holes` : ''}`;
  const extrasSummary = [settings.header && headerApplies ? 'Header' : '', settings.stamp.text.trim() ? `"${settings.stamp.text.trim()}"` : '', settings.twoUp && twoUpOk ? 'Two A5 on A4' : ''].filter(Boolean).join(' · ') || 'Optional';

  const setMargin = (key: keyof PaperSettings['margins'], value: number) => update({ margins: { ...margins, [key]: value } });
  const toggleField = (field: HeaderField) => update({ headerFields: settings.headerFields.includes(field) ? settings.headerFields.filter((item) => item !== field) : [...settings.headerFields, field] });

  /** Builds the PDF and its file name; Save and Share both use it, so they always give the same file. */
  const makePdf = async (): Promise<{ blob: Blob; name: string }> => ({ blob: pdfBlob(await buildPaperPdf(settings)), name: generateFileName('paper', 'pdf', { details: `${settings.style}-${settings.page}${settings.pages > 1 ? `-${settings.pages}pages` : ''}` }) });

  const download = async () => {
    setBusy(true);
    setMessage('');
    try {
      const { blob, name } = await makePdf();
      saveBlob(blob, name);
    } catch {
      setMessage('Could not build the PDF. Try fewer pages or a larger spacing, then try again.');
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = () => {
    const url = URL.createObjectURL(new Blob([serializeSettings(settings)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = generateFileName('paper-settings', 'json');
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const loadSettings = async (file: File | undefined) => {
    if (!file) return;
    const loaded = parseSettingsFile(await file.text());
    setMessage(loaded ? 'Settings loaded.' : 'That file is not a paper settings file.');
    if (loaded) setSettings(loaded);
    if (fileRef.current) fileRef.current.value = '';
  };

  // Print window trial: the paper is a drop-down, so picking one goes to its page the same way the paper cards do.
  const pickStyle = (id: PaperStyle) => {
    const target = STYLE_PAGES[id] ?? MAIN_PAGE;
    if (target === location.pathname) { setSettings((current) => forStyle(current, id)); showPreviewSoon('paper-print'); return; }
    const carry: Carry = { style: id, page: settings.page, pages: settings.pages, landscape: settings.landscape, binding: settings.binding, bindingAlternate: settings.bindingAlternate };
    navigate(target, { state: kindLinkState(carry), replace: true });
  };

  return (
    <section className="mx-auto min-w-0">
      <style>{`@media print { html, body { margin: 0 !important; height: ${sheet.height}mm !important; max-height: ${sheet.height}mm !important; overflow: hidden !important; } body * { visibility: hidden !important; } #paper-print, #paper-print * { visibility: visible !important; } #paper-print { position: fixed; left: 0; top: 0; width: ${sheet.width}mm !important; height: ${sheet.height}mm !important; box-shadow: none !important; border: 0 !important; } #paper-print svg { width: ${sheet.width}mm !important; height: ${sheet.height}mm !important; max-height: none !important; } @page { size: ${sheet.width}mm ${sheet.height}mm; margin: 0; } }`}</style>

      {/* Same layout as the planner: options in the wide left column (sections in two columns on a computer), the
          sticky preview on the right. On a phone the preview comes first and only step 1 starts open. */}
      <CompactContext.Provider value={compact}>
      <MakerStepsProvider mode={trial === 'columns' || trial === 'icons' ? 'stepped' : trial === 'single' ? 'single' : 'off'}>
      <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${trial === 'icons' ? 'lg:grid-cols-[5.5rem_minmax(0,24rem)_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]'} ${trial === 'columns' ? 'xl:grid-cols-[15rem_minmax(0,1fr)_minmax(0,26rem)]' : ''} ${oneScreen ? `${ONE_SCREEN_HEIGHT} lg:scroll-mt-[4.5rem]` : ''} print:m-0 print:block print:h-0 print:overflow-hidden`}>
        {trial === 'columns' && <MakerStepNav variant="list" className="hidden self-start xl:block xl:order-0" />}
        {trial === 'icons' && <MakerStepNav variant="rail" className="hidden self-start lg:block lg:order-0" />}
        <div className={`${compact ? 'order-2 min-w-0' : optionsColumn} ${oneScreen ? 'lg:overflow-y-auto lg:overscroll-contain lg:pr-1' : ''}`}>
          <OptionsWrap>
          {trial === 'columns' && <MakerStepNav variant="tabs" className="sticky top-0 z-10 xl:hidden" />}
          <MakerSection step={1} title="Choose the paper" summary={styleLabel} openAlways openOnDesktop rememberAs="paper-what">
            {compact ? (
              <label className={compactRow}><span className={compactLabel}>Paper</span>
                <select value={settings.style} onChange={(event) => pickStyle(event.target.value as PaperStyle)} className={compactSelect}>
                  {STYLES.map((item) => <option key={item.id} value={item.id}>{item.label} ({item.hint})</option>)}
                </select>
              </label>
            ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {STYLES.map((item) => {
                const target = STYLE_PAGES[item.id] ?? MAIN_PAGE;
                const carry: Carry = { style: item.id, page: settings.page, pages: settings.pages, landscape: settings.landscape, binding: settings.binding, bindingAlternate: settings.bindingAlternate };
                const on = settings.style === item.id;
                return (
                  <Link
                    key={item.id}
                    to={target}
                    state={kindLinkState(carry)}
                    replace
                    aria-current={on ? 'true' : undefined}
                    onClick={(event) => {
                      // Same address: just switch the paper here, without reloading the page.
                      if (target === location.pathname) { event.preventDefault(); setSettings((current) => forStyle(current, item.id)); showPreviewSoon('paper-print'); }
                    }}
                    className={`rounded-lg border px-3 py-2 text-left transition ${on ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                  >
                    <span className="block text-xs font-bold text-slate-900">{item.label}</span>
                    <span className="block text-[11px] text-slate-500">{item.hint}</span>
                  </Link>
                );
              })}
            </div>
            )}
          </MakerSection>

          <MakerSection step={2} title={`${styleLabel} settings`} summary={styleSummary} openOnDesktop rememberAs="paper-style">
            <div className={twoCol}>
            {settings.style === 'dot' && (<>
              {presetButtons(compact, [{ label: 'Compact 3.5 mm', value: 3.5 }, { label: 'Standard 5 mm', value: 5 }, { label: 'Wide 7 mm', value: 7 }], settings.dot.spacing, (spacing) => update({ dot: { ...settings.dot, spacing } }))}
              <Slider label="Dot spacing" value={settings.dot.spacing} min={2} max={15} step={0.5} onChange={(spacing) => update({ dot: { ...settings.dot, spacing } })} />
              <ChoiceButtons label="Dot size" value={settings.dot.size} onChange={(size) => update({ dot: { ...settings.dot, size: size as 'fine' | 'medium' | 'bold' } })} options={[{ value: 'fine', label: 'Fine' }, { value: 'medium', label: 'Medium' }, { value: 'bold', label: 'Bold' }]} />
            </>)}
            {settings.style === 'graph' && (<>
              {presetButtons(compact, [{ label: '2.5 mm', value: 2.5 }, { label: '5 mm', value: 5 }, { label: '10 mm', value: 10 }], settings.graph.size, (size) => update({ graph: { ...settings.graph, size } }))}
              <Slider label="Square size" value={settings.graph.size} min={1.5} max={25} step={0.5} onChange={(size) => update({ graph: { ...settings.graph, size } })} />
              <ChoiceButtons label="Darker line every" value={String(settings.graph.major)} onChange={(value) => update({ graph: { ...settings.graph, major: value === '0' ? 0 : value === '10' ? 10 : 5 } })} options={[{ value: '0', label: 'Off' }, { value: '5', label: 'Every 5th' }, { value: '10', label: 'Every 10th' }]} />
              <Toggle label="Draw x and y axes through the middle" checked={settings.graph.axes} onChange={(axes) => update({ graph: { ...settings.graph, axes } })} hint="Handy for plotting graphs" />
            </>)}
            {settings.style === 'lined' && (<>
              {presetButtons(compact, [{ label: 'Narrow 6.35 mm', value: 6.35 }, { label: 'College 7.1 mm', value: 7.1 }, { label: 'Wide 8.7 mm', value: 8.7 }], settings.lined.spacing, (spacing) => update({ lined: { ...settings.lined, spacing } }))}
              <Slider label="Line spacing" value={settings.lined.spacing} min={4} max={15} step={0.1} onChange={(spacing) => update({ lined: { ...settings.lined, spacing } })} />
              <Toggle label="Margin line on the left" checked={settings.lined.marginLine} onChange={(marginLine) => update({ lined: { ...settings.lined, marginLine } })} />
              {settings.lined.marginLine && <ChoiceButtons label="Margin line colour" value={settings.lined.marginColor} onChange={(marginColor) => update({ lined: { ...settings.lined, marginColor: marginColor as MarginColor } })} options={(Object.keys(MARGIN_COLORS) as MarginColor[]).map((id) => ({ value: id, label: MARGIN_COLORS[id].label }))} />}
              <Toggle label="Dotted midline between lines" checked={settings.lined.midline} onChange={(midline) => update({ lined: { ...settings.lined, midline } })} hint="A guide for the height of small letters when practising handwriting" />
            </>)}
            {settings.style === 'cornell' && (<>
              <Slider label="Cue column width" value={settings.cornell.cuePercent} min={15} max={40} step={1} unit="%" onChange={(cuePercent) => update({ cornell: { ...settings.cornell, cuePercent } })} />
              <Slider label="Summary box height" value={settings.cornell.summaryMm} min={20} max={90} step={1} onChange={(summaryMm) => update({ cornell: { ...settings.cornell, summaryMm } })} />
              <ChoiceButtons label="Notes area" value={settings.cornell.body} onChange={(body) => update({ cornell: { ...settings.cornell, body: body as 'lined' | 'dot' | 'plain' } })} options={[{ value: 'lined', label: 'Lined' }, { value: 'dot', label: 'Dot grid' }, { value: 'plain', label: 'Plain' }]} />
            </>)}
            {settings.style === 'isometric' && (<>
              {presetButtons(compact, [{ label: '5 mm', value: 5 }, { label: '8 mm', value: 8 }, { label: '10 mm', value: 10 }], settings.isometric.pitch, (pitch) => update({ isometric: { ...settings.isometric, pitch } }))}
              <Slider label="Grid pitch" value={settings.isometric.pitch} min={3} max={20} step={0.5} onChange={(pitch) => update({ isometric: { ...settings.isometric, pitch } })} />
              <ChoiceButtons label="Grid type" value={settings.isometric.mode} onChange={(mode) => update({ isometric: { ...settings.isometric, mode: mode as 'dots' | 'lines' } })} options={[{ value: 'dots', label: 'Dots' }, { value: 'lines', label: 'Lines' }]} />
              <ChoiceButtons label="Direction" value={settings.isometric.axis} onChange={(axis) => update({ isometric: { ...settings.isometric, axis: axis as 'vertical' | 'horizontal' } })} options={[{ value: 'vertical', label: 'Vertical axis (3D drawing)' }, { value: 'horizontal', label: 'Horizontal rows' }]} />
            </>)}
            {settings.style === 'music' && (<>
              <ChoiceButtons label="Music sheet type" value={settings.music.mode} onChange={(mode) => update({ music: { ...settings.music, mode: mode as 'staff' | 'tab' } })} options={[{ value: 'staff', label: '5-line staff' }, { value: 'tab', label: '6-line guitar TAB' }]} />
              <Slider label="Line spacing" value={settings.music.space} min={1.2} max={3} step={0.1} onChange={(space) => update({ music: { ...settings.music, space } })} />
              <Slider label="Space between staves" value={settings.music.gap} min={6} max={30} step={1} onChange={(gap) => update({ music: { ...settings.music, gap } })} />
              {settings.music.mode === 'staff' && <Toggle label="Leave space for the clef" checked={settings.music.clefSpace} onChange={(clefSpace) => update({ music: { ...settings.music, clefSpace } })} hint="Marks a clef box at the start of each staff; draw the clef by hand" />}
            </>)}
            {settings.style === 'hex' && (<>
              {presetButtons(compact, [{ label: 'Small 4 mm', value: 4 }, { label: '6 mm', value: 6 }, { label: 'Map 10 mm', value: 10 }], settings.hex.radius, (radius) => update({ hex: { ...settings.hex, radius } }))}
              <Slider label="Hexagon radius (centre to corner)" value={settings.hex.radius} min={3} max={20} step={0.5} onChange={(radius) => update({ hex: { ...settings.hex, radius } })} />
              <ChoiceButtons label="Orientation" value={settings.hex.orientation} onChange={(orientation) => update({ hex: { ...settings.hex, orientation: orientation as 'pointy' | 'flat' } })} options={[{ value: 'pointy', label: 'Pointy top' }, { value: 'flat', label: 'Flat top' }]} />
              <Toggle label="Dot in the centre of each hexagon" checked={settings.hex.centers} onChange={(centers) => update({ hex: { ...settings.hex, centers } })} hint="Useful for placing tokens or counting steps" />
            </>)}
            {settings.style === 'calligraphy' && (<>
              {presetButtons(compact, [{ label: 'Copperplate 55°', value: 55 }, { label: 'Spencerian 52°', value: 52 }, { label: 'Italic 8°', value: 82 }, { label: 'Vertical', value: 90 }], settings.calligraphy.slant, (slant) => update({ calligraphy: { ...settings.calligraphy, slant } }))}
              <Slider label="Slant angle from the baseline" value={settings.calligraphy.slant} min={0} max={90} step={1} unit="°" onChange={(slant) => update({ calligraphy: { ...settings.calligraphy, slant } })} />
              <Slider label="x-height (body of small letters)" value={settings.calligraphy.xHeight} min={2.5} max={10} step={0.5} onChange={(xHeight) => update({ calligraphy: { ...settings.calligraphy, xHeight } })} />
              <Slider label="Ascender height (in x-heights)" value={settings.calligraphy.ascender} min={1} max={4} step={0.25} unit="×" onChange={(ascender) => update({ calligraphy: { ...settings.calligraphy, ascender } })} />
              <Slider label="Descender depth (in x-heights)" value={settings.calligraphy.descender} min={1} max={4} step={0.25} unit="×" onChange={(descender) => update({ calligraphy: { ...settings.calligraphy, descender } })} />
              <Slider label="Space between lines of writing" value={settings.calligraphy.gap} min={0} max={15} step={0.5} onChange={(gap) => update({ calligraphy: { ...settings.calligraphy, gap } })} />
              <Toggle label="Slant guide lines" checked={settings.calligraphy.slantLines} onChange={(slantLines) => update({ calligraphy: { ...settings.calligraphy, slantLines } })} />
              {settings.calligraphy.slantLines && <Slider label="Distance between slant lines" value={settings.calligraphy.slantSpacing} min={4} max={30} step={1} onChange={(slantSpacing) => update({ calligraphy: { ...settings.calligraphy, slantSpacing } })} />}
            </>)}
            {settings.style === 'crossstitch' && (<>
              {presetButtons(compact, [{ label: 'Beads 5 mm', value: 5 }, { label: '11 count', value: 11 }, { label: '14 count', value: 14 }, { label: '16 count', value: 16 }, { label: '18 count', value: 18 }], settings.crossstitch.count, (count) => update({ crossstitch: { ...settings.crossstitch, count } }))}
              <Slider label="Stitches per inch (Aida count)" value={settings.crossstitch.count} min={5} max={32} step={1} unit="" onChange={(count) => update({ crossstitch: { ...settings.crossstitch, count } })} />
              <p className="text-[11px] text-slate-500">Each square is {Math.round((25.4 / settings.crossstitch.count) * 100) / 100} mm, the size of one stitch on this fabric count.</p>
              <Toggle label="Darker line every 10 squares" checked={settings.crossstitch.major} onChange={(major) => update({ crossstitch: { ...settings.crossstitch, major } })} hint="Makes counting stitches faster" />
              <Toggle label="Dashed centre lines" checked={settings.crossstitch.centerLines} onChange={(centerLines) => update({ crossstitch: { ...settings.crossstitch, centerLines } })} hint="Start stitching from the middle of the fabric" />
            </>)}
            {settings.style === 'storyboard' && (<>
              <ChoiceButtons label="Panel shape" value={settings.storyboard.ratio} onChange={(ratio) => update({ storyboard: { ...settings.storyboard, ratio: ratio as keyof typeof STORY_RATIOS } })} options={(Object.keys(STORY_RATIOS) as (keyof typeof STORY_RATIOS)[]).map((ratio) => ({ value: ratio, label: ratio }))} />
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Columns" value={settings.storyboard.cols} min={1} max={4} step={1} unit="" onChange={(cols) => update({ storyboard: { ...settings.storyboard, cols } })} />
                <Slider label="Rows" value={settings.storyboard.rows} min={1} max={5} step={1} unit="" onChange={(rows) => update({ storyboard: { ...settings.storyboard, rows } })} />
              </div>
              <Slider label="Note lines under each panel" value={settings.storyboard.memo} min={0} max={5} step={1} unit="" onChange={(memo) => update({ storyboard: { ...settings.storyboard, memo } })} />
              <Slider label="Gap between panels" value={settings.storyboard.gutter} min={3} max={12} step={1} onChange={(gutter) => update({ storyboard: { ...settings.storyboard, gutter } })} />
              <Toggle label="Number the panels" checked={settings.storyboard.numbers} onChange={(numbers) => update({ storyboard: { ...settings.storyboard, numbers } })} />
            </>)}
            {settings.style === 'tracker' && (<>
              <ChoiceButtons label="Days in the month" value={String(settings.tracker.days)} onChange={(value) => update({ tracker: { ...settings.tracker, days: Number(value) } })} options={[{ value: '28', label: '28' }, { value: '30', label: '30' }, { value: '31', label: '31' }]} />
              <Slider label="Number of habits or tasks" value={settings.tracker.rows} min={3} max={30} step={1} unit="rows" onChange={(rows) => update({ tracker: { ...settings.tracker, rows } })} />
              <label className="block text-xs font-semibold text-slate-700">Habit names (one per line, optional)
                <textarea value={settings.tracker.habits} rows={5} placeholder={'Drink water\nRead 20 pages\nExercise'} onChange={(event) => update({ tracker: { ...settings.tracker, habits: event.target.value } })} className={fieldClass} />
              </label>
            </>)}
            </div>
          </MakerSection>

          <MakerSection step={3} title="Pages, size and margins" summary={pageSummary} openOnDesktop rememberAs="paper-page">
            <div className={twoCol}>
              <div>
                <Slider label={settings.twoUp && twoUpOk ? 'Sheets in the PDF (2 pages each)' : 'Pages in the PDF'} value={settings.pages} min={1} max={50} step={1} unit="pages" onChange={(pages) => update({ pages })} />
                {!compact && <p className="mt-1 text-[11px] text-slate-500">A ready-to-print notebook or binder refill in one file.</p>}
              </div>
              <div className={compact ? 'space-y-2' : oneCol ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3 min-[380px]:grid-cols-2'}>
                <SelectField label="Page size" value={settings.page} onChange={(page) => update({ page: page as PaperSettings['page'] })} options={Object.entries(PAGE_SIZES).map(([value, item]) => ({ value, label: item.label }))} />
                <SelectField label="Orientation" value={settings.landscape ? 'landscape' : 'portrait'} onChange={(value) => update({ landscape: value === 'landscape' })} options={[{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
              </div>
              <div className="space-y-2">
                <ChoiceButtons label="Page margins" value={evenMargin} onChange={(size) => { if (size !== 'custom') update({ margins: { top: Number(size), bottom: Number(size), left: Number(size), right: Number(size) } }); }} options={[{ value: '12', label: 'Normal 12 mm' }, { value: '6', label: 'Narrow 6 mm' }, { value: '0', label: 'Edge to edge' }, { value: 'custom', label: 'Custom' }]} />
                <AdvancedOptions showLabel="Set each margin" hideLabel="Hide margins" defaultOpen={evenMargin === 'custom'}>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <Slider label="Top" value={margins.top} min={0} max={40} step={1} onChange={(v) => setMargin('top', v)} />
                    <Slider label="Bottom" value={margins.bottom} min={0} max={40} step={1} onChange={(v) => setMargin('bottom', v)} />
                    <Slider label="Left" value={margins.left} min={0} max={40} step={1} onChange={(v) => setMargin('left', v)} />
                    <Slider label="Right" value={margins.right} min={0} max={40} step={1} onChange={(v) => setMargin('right', v)} />
                  </div>
                </AdvancedOptions>
                {tightMargin && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">Many home printers cannot print closer than about 5 mm to the edge, so lines near the edge may be cut off. Use 5 mm or more to be safe.</p>}
              </div>
              <div className="space-y-2">
                {!compact && <p className="text-xs font-semibold text-slate-700">Binding and punch holes</p>}
                <ChoiceButtons label="Binding and punch holes" value={settings.holes !== 'none' ? settings.holes : settings.binding ? 'margin' : 'none'} onChange={(choice) => update(choice === 'none' ? { binding: false, bindingAlternate: false, holes: 'none' } : choice === 'margin' ? { binding: true, holes: 'none' } : { binding: true, holes: choice as PaperSettings['holes'] })} options={[{ value: 'none', label: 'None' }, { value: 'margin', label: 'Margin only' }, { value: '2', label: '2 holes' }, { value: '3', label: '3 holes' }, { value: '4', label: '4 holes' }]} />
                {!compact && <p className="text-[11px] text-slate-500">{settings.holes !== 'none' ? `Adds a 12 mm binding margin on the ${settings.landscape ? 'top' : 'left'} edge and draws punch-hole marks in it (${settings.holes === '3' ? '108 mm apart, US 3-ring' : '80 mm apart'}). Use the marks as a guide for your punch.` : settings.binding ? `Adds a 12 mm blank margin on the ${settings.landscape ? 'top' : 'left'} edge for a punch or spiral, with no marks.` : 'No extra binding margin.'}</p>}
                {settings.binding && <Toggle label="Printing on both sides of the paper?" checked={settings.bindingAlternate} onChange={(bindingAlternate) => update({ bindingAlternate })} hint="Turn on if you print front and back. The margin and marks then move to the other edge on even pages, so they line up when you flip the sheet." />}
              </div>
            </div>
          </MakerSection>

          <MakerSection step={4} title="Colour, font and lines" summary={lookSummary} openOnDesktop rememberAs="paper-look">
            <div>
              <StylePicker value={{ tone: settings.tone, theme: settings.theme, font: settings.font }} onChange={(patch) => update(patch)} beside={<LinePicker value={settings.weight} onChange={(weight) => update({ weight })} />} />
            </div>
          </MakerSection>

          <MakerSection step={5} title="Header, label and extras" summary={extrasSummary} openOnDesktop rememberAs="paper-extras">
            <div className={twoCol}>
              <div className="space-y-2">
                {headerApplies && <Toggle label="Add a header bar" checked={settings.header} onChange={(header) => update({ header })} />}
                {(settings.header || !headerApplies) && (
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(HEADER_LABELS) as HeaderField[]).filter((field) => !(isCornell && field !== 'page')).filter((field) => !(settings.style === 'tracker' && field !== 'page')).map((field) => (
                      <button key={field} type="button" aria-pressed={settings.headerFields.includes(field)} onClick={() => toggleField(field)} className={choiceButton(settings.headerFields.includes(field))}>{HEADER_LABELS[field]}</button>
                    ))}
                  </div>
                )}
                {isCornell && <p className="text-[11px] text-slate-500">Cornell notes always have Topic, Date and Subject lines. You can add a page number.</p>}
                {settings.pages > 1 && <Slider label="First page number" value={settings.startPage} min={1} max={500} step={1} unit="" onChange={(startPage) => update({ startPage })} />}
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Corner label (name, class or "Draft")
                  <input type="text" maxLength={40} value={settings.stamp.text} onChange={(event) => update({ stamp: { ...settings.stamp, text: event.target.value } })} className={fieldClass} />
                </label>
                {settings.stamp.text.trim() !== '' && <ChoiceButtons label="Label position" value={settings.stamp.corner} onChange={(corner) => update({ stamp: { ...settings.stamp, corner: corner as PaperSettings['stamp']['corner'] } })} options={[{ value: 'tl', label: 'Top left' }, { value: 'tr', label: 'Top right' }, { value: 'bl', label: 'Bottom left' }, { value: 'br', label: 'Bottom right' }]} />}
                <Toggle label="Two A5 pages on one A4 sheet" checked={settings.twoUp && twoUpOk} onChange={(twoUp) => update({ twoUp })} hint={twoUpOk ? 'Two copies side by side with a dashed cut line. Page numbers are not printed in this layout.' : 'Available when the page size is A5 in portrait.'} />
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 md:col-span-2">
                <CopyButton text={shareLink} label="Copy link to these settings" />
                <button type="button" onClick={saveSettings} className={smallButton}><Save className="h-4 w-4" aria-hidden="true" />Save settings</button>
                <button type="button" onClick={() => fileRef.current?.click()} className={smallButton}><FolderOpen className="h-4 w-4" aria-hidden="true" />Load settings</button>
                <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Load settings file" onChange={(event) => void loadSettings(event.target.files?.[0])} />
              </div>
            </div>
          </MakerSection>

          <ToolNotes folded items={[
            'Only the white sheet prints and exports. Nothing outside it is included.',
            'Print uses the sheet shown, at 100% scale. To print every page of a bundle, download the PDF and print it at Actual size.',
            'Printers add their own small unprintable border, so choose Actual size or 100% in the print window and turn off Fit to page.',
            'Copy link and Save settings keep your choices to use again; nothing is sent anywhere.',
          ]} />
          </OptionsWrap>
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={sizeLabel}
            controls={hasBackSide(settings) ? (
              <span className="flex gap-1" role="group" aria-label="Preview side">
                {(['front', 'back'] as const).map((value) => <button key={value} type="button" aria-pressed={side === value} onClick={() => setSide(value)} className={`h-8 rounded-md border px-2 text-[11px] font-semibold ${side === value ? 'border-orange-400 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700'}`}>{value === 'front' ? 'Front' : 'Back'}</button>)}
              </span>
            ) : undefined}
            actions={(
              <MakerActions
                onDownload={() => void download()}
                busy={busy}
                pages={settings.pages}
                onPrint={() => printAs('paper', { details: `${settings.style}-${settings.page}${settings.pages > 1 ? `-${settings.pages}pages` : ''}` })}
                share={<ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await makePdf(); return toFile(blob, name); }} />}
              />
            )}
            fullView={<SheetPreview sheet={sheet} id="paper-full" pageLabel={`Page ${settings.startPage + (side === 'back' ? 1 : 0)}`} fitHeight="calc(100vh - 4.5rem)" />}
            extras={<><PrintCreditToggle compact /><ClearSavedButton compact onClear={() => { clearLook(); setSettings(forStyle(DEFAULT_SETTINGS, initialStyle ?? DEFAULT_SETTINGS.style)); setMessage(''); }} />{message && <p role="status" className="w-full text-xs text-slate-700">{message}</p>}</>}
          >
            <div id="paper-print" className="mx-auto w-full max-w-xl">
              <SheetPreview sheet={sheet} id="paper-svg" pageLabel={`Page ${settings.startPage + (side === 'back' ? 1 : 0)}`} desktopHeight={trial === 'icons' ? 'calc(100vh - 21.75rem)' : PREVIEW_HEIGHT} />
            </div>
          </MakerPreview>
        </div>
      </div>
      </MakerStepsProvider>
      </CompactContext.Provider>
    </section>
  );
};

export default PaperMaker;
