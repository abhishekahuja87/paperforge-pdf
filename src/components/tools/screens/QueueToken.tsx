import React, { useCallback, useState } from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton } from './ScreenLayout';
import { ConfirmButton } from '../shared/ConfirmButton';
import { beep } from '../../../lib/screens/beep';
import { callNext, formatToken, type TokenState } from '../../../lib/screens/clock';
import { bool, isRecord, num, str } from '../../../lib/screens/read';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { ThemePicker } from '../shared/ThemePicker';
import { themeLabel } from '../../../lib/screens/timed';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { readTheme, type Theme } from '../../../lib/screens/timed';
import { LogoField } from './LogoField';
import { ScreenShell } from './ScreenShell';
import { SizePicker } from './SizePicker';
import { MEDIUM_SIZES, SIZE_FACTOR, readSize, type SizeId } from '../../../lib/screens/sizes';
import { CHECK, FIELD, LABEL, OUTLINE } from './ui';

interface Saved { state: TokenState; width: number; sound: boolean; theme: Theme; logo: string; textSize: SizeId }
const DEFAULTS: Saved = { state: { prefix: '', current: 0, last: [], counter: '' }, width: 2, sound: true, theme: 'dark', logo: '', textSize: 'm' };
const readBase = (value: unknown): Omit<Saved, 'textSize'> | null => {
  if (!isRecord(value) || !isRecord(value.state)) return null;
  const last = Array.isArray(value.state.last) ? value.state.last.filter((entry): entry is number => typeof entry === 'number').slice(0, 6) : [];
  return { state: { prefix: str(value.state.prefix), current: Math.max(0, num(value.state.current, 0)), last, counter: str(value.state.counter) }, width: Math.min(5, Math.max(1, num(value.width, 2))), sound: bool(value.sound, true), theme: readTheme(value.theme, value.light), logo: str(value.logo) };
};

const read = (value: unknown): Saved | null => { const base = readBase(value); return base ? { ...base, textSize: readSize(isRecord(value) ? value.textSize : undefined) } : null; };
/** A "now serving" display for a clinic, shop, office or bank counter. The staff press Next; the screen shows the number. */
export const QueueToken: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-token-v1', DEFAULTS, read);
  const [full, setFull] = useState(false);
  const close = useCallback(() => setFull(false), []);
  const { state, width } = saved;
  const sound = saved.sound;
  const call = useCallback((by: number) => { setSaved((current) => ({ ...current, state: callNext(current.state, by) })); if (sound && by > 0) beep(988, 350); }, [setSaved, sound]);
  const show = (value: number) => formatToken(state.prefix, value, width);
  const patch = (changes: Partial<TokenState>) => setSaved({ ...saved, state: { ...state, ...changes } });
  const reset = () => setSaved({ ...saved, state: { ...state, current: 0, last: [] } });

  const onKey = useCallback((event: KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'Enter') { event.preventDefault(); call(1); }
    else if (event.key === 'ArrowLeft') call(-1);
  }, [call]);

  const upcoming = [1, 2, 3].map((by) => state.current + by);
  const style = THEME_STYLES[saved.theme];
  const surface = style.surface;
  const muted = style.muted;
  const bar = (
    <>
      <button type="button" aria-label="Previous number" onClick={() => call(-1)} disabled={state.current === 0} className="flex h-12 w-12 items-center justify-center rounded-full bg-black/20 hover:bg-black/30 disabled:opacity-40"><Minus className="h-6 w-6" aria-hidden="true" /></button>
      <button type="button" onClick={() => call(1)} className="flex h-14 items-center gap-2 rounded-full bg-orange-700 px-6 text-base font-bold text-white hover:bg-orange-800"><Plus className="h-5 w-5" aria-hidden="true" />Next</button>
    </>
  );

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Counter and numbers" summary={`${state.counter.trim() || 'Now serving'} · ${show(Math.max(1, state.current))}`} openAlways openOnDesktop rememberAs="token-numbers">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={`${LABEL} sm:col-span-2`}>Heading above the number<input type="text" value={state.counter} onChange={(event) => patch({ counter: event.target.value })} placeholder="For example Counter 2 or Dr Rao’s room" className={FIELD} /></label>
              <label className={LABEL}>Letter before the number (optional)<input type="text" maxLength={3} value={state.prefix} onChange={(event) => patch({ prefix: event.target.value })} placeholder="For example A" className={FIELD} /></label>
              <label className={LABEL}>Digits
                <select value={width} onChange={(event) => setSaved({ ...saved, width: Number(event.target.value) })} className={FIELD}>{[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count}</option>)}</select>
              </label>
              <label className={LABEL}>Jump to number<input type="number" inputMode="numeric" min={0} value={state.current} onChange={(event) => patch({ current: Math.max(0, Math.round(Number(event.target.value)) || 0) })} className={FIELD} /></label>
            </div>
          </MakerSection>
          <MakerSection step={2} title="Screen options" summary={`${themeLabel(saved.theme)}${saved.sound ? ' · chime' : ''}${saved.logo ? ' · logo' : ''}`} openOnDesktop rememberAs="token-screen">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <label className={CHECK}><input type="checkbox" checked={saved.sound} onChange={(event) => setSaved({ ...saved, sound: event.target.checked })} className="h-4 w-4 accent-orange-700" />Chime when the next number is called</label>
              <ThemePicker name="token-theme" value={saved.theme} onChange={(theme) => setSaved({ ...saved, theme })} />
              <SizePicker value={{ ...MEDIUM_SIZES, text: saved.textSize }} onChange={(sizes) => setSaved({ ...saved, textSize: sizes.text })} show={['text']} />
              <div className="md:col-span-2"><LogoField logo={saved.logo} onChange={(logo) => setSaved({ ...saved, logo })} label="Logo in the corner (optional, for example your clinic or shop)" /></div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'Give people numbered slips or tell them their number, then press Next as each person is called.',
            'On the big screen the right arrow, space bar or Next button calls the next number and the left arrow goes back.',
            'The numbers are saved only in this browser, so the count survives a reload.',
            'Nothing is sent anywhere, so it cannot show on a second screen by itself: open this page on the device that is connected to the display.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={(
              <div className={`flex h-full flex-col items-center justify-center gap-[1.5cqw] text-center ${surface}`}>
                <p className={`font-bold uppercase tracking-widest ${style.accent}`} style={{ fontSize: '4cqw' }}>{state.counter.trim() || 'Now serving'}</p>
                <p className="font-black leading-none tabular-nums" style={{ fontSize: '24cqw' }} aria-live="polite">{state.current === 0 ? '—' : show(state.current)}</p>
                <p className={muted} style={{ fontSize: '3.4cqw' }}>Next: <span className="font-bold">{upcoming.map(show).join('   ')}</span></p>
              </div>
            )}
            summary={<>Called so far: {state.last.length === 0 ? 'none yet' : [...state.last].map(show).join(', ')}</>}
            action={<ShowButton onClick={() => setFull(true)} label="Show on the big screen" icon={<Maximize className="h-4 w-4" aria-hidden="true" />} />}
            extras={(
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => call(1)} className={`${OUTLINE} flex-1`}><Plus className="h-4 w-4" aria-hidden="true" />Call next</button>
                <button type="button" onClick={() => call(-1)} disabled={state.current === 0} className={OUTLINE}><Minus className="h-4 w-4" aria-hidden="true" />Back one</button>
                <ConfirmButton label="Start again" onConfirm={reset} disabled={state.current === 0 && state.last.length === 0} />
              </div>
            )}
          />
        )}
      />
      {full && (
        <ScreenShell surface={surface} label="Now serving display" onClose={close} bar={bar} onKey={onKey} logo={saved.logo || undefined} scale={SIZE_FACTOR[saved.textSize]}>
          <div className="m-auto flex w-full max-w-6xl flex-col items-center gap-4 px-6 text-center">
            <p className={`text-[clamp(1.4rem,4vw,3.4rem)] font-bold uppercase tracking-widest ${style.accent}`}>{state.counter.trim() || 'Now serving'}</p>
            <p className="text-[clamp(6rem,30vw,26rem)] font-black leading-none tabular-nums" aria-live="polite">{state.current === 0 ? '—' : show(state.current)}</p>
            <p className={`text-[clamp(1.2rem,3vw,2.6rem)] ${muted}`}>Next: <span className="font-bold">{upcoming.map(show).join('   ')}</span></p>
            {state.last.length > 0 && <p className={`text-[clamp(1rem,2.2vw,1.8rem)] ${muted}`}>Earlier: {state.last.slice(0, 4).map(show).join('   ')}</p>}
          </div>
        </ScreenShell>
      )}
    </>
  );
};

export default QueueToken;
