import React, { useMemo, useState } from 'react';
import { AdvancedOptions } from '../../common/AdvancedOptions';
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
import type { Sheet } from '../../../lib/paper/geometry';
import { POPUPS, buildEnvelopeSteps, buildPopupCard, buildPopupSteps, type PopUp, type PopUpSettings, ENVELOPES, buildCardSheets, buildColourSheet, buildEnvelopeSheet, type CardSettings, type ColourSettings, type EnvelopeSettings, type EnvelopeSize, type Frame, type Line } from '../../../lib/cards/layout';

export type CardsMode = 'card' | 'envelope' | 'colour' | 'popup';

const LINES = [{ value: 'fine', label: 'Thin' }, { value: 'normal', label: 'Medium' }, { value: 'thick', label: 'Thick' }];
const FRAMES = [{ value: 'none', label: 'None' }, { value: 'line', label: 'Plain line' }, { value: 'dots', label: 'Dots' }, { value: 'scallop', label: 'Scallops' }];
const chip = (on: boolean): string => `min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold transition ${on ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;

/** What pops up for each occasion (a gift box when nothing fits better). */
const POPUP_FOR: Record<string, PopUp> = { birthday: 'cake', diwali: 'star', holi: 'star', eid: 'star', newyear: 'star', congrats: 'star', mothers: 'heart', thanks: 'heart', getwell: 'heart', friends: 'heart', rakhi: 'gift', christmas: 'gift', fathers: 'gift', teachers: 'gift' };

const TITLES: Record<CardsMode, string> = { card: 'greeting-card', envelope: 'envelope', colour: 'colouring-greeting', popup: 'pop-up-card' };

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
  const [card, setCard] = useState<CardSettings>({ fold: 'side', size: 'a6', frame: 'line', inside: 'lines', line: 'normal', motif: first.motif, greeting: first.greeting, message: first.ideas[0], to: '', from: '' });
  const [envelope, setEnvelope] = useState<EnvelopeSettings>({ size: 'a6', motif: 'none', address: true, stamp: true, from: true, line: 'normal' });
  const [colour, setColour] = useState<ColourSettings>({ page: 'a4', motif: first.motif, greeting: first.greeting, name: true, frame: 'scallop', line: 'normal' });
  const [popup, setPopup] = useState<PopUpSettings>({ motif: first.motif, greeting: first.greeting, popup: POPUP_FOR.birthday, line: 'normal' });
  const [side, setSide] = useState<string>('outside');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useShowPreviewOnArrival('cards-print');

  const pick = (id: string): void => {
    const next = occasionById(id);
    setOccasion(id);
    setCard((old) => ({ ...old, motif: next.motif, greeting: next.greeting, message: next.ideas[0] }));
    setColour((old) => ({ ...old, motif: next.motif, greeting: next.greeting }));
    setPopup((old) => ({ ...old, motif: next.motif, greeting: next.greeting, popup: POPUP_FOR[id] ?? 'gift' }));
    setEnvelope((old) => (old.motif === 'none' ? old : { ...old, motif: next.motif }));
  };

  const cardSheets = useMemo(() => buildCardSheets(card), [card]);
  /** The pages of the PDF, and what the preview can show: the sheet itself, an inside page and a how-to page. */
  const views = useMemo((): { id: string; label: string; sheet: Sheet }[] => {
    if (mode === 'card') return [{ id: 'outside', label: 'Outside', sheet: cardSheets.outside }, ...(cardSheets.inside ? [{ id: 'inside', label: 'Inside', sheet: cardSheets.inside }] : []), { id: 'steps', label: 'How to make it', sheet: cardSheets.steps }];
    if (mode === 'envelope') return [{ id: 'outside', label: 'Envelope', sheet: buildEnvelopeSheet(envelope) }, { id: 'steps', label: 'How to make it', sheet: buildEnvelopeSteps() }];
    if (mode === 'popup') return [{ id: 'outside', label: 'Card', sheet: buildPopupCard(popup) }, { id: 'steps', label: 'How to make it', sheet: buildPopupSteps() }];
    return [{ id: 'outside', label: 'Page', sheet: buildColourSheet(colour) }];
  }, [mode, cardSheets, envelope, colour, popup]);
  const sheets = views.map((view) => view.sheet);
  const showSide = views.some((view) => view.id === side) ? side : 'outside';
  const shown = (views.find((view) => view.id === showSide) ?? views[0]).sheet;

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
            <MakerSection step={1} title="Choose the card size" summary={`${ENVELOPES[envelope.size].label} · ${ENVELOPES[envelope.size].sheetLabel} paper`} openAlways openOnDesktop rememberAs="cards-env-size">
              <div className="space-y-3">
                <ChoiceButtons label="Card the envelope is for" value={envelope.size} onChange={(value) => setEnvelope({ ...envelope, size: value as EnvelopeSize })} options={(Object.keys(ENVELOPES) as EnvelopeSize[]).map((id) => ({ value: id, label: ENVELOPES[id].label }))} />
                <p className="text-[11px] text-slate-500">The envelope is a little bigger than the card so it slides in. {envelope.size === 'a5' ? 'An A5 card needs A3 paper, so print this one at a copy shop, or choose A6 or square to print at home on A4.' : 'It fits on one A4 sheet.'}</p>
                <AdvancedOptions showLabel="More choices" hideLabel="Fewer choices">
                  <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                    <div className="space-y-2">
                      <Toggle label="Lines for the address" checked={envelope.address} onChange={(address) => setEnvelope({ ...envelope, address })} />
                      <Toggle label="Box for the stamp" checked={envelope.stamp} onChange={(stamp) => setEnvelope({ ...envelope, stamp })} />
                      <Toggle label="Lines for the sender" checked={envelope.from} onChange={(from) => setEnvelope({ ...envelope, from })} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700">Picture to colour in the corner</p>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" aria-pressed={envelope.motif === 'none'} onClick={() => setEnvelope({ ...envelope, motif: 'none' })} className={chip(envelope.motif === 'none')}>No picture</button>
                        <button type="button" aria-pressed={envelope.motif !== 'none'} onClick={() => setEnvelope({ ...envelope, motif: first.motif })} className={chip(envelope.motif !== 'none')}>Add a picture</button>
                      </div>
                      {envelope.motif !== 'none' && <MotifPicker value={envelope.motif} onPick={(motif) => setEnvelope({ ...envelope, motif })} />}
                      <ChoiceButtons label="Line thickness" value={envelope.line} onChange={(value) => setEnvelope({ ...envelope, line: value as Line })} options={LINES} />
                    </div>
                  </div>
                </AdvancedOptions>
              </div>
            </MakerSection>
          ) : (
            <>
              <MakerSection step={1} title="Choose the occasion" summary={occasionLabel} openAlways openOnDesktop rememberAs="cards-occasion">
                <OccasionPicker value={occasion} onPick={pick} />
              </MakerSection>
              <MakerSection step={2} title="Check the words" summary={(mode === 'card' ? card.greeting : mode === 'popup' ? popup.greeting : colour.greeting) || 'No greeting'} openAlways openOnDesktop rememberAs="cards-words">
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-700">Greeting (printed in grey, to trace over with a pen)
                    <input type="text" maxLength={40} value={mode === 'card' ? card.greeting : mode === 'popup' ? popup.greeting : colour.greeting} onChange={(event) => (mode === 'card' ? setCard({ ...card, greeting: event.target.value }) : mode === 'popup' ? setPopup({ ...popup, greeting: event.target.value }) : setColour({ ...colour, greeting: event.target.value }))} className={fieldClass} />
                  </label>
                  <AdvancedOptions showLabel="More choices" hideLabel="Fewer choices">
                    {mode === 'popup' ? (
                      <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                        <div className="space-y-1 md:col-span-2"><p className="text-xs font-semibold text-slate-700">What pops up</p><ChoiceButtons label="What pops up" value={popup.popup} onChange={(value) => setPopup({ ...popup, popup: value as PopUp })} options={POPUPS.map((item) => ({ value: item.id, label: item.label }))} /></div>
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Line thickness</p><ChoiceButtons label="Line thickness" value={popup.line} onChange={(value) => setPopup({ ...popup, line: value as Line })} options={LINES} /></div>
                        <div className="space-y-1 md:col-span-2"><p className="text-xs font-semibold text-slate-700">Picture on the back wall</p><MotifPicker value={popup.motif} onPick={(motif) => setPopup({ ...popup, motif })} /></div>
                      </div>
                    ) : mode === 'card' ? (
                      <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">How it folds</p>
                          <ChoiceButtons label="Fold" value={card.fold} onChange={(value) => { setCard({ ...card, fold: value as CardSettings['fold'], inside: value === 'top' ? 'none' : card.inside === 'none' ? 'lines' : card.inside }); setSide('outside'); }} options={[{ value: 'side', label: 'Opens like a book' }, { value: 'top', label: 'Opens upwards' }]} />
                        </div>
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Folded size</p>
                          <ChoiceButtons label="Folded size" value={card.size} onChange={(value) => setCard({ ...card, size: value as CardSettings['size'] })} options={[{ value: 'a6', label: 'A6 (small)' }, { value: 'a5', label: 'A5 (bigger)' }]} />
                        </div>
                        {card.fold === 'side' && (
                          <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Inside the card</p>
                            <ChoiceButtons label="Inside" value={card.inside} onChange={(value) => { setCard({ ...card, inside: value as CardSettings['inside'] }); if (value === 'none') setSide('outside'); }} options={[{ value: 'lines', label: 'Lines to write on' }, { value: 'message', label: 'Words to trace' }, { value: 'none', label: 'Blank' }]} />
                          </div>
                        )}
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Border</p><ChoiceButtons label="Border" value={card.frame} onChange={(value) => setCard({ ...card, frame: value as Frame })} options={FRAMES} /></div>
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Line thickness</p><ChoiceButtons label="Line thickness" value={card.line} onChange={(value) => setCard({ ...card, line: value as Line })} options={LINES} /></div>
                        {card.fold === 'side' && card.inside === 'message' && (
                          <div className="space-y-2 md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-700">Message inside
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
                        <div className="space-y-1 md:col-span-2"><p className="text-xs font-semibold text-slate-700">Picture</p><MotifPicker value={card.motif} onPick={(motif) => setCard({ ...card, motif })} /></div>
                      </div>
                    ) : (
                      <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Paper</p><ChoiceButtons label="Paper" value={colour.page} onChange={(value) => setColour({ ...colour, page: value as ColourSettings['page'] })} options={[{ value: 'a4', label: 'A4' }, { value: 'a5', label: 'A5' }]} /></div>
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Border</p><ChoiceButtons label="Border" value={colour.frame} onChange={(value) => setColour({ ...colour, frame: value as Frame })} options={FRAMES} /></div>
                        <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Line thickness</p><ChoiceButtons label="Line thickness" value={colour.line} onChange={(value) => setColour({ ...colour, line: value as Line })} options={LINES} /></div>
                        <Toggle label="Line for the child's name" checked={colour.name} onChange={(name) => setColour({ ...colour, name })} />
                        <div className="space-y-1 md:col-span-2"><p className="text-xs font-semibold text-slate-700">Picture</p><MotifPicker value={colour.motif} onPick={(motif) => setColour({ ...colour, motif })} /></div>
                      </div>
                    )}
                  </AdvancedOptions>
                </div>
              </MakerSection>
            </>
          )}

          <ToolNotes folded items={mode === 'card' ? [
            'Print at 100% (Actual size) on plain paper or light card. Fold along the dashed line.',
            'For the inside page, print page 2 on the back of page 1, turning the paper over like the page of a book. Or print it on its own and write by hand.',
            'Colour the front with pencils or felt pens, and trace over the grey letters with a darker pen.',
            'Nothing you type leaves your device and nothing is saved.',
          ] : mode === 'popup' ? [
            'Print both pages at 100% (Actual size). Page 2 shows each step with a picture.',
            'Colour page 1 while it is flat, then cut the two red lines. Ask a grown-up to help with the scissors.',
            'Fold the card in half with the pictures inside, crease the strip forward and back, then push it through toward you.',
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
            controls={views.length > 1 ? (
              <span className="flex gap-1" role="group" aria-label="Preview page">
                {views.map((view) => <button key={view.id} type="button" aria-pressed={showSide === view.id} onClick={() => setSide(view.id)} className={`h-8 rounded-md border px-2 text-[11px] font-semibold ${showSide === view.id ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700'}`}>{view.label}</button>)}
              </span>
            ) : undefined}
            actions={(
              <MakerActions
                onDownload={() => void download()}
                busy={busy}
                pages={sheets.length}
                onPrint={() => printAs(TITLES[mode], { details: mode === 'card' || mode === 'popup' ? `${occasion}-${showSide}` : mode === 'envelope' ? envelope.size : occasion })}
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
