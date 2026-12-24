import React, { useState } from 'react';
import { MakerActions, MakerPreview, PREVIEW_HEIGHT, iconButton } from '../../common/MakerPreview';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { ShareFileButton } from '../../common/ShareFileButton';
import { SheetPreview } from '../paper/SheetPreview';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { printAs } from '../../../lib/pdf/printName';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import type { Sheet } from '../../../lib/paper/geometry';

/**
 * The right-hand panel of the printable tools in this pack: the live page, Download PDF, Print and Share.
 * `sheets` are the pages of the PDF; the person pages through them with the arrows. Nothing is saved or sent anywhere.
 */
export const SheetsPanel: React.FC<{ sheets: Sheet[]; printId: string; feature: string; details?: string; title: string; disabled?: boolean; empty?: React.ReactNode }> = ({ sheets, printId, feature, details, title, disabled = false, empty }) => {
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const at = Math.min(index, Math.max(0, sheets.length - 1));
  const shown = sheets[at];
  const makePdf = async (): Promise<{ blob: Blob; name: string }> => ({ blob: pdfBlob(await buildPdfFromSheets(sheets, title)), name: generateFileName(feature, 'pdf', { details }) });
  const download = async (): Promise<void> => {
    setBusy(true); setMessage('');
    try { const { blob, name } = await makePdf(); saveBlob(blob, name); } catch { setMessage('Could not build the PDF. Please try again.'); } finally { setBusy(false); }
  };
  if (!shown) return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">{empty}</div>;
  return (
    <>
      <style>{`@media print { html, body { margin: 0 !important; height: ${shown.height}mm !important; max-height: ${shown.height}mm !important; overflow: hidden !important; } body * { visibility: hidden !important; } #${printId}, #${printId} * { visibility: visible !important; } #${printId} { position: fixed; left: 0; top: 0; width: ${shown.width}mm !important; height: ${shown.height}mm !important; box-shadow: none !important; border: 0 !important; } #${printId} svg { width: ${shown.width}mm !important; height: ${shown.height}mm !important; max-height: none !important; } @page { size: ${shown.width}mm ${shown.height}mm; margin: 0; } }`}</style>
      <MakerPreview
        size={`${Math.round(shown.width)} × ${Math.round(shown.height)} mm`}
        page={sheets.length > 1 ? { index: at, count: sheets.length, onChange: setIndex } : undefined}
        actions={(
          <MakerActions
            onDownload={() => void download()}
            busy={busy}
            disabled={disabled}
            pages={sheets.length}
            onPrint={() => printAs(feature, { details: `${details ?? 'page'}-${at + 1}` })}
            share={<ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await makePdf(); return toFile(blob, name); }} />}
          />
        )}
        fullView={<SheetPreview sheet={shown} id={`${printId}-full`} pageLabel={null} fitHeight="calc(100vh - 4.5rem)" />}
        extras={<><PrintCreditToggle compact />{message && <span role="status" className="text-xs text-red-700">{message}</span>}</>}
      >
        <div id={printId} className="mx-auto w-full max-w-xl">
          <SheetPreview sheet={shown} id={`${printId}-svg`} pageLabel={null} desktopHeight={PREVIEW_HEIGHT} />
        </div>
      </MakerPreview>
    </>
  );
};

export default SheetsPanel;
