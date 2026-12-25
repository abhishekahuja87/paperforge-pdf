import React, { useMemo, useState } from 'react';
import { StarterChoices, starterSummary } from '../../../common/StarterChoices';
import STARTERS from '../../../../locales/packs/toolstarters.en.json';
import { clearKept, useKeptState } from '../../../../lib/persist/useKeptState';
import { Download, Shuffle } from 'lucide-react';
import { MakerSection } from '../../../common/MakerSection';
import { optionsColumn } from '../../../common/MakerColumns';
import { MakerPreview, actionButton, iconButton } from '../../../common/MakerPreview';
import { ToolNotes } from '../../../common/ToolNotes';
import { ClearSavedButton } from '../../../common/ClearSavedButton';
import { fieldClass } from '../../../common/FieldKit';
import { makeBook, type TambolaTicket } from '../../../../lib/kids/tambola';
import { TAMBOLA_THEMES, buildTambolaPdf, pdfSafe } from '../../../../lib/kids/tambolaPdf';
import { generateFileName } from '../../../../lib/pdf/naming';
import { pdfBlob } from '../../../../lib/pdf/toBlob';
import { saveBlob } from '../../../../lib/images/canvas';
import { toFile } from '../../../../lib/share/shareFile';
import { ShareFileButton } from '../../../common/ShareFileButton';

const COLOURS: Record<string, string> = { orange: '#ea580c', blue: '#1d4ed8', green: '#15803d', pink: '#db2777', purple: '#6d28d9' };

/** One ticket. small: the size used in the live preview panel; the full-screen view uses the larger cells. */
const Ticket: React.FC<{ ticket: TambolaTicket; number: number; colour: string; small?: boolean }> = ({ ticket, number, colour, small = false }) => (
  <div className="overflow-hidden rounded-lg border-2 bg-white" style={{ borderColor: colour }}>
    <div className={`px-2 py-0.5 font-bold text-white ${small ? 'text-xs' : 'text-xs'}`} style={{ background: colour }}>Ticket {number}</div>
    <div className="grid grid-cols-9">
      {ticket.flatMap((row, r) => row.map((value, c) => (
        <div key={`${r}-${c}`} className={`flex items-center justify-center border font-black tabular-nums text-slate-900 ${small ? 'h-6 text-xs' : 'h-10 text-base'}`} style={{ borderColor: `${colour}99`, background: value === null ? `${colour}1f` : '#fff' }}>{value}</div>
      )))}
    </div>
  </div>
);

const TicketMakerInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [books, setBooks] = useKeptState<number>('tambola', 'books', 1);
  const [title, setTitle] = useKeptState<string>('tambola', 'title', 'Tambola');
  const [footer, setFooter] = useKeptState<string>('tambola', 'footer', '');
  const [theme, setTheme] = useKeptState<string>('tambola', 'theme', 'orange');
  const [seed, setSeed] = useState(0);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // Tickets are made fresh whenever the number of sheets changes or "New tickets" is pressed.
  const made = useMemo(() => Array.from({ length: books }, () => makeBook()), [books, seed]);
  const colour = COLOURS[theme] ?? COLOURS.orange;
  const cleaned = pdfSafe(title) !== title.trim() || pdfSafe(footer) !== footer.trim();

  /** Builds the tickets PDF and its file name; Save and Share both use it. */
  const makePdf = async (): Promise<{ blob: Blob; name: string }> => ({
    blob: pdfBlob(await buildTambolaPdf(made, { title, footer, theme })),
    name: generateFileName('tambola-tickets', 'pdf', { base: pdfSafe(title) || 'tambola', details: `${books * 6}-tickets` }),
  });

  const download = async () => {
    setBusy(true);
    setMessage('');
    try {
      const { blob, name } = await makePdf();
      saveBlob(blob, name);
    } catch {
      setMessage('The PDF could not be created. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const sheetShown = Math.min(shown, made.length - 1);
  const sheet = (small: boolean) => (
    <div className={`grid gap-2 ${small ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
      {made[sheetShown]!.map((ticket, index) => <Ticket key={index} ticket={ticket} number={sheetShown * 6 + index + 1} colour={colour} small={small} />)}
    </div>
  );

  const starters = STARTERS.tambola;
  const activeStarter = starters.find((s) => s.books === books && s.title === title && s.theme === theme)?.id ?? '';
  const pickStarter = (id: string) => { const s = starters.find((item) => item.id === id); if (s) { setBooks(s.books); setTitle(s.title); setTheme(s.theme); setShown(0); } };
  return (
    <section className="mx-auto min-w-0">
      {/* Same layout as the printable makers: options on the left, the sheet preview sticky on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="tambola-start">
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Your tickets" summary={`${books} ${books === 1 ? 'sheet' : 'sheets'} · ${books * 6} tickets`} openAlways openOnDesktop rememberAs="tambola-tickets">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">
                Title on top
                <input className={fieldClass} value={title} maxLength={40} onChange={(event) => setTitle(event.target.value)} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Line at the bottom (optional)
                <input className={fieldClass} value={footer} maxLength={60} placeholder="For example, Hosted by the Sharma family" onChange={(event) => setFooter(event.target.value)} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Number of sheets
                <select className={fieldClass} value={books} onChange={(event) => { setBooks(Number(event.target.value)); setShown(0); }}>
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{n} sheet{n > 1 ? 's' : ''} ({n * 6} tickets)</option>)}
                </select>
              </label>
              <div className="text-xs font-semibold text-slate-700">
                Colour
                <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Ticket colour">
                  {TAMBOLA_THEMES.map((item) => (
                    <button key={item.id} type="button" onClick={() => setTheme(item.id)} aria-pressed={theme === item.id} aria-label={item.label} title={item.label}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${theme === item.id ? 'border-orange-600' : 'border-slate-200 hover:border-slate-400'}`}>
                      <span className="h-5 w-5 rounded-full" style={{ background: COLOURS[item.id] }} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {cleaned && <p className="mt-2 text-xs text-amber-800">The printed sheet can show English letters, numbers and common symbols only. Other letters will be left out of the PDF.</p>}
          </MakerSection>

          <ToolNotes folded items={[
            'Each sheet has 6 tickets that use every number from 1 to 90 exactly once, like a printed tambola book. Every ticket has 15 numbers, 5 in each row. Each sheet is different; New tickets makes a fresh set.',
            'The PDF is A4, one sheet per page, with the title, the prize line and ticket numbers added.',
            'Your title, line and choices are kept in this browser only, so a refresh keeps them. Start again removes them.',
          ]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`A4 · 6 tickets a sheet`}
            page={{ index: sheetShown, count: made.length, onChange: setShown }}
            actions={(
              <div className="space-y-2">
                <button type="button" onClick={() => void download()} disabled={busy} className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-orange-700 px-3 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-60"><Download className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 text-center leading-tight">{busy ? 'Making the PDF…' : 'Download PDF'}</span>{!busy && books > 1 && <span className="shrink-0 rounded-full bg-white/20 px-1.5 text-xs font-semibold max-[340px]:hidden">{books} pages</span>}</button>
                <div className="grid grid-cols-2 gap-2 min-[380px]:flex min-[380px]:flex-nowrap">
                  <button type="button" onClick={() => setSeed((value) => value + 1)} className={actionButton}><Shuffle className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">New tickets</span></button>
                  <ShareFileButton iconOnly className={iconButton} getFile={async () => { const { blob, name } = await makePdf(); return toFile(blob, name); }} />
                </div>
              </div>
            )}
            fullView={<div className="mx-auto max-w-4xl rounded-lg bg-white p-4">{sheet(false)}</div>}
            extras={<><ClearSavedButton compact onClear={onStartAgain} />{message && <p role="alert" className="w-full text-xs font-semibold text-red-700">{message}</p>}</>}
          >
            <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-sm">{sheet(true)}</div>
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

/** Start again clears what was kept and rebuilds the tool from its defaults. */
export const TicketMaker: React.FC = () => {
  const [round, setRound] = useState(0);
  return <TicketMakerInner key={round} onStartAgain={() => { clearKept('tambola'); setRound((n) => n + 1); }} />;
};
