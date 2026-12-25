import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileDown } from 'lucide-react';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Slider, Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, actionButton, joinedIconButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { drawBarcode, encodeCode128, encodeEan13, type Barcode } from '../../../lib/toolkit/barcode';
import { canvasToBlob, makeCanvas, saveBlob } from '../../../lib/images/canvas';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';

type Kind = 'code128' | 'ean13';
const SHEETS: Record<string, { cols: number; rows: number; label: string }> = {
  '24': { cols: 3, rows: 8, label: '24 labels (3 x 8)' },
  '21': { cols: 3, rows: 7, label: '21 labels (3 x 7)' },
  '12': { cols: 2, rows: 6, label: '12 big labels (2 x 6)' },
};

/** What the preview shows before anything is typed. Downloads stay off until the code is your own. */
const SAMPLE: Record<Kind, string> = { code128: 'SKU-1042', ean13: '400638133393' };

/** Barcodes for shelves, bags and files: Code 128 for any text, EAN-13 for retail numbers. PNG or a sheet of labels to print. */
export const BarcodeMaker: React.FC = () => {
  const [kind, setKind] = useState<Kind>('code128');
  const [value, setValue] = useState('');
  const [title, setTitle] = useState('');
  const [showText, setShowText] = useState(true);
  const [height, setHeight] = useState(90);
  const [sheet, setSheet] = useState('24');
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const isSample = !value.trim();
  const used = isSample ? SAMPLE[kind] : value;
  const chooseKind = (next: string) => { if (next !== kind) { setKind(next as Kind); setValue(''); } };
  const now = { kind, height: String(height), showText: showText ? 'yes' : 'no', sheet };
  const active = STARTERS.barcode.find((item) => Object.entries(item.values).every(([key, v]) => now[key as keyof typeof now] === v))?.id ?? '';
  const pick = (id: string) => {
    const item = STARTERS.barcode.find((entry) => entry.id === id);
    if (!item) return;
    chooseKind(item.values.kind); setHeight(Number(item.values.height)); setShowText(item.values.showText === 'yes'); setSheet(item.values.sheet);
  };
  const built = useMemo<{ code: Barcode | null; error: string }>(() => {
    try { return { code: kind === 'ean13' ? encodeEan13(used) : encodeCode128(used.trim()), error: '' }; } catch (e) { return { code: null, error: e instanceof Error ? e.message : 'Check the value.' }; }
  }, [kind, used]);

  useEffect(() => {
    const el = canvas.current;
    if (el && built.code) drawBarcode(el, built.code, 3, height, showText);
  }, [built.code, height, showText]);

  const png = async (module: number) => {
    const el = makeCanvas(10, 10);
    drawBarcode(el, built.code!, module, height * (module / 3), showText);
    return canvasToBlob(el, 'image/png');
  };

  const downloadPng = async () => { if (built.code && !isSample) saveBlob(await png(4), generateFileName('barcode', 'png', { base: built.code.label })); };

  const downloadSheet = async () => {
    if (!built.code || isSample) return;
    setBusy(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const image = await doc.embedPng(new Uint8Array(await (await png(4)).arrayBuffer()));
      const layout = SHEETS[sheet]!;
      const pageW = 595.28; const pageH = 841.89; const margin = 28;
      const cellW = (pageW - margin * 2) / layout.cols;
      const cellH = (pageH - margin * 2) / layout.rows;
      const page = doc.addPage([pageW, pageH]);
      const titleText = title.trim().slice(0, 40);
      for (let r = 0; r < layout.rows; r += 1) {
        for (let c = 0; c < layout.cols; c += 1) {
          const x = margin + c * cellW; const y = pageH - margin - (r + 1) * cellH;
          page.drawRectangle({ x: x + 2, y: y + 2, width: cellW - 4, height: cellH - 4, borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 0.4 });
          const topSpace = titleText ? 12 : 0;
          const maxW = cellW - 14; const maxH = cellH - 12 - topSpace;
          const scale = Math.min(maxW / image.width, maxH / image.height);
          const w = image.width * scale; const h = image.height * scale;
          page.drawImage(image, { x: x + (cellW - w) / 2, y: y + (cellH - topSpace - h) / 2, width: w, height: h });
          if (titleText) {
            const size = Math.min(9, ((cellW - 10) / Math.max(1, font.widthOfTextAtSize(titleText, 1))));
            page.drawText(titleText, { x: x + (cellW - font.widthOfTextAtSize(titleText, size)) / 2, y: y + cellH - 14, size, font, color: rgb(0.1, 0.1, 0.1) });
          }
        }
      }
      saveBlob(pdfBlob(await doc.save()), generateFileName('barcode-labels', 'pdf', { base: built.code.label }));
    } finally { setBusy(false); }
  };

  const ready = Boolean(built.code) && !isSample;
  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.barcode, active)} openAlways openOnDesktop rememberAs="barcode-start">
            <StarterChoices starters={STARTERS.barcode} active={active} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title="What to encode" summary={value.trim() ? `${kind === 'ean13' ? 'EAN-13' : 'Code 128'} · ${value.trim()}` : 'Not added yet'} openAlways openOnDesktop rememberAs="barcode-value">
            <div className="space-y-3">
              <ChoiceButtons label="Barcode type" value={kind} onChange={chooseKind} options={[{ value: 'code128', label: 'Code 128 (any text)' }, { value: 'ean13', label: 'EAN-13 (retail number)' }]} />
              <label className="block text-xs font-semibold text-slate-700">{kind === 'ean13' ? 'Number (12 or 13 digits)' : 'Text or number'}
                <input value={value} onChange={(event) => setValue(event.target.value)} inputMode={kind === 'ean13' ? 'numeric' : 'text'} placeholder={SAMPLE[kind]} className={fieldClass} />
              </label>
              {kind === 'ean13' && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">EAN-13 numbers for products sold in shops are issued through GS1. Use your own numbers here only for internal or pretend products; use Code 128 for shelf, stock and file labels.</p>}
              {built.error && <p role="status" className="text-xs text-red-700">{built.error}</p>}
            </div>
          </MakerSection>
          <MakerSection step={3} title="Look" summary={`${height} px bars · ${showText ? 'number shown' : 'bars only'}`} openOnDesktop rememberAs="barcode-look">
            <div className="space-y-3">
              <Slider label="Bar height" value={height} min={50} max={160} step={5} unit="px" onChange={setHeight} />
              <Toggle label="Show the number under the bars" checked={showText} onChange={setShowText} />
            </div>
          </MakerSection>
          <MakerSection step={4} title="A sheet of labels to print" summary={`${SHEETS[sheet]!.label}${title.trim() ? ` · ${title.trim()}` : ''}`} openOnDesktop rememberAs="barcode-sheet">
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Name or price on each label (optional)
                <input value={title} maxLength={40} onChange={(event) => setTitle(event.target.value)} placeholder="Basmati rice 1 kg" className={fieldClass} />
              </label>
              <ChoiceButtons label="Labels per A4 sheet" value={sheet} onChange={setSheet} options={Object.entries(SHEETS).map(([key, item]) => ({ value: key, label: item.label }))} />
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Print the label sheet at 100% (actual size) on plain paper or label sheets, then test one with a scanner before you print a full roll.',
            'Code 128 takes letters, numbers and symbols; EAN-13 takes 12 digits and works out the 13th (the check digit) itself.',
            'Everything is made in this browser. Nothing you type is uploaded or saved.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={kind === 'ean13' ? 'EAN-13' : 'Code 128'}
            actions={(
              <MakerActions
                onDownload={() => void downloadPng()}
                disabled={!ready}
                mainLabel="Download PNG"
                share={<ShareFileButton iconOnly className={joinedIconButton} getFile={async () => (built.code && ready ? toFile(await png(4), generateFileName('barcode', 'png', { base: built.code.label })) : null)} />}
              />
            )}
            extras={<button type="button" disabled={busy || !ready} onClick={() => void downloadSheet()} className={actionButton}><FileDown className="h-4 w-4" aria-hidden="true" />{busy ? 'Making...' : 'Label sheet (PDF)'}</button>}
          >
            <div className="relative flex min-h-48 items-center justify-center p-2">
              {built.code
                ? <canvas ref={canvas} className={`mx-auto block h-auto max-w-full ${isSample ? 'opacity-40' : ''}`} aria-label={isSample ? 'Sample barcode' : `Barcode for ${built.code.label}`} />
                : <p className="text-center text-sm text-slate-500">{built.error}</p>}
              {isSample && built.code && <span className="absolute rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow">Sample: type your code in step 2</span>}
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default BarcodeMaker;
