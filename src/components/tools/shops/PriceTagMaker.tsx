import React, { useMemo, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ColorField } from '../../common/ColorPicker';
import { Printer } from 'lucide-react';
import { CalcFooter, SelectField } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerActions, MakerPreview } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { fieldClass } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { code128Svg, canEncode128 } from '../../../lib/barcode/code128';
import { encodeQr } from '../../../lib/qr/encoder';
import { defaultStyle, qrSvg } from '../../../lib/qr/render';
import { MAX_COPIES, MAX_TAGS, TAG_SIZES, expandTags, parseTagLines, withPrefix, type TagItem, type TagSize } from '../../../lib/shops/priceTags';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { useSavedSettings } from '../../../lib/persist/useSavedSettings';
import { printAs } from '../../../lib/pdf/printName';

const SAMPLE = 'Basmati rice 5 kg | 649 | 749 | 8901234500011\nGreen tea 100 bags | 199 | | 8901234500028\nSteel water bottle | 349 | 499 | SKU-1042';
/** Font scale per size, so text stays in proportion to the tag. */
const SCALE: Record<TagSize['id'], number> = { small: 1, medium: 1.35, large: 2 };

const savePercent = (price: string, oldPrice: string): number => {
  const now = Number(price.replace(/[^\d.]/g, ''));
  const was = Number(oldPrice.replace(/[^\d.]/g, ''));
  return was > 0 && now > 0 && now < was ? Math.round(((was - now) / was) * 100) : 0;
};

function codeMarkup(item: TagItem, kind: string, color: string): string {
  if (kind === 'none' || item.code === '') return '';
  if (kind === 'qr') {
    try { return qrSvg(encodeQr(item.code, 'M'), { ...defaultStyle(), fg: '#000000', bg: '#ffffff', quiet: 1 }); } catch { return ''; }
  }
  return canEncode128(item.code) ? code128Svg(item.code, 40, 10, color) : '';
}

interface SavedTags { text: string; sizeId: TagSize['id']; copies: string; prefix: string; shop: string; accent: string; codeKind: string; showSave: boolean }

export const PriceTagMaker: React.FC = () => {
  // Kept in this browser, so a refresh does not lose a typed price list.
  const [saved, setSaved, clearSaved] = useSavedSettings<SavedTags>('mdu_saved_pricetags_v1', () => ({ text: '', sizeId: 'medium', copies: '1', prefix: 'Rs ', shop: '', accent: '#c2410c', codeKind: 'barcode', showSave: true }));
  const { text, sizeId, copies, prefix, shop, accent, codeKind, showSave } = saved;
  const patch = (change: Partial<SavedTags>) => setSaved((current) => ({ ...current, ...change }));
  const setText = (value: string) => patch({ text: value });
  const setSizeId = (value: TagSize['id']) => patch({ sizeId: value });
  const setCopies = (value: string) => patch({ copies: value });
  const setPrefix = (value: string) => patch({ prefix: value });
  const setShop = (value: string) => patch({ shop: value });
  const setAccent = (value: string) => patch({ accent: value });
  const setCodeKind = (value: string) => patch({ codeKind: value });
  const setShowSave = (value: boolean) => patch({ showSave: value });

  const size = TAG_SIZES.find((item) => item.id === sizeId) ?? TAG_SIZES[1];
  const items = useMemo(() => parseTagLines(text), [text]);
  const tags = useMemo(() => expandTags(items, Number(copies)), [items, copies]);
  const perSheet = size.columns * size.rows;
  const sheets: TagItem[][] = [];
  for (let i = 0; i < tags.length; i += perSheet) sheets.push(tags.slice(i, i + perSheet));
  const skippedCodes = items.filter((item) => codeKind !== 'none' && item.code !== '' && codeMarkup(item, codeKind, '#000000') === '').length;
  const scale = SCALE[size.id];

  const [shown, setShown] = useState(0);
  const sheetIndexShown = Math.min(shown, Math.max(0, sheets.length - 1));
  const print = () => printAs('price-tags', { base: shop, details: `${tags.length}-tags` });

  /** One A4 sheet of tags. Used for the live preview, the printed sheets and the full-screen view. */
  const sheetView = (sheet: TagItem[], key: React.Key, className = '') => (
    <div key={key} className={`tag-sheet mx-auto w-full max-w-[210mm] border border-slate-200 bg-white ${className}`} style={{ aspectRatio: '210 / 297', containerType: 'inline-size', padding: '3.81%' }}>
      <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${size.columns}, 1fr)`, gridTemplateRows: `repeat(${size.rows}, 1fr)` }}>
        {sheet.map((item, index) => {
          const code = codeMarkup(item, codeKind, '#000000');
          const price = withPrefix(prefix, item.price);
          const old = withPrefix(prefix, item.oldPrice);
          const save = showSave ? savePercent(item.price, item.oldPrice) : 0;
          const fs = (value: number) => `${(value * scale).toFixed(2)}cqw`;
          return (
            <div key={index} className="flex min-h-0 min-w-0 flex-col overflow-hidden border border-dashed border-slate-300 bg-white text-slate-900">
              {shop && <div className="truncate px-[4%] py-[1%] font-bold uppercase tracking-wide text-white" style={{ background: accent, fontSize: fs(0.8) }}>{shop}</div>}
              <div className="flex min-h-0 flex-1 flex-col justify-between px-[5%] py-[3%]">
                <p className="line-clamp-2 break-words font-semibold leading-tight" style={{ fontSize: fs(1.5) }}>{item.name}</p>
                <div className="flex flex-wrap items-baseline gap-x-[6%]">
                  {price && <span className="font-extrabold leading-none" style={{ fontSize: fs(3), color: accent }}>{price}</span>}
                  {old && <span className="leading-none text-slate-500 line-through" style={{ fontSize: fs(1.3) }}>{old}</span>}
                  {save > 0 && <span className="font-bold leading-none text-emerald-700" style={{ fontSize: fs(1.1) }}>Save {save}%</span>}
                </div>
                {code && (
                  <div className="flex items-end justify-between gap-1">
                    <div className={codeKind === 'qr' ? 'aspect-square' : 'w-full'} style={codeKind === 'qr' ? { height: fs(4.2), maxHeight: '45%' } : { height: fs(3) }} dangerouslySetInnerHTML={{ __html: code.replace('<svg ', '<svg style="width:100%;height:100%" ') }} />
                    {codeKind === 'qr' ? <span className="break-all text-right leading-tight text-slate-500" style={{ fontSize: fs(0.8) }}>{item.code}</span> : null}
                  </div>
                )}
                {code && codeKind === 'barcode' && <p className="text-center leading-none tracking-wider text-slate-600" style={{ fontSize: fs(0.8) }}>{item.code}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const starters = STARTERS.pricetags;
  const activeStarter = starters.find((s) => s.sizeId === sizeId && s.codeKind === codeKind && s.prefix === prefix && s.accent.toLowerCase() === accent.toLowerCase())?.id ?? '';
  const pickStarter = (id: string) => { const s = starters.find((item) => item.id === id); if (s) patch({ sizeId: s.sizeId as TagSize['id'], codeKind: s.codeKind, prefix: s.prefix, accent: s.accent }); };
  return (
    <section className="mx-auto min-w-0">
      <style>{`@media print { body * { visibility: hidden !important; } #tag-print, #tag-print * { visibility: visible !important; } #tag-print { position: absolute; left: 0; top: 0; width: 210mm !important; } .tag-sheet { width: 210mm !important; height: 297mm !important; break-after: page; page-break-after: always; border: 0 !important; } .tag-sheet:last-child { break-after: auto; page-break-after: auto; } @page { size: A4; margin: 0; } }`}</style>
      {/* Same layout as the printable makers: numbered sections on the left, the sheet preview sticky on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] print:block">
        <div className={`${optionsColumn} print:hidden`}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="tags-start">
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Your products" summary={items.length ? `${items.length} ${items.length === 1 ? 'product' : 'products'}` : 'None yet'} openAlways openOnDesktop rememberAs="tags-products">
            <label className="block text-xs font-semibold text-slate-700">
              One product per line: name | price | old price (optional) | code (optional)
              <textarea value={text} rows={7} onChange={(event) => setText(event.target.value)} placeholder={SAMPLE} className={`${fieldClass} font-mono text-xs`} />
            </label>
            <div className="mt-1.5 flex flex-wrap items-start justify-between gap-2">
              <p className="min-w-0 flex-1 text-xs text-slate-500">Separate the parts with | or a tab (paste columns from a spreadsheet). Commas also work when no price has a comma in it. Leave a part empty to skip it.</p>
              <button type="button" onClick={() => setText(SAMPLE)} className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Fill with an example</button>
            </div>
            {skippedCodes > 0 && <p role="alert" className="mt-2 text-xs text-rose-800">{skippedCodes} {skippedCodes === 1 ? 'code cannot' : 'codes cannot'} be drawn as a barcode (letters, digits and simple symbols only, up to 40 characters). Those tags print without a code.</p>}
            {items.length > 0 && tags.length >= MAX_TAGS && <p role="status" className="mt-2 text-xs text-amber-800">Limited to {MAX_TAGS} tags in one go. Print this set, then make the next one.</p>}
          </MakerSection>

          <MakerSection step={3} title="Tag size and code" summary={`${size.label} · ${codeKind === 'none' ? 'no code' : codeKind === 'qr' ? 'QR code' : 'barcode'} · ${copies || 1} ${Number(copies) === 1 ? 'copy' : 'copies'}`} openOnDesktop rememberAs="tags-size">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-3">
              <SelectField label="Tag size" value={sizeId} onChange={(value) => setSizeId(value as TagSize['id'])} options={TAG_SIZES.map((item) => ({ value: item.id, label: item.label }))} />
              <SelectField label="Code on the tag" value={codeKind} onChange={setCodeKind} options={[{ value: 'barcode', label: 'Barcode (Code 128)' }, { value: 'qr', label: 'QR code' }, { value: 'none', label: 'None' }]} />
              <label className="block text-xs font-semibold text-slate-700">Copies of each tag (1 to {MAX_COPIES})<input value={copies} inputMode="numeric" onChange={(event) => setCopies(event.target.value)} className={fieldClass} /></label>
            </div>
          </MakerSection>

          <MakerSection step={4} title="Price, shop and colour" summary={[shop.trim(), prefix.trim() ? `"${prefix.trim()}" before the price` : '', showSave ? 'shows the saving' : ''].filter(Boolean).join(' · ') || 'Optional'} openOnDesktop rememberAs="tags-look">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-3">
              <label className="block text-xs font-semibold text-slate-700">Text before the price<input value={prefix} onChange={(event) => setPrefix(event.target.value)} className={fieldClass} placeholder="Rs " /></label>
              <label className="block text-xs font-semibold text-slate-700">Shop name on the tag (optional)<input value={shop} onChange={(event) => setShop(event.target.value)} className={fieldClass} /></label>
              <label className="block text-xs font-semibold text-slate-700">Colour<ColorField value={accent} onChange={setAccent} label="Colour" className="mt-1.5 block h-11 w-full" /></label>
              <div className="md:col-span-3"><Toggle label="Show the saving" checked={showSave} onChange={setShowSave} hint="Adds a line such as Save 20% when the old price is higher than the price." /></div>
            </div>
          </MakerSection>

          <ToolNotes folded items={[
            'What you type and choose is kept in this browser only, so a refresh keeps it. Start again removes it.',
            'In the print window choose A4, scale 100% (not Fit to page) and turn off Headers and footers. Cut along the light borders.',
            'Check one printed barcode with a scanner or a phone app before you print a full sheet. Barcodes here are Code 128, which most shop scanners read; they are not the official EAN or UPC numbers that packaged goods carry.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`A4 · ${tags.length} ${tags.length === 1 ? 'tag' : 'tags'}`}
            page={{ index: sheetIndexShown, count: sheets.length, onChange: setShown }}
            actions={(
              <MakerActions onDownload={print} disabled={tags.length === 0} mainLabel="Print or save as PDF" mainIcon={Printer} pages={sheets.length} countLabel={sheets.length === 1 ? 'sheet' : 'sheets'} />
            )}
            fullView={sheets.length ? <div className="mx-auto" style={{ width: 'min(100%, calc((100vh - 4.5rem) * 0.7071))' }}>{sheetView(sheets[sheetIndexShown]!, 'full')}</div> : undefined}
            extras={<><PrintCreditToggle compact /><ClearSavedButton compact onClear={clearSaved} /></>}
          >
            {/* Every sheet is in the page for printing; the screen shows the one picked with the arrows. */}
            <div id="tag-print" className="mx-auto w-full space-y-4 print:space-y-0" style={{ maxWidth: 'calc((100vh - 15.75rem) * 0.7071)' }}>
              {sheets.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 print:hidden">Type or paste your products to see the tags.</p>}
              {sheets.map((sheet, sheetIndex) => sheetView(sheet, sheetIndex, sheetIndex === sheetIndexShown ? '' : 'hidden print:block'))}
            </div>
          </MakerPreview>
        </div>
      </div>
      <div className="print:hidden"><CalcFooter /></div>
    </section>
  );
};

export default PriceTagMaker;
