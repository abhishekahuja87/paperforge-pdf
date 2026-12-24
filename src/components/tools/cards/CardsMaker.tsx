import React, { useMemo, useState } from 'react';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerActions, MakerPreview, PREVIEW_HEIGHT, iconButton } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { ShareFileButton } from '../../common/ShareFileButton';
import { SheetPreview } from '../paper/SheetPreview';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { printAs } from '../../../lib/pdf/printName';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { useShowPreviewOnArrival } from '../../../lib/ui/makerScroll';
import { MOTIFS, type MotifId } from '../../../lib/cards/motifs';
import { OCCASIONS, occasionById } from '../../../lib/cards/occasions';
import { ENVELOPES, buildCardSheets, buildColourSheet, buildEnvelopeSheet, type CardSettings, type ColourSettings, type EnvelopeSettings, type EnvelopeSize, type Frame, type Line } from '../../../lib/cards/layout';

export type CardsMode = 'card' | 'envelope' | 'colour';

const LINES = [{ value: 'fine', label: 'Thin' }, { value: 'normal', label: 'Medium' }, { value: 'thick', label: 'Thick (easy to colour)' }];
const FRAMES = [{ value: 'none', label: 'None' }, { value: 'line', label: 'Plain line' }, { value: 'dots', label: 'Dots' }, { value: 'scallop', label: 'Scallops' }];
const chip = (on: boolean): string => `min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold transition ${on ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;

const TITLES: Record<CardsMode, string> = { card: 'greeting-card', envelope: 'envelope', colour: 'colouring-greeting' };

/** The occasion buttons shared by the card and colouring pages. */
const OccasionPicker: React.FC<{ value: string; onPick: (id: string) => void }> = ({ value, onPick }) => (
  <div className="flex flex-wrap gap-2" role="group" aria-label="Occasion">
    {OCCASIONS.map((item) => <button key={item.id} type="button" aria-pressed={value === item.id} onClick={() => onPick(item.id)} className={chip(value === item.id)}>{item.label}</button>)}
  </div>
);

const MotifPicker: React.FC<{ value: string; onPick: (id: MotifId) => void }> = ({ value, onPick }) => (
  <div className="flex flex-wrap gap-2" role="group" aria-label="Picture to colour">
    {MOTIFS.map((item) => <button key={item.id} type="button" aria-pressed={value === item.id} onClick={() => onPick(item.id)} className={chip(value === item.id)}>{item.label}</button>)}
  </div>
);

const CardsMaker: React.FC<{ mode: CardsMode }> = ({ mode }) => {
  const [occasion, setOccasion] = useState('birthday');
  const first = occasionById(occasion);
  const [card, setCard] = useState<CardSettings>({ fold: 'side', size: 'a6', frame: 'line', inside: 'lines', line: 'thick', motif: first.motif, greeting: first.greeting, message: first.ideas[0], to: '', from: '' });
  const [envelope, setEnvelope] = useState<EnvelopeSettings>({ size: 'a6', motif: 'none', address: true, stamp: true, from: true, line: 'thick' });
  const [colour, setColour] = useState<ColourSettings>({ page: 'a4', motif: first.motif, greeting: first.greeting, name: true, frame: 'scallop', line: 'thick' });
  const [side, setSide] = useState<'outside' | 'inside'>('outside');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useShowPreviewOnArrival('cards-print');

  const pick = (id: string): void => {
    const next = occasionById(id);
    setOccasion(id);
    setCard((old) => ({ ...old, motif: next.motif, greeting: next.greeting, message: next.ideas[0] }));
    setColour((old) => ({ ...old, motif: next.motif, greeting: next.greeting }));
    setEnvelope((old) => (old.motif === 'none' ? old : { ...old, motif: next.motif }));
  };

  const cardSheets = useMemo(() => buildCardSheets(card), [card]);
  const sheets = useMemo(() => {
    if (mode === 'card') return cardSheets.inside ? [cardSheets.outside, cardSheets.inside] : [cardSheets.outside];
    if (mode === 'envelope') return [buildEnvelopeSheet(envelope)];
    return [buildColourSheet(colour)];
  }, [mode, cardSheets, envelope, colour]);
  const shown = mode === 'card' && side === 'inside' && cardSheets.inside ? cardSheets.inside : sheets[0];
  const hasInside = mode === 'card' && cardSheets.inside !== null;
  const showSide = hasInside ? side : 'outside';

  const makePdf = async (): Promise<{ blob: Blob; name: string }> => ({ blob: pdfBlob(await buildPdfFromSheets(sheets, 'Greeting card')), name: generateFileName(TITLES[mode], 'pdf', { details: mode === 'card' ? `${occasion}-${card.fold}` : mode === 'envelope' ? envelope.size : occasion }) });
  const download = async (): Promise<void> => {
    setBusy(true); setMessage('');
    try { const { blob, name } = await makePdf(); saveBlob(blob, name); } catch { setMessage('Could not build the PDF. Please try again.'); } finally { setBusy(false); }
  };

  const sizeLabel = mode === 'envelope' ? `${ENVELOPES[envelope.size].sheetLabel} portrait` : mode === 'colour' ? `${colour.page.toUpperCase()} portrait` : `${card.size === 'a5' ? 'A4' : 'A5'} ${card.fold === 'side' ? 'landscape' : 'portrait'}`;
  const occasionLabel = first.label;

  return (
    <section className="mx-auto min-w-0">
      <style>{`@media print { html, body { margin: 0 !important; height: ${shown.height}mm !important; max-height: ${shown.height}mm !important; overflow: hidden !important; } body * { visibility: hidden !important; } #cards-print, #cards-print * { visibility: visible !important; } #cards-print { position: fixed; left: 0; top: 0; width: ${shown.width}mm !important; height: ${shown.height}mm !important; box-shadow: none !important; border: 0 !important; } #cards-print svg { width: ${shown.width}mm !important; height: ${shown.height}mm !important; max-height: none !important; } @page { size: ${shown.width}mm ${shown.height}mm; margin: 0; } }`}</style>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] print:m-0 print:block print:h-0 print:overflow-hidden">
        <div className={optionsColumn}>
          {mode === 'envelope' ? (
            <>
              <MakerSection step={1} title="Envelope size" summary={`${ENVELOPES[envelope.size].label} · ${ENVELOPES[envelope.size].sheetLabel} paper`} openAlways openOnDesktop rememberAs="cards-env-size">
                <div className="space-y-2">
                  <ChoiceButtons label="Card the envelope is for" value={envelope.size} onChange={(value) => setEnvelope({ ...envelope, size: value as EnvelopeSize })} options={(Object.keys(ENVELOPES) as EnvelopeSize[]).map((id) => ({ value: id, label: ENVELOPES[id].label }))} />
                  <p className="text-[11px] text-slate-500">The envelope is a little bigger than the card so it slides in. {envelope.size === 'a5' ? 'An A5 card needs an envelope drawn on A3 paper, so print this one at a copy shop, or use the A6 or square sizes at home on A4.' : 'It fits on one A4 sheet.'}</p>
                </div>
              </MakerSection>
              <MakerSection step={2} title="Address side and picture" summary={[envelope.address && 'Address lines', envelope.stamp && 'Stamp box', envelope.motif !== 'none' && 'Picture'].filter(Boolean).join(' · ') || 'Plain'} openOnDesktop rememberAs="cards-env-look">
                <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                  <div className="space-y-2">
                    <Toggle label="Lines for the address" checked={envelope.address} onChange={(address) => setEnvelope({ ...envelope, address })} />
                    <Toggle label="Box for the stamp" checked={envelope.stamp} onChange={(stamp) => setEnvelope({ ...envelope, stamp })} />
                    <Toggle label="Lines for the sender" checked={envelope.from} onChange={(from) => setEnvelope({ ...envelope, from })} />
                    <p className="text-[11px] text-slate-500">Write the address by hand after folding.</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700">Picture to colour in the corner</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" aria-pressed={envelope.motif === 'none'} onClick={() => setEnvelope({ ...envelope, motif: 'none' })} className={chip(envelope.motif === 'none')}>No picture</button>
                      <button type="button" aria-pressed={envelope.motif !== 'none'} onClick={() => setEnvelope({ ...envelope, motif: first.motif })} className={chip(envelope.motif !== 'none')}>{occasionLabel} picture</button>
                    </div>
                    {envelope.motif !== 'none' && <MotifPicker value={envelope.motif} onPick={(motif) => setEnvelope({ ...envelope, motif })} />}
                    <ChoiceButtons label="Line thickness" value={envelope.line} onChange={(value) => setEnvelope({ ...envelope, line: value as Line })} options={LINES} />
                  </div>
                </div>
              </MakerSection>
            </>
          ) : (
            <>
              <MakerSection step={1} title="Choose the occasion" summary={occasionLabel} openAlways openOnDesktop rememberAs="cards-occasion">
                <OccasionPicker value={occasion} onPick={pick} />
                <p className="mt-2 text-[11px] text-slate-500">Picking an occasion fills in a picture and a greeting. You can change both below.</p>
              </MakerSection>
              {mode === 'card' ? (
                <>
                  <MakerSection step={2} title="Card shape and size" summary={`${card.fold === 'side' ? 'Side-fold' : 'Top-fold'} · folded ${card.size.toUpperCase()}`} openOnDesktop rememberAs="cards-shape">
                    <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700">How the card folds</p>
                        <ChoiceButtons label="Fold" value={card.fold} onChange={(value) => { setCard({ ...card, fold: value as CardSettings['fold'], inside: value === 'top' ? 'none' : card.inside }); setSide('outside'); }} options={[{ value: 'side', label: 'Side-fold (opens like a book)' }, { value: 'top', label: 'Top-fold (opens upwards)' }]} />
                        <p className="text-[11px] text-slate-500">{card.fold === 'side' ? 'Print on a landscape sheet. The front is on the right, the back on the left, and page 2 is the inside.' : 'Print on a portrait sheet. The front is the lower half and the upside-down back is the upper half. The inside stays blank, so write your message by hand.'}</p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700">Size of the folded card</p>
                        <ChoiceButtons label="Folded size" value={card.size} onChange={(value) => setCard({ ...card, size: value as CardSettings['size'] })} options={[{ value: 'a6', label: 'A6 (from an A5 sheet)' }, { value: 'a5', label: 'A5 (from an A4 sheet)' }]} />
                        <p className="text-[11px] text-slate-500">A6 fits a small envelope. For A5, make an envelope on the envelope page.</p>
                      </div>
                    </div>
                  </MakerSection>
                  <MakerSection step={3} title="Words and names" summary={card.greeting || 'No greeting'} openOnDesktop rememberAs="cards-words">
                    <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                      <label className="block text-xs font-semibold text-slate-700">Greeting on the front
                        <input type="text" maxLength={40} value={card.greeting} onChange={(event) => setCard({ ...card, greeting: event.target.value })} className={fieldClass} />
                      </label>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700">Inside the card</p>
                        <ChoiceButtons label="Inside" value={card.inside} onChange={(value) => { setCard({ ...card, inside: value as CardSettings['inside'] }); if (value === 'none') setSide('outside'); }} options={[{ value: 'lines', label: 'Lines to write on' }, { value: 'message', label: 'Words to trace' }, { value: 'none', label: 'Blank' }]} />
                        {card.fold === 'top' && <p className="text-[11px] text-slate-500">A top-fold card has no printed inside. Choose the side-fold to print one.</p>}
                      </div>
                      {card.inside === 'message' && card.fold === 'side' && (
                        <div className="space-y-2 md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700">Message inside, printed in grey to trace over
                            <textarea maxLength={110} rows={2} value={card.message} onChange={(event) => setCard({ ...card, message: event.target.value })} className={fieldClass} />
                          </label>
                          <div className="flex flex-wrap gap-2" role="group" aria-label="Words to copy">
                            {first.ideas.map((idea) => <button key={idea} type="button" onClick={() => setCard({ ...card, message: idea })} className={chip(card.message === idea)}>{idea}</button>)}
                          </div>
                        </div>
                      )}
                      <label className="block text-xs font-semibold text-slate-700">To (optional)
                        <input type="text" maxLength={30} value={card.to} onChange={(event) => setCard({ ...card, to: event.target.value })} className={fieldClass} />
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">From (optional)
                        <input type="text" maxLength={30} value={card.from} onChange={(event) => setCard({ ...card, from: event.target.value })} className={fieldClass} />
                      </label>
                      <p className="text-[11px] text-slate-500 md:col-span-2">Names are only drawn on the page and are not kept anywhere. The greeting letters are light grey so you can trace over them with a pen or marker.</p>
                    </div>
                  </MakerSection>
                  <MakerSection step={4} title="Picture and border" summary={`${MOTIFS.find((item) => item.id === card.motif)?.label ?? ''} · ${FRAMES.find((item) => item.value === card.frame)?.label ?? ''} border`} openOnDesktop rememberAs="cards-art">
                    <div className="space-y-3">
                      <MotifPicker value={card.motif} onPick={(motif) => setCard({ ...card, motif })} />
                      <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Border</p><ChoiceButtons label="Border" value={card.frame} onChange={(value) => setCard({ ...card, frame: value as Frame })} options={FRAMES} /></div>
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Line thickness</p><ChoiceButtons label="Line thickness" value={card.line} onChange={(value) => setCard({ ...card, line: value as Line })} options={LINES} /></div>
                      </div>
                    </div>
                  </MakerSection>
                </>
              ) : (
                <>
                  <MakerSection step={2} title="Picture and words" summary={`${MOTIFS.find((item) => item.id === colour.motif)?.label ?? ''} · ${colour.greeting}`} openOnDesktop rememberAs="cards-colour-art">
                    <div className="space-y-3">
                      <MotifPicker value={colour.motif} onPick={(motif) => setColour({ ...colour, motif })} />
                      <label className="block text-xs font-semibold text-slate-700">Greeting to trace (printed in grey)
                        <input type="text" maxLength={40} value={colour.greeting} onChange={(event) => setColour({ ...colour, greeting: event.target.value })} className={fieldClass} />
                      </label>
                      <Toggle label="Add a line for the child's name" checked={colour.name} onChange={(name) => setColour({ ...colour, name })} hint="The line is blank. Nothing is typed or stored." />
                    </div>
                  </MakerSection>
                  <MakerSection step={3} title="Page, border and lines" summary={`${colour.page.toUpperCase()} · ${FRAMES.find((item) => item.value === colour.frame)?.label ?? ''} border`} openOnDesktop rememberAs="cards-colour-page">
                    <div className="grid gap-x-6 gap-y-3 md:grid-cols-3">
                      <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Paper</p><ChoiceButtons label="Paper" value={colour.page} onChange={(value) => setColour({ ...colour, page: value as ColourSettings['page'] })} options={[{ value: 'a4', label: 'A4' }, { value: 'a5', label: 'A5' }]} /></div>
                      <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Border</p><ChoiceButtons label="Border" value={colour.frame} onChange={(value) => setColour({ ...colour, frame: value as Frame })} options={FRAMES} /></div>
                      <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Line thickness</p><ChoiceButtons label="Line thickness" value={colour.line} onChange={(value) => setColour({ ...colour, line: value as Line })} options={LINES} /></div>
                    </div>
                  </MakerSection>
                </>
              )}
            </>
          )}

          <ToolNotes folded items={mode === 'card' ? [
            'Print at 100% (Actual size) on plain paper or light card. Fold along the dashed line.',
            'For the inside page, print page 2 on the back of page 1, turning the paper over like the page of a book. Or print it on its own and write by hand.',
            'Colour the front with pencils or felt pens, and trace over the grey letters with a darker pen.',
            'Nothing you type leaves your device and nothing is saved.',
          ] : mode === 'envelope' ? [
            'Print at 100% (Actual size), colour the front if you like, and cut along the solid lines.',
            'Fold every flap backwards, away from you, along the dashed lines. Glue the side flaps under the bottom flap.',
            'Slide the card in, then glue or tape the pointed top flap down.',
            'Printers cannot print to the very edge, so keep the cutting lines a little inside the paper.',
          ] : [
            'Print at 100% (Actual size) on plain paper. Colour the picture and trace over the grey letters.',
            'Thick lines are easiest for small hands. Choose Medium or Thin for older children.',
            'To make a card from the picture, cut the page out and glue it on folded card.',
            'Nothing you type leaves your device and nothing is saved.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={sizeLabel}
            controls={hasInside ? (
              <span className="flex gap-1" role="group" aria-label="Preview side">
                {(['outside', 'inside'] as const).map((value) => <button key={value} type="button" aria-pressed={showSide === value} onClick={() => setSide(value)} className={`h-8 rounded-md border px-2 text-[11px] font-semibold ${showSide === value ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700'}`}>{value === 'outside' ? 'Outside' : 'Inside'}</button>)}
              </span>
            ) : undefined}
            actions={(
              <MakerActions
                onDownload={() => void download()}
                busy={busy}
                pages={sheets.length}
                onPrint={() => printAs(TITLES[mode], { details: mode === 'card' ? `${occasion}-${showSide}` : mode === 'envelope' ? envelope.size : occasion })}
                share={<ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await makePdf(); return toFile(blob, name); }} />}
              />
            )}
            fullView={<SheetPreview sheet={shown} id="cards-full" pageLabel={null} fitHeight="calc(100vh - 4.5rem)" />}
            extras={<><PrintCreditToggle compact />{message && <span role="status" className="text-xs text-red-700">{message}</span>}</>}
          >
            <div id="cards-print" className="mx-auto w-full max-w-xl">
              <SheetPreview sheet={shown} id="cards-svg" pageLabel={null} desktopHeight={PREVIEW_HEIGHT} />
            </div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default CardsMaker;
