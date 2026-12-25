import React, { useState } from 'react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { AdvancedOptions } from '../../common/AdvancedOptions';
import { Toggle } from '../../common/PanelKit';
import { FileDropZone } from '../../common/FileDropZone';
import { UploadNote } from '../../common/UploadNote';
import { PdfFileBar } from '../../common/PdfFileBar';
import { MainActionButton } from '../../common/MainActionButton';
import { SaveResult, StartOverButton } from '../../common/SaveResult';
import { useResultFile } from '../../../lib/useResultFile';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { generateFileName } from '../../../lib/pdf/naming';
import { bookletPlan, makeBooklet } from '../../../lib/more/booklet';
import { PAGE_SIZES, type PageSizeId } from '../../../lib/more/pageSize';
import { usePdfSource } from './usePdfSource';
import { MakerSection } from '../../common/MakerSection';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/pdfstarters.en.json';
import { MediaLayout, MediaPanel } from '../media/MediaLayout';

const PAPERS: PageSizeId[] = ['a4', 'a3', 'letter', 'legal', 'tabloid'];
/** Sheets per folded set. 0 = one booklet. Sets of 4 to 8 sheets fold flat on office paper. */
const SET_SIZES = ['0', '4', '5', '6', '8'];


/** Small picture of how a sheet becomes a booklet: two pages a side, folded in half, stapled along the fold. */
const FoldDiagram: React.FC = () => (
  <figure className="rounded-xl border border-slate-200 bg-slate-50 p-3">
    <svg viewBox="0 0 260 112" role="img" aria-label="A sheet with two pages on each side is folded in half along the middle and stapled on the fold" className="mx-auto h-auto w-full max-w-sm">
      <g fill="#fff" stroke="#94a3b8" strokeWidth="1.5">
        <rect x="8" y="14" width="124" height="80" rx="3" /><line x1="70" y1="14" x2="70" y2="94" strokeDasharray="4 3" />
      </g>
      <g fill="#475569" fontSize="11" fontFamily="system-ui, sans-serif" textAnchor="middle">
        <text x="39" y="58">8</text><text x="101" y="58">1</text><text x="70" y="108">Print both sides</text>
      </g>
      <path d="M142 54h28m-8-7 8 7-8 7" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#fff" stroke="#94a3b8" strokeWidth="1.5"><rect x="182" y="14" width="62" height="80" rx="3" /><rect x="186" y="18" width="62" height="80" rx="3" fill="#f8fafc" /></g>
      <g stroke="#c2410c" strokeWidth="2" strokeLinecap="round"><line x1="186" y1="38" x2="196" y2="38" /><line x1="186" y1="76" x2="196" y2="76" /></g>
      <g fill="#475569" fontSize="11" fontFamily="system-ui, sans-serif" textAnchor="middle"><text x="215" y="108">Fold and staple</text></g>
    </svg>
    <figcaption className="mt-1 text-center text-xs text-slate-500">Print both sides, flip on the short edge, fold in half and staple along the fold.</figcaption>
  </figure>
);

/** Put the pages of a PDF in booklet order, two to a sheet, to print double-sided and fold. No limit on pages or file size beyond your device. */
export const BookletMaker: React.FC = () => {
  const saved = useResultFile();
  const pdf = usePdfSource(() => saved.clear());
  const [paper, setPaper] = useState<PageSizeId>('a4');
  const [rightToLeft, setRightToLeft] = useState(false);
  const [gutter, setGutter] = useState('10');
  const [backCover, setBackCover] = useState(false);
  const [setSize, setSetSize] = useState('0');
  const [printer, setPrinter] = useState<'both' | 'one'>('both');
  const [reverseBacks, setReverseBacks] = useState(false);
  const [rotateBacks, setRotateBacks] = useState(false);
  // Quick start: a starter sets the main choices and shows as chosen only while they still match it.
  const starters = STARTERS.booklet;
  const pickStarter = (id: string) => { const st = starters.find((item) => item.id === id); if (!st) return; setPaper(st.paper as PageSizeId); setPrinter(st.printer as 'both' | 'one'); setRightToLeft(st.rtl); };
  const activeStarter = starters.find((st) => st.paper === paper && st.printer === printer && st.rtl === rightToLeft)?.id ?? '';
  const [busy, setBusy] = useState(false);

  const manual = printer === 'one';
  const sheetsPerSet = Number(setSize) || 0;
  const settingsKey = JSON.stringify([pdf.source?.name, pdf.source?.size, paper, rightToLeft, gutter, backCover, setSize, printer, reverseBacks, rotateBacks]);
  const outdated = saved.isOutdated(settingsKey);
  const startOver = () => { saved.clear(); pdf.clear(); };
  const pages = pdf.source?.pages ?? 0;
  const plan = pages > 0 ? bookletPlan(pages, rightToLeft, { backCover, sheetsPerSet }) : null;
  const sheets = plan?.sheets ?? 0;
  const blanks = plan?.blanks ?? 0;
  const sets = plan?.sets.length ?? 0;
  const showPreview = pages > 0 && pages <= 48;
  const pageLabel = (n: number) => (n < 0 ? 'blank' : String(n + 1));

  const run = async () => {
    if (!pdf.source) return;
    setBusy(true); pdf.setMessage('');
    try {
      const result = await makeBooklet(pdf.source.bytes, { paper, rightToLeft, gutter: Math.max(0, Number(gutter) || 0) * 2.835, backCover, sheetsPerSet, manualDuplex: manual, reverseBacks, rotateBacks });
      const setText = result.sets > 1 ? `, in ${result.sets} sets to fold separately` : '';
      saved.set(pdfBlob(result.pdf), generateFileName('booklet', 'pdf', { base: pdf.source.name }), { key: settingsKey, detail: `${result.sheets} sheets of paper, ${result.sheets * 2} printed sides${setText}` });
    } catch { pdf.setMessage('Could not make a booklet from this PDF. If it is damaged, try the Sanitize PDF tool first.'); } finally { setBusy(false); }
  };

  if (pdf.source) return (
    <>
      {pdf.dialog}
      <MediaLayout narrow
        options={<>
          <PdfFileBar name={pdf.source.name} size={pdf.source.size} pages={pdf.source.pages} onChange={startOver} />
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop>
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Booklet settings" summary={[paper.toUpperCase(), printer === 'both' ? 'Both sides' : 'One side at a time', rightToLeft && 'Right to left'].filter(Boolean).join(' · ')} openAlways openOnDesktop>
            <div className="space-y-3">
            <ChoiceButtons label="Paper to print on" value={paper} onChange={(value) => setPaper(value as PageSizeId)} options={PAPERS.map((value) => ({ value, label: PAGE_SIZES[value].label }))} />
            <ChoiceButtons label="Your printer" value={printer} onChange={(value) => setPrinter(value as 'both' | 'one')} options={[{ value: 'both', label: 'Prints both sides' }, { value: 'one', label: 'One side only (I turn the paper)' }]} />
            {manual && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <Toggle label="Put the backs in reverse order" hint="Turn on if your printer drops pages face up, so the last front ends up on top." checked={reverseBacks} onChange={setReverseBacks} />
                <Toggle label="Turn the backs upside down" hint="Turn on if a test sheet came out with the back printed upside down." checked={rotateBacks} onChange={setRotateBacks} />
              </div>
            )}
            <AdvancedOptions><div className="space-y-3">
            <ChoiceButtons label="Fold as" value={setSize} onChange={setSetSize} options={SET_SIZES.map((value) => ({ value, label: value === '0' ? 'One booklet' : `Sets of ${value} sheets` }))} />
            <p className="text-xs text-slate-500">More than about 8 to 10 sheets folded together will not lie flat. For a thick booklet, fold each set on its own and stack the sets in order before stapling or stitching.</p>
            <Toggle label="Keep the last page as the back cover" hint="Blank pages go just before the last page instead of after it." checked={backCover} onChange={setBackCover} />
            <label className="block text-xs font-semibold text-slate-700">Space around each page (mm)<input type="number" min={0} max={30} value={gutter} onChange={(event) => setGutter(event.target.value)} className={`${fieldClass} w-28`} /></label>
            <Toggle label="Right-to-left book" hint="For Urdu, Arabic and Hebrew books, which open from the other side." checked={rightToLeft} onChange={setRightToLeft} />
            </div></AdvancedOptions>
            <p className="text-xs text-slate-700">
              {pages} pages need <span className="font-bold text-slate-900">{sheets} sheets of paper</span>
              {blanks > 0 ? `, with ${blanks} blank ${blanks === 1 ? 'page' : 'pages'} added ${backCover ? 'before the last page' : 'at the end'}` : ''}
              {sets > 1 ? `, folded as ${sets} sets` : ''}.
            </p>
            {blanks > 0 && pages > 4 && <p className="text-xs text-slate-500">Tip: a booklet uses pages in fours. With {blanks} more {blanks === 1 ? 'page' : 'pages'} (or {4 - blanks} fewer) the last sheet would be full and no page would be left blank.</p>}
            {showPreview && plan && (
              <div className="space-y-2" aria-label="Pages on each printed side">
                {plan.sets.map((setSides, setIndex) => (
                  <div key={setIndex}>
                    {sets > 1 && <p className="mb-1 text-xs font-semibold text-slate-700">Set {setIndex + 1}</p>}
                    <ol className="grid grid-cols-2 gap-1 text-xs text-slate-600 sm:grid-cols-4">
                      {setSides.map((side, index) => <li key={index} className="rounded-lg border border-slate-200 px-2 py-1">{index % 2 === 0 ? 'Front' : 'Back'} of sheet {Math.floor(index / 2) + 1}: {side.map(pageLabel).join(' | ')}</li>)}
                    </ol>
                  </div>
                ))}
              </div>
            )}
            </div>
          </MakerSection>
        </>}
        panel={(
          <MediaPanel title="Your result">
            {pdf.source && (!saved.result || outdated) && <MainActionButton onClick={() => void run()} busy={busy} busyLabel="Making the booklet...">Make booklet</MainActionButton>}
            {saved.result && (
              <div className="space-y-3">
                <SaveResult href={saved.result.url} name={saved.result.name} label="Your booklet is ready" saveLabel="Save PDF" detail={saved.result.detail} outdated={outdated} />
                {!outdated && !manual && <Note>To print: choose double-sided, flip on the short edge, and print at 100% (actual size). Fold {sets > 1 ? 'each set in half, stack the sets in order' : 'the stack in half'} and staple along the fold.</Note>}
                {!outdated && manual && (
                  <Note>
                    {`To print on a one-sided printer: 1) Print pages 1 to ${sheets} at 100% (actual size); these are the fronts. 2) Put the printed stack back in the paper tray, printed side as your printer needs for the second side, with the top edge going in the same way. 3) Print pages ${sheets + 1} to ${sheets * 2}; these are the backs. Try one sheet first (pages 1 and ${sheets + 1}). If the back comes out upside down, turn on "Turn the backs upside down"; if fronts and backs do not match, turn on "Put the backs in reverse order", then make the booklet again.`}
                  </Note>
                )}
                {!outdated && <StartOverButton onClick={startOver}>Make another booklet</StartOverButton>}
              </div>
            )}
            {pdf.message && <Note>{pdf.message}</Note>}
          </MediaPanel>
        )}
      />
    </>
  );

  return (
    <section className="mx-auto min-w-0 space-y-4 rounded-[1.75rem] border border-stone-200 bg-[var(--theme-surface)] p-4 shadow-[0_24px_70px_-48px_var(--theme-card-shadow-color)] sm:p-6">
      {pdf.dialog}
      {!pdf.source && <UploadNote>Your pages are reordered and placed two to a sheet, ready to print on both sides and fold. Works with printers that print one side only, too.</UploadNote>}
      {!pdf.source && <FoldDiagram />}
      {!pdf.source && <FileDropZone accept=".pdf,application/pdf" readingPdf={pdf.reading} disabled={pdf.reading} onFiles={(files) => { void pdf.open(files); }} />}

      {pdf.message && <Note>{pdf.message}</Note>}
    </section>
  );
};

export default BookletMaker;
