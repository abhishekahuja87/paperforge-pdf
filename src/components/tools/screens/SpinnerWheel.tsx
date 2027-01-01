import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, RotateCcw } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { StarterChoices, starterSummary, type Starter } from '../../common/StarterChoices';
import STARTER_PACK from '../../../locales/packs/toolstarters.en.json';
import { ToolNotes } from '../../common/ToolNotes';
import { ScreenLayout, ScreenPanel, ShowButton } from './ScreenLayout';
import { beep } from '../../../lib/screens/beep';
import { bool, isRecord, oneOf, str } from '../../../lib/screens/read';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { readTheme, type Theme } from '../../../lib/screens/timed';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { PALETTES, coloursOf, slicePath, sliceAt, sliceColour, sliceLabel, spinTarget, type PaletteId } from '../../../lib/screens/wheel';
import { parseList, randomInt } from '../../../lib/toolkit/pick';
import { ConfirmButton } from '../shared/ConfirmButton';
import { ThemePicker } from '../shared/ThemePicker';
import { LogoField } from './LogoField';
import { ScreenShell } from './ScreenShell';
import { SizePicker } from './SizePicker';
import { MEDIUM_SIZES, SIZE_FACTOR, readSize, type SizeId } from '../../../lib/screens/sizes';
import { CHECK, FIELD, LABEL, OUTLINE } from './ui';

/** How long one spin lasts, in seconds. */
const SPINS = ['3', '5', '8', '12'] as const;
type Spin = (typeof SPINS)[number];
interface Saved { text: string; remove: boolean; spin: Spin; palette: PaletteId; sound: boolean; theme: Theme; logo: string; textSize: SizeId }
const readBase = (value: unknown): Omit<Saved, 'textSize'> | null => (isRecord(value) ? { text: str(value.text), remove: bool(value.remove, false), spin: oneOf(value.spin, SPINS, '5'), palette: oneOf(value.palette, PALETTES.map((entry) => entry.id), 'bright'), sound: bool(value.sound, true), theme: readTheme(value.theme), logo: str(value.logo) } : null);
const read = (value: unknown): Saved | null => { const base = readBase(value); return base ? { ...base, textSize: readSize(isRecord(value) ? value.textSize : undefined) } : null; };
/** Ready-made wheels (Quick start); the first is what the page opens with. */
const WHEEL_STARTERS: (Starter & { text: string; remove: boolean })[] = STARTER_PACK.wheel;
const SAMPLE = WHEEL_STARTERS[0]!.text;
/** The sample names are on the wheel, so Spin works at once. */
const DEFAULTS: Saved = { text: SAMPLE, remove: false, spin: '5', palette: 'bright', sound: true, theme: 'dark', logo: '', textSize: 'm' };
const MAX_SLICES = 40;
const reduced = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const Wheel: React.FC<{ options: string[]; rotation: number; ms: number; size: string; palette: PaletteId }> = ({ options, rotation, ms, size, palette }) => {
  const count = options.length;
  const R = 100;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox="-108 -108 216 216" className="h-full w-full" role="img" aria-label={`Wheel with ${count} ${count === 1 ? 'choice' : 'choices'}`}>
        <g style={{ transform: `rotate(${rotation}deg)`, transition: ms ? `transform ${ms}ms cubic-bezier(0.12, 0.6, 0.1, 1)` : 'none' }}>
          {options.map((option, index) => {
            const mid = ((index + 0.5) * 360) / count;
            return (
              <g key={`${option}-${index}`}>
                <path d={slicePath(index, count, R)} fill={sliceColour(index, count, coloursOf(palette))} stroke="#fff" strokeWidth="0.8" />
                <text transform={`rotate(${mid - 90}) translate(${R * 0.9} 0)`} textAnchor="end" dominantBaseline="middle" fill="#fff" fontWeight="700" fontSize={count > 24 ? 5 : count > 12 ? 7 : 9}>{sliceLabel(option, count)}</text>
              </g>
            );
          })}
          <circle r="7" fill="#fff" />
        </g>
        <path d="M -7 -108 L 7 -108 L 0 -90 Z" fill="#f97316" stroke="#fff" strokeWidth="1.5" />
      </svg>
    </div>
  );
};

/** A spinner wheel for picking a name, a prize or a decision, with a big-screen mode for the class. */
export const SpinnerWheel: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>('mdu-wheel-v1', DEFAULTS, read);
  const [removed, setRemoved] = useState<string[]>([]);
  const [rotation, setRotation] = useState(0);
  const [ms, setMs] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [full, setFull] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const all = parseList(saved.text).slice(0, MAX_SLICES);
  const activeStarter = WHEEL_STARTERS.find((item) => item.text === saved.text && item.remove === saved.remove)?.id ?? '';
  const options = saved.remove ? all.filter((name) => !removed.includes(name)) : all;
  const close = useCallback(() => setFull(false), []);
  const style = THEME_STYLES[saved.theme];

  const spin = useCallback(() => {
    if (spinning || options.length === 0) return;
    const index = randomInt(options.length);
    const duration = reduced() ? 900 : Number(saved.spin) * 1000;
    setWinner('');
    setSpinning(true);
    setMs(duration);
    const target = spinTarget(rotation, index, options.length, (randomInt(81) - 40) / 100, 5 + randomInt(3));
    setRotation(target);
    timer.current = window.setTimeout(() => {
      const chosen = options[sliceAt(target, options.length)] ?? options[index]!;
      setWinner(chosen);
      setHistory((list) => [...list, chosen].slice(-50));
      setSpinning(false);
      setMs(0);
      if (saved.sound) { beep(784, 160); window.setTimeout(() => beep(1046, 320), 180); }
      if (saved.remove) setRemoved((list) => [...list, chosen]);
    }, duration + 80);
  }, [spinning, options, rotation, saved.sound, saved.remove, saved.spin]);

  const onKey = useCallback((event: KeyboardEvent) => {
    if (event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight') { event.preventDefault(); spin(); }
  }, [spin]);

  const bar = <button type="button" onClick={spin} disabled={spinning || options.length === 0} className="flex h-14 items-center gap-2 rounded-full bg-orange-700 px-8 text-base font-bold text-white hover:bg-orange-800 disabled:opacity-50">{spinning ? 'Spinning…' : 'Spin'}</button>;

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start" summary={starterSummary(WHEEL_STARTERS, activeStarter)} openAlways openOnDesktop rememberAs="wheel-start">
            <StarterChoices starters={WHEEL_STARTERS} active={activeStarter} onPick={(id) => { const item = WHEEL_STARTERS.find((entry) => entry.id === id); if (item) { setSaved({ ...saved, text: item.text, remove: item.remove }); setRemoved([]); setWinner(''); setHistory([]); } }} />
          </MakerSection>
          <MakerSection step={2} title="Choices" summary={`${all.length} ${all.length === 1 ? 'choice' : 'choices'}${removed.length ? `, ${removed.length} taken off` : ''}`} openAlways openOnDesktop rememberAs="wheel-choices">
            <div className="space-y-3">
              <label className={LABEL}>Choices, one per line (up to {MAX_SLICES})
                <textarea rows={7} value={saved.text} onChange={(event) => { setSaved({ ...saved, text: event.target.value }); setRemoved([]); setWinner(''); }} placeholder={'Asha\nRahul\nMeera'} className={FIELD} />
              </label>
              {all.length < parseList(saved.text).length && <p role="status" className="text-xs text-red-700">Only the first {MAX_SLICES} choices are used.</p>}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { setRemoved([]); setWinner(''); }} disabled={removed.length === 0} className={OUTLINE}><RotateCcw className="h-4 w-4" aria-hidden="true" />Put removed names back</button>
                <ConfirmButton label="Clear the list" confirmLabel="Tap again to clear" onConfirm={() => { setSaved({ ...saved, text: '' }); setRemoved([]); setWinner(''); }} disabled={saved.text.trim() === ''} />
              </div>
            </div>
          </MakerSection>
          <MakerSection step={3} title="Wheel options" summary={`${saved.remove ? 'winners come off' : 'winners stay on'}${saved.sound ? ' · sound' : ''} · ${saved.spin} seconds`} openOnDesktop rememberAs="wheel-options">
            <div className="grid items-start gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <label className={CHECK}><input type="checkbox" checked={saved.remove} onChange={(event) => { setSaved({ ...saved, remove: event.target.checked }); setRemoved([]); }} className="h-4 w-4 accent-orange-700" />Take a choice off the wheel after it wins</label>
                <label className={CHECK}><input type="checkbox" checked={saved.sound} onChange={(event) => setSaved({ ...saved, sound: event.target.checked })} className="h-4 w-4 accent-orange-700" />Sound when the wheel stops</label>
              </div>
              <div className="space-y-3">
                <label className={LABEL}>How long it spins
                  <select value={saved.spin} onChange={(event) => setSaved({ ...saved, spin: oneOf(event.target.value, SPINS, '5') })} className={FIELD}><option value="3">3 seconds, quick</option><option value="5">5 seconds</option><option value="8">8 seconds</option><option value="12">12 seconds, for a stage</option></select>
                </label>
                <label className={LABEL}>Colours of the wheel
                  <select value={saved.palette} onChange={(event) => setSaved({ ...saved, palette: oneOf(event.target.value, PALETTES.map((entry) => entry.id), 'bright') })} className={FIELD}>{PALETTES.map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}</select>
                </label>
              </div>
              <ThemePicker name="wheel-theme" label="Big screen colour" value={saved.theme} onChange={(theme) => setSaved({ ...saved, theme })} />
              <SizePicker value={{ ...MEDIUM_SIZES, text: saved.textSize }} onChange={(sizes) => setSaved({ ...saved, textSize: sizes.text })} show={['text']} />
              <div className="md:col-span-2"><LogoField logo={saved.logo} onChange={(logo) => setSaved({ ...saved, logo })} /></div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'The winner is chosen with your browser’s secure random numbers before the wheel turns, so every choice has the same chance and the spin only shows it.',
            'Type a choice on two lines to give it two slices, so it wins twice as often.',
            'The list is saved only in this browser. Nothing is sent anywhere.',
            'On the big screen press space, Enter or the Spin button to spin.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={(
              <div className={`flex h-full items-center justify-center gap-[3cqw] px-[3cqw] ${style.surface}`}>
                {options.length > 0 ? (
                  <>
                    <div className="shrink-0" style={{ width: '50cqw' }}><Wheel options={options} rotation={rotation} ms={ms} size="50cqw" palette={saved.palette} /></div>
                    <p role="status" aria-live="polite" className="min-w-0 break-words text-center font-black leading-tight" style={{ fontSize: '6cqw' }}>{winner || (spinning ? '…' : '')}</p>
                  </>
                ) : <p className="text-center text-xs opacity-80">Add at least one choice, or try the sample list, to see the wheel.</p>}
              </div>
            )}
            summary={winner ? <>Winner: <strong>{winner}</strong>{history.length > 1 && <span className="text-stone-600">. Before: {history.slice(0, -1).reverse().slice(0, 8).join(', ')}</span>}</> : options.length > 0 ? `${options.length} ${options.length === 1 ? 'choice' : 'choices'} on the wheel. Each has the same chance.` : undefined}
            action={<ShowButton onClick={spin} disabled={spinning || options.length === 0} label={spinning ? 'Spinning…' : 'Spin the wheel'} />}
            extras={(
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setFull(true)} disabled={options.length === 0} className={`${OUTLINE} flex-1`}><Maximize className="h-4 w-4" aria-hidden="true" />Show on the big screen</button>
                <ConfirmButton label="Start again" onConfirm={() => { setSaved({ ...DEFAULTS }); setRemoved([]); setWinner(''); setHistory([]); }} disabled={saved.text === DEFAULTS.text && saved.spin === '5' && saved.palette === 'bright' && removed.length === 0 && !winner && !saved.logo} />
              </div>
            )}
          />
        )}
      />
      {full && (
        <ScreenShell surface={style.surface} label="Spinner wheel" onClose={close} bar={bar} onKey={onKey} logo={saved.logo || undefined} scale={SIZE_FACTOR[saved.textSize]}>
          <div className="m-auto flex w-full flex-col items-center gap-3 px-4 py-4 text-center">
            <Wheel options={options} rotation={rotation} ms={ms} size="min(62vh, 92vw)" palette={saved.palette} />
            <p aria-live="polite" className="min-h-[1.2em] break-words text-[clamp(2rem,7vw,5rem)] font-black leading-tight">{winner}</p>
          </div>
        </ScreenShell>
      )}
    </>
  );
};

export default SpinnerWheel;
