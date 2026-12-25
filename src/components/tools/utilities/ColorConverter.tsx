import React, { useMemo, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ArrowDownUp } from 'lucide-react';
import { clearKept, useKeptState } from '../../../lib/persist/useKeptState';
import { ColorField } from '../../common/ColorPicker';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyButton, fieldClass } from '../../common/FieldKit';
import { contrastRatio, hslToRgb, parseHex, rgbToHsl, toHex, type Rgb } from '../../../lib/utilities/dev';
import { ConfirmButton } from '../shared/ConfirmButton';
import { CopyMain, DevLayout, ResultPanel, panelSecond } from '../devtools/DevLayout';

const START = { hex: '#ea580c', background: '#ffffff' };

const Code: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
    <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="truncate font-mono text-sm font-bold text-slate-900">{value}</p></div>
    <CopyButton text={value} label="Copy" />
  </div>
);

const Verdict: React.FC<{ label: string; pass: boolean }> = ({ label, pass }) => (
  <li className={`rounded-lg px-2 py-1 text-xs font-semibold ${pass ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>{label}: {pass ? 'Pass' : 'Fail'}</li>
);

const ColorConverterInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [hex, setHex] = useKeptState<string>('color', 'hex', START.hex);
  const [background, setBackground] = useKeptState<string>('color', 'background', START.background);
  const rgb = useMemo(() => parseHex(hex), [hex]);
  const bg = useMemo(() => parseHex(background), [background]);
  const hsl = rgb ? rgbToHsl(rgb) : null;
  const ratio = rgb && bg ? contrastRatio(rgb, bg) : null;
  // Nine lighter and darker shades of the colour (same hue and saturation), to pick a hover or border colour.
  const shades = hsl ? [92, 84, 74, 62, Math.round(hsl.l), 40, 30, 20, 12].map((light) => toHex(hslToRgb(hsl.h, hsl.s, light))) : [];

  const setRgbPart = (key: keyof Rgb, value: string) => {
    if (!rgb) return;
    setHex(toHex({ ...rgb, [key]: Math.max(0, Math.min(255, Number(value) || 0)) }));
  };
  const setHslPart = (key: 'h' | 's' | 'l', value: string) => {
    if (!hsl) return;
    const next = { ...hsl, [key]: Number(value) || 0 };
    setHex(toHex(hslToRgb(Math.max(0, Math.min(360, next.h)), Math.max(0, Math.min(100, next.s)), Math.max(0, Math.min(100, next.l)))));
  };
  const num = 'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm';
  const hexText = rgb ? toHex(rgb) : '';

  const starters = STARTERS.color;
  const activeStarter = starters.find((s) => s.hex.toLowerCase() === hex.toLowerCase() && s.bg.toLowerCase() === background.toLowerCase())?.id ?? '';
  const pickStarter = (id: string) => { const s = starters.find((item) => item.id === id); if (s) { setHex(s.hex); setBackground(s.bg); } };
  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="color-start">
          <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={2} title="Your colour" summary={hexText || 'Not a valid colour'} openAlways openOnDesktop rememberAs="color-main">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
              <label className="block text-xs font-semibold text-slate-700">Pick a colour<ColorField value={rgb ? toHex(rgb) : '#000000'} onChange={setHex} label="Pick a colour" className="mt-1.5 block h-12 w-20" /></label>
              <label className="block text-xs font-semibold text-slate-700">HEX code
                <input value={hex} onChange={(event) => setHex(event.target.value)} className={`${fieldClass} font-mono`} aria-invalid={!rgb} />
                {!rgb && <span className="mt-1 block font-normal text-red-700" role="alert">Enter a 3 or 6 digit hex code such as #ea580c.</span>}
              </label>
            </div>
            {rgb && hsl && (
              <div className="grid gap-3 sm:grid-cols-2">
                <fieldset className="rounded-xl border border-slate-200 p-3"><legend className="px-1 text-xs font-bold text-slate-700">RGB</legend>
                  <div className="grid grid-cols-3 gap-2">{(['r', 'g', 'b'] as const).map((key) => <label key={key} className="block text-xs font-semibold uppercase text-slate-600">{key}<input type="number" min={0} max={255} value={rgb[key]} onChange={(event) => setRgbPart(key, event.target.value)} className={num} /></label>)}</div>
                </fieldset>
                <fieldset className="rounded-xl border border-slate-200 p-3"><legend className="px-1 text-xs font-bold text-slate-700">HSL</legend>
                  <div className="grid grid-cols-3 gap-2">{(['h', 's', 'l'] as const).map((key) => <label key={key} className="block text-xs font-semibold uppercase text-slate-600">{key}<input type="number" min={0} max={key === 'h' ? 360 : 100} value={Math.round(hsl[key])} onChange={(event) => setHslPart(key, event.target.value)} className={num} /></label>)}</div>
                </fieldset>
              </div>
            )}
            {shades.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">Lighter and darker shades <span className="font-normal text-slate-500">(tap one to use it)</span></p>
                <div className="grid grid-cols-9 overflow-hidden rounded-lg border border-slate-200">
                  {shades.map((shade, index) => <button key={`${shade}-${index}`} type="button" title={shade} aria-label={`Use ${shade}`} onClick={() => setHex(shade)} className={`h-10 ${shade === hexText ? 'ring-2 ring-inset ring-slate-900' : ''}`} style={{ backgroundColor: shade }} />)}
                </div>
              </div>
            )}
          </div>
        </MakerSection>
        <MakerSection step={3} title="Text contrast check (WCAG)" summary={ratio !== null ? `${ratio.toFixed(2)} : 1 on ${background}` : 'Check both colours'} openOnDesktop rememberAs="color-contrast">
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Uses your colour as the text colour on this background.</p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="block text-xs font-semibold text-slate-700">Background<ColorField value={bg ? toHex(bg) : '#ffffff'} onChange={setBackground} label="Background" className="mt-1.5 block h-10 w-16" /></label>
              <label className="block text-xs font-semibold text-slate-700">Hex<input value={background} onChange={(event) => setBackground(event.target.value)} className="mt-1.5 w-28 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm" /></label>
              {rgb && bg && <button type="button" onClick={() => { setHex(toHex(bg)); setBackground(toHex(rgb)); }} className={panelSecond}><ArrowDownUp className="h-4 w-4" aria-hidden="true" />Swap text and background</button>}
            </div>
          </div>
        </MakerSection>
        <ToolNotes folded items={[
          'Converted in this browser. Your colours are kept in this browser for next time.',
          'Large text means about 24 px, or 19 px bold, and above. AA is the level most websites aim for.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Colour" status={ratio !== null ? `Contrast ${ratio.toFixed(2)} : 1` : ''} error={!rgb || !bg ? 'Enter valid hex codes for both colours.' : undefined}>
          {rgb && bg && hsl && ratio !== null && (
            <>
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <div className="h-16" style={{ backgroundColor: hexText }} />
                <div className="p-4" style={{ backgroundColor: toHex(bg), color: hexText }}>
                  <p className="text-lg font-bold">Sample heading</p>
                  <p className="text-sm">Sample text on this background.</p>
                </div>
              </div>
              <ul className="flex flex-wrap gap-1.5">
                <Verdict label="AA text" pass={ratio >= 4.5} /><Verdict label="AA large" pass={ratio >= 3} />
                <Verdict label="AAA text" pass={ratio >= 7} /><Verdict label="AAA large" pass={ratio >= 4.5} />
              </ul>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
                <Code label="HSL" value={`hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`} />
                <Code label="RGB" value={`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`} />
                <Code label="RGB (comma list)" value={`${rgb.r}, ${rgb.g}, ${rgb.b}`} />
                <Code label="CSS variable" value={`--brand: ${hexText};`} />
              </div>
              <CopyMain text={hexText} label={`Copy ${hexText}`} />
            </>
          )}
          <ConfirmButton label="Start again" onConfirm={onStartAgain} disabled={hex === START.hex && background === START.background} />
        </ResultPanel>
      )}
    />
  );
};

/** Start again clears the colours kept in this browser and rebuilds the tool from its first colours. */
export const ColorConverter: React.FC = () => {
  const [round, setRound] = useState(0);
  return <ColorConverterInner key={round} onStartAgain={() => { clearKept('color'); setRound((n) => n + 1); }} />;
};
export default ColorConverter;
