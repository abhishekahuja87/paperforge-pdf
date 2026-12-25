import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileUp } from 'lucide-react';
import { SelectField } from '../../common/CalcKit';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Slider, Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerActions, MakerPreview, iconButton } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { choiceButton } from '../paper/StylePicker';
import { PAGE_SIZES, type PageSizeId } from '../../../lib/paper/types';
import { alignmentDeck, buildPages, gridFor, mirrorAxis, type PageSpec } from '../../../lib/flashcards/layout';
import { parseCards, parseTable } from '../../../lib/flashcards/parse';
import { buildFlashPdf } from '../../../lib/flashcards/pdf';
import { drawPage } from '../../../lib/flashcards/render';
import { DEFAULT_FLASH, FONT_STACKS, LAYOUTS, MAX_CARDS, SAMPLE_DECK, STARTER_DECKS, SWATCHES, pageDims, type FlashSettings, type FontFamily } from '../../../lib/flashcards/types';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { useSavedSettings } from '../../../lib/persist/useSavedSettings';
import { printAs } from '../../../lib/pdf/printName';

const PREVIEW_PX_PER_MM = 3;

/**
 * One page drawn on a canvas. Used twice: in the live preview (full width of the panel) and in the full-screen view
 * (as tall as the screen allows). `fit` is the height to fit, as CSS, or the panel width when it is not given.
 */
const CanvasPage: React.FC<{ page: PageSpec | undefined; settings: FlashSettings; fit?: string }> = ({ page, settings, fit }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const dims = pageDims(settings);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !page) return;
    canvas.width = Math.round(dims.w * PREVIEW_PX_PER_MM);
    canvas.height = Math.round(dims.h * PREVIEW_PX_PER_MM);
    drawPage(ctx, page, settings, PREVIEW_PX_PER_MM);
  }, [page, settings, dims.w, dims.h]);
  const width = fit ? `min(100%, calc(${fit} * ${(dims.w / dims.h).toFixed(4)}))` : '100%';
  return <canvas ref={ref} role="img" aria-label="Preview of the current page" className="mx-auto block h-auto bg-white" style={{ width, aspectRatio: `${dims.w} / ${dims.h}`, boxShadow: '0 1px 6px rgba(15, 23, 42, 0.28)' }} />;
};

const Swatches: React.FC<{ label: string; value: string; onChange: (value: string) => void }> = ({ label, value, onChange }) => (
  <div>
    <span className="block text-xs font-semibold text-slate-700">{label}</span>
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {SWATCHES.map((swatch) => (
        <button key={swatch.value} type="button" title={swatch.label} aria-label={swatch.label} aria-pressed={value === swatch.value} onClick={() => onChange(swatch.value)} className={`h-9 w-9 rounded-full border-2 transition ${value === swatch.value ? 'border-orange-600 ring-2 ring-orange-200' : 'border-slate-200 hover:border-slate-400'}`} style={{ background: swatch.value }} />
      ))}
    </div>
  </div>
);

export const FlashcardMaker: React.FC = () => {
  // The deck and the layout are kept in this browser, so a refresh does not wipe them. Start again goes back to the sample deck.
  const [kept, setKept, clearKept] = useSavedSettings<{ text: string; settings: FlashSettings; hasHeader: boolean }>('mdu_saved_flashcards_v1', () => ({ text: SAMPLE_DECK, settings: DEFAULT_FLASH, hasHeader: false }));
  const { text, hasHeader } = kept;
  const settings: FlashSettings = { ...DEFAULT_FLASH, ...kept.settings };
  const setText = (value: string) => setKept((current) => ({ ...current, text: value }));
  const setHasHeader = (value: boolean) => setKept((current) => ({ ...current, hasHeader: value }));
  const setSettings = (next: (current: FlashSettings) => FlashSettings) => setKept((current) => ({ ...current, settings: next({ ...DEFAULT_FLASH, ...current.settings }) }));
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  /** The cards before a ready deck replaced them, so one tap brings them back. */
  const [undoText, setUndoText] = useState<string | null>(null);

  const update = (patch: Partial<FlashSettings>) => { setSettings((current) => ({ ...current, ...patch })); setIndex(0); };
  const parsed = useMemo(() => parseCards(text), [text]);
  const pages = useMemo(() => buildPages(parsed.cards, settings), [parsed.cards, settings]);
  const grid = useMemo(() => gridFor(settings), [settings]);
  const dims = pageDims(settings);
  const current = pages[Math.min(index, Math.max(0, pages.length - 1))];
  const duplex = settings.mode !== 'fold';
  const axis = mirrorAxis(settings);
  const cardSize = `${Math.round(grid.cardW)} × ${Math.round(grid.cardH)} mm`;
  const sheets = duplex ? pages.length / 2 : pages.length;

  const sideLabel = current?.kind === 'back' ? 'Back' : current?.kind === 'fold' ? 'Folded cards' : 'Front';
  const paperSheets = sheets % 1 === 0 ? sheets : Math.ceil(sheets);
  const modeLabel = settings.mode === 'long' ? 'Two-sided, long edge' : settings.mode === 'short' ? 'Two-sided, short edge' : 'One-sided, fold';
  const layoutLabel = `${settings.cols} × ${settings.rows} per page · ${cardSize}`;

  const makePdf = async (cards = parsed.cards): Promise<Blob> => pdfBlob(await buildFlashPdf(buildPages(cards, settings), settings, (fraction) => setBusy(fraction)));

  const download = async (cards = parsed.cards, name = generateFileName('flashcards', 'pdf')) => {
    setMessage('');
    setBusy(0);
    try {
      saveBlob(await makePdf(cards), name);
    } catch {
      setMessage('Could not build the PDF. Try fewer cards or a smaller page size and try again.');
    } finally {
      setBusy(null);
    }
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    const content = await file.text();
    const converted = /\.(csv|tsv)$/i.test(file.name) ? parseTable(content, hasHeader) : content;
    setText(converted);
    setIndex(0);
    if (fileRef.current) fileRef.current.value = '';
  };

  const flipHelp = settings.mode === 'long'
    ? `In the print window choose double-sided and "flip on long edge". The back pages are mirrored ${axis === 'x' ? 'left to right' : 'top to bottom'} so each answer lands behind its question.`
    : settings.mode === 'short'
      ? `In the print window choose double-sided and "flip on short edge". The back pages are mirrored ${axis === 'x' ? 'left to right' : 'top to bottom'} so each answer lands behind its question.`
      : 'Print one-sided. Each card has the question on the left and the answer on the right with a dashed fold line. Cut out, fold and glue or tape.';

  return (
    <section className="mx-auto min-w-0">
      {/* Print: only the page shown, at its real size (the PDF has every page and is the way to print two-sided). */}
      <style>{`@media print { html, body { margin: 0 !important; } body * { visibility: hidden !important; } #flash-print, #flash-print * { visibility: visible !important; } #flash-print { position: fixed; left: 0; top: 0; width: ${dims.w}mm !important; max-width: none !important; } #flash-print canvas { width: ${dims.w}mm !important; height: ${dims.h}mm !important; box-shadow: none !important; border-radius: 0 !important; } @page { size: ${dims.w}mm ${dims.h}mm; margin: 0; } }`}</style>
      {/* Same layout as the printable makers: numbered sections on the left, the sticky preview on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Your cards" summary={`${parsed.cards.length} cards`} openAlways openOnDesktop rememberAs="flash-cards">
            <p className="text-[11px] text-slate-500">One card per line: front, then back, split with a bar (|), a tab or ::. Use \n for a line break inside a side. Any language works.</p>
            <div role="group" aria-label="Ready decks" className="mb-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-700">Ready decks:</span>
              {STARTER_DECKS.map((deck) => (
                <button key={deck.id} type="button" onClick={() => { setUndoText(text); setText(deck.text); setIndex(0); }} className="min-h-8 rounded-full border border-slate-300 bg-white px-3 text-[11px] font-semibold text-slate-800 hover:bg-slate-50">{deck.label}</button>
              ))}
              {undoText !== null && <button type="button" onClick={() => { setText(undoText); setUndoText(null); setIndex(0); }} className="min-h-8 rounded-full border border-orange-300 bg-orange-50 px-3 text-[11px] font-semibold text-orange-900">Undo, bring my cards back</button>}
            </div>
            <textarea value={text} rows={8} onChange={(event) => { setText(event.target.value); setIndex(0); }} aria-label="Cards, one per line" className={`${fieldClass} font-mono`} placeholder={'Question | Answer'} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-600">{parsed.cards.length} cards{parsed.noBack > 0 ? ` · ${parsed.noBack} with no back side` : ''}{parsed.truncated ? ` · only the first ${MAX_CARDS} are used` : ''}</p>
              <div className="flex flex-wrap items-center gap-3">
                <Toggle label="First row is a header" checked={hasHeader} onChange={setHasHeader} />
                <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"><FileUp className="h-4 w-4" aria-hidden="true" />Import CSV, TSV or text</button>
              </div>
              <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/plain,text/csv" className="hidden" aria-label="Import a deck file" onChange={(event) => void importFile(event.target.files?.[0])} />
            </div>
          </MakerSection>

          <MakerSection step={2} title="Page and card size" summary={layoutLabel} openOnDesktop rememberAs="flash-page">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                <SelectField label="Page size" value={settings.page} onChange={(page) => update({ page: page as PageSizeId })} options={Object.entries(PAGE_SIZES).map(([value, item]) => ({ value, label: item.label }))} />
                <SelectField label="Orientation" value={settings.landscape ? 'landscape' : 'portrait'} onChange={(value) => update({ landscape: value === 'landscape' })} options={[{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">Cards per page</p>
                <div className="flex flex-wrap gap-1.5">
                  {LAYOUTS.map((layout) => (
                    <button key={layout.label} type="button" aria-pressed={settings.cols === layout.cols && settings.rows === layout.rows} onClick={() => update({ cols: layout.cols, rows: layout.rows })} className={choiceButton(settings.cols === layout.cols && settings.rows === layout.rows)}>{layout.label}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Columns" value={settings.cols} min={1} max={5} step={1} unit="" onChange={(cols) => update({ cols })} />
                <Slider label="Rows" value={settings.rows} min={1} max={8} step={1} unit="" onChange={(rows) => update({ rows })} />
                <Slider label="Page margin" value={settings.margin} min={4} max={25} step={1} onChange={(margin) => update({ margin })} />
                <Slider label="Gap between cards" value={settings.gap} min={0} max={10} step={1} onChange={(gap) => update({ gap })} />
              </div>
              <p className="text-[11px] text-slate-500">Each card is {cardSize}{settings.mode === 'fold' ? ' when folded open (half that wide when folded shut)' : ''}.</p>
            </div>
          </MakerSection>

          <MakerSection step={3} title="How you will print" summary={modeLabel} openOnDesktop rememberAs="flash-print">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <ChoiceButtons label="Printing" value={settings.mode} onChange={(mode) => update({ mode: mode as FlashSettings['mode'] })} options={[{ value: 'long', label: 'Two-sided, long edge' }, { value: 'short', label: 'Two-sided, short edge' }, { value: 'fold', label: 'One-sided, fold' }]} />
              <p className="text-[11px] text-slate-600">{flipHelp}</p>
              {duplex && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-800">Test your printer first</p>
                  <p className="mt-1 text-[11px] text-slate-500">Print this one-sheet test with the same settings and hold it to the light: every FRONT n should sit behind BACK n. If not, switch between the two flip options.</p>
                  <button type="button" disabled={busy !== null} onClick={() => void download(alignmentDeck(grid.perPage), 'flashcards-alignment-test.pdf')} className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"><Download className="h-4 w-4" aria-hidden="true" />Download alignment test (2 pages)</button>
                </div>
              )}
            </div>
          </MakerSection>

          <MakerSection step={4} title="Look" summary={`${FONT_STACKS[settings.font].label} · up to ${settings.maxFont} pt`} openOnDesktop rememberAs="flash-look">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">Font</p>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Font">
                  {(Object.keys(FONT_STACKS) as FontFamily[]).map((font) => <button key={font} type="button" aria-pressed={settings.font === font} onClick={() => update({ font })} className={choiceButton(settings.font === font)}>{FONT_STACKS[font].label}</button>)}
                </div>
              </div>
              <Slider label="Largest text size" value={settings.maxFont} min={10} max={60} step={1} unit="pt" onChange={(maxFont) => update({ maxFont })} />
              <p className="text-[11px] text-slate-500">Text shrinks automatically so long answers still fit on the card.</p>
              <Swatches label="Front colour" value={settings.frontColor} onChange={(frontColor) => update({ frontColor })} />
              <Swatches label="Back colour" value={settings.backColor} onChange={(backColor) => update({ backColor })} />
            </div>
          </MakerSection>

          <MakerSection step={5} title="Cutting and labels" summary={[settings.guides === 'lines' ? 'Dashed lines' : settings.guides === 'ticks' ? 'Corner ticks' : 'No guides', settings.numbers ? 'numbered' : '', settings.label.trim() ? `"${settings.label.trim()}"` : ''].filter(Boolean).join(' · ')} openOnDesktop rememberAs="flash-extras">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <ChoiceButtons label="Cutting guides" value={settings.guides} onChange={(guides) => update({ guides: guides as FlashSettings['guides'] })} options={[{ value: 'lines', label: 'Dashed lines' }, { value: 'ticks', label: 'Corner ticks' }, { value: 'none', label: 'None' }]} />
              <Toggle label="Number the cards" checked={settings.numbers} onChange={(numbers) => update({ numbers })} hint="Helps you put a dropped stack back in order" />
              <label className="block text-xs font-semibold text-slate-700">Deck name on each card (optional)
                <input type="text" maxLength={30} value={settings.label} onChange={(event) => update({ label: event.target.value })} className={fieldClass} />
              </label>
            </div>
          </MakerSection>

          <ToolNotes folded items={[
            'Print the PDF at Actual size or 100% with Fit to page off, or the card edges will shift.',
            'The Print button prints the page shown. For two-sided cards, download the PDF and print every page from it.',
            'Text is placed as high-resolution images (300 dpi), so any language your browser can display prints correctly.',
            'Your cards are not saved or sent anywhere. Start again puts back the sample deck.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={pages.length === 0 ? 'Add cards to see the preview' : `${sideLabel} · ${paperSheets} sheet${paperSheets === 1 ? '' : 's'} of paper`}
            page={{ index: Math.min(index, Math.max(0, pages.length - 1)), count: pages.length, onChange: setIndex }}
            actions={(
              <MakerActions
                onDownload={() => { if (pages.length) void download(); }}
                onPrint={() => printAs('flashcards', { base: settings.label, details: `page-${Math.min(index, Math.max(0, pages.length - 1)) + 1}` })}
                busy={busy !== null}
                pages={pages.length}
                share={<ShareFileButton iconOnly className={iconButton} getFile={async () => { setBusy(0); try { return toFile(await makePdf(), generateFileName('flashcards', 'pdf')); } finally { setBusy(null); } }} />}
              />
            )}
            fullView={<CanvasPage page={current} settings={settings} fit="calc(100vh - 4.5rem)" />}
            extras={<><PrintCreditToggle compact /><ClearSavedButton compact onClear={() => { clearKept(); setIndex(0); setMessage(''); }} />{busy !== null && <p role="status" className="w-full text-xs text-slate-700">Building {Math.round(busy * 100)}%</p>}{message && <p role="alert" className="w-full text-xs font-semibold text-red-700">{message}</p>}</>}
          >
            <div id="flash-print" className="mx-auto w-full" style={{ maxWidth: `calc((100vh - 17rem) * ${(dims.w / dims.h).toFixed(4)})` }}>
              <CanvasPage page={current} settings={settings} />
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default FlashcardMaker;
