import React, { useMemo, useState } from 'react';
import { ExternalLink, Download } from 'lucide-react';
import { fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel, panelSecond } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { COUNTRIES, buildWhatsappLink } from '../../../lib/toolkit/whatsapp';
import { encodeQr } from '../../../lib/qr/encoder';
import { defaultStyle, qrPng, qrSvg } from '../../../lib/qr/render';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import { generateFileName } from '../../../lib/pdf/naming';

/** A WhatsApp chat link and QR code for a phone number and a ready-typed first message. Built in the browser. */
const WhatsappLinkMakerInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [dial, setDial] = useState('91');
  const [number, setNumber] = useState('');
  const [message, setMessage] = useState('');
  const quick = useValueStarters(STARTERS.whatsapp, { message }, { message: setMessage });
  const changed = !quick.untouched || number !== '' || dial !== '91';

  const built = useMemo(() => {
    if (!number.trim()) return { link: null as string | null, error: '' };
    try { return { link: buildWhatsappLink(dial, number, message).link, error: '' }; } catch (e) { return { link: null, error: e instanceof Error ? e.message : 'Check the number.' }; }
  }, [dial, number, message]);

  const qr = useMemo(() => {
    if (!built.link) return null;
    try { return encodeQr(built.link, 'M'); } catch { return null; }
  }, [built.link]);
  const svg = qr ? `data:image/svg+xml;utf8,${encodeURIComponent(qrSvg(qr, defaultStyle()))}` : '';

  /** The QR picture, made once for both Download and Share. */
  const makeQr = async (): Promise<Blob | null> => (qr ? qrPng(qr, defaultStyle(), 1024, null) : null);
  const download = async () => {
    const blob = await makeQr();
    if (blob) saveBlob(blob, generateFileName('whatsapp-qr', 'png'));
  };

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="wa-start" />
        <MakerSection step={2} title="Number and message" summary={number ? `+${dial} ${number}${message ? ` · "${message.length > 30 ? `${message.slice(0, 30)}…` : message}"` : ''}` : 'Not added yet'} openAlways openOnDesktop rememberAs="wa-number">
          <div className="space-y-3">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <label className="text-xs font-semibold text-slate-700">Country code
                <select value={dial} onChange={(event) => setDial(event.target.value)} className={fieldClass}>
                  {COUNTRIES.map((c) => <option key={c.code} value={c.dial}>{c.name} (+{c.dial})</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">WhatsApp number
                <input type="tel" inputMode="tel" value={number} onChange={(event) => setNumber(event.target.value)} placeholder="98765 43210" className={fieldClass} />
              </label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">First message (optional)
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={3} maxLength={500} placeholder="Hi, I would like to order..." className={fieldClass} />
            </label>
            {built.error && <p role="status" className="text-xs text-red-700">{built.error}</p>}
          </div>
        </MakerSection>
        <ToolNotes folded items={[
          'Anyone with the link can start a chat with that number, so share it only where you want to be contacted.',
          'The message is only typed in for the person; they can change it before sending.',
          'Your number and message are not saved or sent anywhere. The link and QR code are made in this browser.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result" status={built.link ? 'Ready to share' : undefined}>
          {built.link ? (
            <>
              <p className="break-all rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">{built.link}</p>
              {svg && <img src={svg} alt="QR code that opens the WhatsApp chat" className="mx-auto h-44 w-44 rounded-lg border border-slate-200 bg-white" />}
            </>
          ) : <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">Type your WhatsApp number in step 2 and the chat link and its QR code appear here.</p>}
          <div className="flex gap-2">
            <CopyMain text={built.link ?? ''} label="Copy link" />
            <ShareFileButton iconOnly className={panelSecond} getFile={async () => { const blob = await makeQr(); return blob ? toFile(blob, generateFileName('whatsapp-qr', 'png')) : null; }} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!qr} onClick={() => void download()} className={panelSecond}><Download className="h-4 w-4" aria-hidden="true" />Download QR (PNG)</button>
            {built.link && <a href={built.link} target="_blank" rel="noreferrer noopener" className={panelSecond}><ExternalLink className="h-4 w-4" aria-hidden="true" />Test the link</a>}
          </div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={!changed} />
        </ResultPanel>
      )}
    />
  );
};

export const WhatsappLinkMaker = withStartAgain(null, WhatsappLinkMakerInner);
export default WhatsappLinkMaker;
