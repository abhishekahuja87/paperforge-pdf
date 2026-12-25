import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Toggle } from '../../common/PanelKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, joinedIconButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { ConfirmButton } from '../shared/ConfirmButton';
import { SignaturePad } from './SignaturePad';
import { canvasToBlob, makeCanvas, saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';
import type { Logo } from '../../../lib/paper/image';
import { generateFileName } from '../../../lib/pdf/naming';
import STARTERS from '../../../locales/packs/toolstarters.en.json';

const SIZES = [
  { value: 'original', label: 'As drawn' },
  { value: '140x60', label: '140 × 60 px' },
  { value: '300x120', label: '300 × 120 px' },
];

/** Draw or type a signature and save it as a see-through PNG, or on white at a form's size. Made in the browser; nothing is uploaded. */
export const SignatureMaker: React.FC = () => {
  const [sig, setSig] = useState<Logo | null>(null);
  const [white, setWhite] = useState(false);
  const [size, setSize] = useState('original');
  const [padKey, setPadKey] = useState(0);
  const [message, setMessage] = useState('');

  /** Draws the signature picture and its name. Save and Share both use it. */
  const makeSignature = async (): Promise<{ blob: Blob; name: string } | null> => {
    if (!sig) return null;
    const img = new Image();
    img.src = sig.src;
    await img.decode();
    const [fw, fh] = size === 'original' ? [img.naturalWidth + 40, img.naturalHeight + 40] : size.split('x').map(Number) as [number, number];
    const canvas = makeCanvas(fw, fh);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot save the picture.');
    if (white) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    if (size === 'original') ctx.drawImage(img, 20, 20);
    else {
      const pad = Math.round(fh * 0.08);
      const scale = Math.min((fw - pad * 2) / img.naturalWidth, (fh - pad * 2) / img.naturalHeight);
      const w = img.naturalWidth * scale; const h = img.naturalHeight * scale;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (fw - w) / 2, (fh - h) / 2, w, h);
    }
    return { blob: await canvasToBlob(canvas, 'image/png'), name: generateFileName('signature', 'png') };
  };

  const download = async () => {
    setMessage('');
    try {
      const made = await makeSignature();
      if (made) saveBlob(made.blob, made.name);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save the signature.');
    }
  };

  const now = { white: white ? 'yes' : 'no', size };
  const active = STARTERS.signature.find((item) => item.values.white === now.white && item.values.size === now.size)?.id ?? '';
  const pick = (id: string) => { const item = STARTERS.signature.find((entry) => entry.id === id); if (item) { setWhite(item.values.white === 'yes'); setSize(item.values.size); } };
  const startAgain = () => { setSig(null); setPadKey((k) => k + 1); setMessage(''); pick('clear'); };
  const sizeLabel = SIZES.find((item) => item.value === size)?.label ?? size;

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.signature, active)} openAlways openOnDesktop rememberAs="signature-start">
            <StarterChoices starters={STARTERS.signature} active={active} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title="Your signature" summary={sig ? 'Signature ready' : 'Not added yet'} openAlways openOnDesktop rememberAs="signature-pad">
            <SignaturePad key={padKey} onChange={setSig} />
          </MakerSection>
          <MakerSection step={3} title="Background and size" summary={`${white ? 'White background' : 'See-through'} · ${sizeLabel}`} openOnDesktop rememberAs="signature-look">
            <div className="space-y-3">
              <Toggle label="White background instead of see-through" checked={white} onChange={setWhite} hint="Some forms do not accept see-through pictures." />
              <ChoiceButtons label="Picture size" value={size} onChange={setSize} options={SIZES} />
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Nothing is saved, and the signature is made in this browser and never uploaded.',
            'A picture of your signature is not a legally binding e-signature on its own; use it where a plain image of your signature is accepted.',
            'Forms differ on the size and file limit. If yours asks for a file under a set number of KB, the Image Resizer can make it smaller.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`PNG · ${white ? 'white background' : 'see-through'} · ${sizeLabel}`}
            actions={(
              <MakerActions
                onDownload={() => void download()}
                disabled={!sig}
                mainLabel="Download PNG"
                share={<ShareFileButton iconOnly className={joinedIconButton} getFile={async () => { const made = await makeSignature(); return made ? toFile(made.blob, made.name) : null; }} />}
              />
            )}
            extras={<>
              <Link to="/sign-pdf" className="inline-flex min-h-10 items-center text-xs font-semibold text-orange-800 underline">Put it on a PDF</Link>
              <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} disabled={!sig} /></span>
            </>}
          >
            <div className="flex min-h-48 items-center justify-center rounded-lg border border-slate-200 p-3" style={white ? { background: '#ffffff' } : { backgroundImage: 'repeating-conic-gradient(#f1f5f9 0% 25%, #ffffff 0% 50%)', backgroundSize: '16px 16px' }}>
              {sig ? <img src={sig.src} alt="Your signature preview" className="mx-auto max-h-36 object-contain" style={size === 'original' ? undefined : { aspectRatio: size.replace('x', ' / '), objectFit: 'contain', width: '100%', maxWidth: '20rem' }} /> : <p className="py-6 text-center text-xs text-slate-500">Draw or type your signature in step 2. It appears here.</p>}
            </div>
            {message && <p role="status" className="text-xs text-red-700">{message}</p>}
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default SignatureMaker;
