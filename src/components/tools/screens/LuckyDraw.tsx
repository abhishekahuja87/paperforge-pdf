import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { Copy, Maximize } from 'lucide-react';
import { copyText } from '../../../lib/browserTools';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton } from './ScreenLayout';
import { ConfirmButton } from '../shared/ConfirmButton';
import { beep } from '../../../lib/screens/beep';
import { drawOne, parsePrizes, rangeTickets } from '../../../lib/screens/draw';
import { bool, isRecord, num, oneOf, str } from '../../../lib/screens/read';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { readTheme, type Theme } from '../../../lib/screens/timed';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { parseList, randomInt } from '../../../lib/toolkit/pick';
import { ThemePicker } from '../shared/ThemePicker';
import { themeLabel } from '../../../lib/screens/timed';
import { LogoField } from './LogoField';
import { ScreenShell } from './ScreenShell';
import { SizePicker } from './SizePicker';
import { MEDIUM_SIZES, SIZE_FACTOR, readSize, type SizeId } from '../../../lib/screens/sizes';
import { CHECK, FIELD, LABEL, OUTLINE } from './ui';

type Source = 'range' | 'list';
interface Saved { source: Source; from: number; to: number; prefix: string; digits: number; list: string; prizes: string; each: number; title: string; sound: boolean; theme: Theme; logo: string; textSize: SizeId }
const DEFAULTS: Saved = { source: 'range', from: 1, to: 100, prefix: '', digits: 3, list: '', prizes: '', each: 1, title: 'Lucky draw', sound: true, theme: 'dark', logo: '', textSize: 'm' };
const readBase = (value: unknown): Omit<Saved, 'textSize'> | null => (isRecord(value) ? {
  source: oneOf(value.source, ['range', 'list'] as const, 'range'), from: num(value.from, 1), to: num(value.to, 100), prefix: str(value.prefix), digits: num(value.digits, 3), list: str(value.list), prizes: str(value.prizes), each: Math.max(1, Math.min(10, num(value.each, 1))),
  title: str(value.title, 'Lucky draw'), sound: bool(value.sound, true), theme: readTheme(value.theme), logo: str(value.logo),
} : null);
const read = (value: unknown): Saved | null => { const base = readBase(value); return base ? { ...base, textSize: readSize(isRecord(value) ? value.textSize : undefined) } : null; };
interface Result { ticket: string; prize: string }
const reduced = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A raffle or lucky draw for an event: draw tickets one at a time, never the same twice, with optional prizes. */
export const LuckyDraw: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-draw-v1', DEFAULTS, read);
  const [pool, setPool] = useState<string[] | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [full, setFull] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const tickets = saved.source === 'range' ? rangeTickets({ from: saved.from, to: saved.to, prefix: saved.prefix, digits: saved.digits }) : parseList(saved.list);
  const prizes = parsePrizes(saved.prizes);
  const live = pool ?? tickets;
  const size = Math.min(saved.each, Math.max(1, live.length));
  const nextPrize = [...new Set(prizes.slice(results.length, results.length + size))].slice(0, 3).join(' · ');
  // While a winner is on the screen, the name above is the prize just won; the next prize comes when the next draw starts.
  const wonPrize = [...new Set(results.slice(-shown.length).map((result) => result.prize).filter(Boolean))].slice(0, 3).join(' · ');
  const heading = (shown.length && !rolling ? wonPrize : nextPrize) || saved.title.trim() || 'Lucky draw';
  const done = live.length === 0;
  const style = THEME_STYLES[saved.theme];
  const close = useCallback(() => setFull(false), []);
  const restart = () => { window.clearInterval(timer.current); setPool(null); setResults([]); setShown([]); setRolling(false); };

  const draw = useCallback(() => {
    if (rolling || live.length === 0) return;
    let rest: string[] = live;
    const winners: string[] = [];
    for (let index = 0; index < size; index += 1) { const picked = drawOne(rest); if (!picked) break; winners.push(picked.winner); rest = picked.rest; }
    if (!winners.length) return;
    setRolling(true);
    let ticks = 0;
    const total = reduced() ? 2 : 24;
    timer.current = window.setInterval(() => {
      ticks += 1;
      if (ticks < total) { setShown(winners.map(() => live[randomInt(live.length)]!)); if (saved.sound && ticks % 3 === 0) beep(600, 40); return; }
      window.clearInterval(timer.current);
      setShown(winners);
      setPool(rest);
      setResults((list) => [...list, ...winners.map((ticket, index) => ({ ticket, prize: prizes[list.length + index] ?? '' }))]);
      setRolling(false);
      if (saved.sound) { beep(880, 180); window.setTimeout(() => beep(1175, 360), 200); }
    }, 70);
  }, [rolling, live, size, saved.sound, prizes]);

  const onKey = useCallback((event: KeyboardEvent) => {
    if (event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight') { event.preventDefault(); draw(); }
  }, [draw]);

  const bar = <button type="button" onClick={draw} disabled={rolling || done} className="flex h-14 items-center gap-2 rounded-full bg-orange-700 px-8 text-base font-bold text-white hover:bg-orange-800 disabled:opacity-50">{done && results.length > 0 ? 'All drawn' : rolling ? 'Drawing…' : 'Draw'}</button>;
  const set = (changes: Partial<Saved>) => { setSaved({ ...saved, ...changes }); restart(); };

  const starters = STARTERS.luckydraw;
  const activeStarter = starters.find((s) => s.source === saved.source && (s.source === 'list' || (s.from === saved.from && s.to === saved.to && s.prefix === saved.prefix && s.digits === saved.digits)) && s.each === saved.each)?.id ?? '';
  const pickStarter = (id: string) => { const s = starters.find((item) => item.id === id); if (!s) return;
    // A list of prizes the person typed stays; only an empty one or a ready one is replaced.
    const ready = saved.prizes.trim() === '' || starters.some((item) => item.prizes === saved.prizes);
    set({ source: s.source as Source, from: s.from, to: s.to, prefix: s.prefix, digits: s.digits, each: s.each, ...(ready ? { prizes: s.prizes, title: s.title } : {}) });
  };
  const copyWinners = async () => { try { await copyText(results.map((result, index) => `${index + 1}. ${result.ticket}${result.prize ? `: ${result.prize}` : ''}`).join('\n')); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* the winners stand on the page */ } };
  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="draw-start">
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Tickets" summary={`${tickets.length} ${saved.source === 'range' ? 'numbered tickets' : tickets.length === 1 ? 'name' : 'names'}`} openAlways openOnDesktop rememberAs="draw-tickets">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Where the tickets come from">
                {([['range', 'Ticket numbers'], ['list', 'A list of names']] as const).map(([id, label]) => (
                  <label key={id} className={`flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold ${saved.source === id ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-stone-200 bg-white text-stone-700'}`}>
                    <input type="radio" name="draw-source" className="sr-only" checked={saved.source === id} onChange={() => set({ source: id })} />{label}
                  </label>
                ))}
              </div>
              {saved.source === 'range' ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className={LABEL}>First number<input type="number" inputMode="numeric" value={saved.from} onChange={(event) => set({ from: Number(event.target.value) })} className={FIELD} /></label>
                  <label className={LABEL}>Last number<input type="number" inputMode="numeric" value={saved.to} onChange={(event) => set({ to: Number(event.target.value) })} className={FIELD} /></label>
                  <label className={LABEL}>Letters before (optional)<input type="text" maxLength={4} value={saved.prefix} onChange={(event) => set({ prefix: event.target.value })} placeholder="For example A" className={FIELD} /></label>
                  <label className={LABEL}>Digits
                    <select value={saved.digits} onChange={(event) => set({ digits: Number(event.target.value) })} className={FIELD}>{[0, 2, 3, 4, 5].map((count) => <option key={count} value={count}>{count === 0 ? 'No padding' : `${count} digits`}</option>)}</select>
                  </label>
                </div>
              ) : (
                <label className={LABEL}>Names, one per line
                  <textarea rows={6} value={saved.list} onChange={(event) => set({ list: event.target.value })} placeholder={'Asha\nRahul\nMeera'} className={FIELD} />
                </label>
              )}
              {tickets.length === 0 && <p role="status" className="text-xs text-red-700">There are no tickets yet. Check that the last number is not smaller than the first.</p>}
            </div>
          </MakerSection>
          <MakerSection step={3} title="Prizes and heading" summary={prizes.length ? `${prizes.length} ${prizes.length === 1 ? 'prize' : 'prizes'}` : saved.title} openOnDesktop rememberAs="draw-prizes">
            <div className="grid gap-3 md:grid-cols-2">
              <label className={`${LABEL} md:col-span-2`}>Prizes, one per line, in the order they are drawn (optional)
                <textarea rows={3} value={saved.prizes} onChange={(event) => setSaved({ ...saved, prizes: event.target.value })} placeholder={'Third prize: Water bottle\nSecond prize: Headphones\nFirst prize: Smart watch'} className={FIELD} />
              </label>
              <label className={LABEL}>Heading<input type="text" value={saved.title} onChange={(event) => setSaved({ ...saved, title: event.target.value })} className={FIELD} /></label>
              <label className={LABEL}>Winners in one draw
                <select value={saved.each} onChange={(event) => setSaved({ ...saved, each: Number(event.target.value) })} className={FIELD}>{[1, 2, 3, 4, 5, 6, 8, 10].map((count) => <option key={count} value={count}>{count === 1 ? 'One at a time' : `${count} together`}</option>)}</select>
              </label>
            </div>
          </MakerSection>
          <MakerSection step={4} title="Screen options" summary={`${themeLabel(saved.theme)}${saved.sound ? ' · ticking sound' : ''}`} openOnDesktop rememberAs="draw-screen">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <label className={CHECK}><input type="checkbox" checked={saved.sound} onChange={(event) => setSaved({ ...saved, sound: event.target.checked })} className="h-4 w-4 accent-orange-700" />Ticking sound while drawing</label>
              <ThemePicker name="draw-theme" value={saved.theme} onChange={(theme) => setSaved({ ...saved, theme })} />
              <SizePicker value={{ ...MEDIUM_SIZES, text: saved.textSize }} onChange={(sizes) => setSaved({ ...saved, textSize: sizes.text })} show={['text']} />
              <div className="md:col-span-2"><LogoField logo={saved.logo} onChange={(logo) => setSaved({ ...saved, logo })} label="Logo in the corner (optional, for example your society or shop)" /></div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Each ticket is drawn with your browser’s secure random numbers and cannot be drawn twice until you press Start again.',
            'Up to 5,000 numbered tickets or 500 names. Everything stays on this page and nothing is sent anywhere.',
            'This tool picks names and numbers only; check your local rules before running a prize draw that people pay to enter.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={(
              <div className={`flex h-full flex-col items-center justify-center gap-[1.5cqw] px-[4cqw] text-center ${style.surface}`}>
                <p className={`font-bold uppercase tracking-widest ${style.accent}`} style={{ fontSize: '4cqw' }}>{heading}</p>
                <p className="flex max-w-full flex-wrap justify-center gap-x-[4cqw] gap-y-[1cqw] break-words font-black leading-none tabular-nums" style={{ fontSize: shown.length > 4 ? '7cqw' : shown.length > 1 ? '10cqw' : '18cqw' }} aria-live="polite">{shown.length ? shown.map((ticket, index) => <span key={index}>{ticket}</span>) : '?'}</p>
                <p className={style.muted} style={{ fontSize: '3cqw' }}>{live.length} {live.length === 1 ? 'ticket' : 'tickets'} left{results.length ? `, ${results.length} drawn` : ''}</p>
              </div>
            )}
            summary={results.length > 0 ? (
              <ol className="max-h-40 space-y-0.5 overflow-y-auto text-sm text-stone-800">{results.map((result, index) => <li key={index}><span className="font-black">{index + 1}.</span> {result.ticket}{result.prize && <span className="text-stone-600"> — {result.prize}</span>}</li>)}</ol>
            ) : undefined}
            action={<ShowButton onClick={draw} disabled={rolling || done} label={done && results.length > 0 ? 'All drawn' : rolling ? 'Drawing…' : `Draw ${results.length ? `the next ${size > 1 ? `${size} winners` : 'winner'}` : size > 1 ? `${size} winners` : 'a winner'}`} />}
            extras={(
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setFull(true)} disabled={tickets.length === 0} className={`${OUTLINE} flex-1`}><Maximize className="h-4 w-4" aria-hidden="true" />Show on the big screen</button>
                {results.length > 0 && <button type="button" onClick={() => void copyWinners()} className={OUTLINE}><Copy className="h-4 w-4" aria-hidden="true" />{copied ? 'Copied' : 'Copy winners'}</button>}
                <ConfirmButton label="Start again" onConfirm={restart} disabled={results.length === 0 && !shown.length} />
              </div>
            )}
          />
        )}
      />
      {full && (
        <ScreenShell surface={style.surface} label="Lucky draw" onClose={close} bar={bar} onKey={onKey} logo={saved.logo || undefined} scale={SIZE_FACTOR[saved.textSize]}>
          <div className="m-auto flex w-full max-w-6xl flex-col items-center gap-4 px-6 text-center">
            <p className={`text-[clamp(1.4rem,4vw,3.4rem)] font-bold uppercase tracking-widest ${style.accent}`}>{heading}</p>
            <p className={`flex max-w-full flex-wrap justify-center gap-x-[4vw] gap-y-[1vh] break-words font-black leading-none tabular-nums ${shown.length > 4 ? 'text-[clamp(2.4rem,7vw,6rem)]' : shown.length > 1 ? 'text-[clamp(3rem,11vw,9rem)]' : 'text-[clamp(4rem,20vw,16rem)]'}`} aria-live="polite">{shown.length ? shown.map((ticket, index) => <span key={index}>{ticket}</span>) : '?'}</p>
            {results.length > 0 && <p className={`max-w-4xl text-[clamp(1rem,2.2vw,1.8rem)] ${style.muted}`}>Winners so far: {results.map((result) => result.ticket).join('   ')}</p>}
          </div>
        </ScreenShell>
      )}
    </>
  );
};

export default LuckyDraw;
