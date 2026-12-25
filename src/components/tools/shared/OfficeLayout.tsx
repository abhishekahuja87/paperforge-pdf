import React, { useState } from 'react';
import { FullScreenButton, LargeView } from '../../common/LargeView';
import { STICKY_TOP } from '../../common/MakerPreview';
import { PinnedPanel } from '../../common/PinnedPanel';

/**
 * The layout of the Word, Excel and PowerPoint makers, the same as the printables and display tools: numbered option
 * sections on the left, and on the right a sticky "Live preview" panel with the document as it will be saved, the main
 * button, the saved file and Start again. On a phone the preview comes first (it is kept short and scrolls inside),
 * then the sections, where only the important ones start open.
 */
export const OfficeLayout: React.FC<{ options: React.ReactNode; panel: React.ReactNode }> = ({ options, panel }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
    <div className="order-2 min-w-0 space-y-2.5 lg:order-1">{options}</div>
    <div className="order-1 min-w-0 lg:order-2">{panel}</div>
  </div>
);

/**
 * The right-hand panel: the green "Live preview" label with a short status (pages, slides, sheets), the preview, then
 * the main button, the saved file and Start again, always in that order so nothing jumps when the file is ready.
 */
export const OfficePanel: React.FC<{ status?: React.ReactNode; children: React.ReactNode; action: React.ReactNode; title?: string; large?: React.ReactNode; largeTitle?: string }> = ({ status, children, action, title = 'Live preview', large, largeTitle }) => {
  const [big, setBig] = useState(false);
  return (
  <PinnedPanel>
    <div className={`space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky ${STICKY_TOP} lg:z-10 print:static`}>
      <div className="flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-600" />
          {title}
        </span>
        <span className="ml-auto flex items-center gap-2">
          {status && <span className="text-right">{status}</span>}
          {large && <FullScreenButton onClick={() => setBig(true)} />}
        </span>
      </div>
      {children}
      <div className="space-y-2.5">{action}</div>
    </div>
    {big && large && <LargeView title={largeTitle ?? title} onClose={() => setBig(false)}>{large}</LargeView>}
  </PinnedPanel>
  );
};

/** The box the preview scrolls in: short on a phone, and on a computer as tall as the window allows beside the button. */
export const officePreviewBox = 'max-h-[55vh] overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-2 lg:max-h-[calc(100vh-27rem)]';

export default OfficeLayout;
