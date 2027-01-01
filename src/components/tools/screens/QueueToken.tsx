import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppWindow, BellRing, FileText, MonitorUp, Plus, RotateCcw, Ticket, Trash2, Undo2, UserX, Volume2, X } from 'lucide-react';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { buildPdfFromSheets } from '../../../lib/paper/pdf';
import { announce, ring, voiceFor, voicesNow } from '../../../lib/board/speak';
import { slipSheets, type SlipJob } from '../../../lib/board/slips';
import { callAgain, callNextAt, callNumber, fromStarter, label, LANGS, MAX_COUNTERS, notHere, phraseOf, reached, readBoard, starterOf, stepBack, tokenOf, TOKEN_STARTERS, tokenScene, waiting, waitText, type Counter, type TokenBoard } from '../../../lib/board/token';
import { lookById } from '../../../lib/board/looks';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { PrivateFields } from '../../../lib/shareState';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { ChoiceButtons, fieldClass, NumberField } from '../../common/FieldKit';
import { MainActionButton } from '../../common/MainActionButton';
import { VideoTile } from '../../common/HowToVideo';
import { MakerSection } from '../../common/MakerSection';
import { Toggle } from '../../common/PanelKit';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { SaveResult } from '../../common/SaveResult';
import { starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { BoardCanvas } from '../board/BoardCanvas';
import { barButton } from '../board/BoardScreen';
import { LookPicker, TemplateGallery } from '../board/LookPicker';
import { isTvWindow, TokenTvWindow, tokenShow, useTvLink } from '../board/TokenTv';
import { MediaLayout, MediaPanel, mediaSecond } from '../media/MediaLayout';
import { BoardScenes, PhotoField } from '../board/PhotoEditor';
import { ScreenShell } from './ScreenShell';

const KEY = 'mdu-token-v1', FIRST = fromStarter(TOKEN_STARTERS[0]!), CAPTION = 'mb-1.5 text-xs font-semibold text-slate-700', LABEL = 'block text-xs font-semibold text-slate-700';

/** The starters as pictures, with some numbers already called. */
const GALLERY = TOKEN_STARTERS.map((s) => { const board = fromStarter(s); return { id: s.id, label: s.label, hint: s.hint, scene: tokenScene({ ...board, lastCall: 'c1', counters: board.counters.map((c, i) => ({ ...c, current: [24, 7, 21, 18][i] ?? 5 })) }) }; });

/** Keeps the list of voices of this device, which some browsers fill in a moment later. */
function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => { if (!('speechSynthesis' in window)) return undefined; const read = () => setVoices(voicesNow()); read(); window.speechSynthesis.addEventListener?.('voiceschanged', read); return () => window.speechSynthesis.removeEventListener?.('voiceschanged', read); }, []);
  return voices;
}

const Slips: React.FC<{ board: TokenBoard }> = ({ board }) => {
  const [queue, setQueue] = useState(board.counters[0]!.id), [from, setFrom] = useState(1), [count, setCount] = useState(48), [perPage, setPerPage] = useState<SlipJob['perPage']>(24), [note, setNote] = useState('Please wait for your number on the screen');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [made, setMade] = useState<{ url: string; key: string } | null>(null);
  const counter = board.counters.find((c) => c.id === queue) ?? board.counters[0]!, key = JSON.stringify([board.heading, counter.name, counter.prefix, board.width, board.shared, from, count, perPage, note]);
  useEffect(() => () => { if (made) URL.revokeObjectURL(made.url); }, [made]);
  const make = async () => {
    setBusy(true); setError('');
    try { const tokens = Array.from({ length: count }, (_, i) => label(board, counter.prefix, from + i)); setMade({ url: URL.createObjectURL(bytesToBlob(await buildPdfFromSheets(await slipSheets({ heading: board.heading, counter: board.shared ? '' : counter.name, note, tokens, perPage }), 'Token slips'), 'application/pdf')), key }); }
    catch { setError('The PDF could not be made. Please try fewer tokens.'); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      {!board.shared && board.counters.length > 1 && <div><p className={CAPTION}>For which counter?</p><ChoiceButtons label="Slips for" value={counter.id} onChange={setQueue} options={board.counters.map((c) => ({ value: c.id, label: c.name || 'Counter' }))} /></div>}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3"><NumberField label="First number" value={from} min={1} max={99999} onChange={setFrom} /><NumberField label="How many" value={count} min={1} max={400} onChange={setCount} /></div>
      <div><p className={CAPTION}>Slips on one A4 page</p><ChoiceButtons label="Slips on one page" value={String(perPage)} onChange={(value) => setPerPage(Number(value) as SlipJob['perPage'])} options={[{ value: '12', label: '12, large' }, { value: '24', label: '24, medium' }, { value: '40', label: '40, small' }]} /></div>
      <label className={LABEL}>Small line on each slip<input value={note} maxLength={90} onChange={(event) => setNote(event.target.value)} className={fieldClass} /></label>
      <PrintCreditToggle />
      {(!made || made.key !== key) && <button type="button" disabled={busy} onClick={() => void make()} className={mediaSecond}><FileText className="h-4 w-4" aria-hidden="true" />{busy ? 'Making the PDF…' : 'Make the PDF'}</button>}
      {error && <p role="alert" className="text-xs font-semibold text-red-700">{error}</p>}
      {made && <SaveResult href={made.url} name="Token slips.pdf" label="Your PDF is ready" saveLabel="Save PDF" outdated={made.key !== key} detail={made.key === key ? `${count} slips on ${Math.ceil(count / perPage)} ${count > perPage ? 'pages' : 'page'}` : undefined} />}
    </div>
  );
};

const TokenDesk: React.FC<{ board: TokenBoard; setBoard: React.Dispatch<React.SetStateAction<TokenBoard>> }> = ({ board, setBoard }) => {
  const [full, setFull] = useState(false), [typed, setTyped] = useState(''), [blocked, setBlocked] = useState(false), voices = useVoices(), tv = useTvLink(board);
  const latest = useRef(board); latest.current = board;
  const patch = (changes: Partial<TokenBoard>) => setBoard((now) => ({ ...now, ...changes }));
  const patchCounter = (id: string, changes: Partial<Counter>) => setBoard((now) => ({ ...now, counters: now.counters.map((c) => (c.id === id ? { ...c, ...changes } : c)) }));
  /** Changes the numbers and, for a call, rings and speaks. */
  const run = useCallback((next: TokenBoard, id?: string) => { latest.current = next; setBoard(next); const c = id ? next.counters.find((one) => one.id === id) : undefined; if (c) announce(next, c); }, [setBoard]);
  const active = board.counters.find((c) => c.id === board.lastCall) ?? board.counters[0]!, one = board.counters.length === 1;
  const next = useCallback((id?: string) => { const now = latest.current, at = id ?? now.counters.find((c) => c.id === now.lastCall)?.id ?? now.counters[0]!.id; run(callNextAt(now, at), at); }, [run]);
  const again = useCallback(() => { const now = latest.current, c = now.counters.find((x) => x.id === now.lastCall) ?? now.counters[0]!; if (c.current) run(callAgain(now, c.id), c.id); }, [run]);
  const back = useCallback(() => { const now = latest.current; run(stepBack(now, (now.counters.find((x) => x.id === now.lastCall) ?? now.counters[0]!).id)); }, [run]);
  const show = useMemo(() => tokenShow(board), [board]), scene = show.scenes[0]!, wait = waiting(board);
  const nextLabel = (c: Counter) => label(board, c.prefix, reached(board, c) + 1);
  const onKey = useCallback((event: KeyboardEvent) => {
    const { key } = event;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(key)) { event.preventDefault(); next(); } else if (key === 'ArrowLeft' || key === 'PageUp') back(); else if (key.toLowerCase() === 'r') again();
    else { const c = latest.current.counters[Number(key) - 1]; if (c) next(c.id); }
  }, [again, back, next]);
  const callTyped = () => { const value = Number(typed.replace(/\D/g, '')); if (value > 0 && value <= 99999) { run(callNumber(latest.current, active.id, value), active.id); setTyped(''); } };
  const missing = board.voice ? board.langs.filter((lang) => !voiceFor(lang, voices)).map((lang) => LANGS.find((l) => l.id === lang)!.name) : [], online = board.voice && board.langs.some((lang) => voiceFor(lang, voices)?.localService === false);
  const small = `${mediaSecond} whitespace-nowrap !px-2 [&_svg]:hidden sm:!px-2.5 sm:[&_svg]:block`, starter = starterOf(board);
  const canvas = (large: boolean) => <BoardCanvas show={show} index={0} playing again={board.calls} className="mx-auto block rounded-lg shadow" style={{ width: large ? 'min(100%, calc((100vh - 6rem) * 16 / 9))' : `min(100%, calc(${one ? 30 : 26}vh * 16 / 9))`, aspectRatio: '16 / 9' }} />;

  return (
    <>
      <div className="mb-2.5 empty:hidden"><VideoTile /></div>
      <MediaLayout panelFirst
        options={<>
          <MakerSection step={1} title="Quick start: where is it used?" summary={starterSummary(TOKEN_STARTERS, starter)} openAlways>
            <TemplateGallery items={GALLERY} active={starter} onPick={(id) => { const pick = TOKEN_STARTERS.find((s) => s.id === id); if (pick) setBoard((now) => fromStarter(pick, now)); }} />
          </MakerSection>
          <MakerSection step={2} title="Counters and numbers" summary={`${board.heading || 'No title'} · ${board.counters.map((c) => c.name).filter(Boolean).join(', ')}`}>
            <div className="space-y-4">
              <label className={LABEL}>Title on the screen<input value={board.heading} maxLength={60} placeholder="For example City Care Clinic" onChange={(event) => patch({ heading: event.target.value })} className={fieldClass} /></label>
              {!one && <div><p className={CAPTION}>How do the numbers run?</p><ChoiceButtons label="How the numbers run" value={board.shared ? 'one' : 'own'} onChange={(value) => patch({ shared: value === 'one' })} options={[{ value: 'one', label: 'One queue for all counters' }, { value: 'own', label: 'Own numbers for each counter' }]} /></div>}
              <div className="space-y-2">
                <p className={CAPTION}>Counters, rooms or doctors</p>
                {board.counters.map((c, i) => (
                  <div key={c.id} className="flex items-center gap-2">
                    <input value={c.name} maxLength={40} aria-label={`Name of counter ${i + 1}`} placeholder={`Counter ${i + 1}`} onChange={(event) => patchCounter(c.id, { name: event.target.value })} className={`${fieldClass} !mt-0 min-w-0 flex-1`} />
                    <input value={c.prefix} maxLength={4} aria-label={`Letter before the number, counter ${i + 1}`} placeholder="A" title="Letter before the number" onChange={(event) => patchCounter(c.id, { prefix: event.target.value })} className={`${fieldClass} !mt-0 !w-16 text-center`} />
                    <button type="button" disabled={one} aria-label={`Remove ${c.name || `counter ${i + 1}`}`} onClick={() => patch({ counters: board.counters.filter((x) => x.id !== c.id), missed: board.missed.filter((m) => m.counter !== c.id) })} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-30"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </div>
                ))}
                {board.counters.length < MAX_COUNTERS && <button type="button" onClick={() => patch({ counters: [...board.counters, { id: `c${Date.now()}`, name: `Counter ${board.counters.length + 1}`, prefix: board.shared ? board.counters[0]!.prefix : String.fromCharCode(65 + board.counters.length), current: 0, back: [] }] })} className={mediaSecond}><Plus className="h-4 w-4" aria-hidden="true" />Add a counter</button>}
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                <div className="col-span-2 sm:col-span-1"><p className={CAPTION}>Show the number as</p><ChoiceButtons label="Digits" value={String(board.width)} onChange={(value) => patch({ width: Number(value) })} options={['1', '2', '3'].map((value) => ({ value, label: '7'.padStart(Number(value), '0') }))} /></div>
                <NumberField label="Minutes for one person" value={board.minutes} min={0} max={240} onChange={(minutes) => patch({ minutes })} />
                <NumberField label="Last token given out" value={board.given} min={0} max={99999} onChange={(given) => patch({ given })} />
              </div>
              <p className="text-xs text-slate-500">With the last token given out, the screen also shows how many people wait and for how long (one queue only).</p>
            </div>
          </MakerSection>
          <MakerSection step={3} title="Bell and voice" summary={`${board.chime === 'none' ? 'No bell' : 'Bell'} · ${board.voice ? board.langs.map((l) => LANGS.find((x) => x.id === l)?.name).join(' and ') : 'No voice'}`}>
            <div className="space-y-4">
              <div><p className={CAPTION}>Bell</p><ChoiceButtons label="Bell" value={board.chime} onChange={(value) => { patch({ chime: value as TokenBoard['chime'] }); ring(value as TokenBoard['chime']); }} options={[{ value: 'bell', label: 'Two-tone bell' }, { value: 'ding', label: 'Short ding' }, { value: 'none', label: 'No bell' }]} /></div>
              <Toggle label="Speak the number" hint="The voice of this phone or computer reads the call aloud." checked={board.voice} onChange={(voice) => patch({ voice })} />
              {board.voice && <>
                <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  {[0, 1].map((slot) => (
                    <label key={slot} className={LABEL}>{slot === 0 ? 'Language' : 'Then also in'}
                      <select value={board.langs[slot] ?? ''} onChange={(event) => { const langs = [...board.langs]; if (event.target.value) langs[slot] = event.target.value; else langs.splice(slot, 1); patch({ langs: [...new Set(langs)] }); }} className={fieldClass}>
                        {slot === 1 && <option value="">No second language</option>}
                        {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}{voices.length && !voiceFor(l.id, voices) ? ' (no voice on this device)' : ''}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                {board.langs.map((lang) => <label key={lang} className={LABEL}>What it says in {LANGS.find((l) => l.id === lang)!.name}<input value={phraseOf(board, lang)} maxLength={160} dir="auto" onChange={(event) => patch({ phrases: { ...board.phrases, [lang]: event.target.value } })} className={fieldClass} /></label>)}
                <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                  <div><p className={CAPTION}>Read the number</p><ChoiceButtons label="Read the number" value={board.digits ? 'digits' : 'whole'} onChange={(value) => patch({ digits: value === 'digits' })} options={[{ value: 'whole', label: 'Whole (124)' }, { value: 'digits', label: 'One by one (1 2 4)' }]} /></div>
                  <div><p className={CAPTION}>Say it</p><ChoiceButtons label="Say it" value={String(board.repeat)} onChange={(value) => patch({ repeat: Number(value) })} options={[{ value: '1', label: 'Once' }, { value: '2', label: 'Twice' }]} /></div>
                  <button type="button" onClick={() => announce(board, { ...active, current: active.current || 24 })} className={mediaSecond}><Volume2 className="h-4 w-4" aria-hidden="true" />Listen</button>
                </div>
                {missing.length > 0 && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">{voices.length ? `This device has no ${missing.join(' or ')} voice, so only the bell rings for it. Add the voice in the language settings of the device, or use Chrome or Edge.` : 'No voice was found in this browser yet. The bell still rings.'}</p>}
                {online && <p className="text-xs text-slate-500">This voice comes from the browser maker over the internet, so the spoken words (the number and the counter name) go to them.</p>}
              </>}
            </div>
          </MakerSection>
          <MakerSection step={4} title="Design" summary={lookById(board.look).label}><LookPicker value={board.look} onChange={(look) => patch({ look })} scene={scene} about="Now serving screen" keeps="Your counters and numbers stay." /></MakerSection>
          <MakerSection step={5} title="Message, clock and logo" summary={[board.ticker || 'No message', board.clock ? 'Clock' : 'No clock'].join(' · ')}>
            <div className="space-y-4">
              <label className={LABEL}>Moving line at the bottom (optional)<input value={board.ticker} maxLength={300} placeholder="For example Please keep your phone on silent" onChange={(event) => patch({ ticker: event.target.value })} className={fieldClass} /></label>
              <div className="grid gap-3 sm:grid-cols-2"><Toggle label="Clock and date" checked={board.clock} onChange={(clock) => patch({ clock })} /><Toggle label="Show who is next" checked={board.next} onChange={(value) => patch({ next: value })} /></div>
              <div><p className={CAPTION}>Size of the title and number</p><ChoiceButtons label="Size" value={board.text} onChange={(text) => patch({ text: text as TokenBoard['text'] })} options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Normal' }]} /></div>
              <BoardScenes.Provider value={{ scenes: show.scenes, tall: false }}><PhotoField label="Logo in the corner (optional)" add="Add a logo" value={board.logo} onChange={(logo) => patch({ logo })} /></BoardScenes.Provider>
            </div>
          </MakerSection>
          <MakerSection step={6} title="Paper tokens to print (optional)" summary="A sheet of numbered slips to cut"><Slips board={board} /></MakerSection>
          <ToolNotes folded items={[
            'TV as a second screen: join it with a cable, press TV window, drag that window to the TV and fill the screen. You keep the buttons here.',
            'A wireless slide remote works as a call button on the full screen: its next button calls the next number, its back button goes back.',
            'Keys on the full screen: Right or Space next, Left back, R call again, 1 to 8 next for that counter.',
            'There is no server, so a second phone or computer cannot call numbers on this screen. The buttons and the TV must run on the same device.',
            'Everything is kept only in this browser, so the numbers survive a reload. Start again sets all numbers back to zero.',
          ]} />
        </>}
        panel={(
          <MediaPanel large={canvas(true)} largeTitle={board.heading || 'Token screen'}
            action={<>
              <MainActionButton onClick={() => next(active.id)}><BellRing className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 truncate">Call {nextLabel(active)}{one ? '' : ` to ${active.name}`}</span></MainActionButton>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" disabled={!active.current} onClick={again} className={small}><RotateCcw className="h-4 w-4" aria-hidden="true" />Call again</button>
                <button type="button" disabled={!active.current} onClick={() => run(notHere(latest.current, active.id))} title="Put this number on the missed list" className={small}><UserX className="h-4 w-4" aria-hidden="true" />Not here</button>
                <button type="button" disabled={!active.current} onClick={back} className={small}><Undo2 className="h-4 w-4" aria-hidden="true" />Go back</button>
              </div>
            </>}
            extras={<>
              {!one && <ul aria-label="Counters" className="grid gap-2 sm:max-h-[8.5rem] sm:grid-cols-2 sm:overflow-y-auto">{board.counters.map((c) => <li key={c.id} className={`flex min-w-0 items-center gap-1.5 rounded-lg border py-1 pl-2.5 pr-1 ${c.id === active.id ? 'border-orange-700 bg-orange-50' : 'border-slate-200'}`}><span className="min-w-0 flex-1 truncate text-xs"><span className="font-semibold text-slate-900">{c.name || 'Counter'}</span> <span className="tabular-nums text-slate-600">{tokenOf(board, c)}</span></span><button type="button" onClick={() => next(c.id)} aria-label={`Call ${nextLabel(c)} to ${c.name}`} className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">Call {nextLabel(c)}</button></li>)}</ul>}
              {board.missed.length > 0 && <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600"><span className="font-semibold">Missed:</span>{board.missed.map((m) => { const c = board.counters.find((x) => x.id === m.counter) ?? active, text = label(board, c.prefix, m.value); return <span key={m.id} className="inline-flex items-center rounded-lg border border-slate-300 bg-white"><button type="button" title="Call this number now" onClick={() => run(callNumber(latest.current, c.id, m.value), c.id)} className="min-h-9 pl-2.5 pr-1 font-semibold text-slate-800">{text}</button><button type="button" aria-label={`Take ${text} off the list`} onClick={() => patch({ missed: board.missed.filter((x) => x.id !== m.id) })} className="inline-flex h-9 w-7 items-center justify-center text-slate-500"><X className="h-3.5 w-3.5" aria-hidden="true" /></button></span>; })}</div>}
              <div className="flex gap-2">
                <form className="flex min-w-0 flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); callTyped(); }}><input value={typed} inputMode="numeric" maxLength={6} aria-label="Call this number" placeholder="Number" onChange={(event) => setTyped(event.target.value)} className={`${fieldClass} !mt-0 min-w-0 flex-1`} /><button type="submit" disabled={!typed.trim()} className={small}>Call it</button></form>
                {(board.shared || one) && <button type="button" onClick={() => patch({ given: Math.max(board.given, reached(board, active)) + 1 })} title="Adds one person to the queue" className={small}><Ticket className="h-4 w-4" aria-hidden="true" />Give {label(board, active.prefix, Math.max(board.given, reached(board, active)) + 1)}</button>}
              </div>
              {wait && <p role="status" className="text-xs text-slate-600">{board.given ? `Last given: ${label(board, active.prefix, board.given)}. ` : ''}{wait.people} waiting{wait.people && board.minutes ? `, ${waitText(wait.minutes)}` : ''}.</p>}
              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setFull(true)} className={`${small} flex-1`}><MonitorUp className="h-4 w-4" aria-hidden="true" />Show on screen</button>
                <button type="button" onClick={() => setBlocked(!tv.open())} className={`${small} flex-1`}><AppWindow className="h-4 w-4" aria-hidden="true" />TV window</button>
                <ClearSavedButton compact slim onClear={() => { try { window.localStorage.removeItem(KEY); } catch { /* nothing was saved */ } }} />
              </div>
              {blocked && <p role="alert" className="text-xs font-semibold text-red-700">The browser stopped the new window. Allow pop-ups for this page and try again.</p>}
            </>}>
            {canvas(false)}
          </MediaPanel>
        )}
      />
      {full && (
        <ScreenShell surface="bg-black text-white" label="Token screen" onClose={() => setFull(false)} onKey={onKey} overlay
          bar={<>
            <button type="button" onClick={back} className={barButton}><Undo2 className="h-5 w-5" aria-hidden="true" />Back</button>
            <button type="button" onClick={again} className={barButton}><RotateCcw className="h-5 w-5" aria-hidden="true" />Again</button>
            {board.counters.map((c) => <button key={c.id} type="button" onClick={() => next(c.id)} className="flex h-12 items-center gap-2 rounded-full bg-orange-700 px-5 text-sm font-bold text-white hover:bg-orange-800"><BellRing className="h-4 w-4" aria-hidden="true" />{one ? 'Next' : c.name || 'Next'}</button>)}
          </>}>
          <BoardCanvas show={show} index={0} playing again={board.calls} className="absolute inset-0 -z-10 h-full w-full" />
        </ScreenShell>
      )}
    </>
  );
};

/** A "now serving" screen for a clinic, bank, shop or office: several counters, a bell and a voice, and a second window for the TV. */
export const QueueToken: React.FC = () => {
  const [board, setBoard] = usePersisted<TokenBoard>(KEY, FIRST, readBoard), [tv, setTv] = useState(false);
  useEffect(() => { setTv(isTvWindow()); }, []);
  return tv ? <TokenTvWindow start={board} /> : <PrivateFields><TokenDesk board={board} setBoard={setBoard} /></PrivateFields>;
};

export default QueueToken;
