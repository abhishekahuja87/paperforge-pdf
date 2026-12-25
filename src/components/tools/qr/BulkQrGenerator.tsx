import React, { useMemo, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ColorField } from '../../common/ColorPicker';
import { CalcFooter, SelectField } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerActions, MakerPreview } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { fieldClass } from '../../common/FieldKit';
import { downloadBlob } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { encodeQr, type QrCode } from '../../../lib/qr/encoder';
import { contrastRatio } from '../../../lib/qr/payloads';
import { defaultStyle, qrPng, qrSvg, type QrStyle } from '../../../lib/qr/render';
import { MAX_BULK, fileNames, parseBulkLines } from '../../../lib/qr/bulk';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { printAs } from '../../../lib/pdf/printName';

const SAMPLE = 'Table 1, https://example.com/menu?table=1\nTable 2, https://example.com/menu?table=2\nOffice Wi-Fi, WIFI:T:WPA;S:Office;P:password;;';

interface Built { label: string; content: string; qr: QrCode | null }

export const BulkQrGenerator: React.FC = () => {
  const [text, setText] = useState('');
  const [fg, setFg] = useState('#000000');
  const [bg, setBg] = useState('#ffffff');
  const [format, setFormat] = useState('png');
  const [size, setSize] = useState('1024');
  const [columns, setColumns] = useState('4');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const items = useMemo(() => parseBulkLines(text), [text]);
  const used = useMemo(() => items.slice(0, MAX_BULK), [items]);
  const style: QrStyle = { ...defaultStyle(), fg, bg };
  const built: Built[] = useMemo(() => used.map((item) => {
    try { return { ...item, qr: encodeQr(item.content, 'M') }; } catch { return { ...item, qr: null }; }
  }), [used]);
  const failed = built.filter((item) => item.qr === null).length;
  const good = built.filter((item): item is Built & { qr: QrCode } => item.qr !== null);
  const contrast = contrastRatio(fg, bg);

  const downloadZip = async () => {
    setBusy(true);
    setMessage('');
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const names = fileNames(good);
      for (let i = 0; i < good.length; i += 1) {
        const item = good[i];
        if (format === 'svg') zip.file(`${names[i]}.svg`, qrSvg(item.qr, style));
        else zip.file(`${names[i]}.png`, await qrPng(item.qr, style, Number(size), null));
      }
      const list = good.map((item, i) => `${names[i]}.${format}\t${item.label}\t${item.content}`).join('\n');
      zip.file('list.txt', list);
      downloadBlob(await zip.generateAsync({ type: 'blob' }), generateFileName('qr-codes', 'zip'));
      setMessage(`Downloaded ${good.length} codes in qr-codes.zip.`);
    } catch {
      setMessage('Could not build the ZIP file. Try fewer codes or a smaller size.');
    } finally {
      setBusy(false);
    }
  };

  const startAgain = () => { setText(''); setFg('#000000'); setBg('#ffffff'); setFormat('png'); setSize('1024'); setColumns('4'); setMessage(''); };

  /** The labelled codes. In the panel the list scrolls; the printed sheet shows every code. */
  const codes = (inPanel: boolean) => (
    <div id={inPanel ? 'bulk-qr-print' : undefined} className="grid gap-2 print:gap-[4mm]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {good.length === 0 && <p className="col-span-full rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 print:hidden">Type or paste your list to see the codes.</p>}
      {good.map((item, index) => (
        <figure key={index} className="break-inside-avoid rounded-lg border border-slate-200 bg-white p-1.5 text-center">
          <div className="mx-auto w-full max-w-40" dangerouslySetInnerHTML={{ __html: qrSvg(item.qr, style) }} />
          <figcaption className="mt-1 break-words text-xs font-semibold leading-tight text-slate-900">{item.label || item.content.slice(0, 40)}</figcaption>
        </figure>
      ))}
    </div>
  );

  const starters = STARTERS.bulkqr;
  const activeStarter = starters.find((s) => s.format === format && s.size === size && s.columns === columns && s.fg.toLowerCase() === fg.toLowerCase() && s.bg.toLowerCase() === bg.toLowerCase())?.id ?? '';
  const pickStarter = (id: string) => { const s = starters.find((item) => item.id === id); if (s) { setFormat(s.format); setSize(s.size); setColumns(s.columns); setFg(s.fg); setBg(s.bg); } };
  return (
    <section className="mx-auto min-w-0">
      <style>{`@media print { body * { visibility: hidden !important; } #bulk-qr-print, #bulk-qr-print * { visibility: visible !important; } #bulk-qr-print { position: absolute; left: 0; top: 0; width: 100% !important; } .bulk-qr-scroll { max-height: none !important; overflow: visible !important; } @page { size: A4; margin: 10mm; } }`}</style>
      {/* Same layout as the printable makers: numbered sections on the left, the codes sticky on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:block">
        <div className={`${optionsColumn} print:hidden`}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="bulkqr-start">
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Your list" summary={good.length ? `${good.length} codes` : 'None yet'} openAlways openOnDesktop rememberAs="bulkqr-list">
            <label className="block text-xs font-semibold text-slate-700">
              One code per line: label, then what the code holds
              <textarea value={text} rows={8} onChange={(event) => setText(event.target.value)} placeholder={SAMPLE} className={`${fieldClass} font-mono text-xs`} />
            </label>
            <div className="mt-1.5 flex flex-wrap items-start justify-between gap-2">
              <p className="min-w-0 flex-1 text-xs text-slate-500">Separate the label and the content with a comma or a tab (paste two columns from a spreadsheet). A line with only a link is fine. Up to {MAX_BULK} codes.</p>
              <button type="button" onClick={() => setText(SAMPLE)} className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Fill with an example</button>
            </div>
            {items.length > MAX_BULK && <p role="alert" className="mt-2 text-xs text-rose-800">You pasted {items.length} lines. Only the first {MAX_BULK} are used.</p>}
            {failed > 0 && <p role="alert" className="mt-2 text-xs text-rose-800">{failed} {failed === 1 ? 'line is' : 'lines are'} too long for a QR code and will be skipped.</p>}
          </MakerSection>

          <MakerSection step={3} title="Files and printed sheet" summary={`${format === 'svg' ? 'SVG' : `PNG ${size} px`} · ${columns} a row`} openOnDesktop rememberAs="bulkqr-files">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-3">
              <SelectField label="File type" value={format} onChange={setFormat} options={[{ value: 'png', label: 'PNG pictures' }, { value: 'svg', label: 'SVG (sharp at any size)' }]} />
              <SelectField label="PNG size" value={size} onChange={setSize} options={[{ value: '512', label: '512 px' }, { value: '1024', label: '1024 px' }, { value: '2048', label: '2048 px' }]} />
              <SelectField label="Codes per row on the printed sheet" value={columns} onChange={setColumns} options={['3', '4', '5'].map((value) => ({ value, label: value }))} />
            </div>
          </MakerSection>

          <MakerSection step={4} title="Colours" summary={fg === '#000000' && bg === '#ffffff' ? 'Black on white' : 'Your colours'} openOnDesktop rememberAs="bulkqr-colours">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">Code colour<ColorField value={fg} onChange={setFg} label="Code colour" className="mt-1.5 block h-11 w-full" /></label>
              <label className="block text-xs font-semibold text-slate-700">Background colour<ColorField value={bg} onChange={setBg} label="Background colour" className="mt-1.5 block h-11 w-full" /></label>
            </div>
            {contrast < 4 && <p role="alert" className="mt-2 text-xs text-rose-800">These colours are too close. Scanners need a dark code on a light background, so pick colours that contrast strongly.</p>}
          </MakerSection>

          <ToolNotes folded items={[
            'Always scan a couple of codes with a phone before you print or share them all.',
            'The ZIP has one picture for each code and a list.txt with each file name, label and content.',
            'Print labelled sheet prints every code on A4 with its label under it; choose 100% scale in the print window.',
            'Your list is not saved or sent anywhere. Start again clears it.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${good.length} ${good.length === 1 ? 'code' : 'codes'} · ${columns} a row`}
            actions={(
              <MakerActions onDownload={() => void downloadZip()} busy={busy} disabled={good.length === 0} mainLabel="Download ZIP" pages={good.length} countLabel="codes" onPrint={() => printAs('qr-codes', { details: `${good.length}-codes` })} />
            )}
            fullView={good.length ? <div className="mx-auto max-w-5xl rounded-lg bg-white p-4">{codes(false)}</div> : undefined}
            extras={<><PrintCreditToggle compact /><ClearSavedButton compact onClear={startAgain} />{message && <p role="status" className="w-full text-xs text-emerald-800">{message}</p>}</>}
          >
            <div className="bulk-qr-scroll max-h-[calc(100vh-17rem)] overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">{codes(true)}</div>
          </MakerPreview>
        </div>
      </div>
      <div className="print:hidden"><CalcFooter /></div>
    </section>
  );
};

export default BulkQrGenerator;
