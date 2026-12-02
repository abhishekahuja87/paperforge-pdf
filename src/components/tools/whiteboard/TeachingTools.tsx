import React from 'react';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import ui from '../../../locales/packs/whiteboardrec.ui.en.json';
import { AID_KINDS, type AidKind, type AidSize, type AidSpec } from '../../../lib/whiteboard/aids';
import { type ShapeKind, type TextSizeId } from '../../../lib/whiteboard/board';

export type Mode = 'free' | ShapeKind | 'text' | 'aid' | 'laser';
export const MODES: Mode[] = ['free', 'line', 'arrow', 'rect', 'circle', 'triangle', 'text', 'aid', 'laser'];
export interface Teach { mode: Mode; fill: boolean; text: string; textSize: TextSizeId; aid: AidSpec }
export const TEACH_DEFAULTS: Teach = { mode: 'free', fill: false, text: '', textSize: 'medium', aid: { kind: 'numberline', n: 4, m: 1, size: 'medium' } };
const SYMBOLS = ['²', '³', '√', 'π', '½', '¼', '¾', '×', '÷', '±', '≤', '≥', '≠', '≈', '°', '∞', 'Δ', 'θ', 'α', 'β', '→'];
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));
const buttonSmall = 'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50';

/** The kind of mark to make: a pen, a clean shape, text, a teaching aid or the laser pointer, with the settings that kind needs. */
export const TeachingTools: React.FC<{ value: Teach; onChange: (patch: Partial<Teach>) => void; disabled?: boolean }> = ({ value, onChange }) => {
  const { mode, aid } = value;
  const setAid = (patch: Partial<AidSpec>) => onChange({ aid: { ...aid, ...patch } });
  const parts = aid.kind === 'fraction' || aid.kind === 'bar';
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-xs font-semibold text-slate-700">{ui.tools}</p>
        <ChoiceButtons label={ui.tools} value={mode} onChange={(next) => onChange({ mode: next as Mode })} options={MODES.map((id) => ({ value: id, label: (ui.modes as Record<string, string>)[id] }))} />
        <p className="mt-1 text-[11px] text-slate-500">{(ui.modeHints as Record<string, string>)[mode]}</p>
      </div>
      {(mode === 'rect' || mode === 'circle' || mode === 'triangle') && <Toggle label={ui.fill} checked={value.fill} onChange={(fill) => onChange({ fill })} />}
      {mode === 'text' && (
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">{ui.textLabel}
            <input type="text" value={value.text} maxLength={40} onChange={(event) => onChange({ text: event.target.value })} placeholder={ui.textPlaceholder} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900" />
          </label>
          <div role="group" aria-label={ui.symbols} className="flex flex-wrap gap-1.5">
            {SYMBOLS.map((symbol) => <button key={symbol} type="button" aria-label={symbol} onClick={() => onChange({ text: (value.text + symbol).slice(0, 40) })} className={`${buttonSmall} min-w-10`}>{symbol}</button>)}
          </div>
          <ChoiceButtons label={ui.textLabel} value={value.textSize} onChange={(textSize) => onChange({ textSize: textSize as TextSizeId })} options={names(ui.textSizes)} />
        </div>
      )}
      {mode === 'aid' && (
        <div className="space-y-2">
          <ChoiceButtons label={ui.aidLabel} value={aid.kind} onChange={(kind) => setAid({ kind: kind as AidKind, n: kind === 'clock' ? 3 : 4, m: kind === 'clock' ? 0 : 1 })} options={AID_KINDS.map((id) => ({ value: id, label: (ui.aids as Record<string, string>)[id] }))} />
          <p className="text-[11px] text-slate-500">{(ui.aidHints as Record<string, string>)[aid.kind]}</p>
          {parts && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-slate-700">{ui.parts}
                <select value={aid.n} onChange={(event) => { const n = Number(event.target.value); setAid({ n, m: Math.min(aid.m, n) }); }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-base">{[2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n}</option>)}</select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">{ui.shaded}
                <select value={aid.m} onChange={(event) => setAid({ m: Number(event.target.value) })} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-base">{Array.from({ length: aid.n + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}</select>
              </label>
            </div>
          )}
          {aid.kind === 'clock' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-slate-700">{ui.hour}
                <select value={aid.n} onChange={(event) => setAid({ n: Number(event.target.value) })} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-base">{Array.from({ length: 12 }, (_, n) => n + 1).map((n) => <option key={n} value={n}>{n}</option>)}</select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">{ui.minute}
                <select value={aid.m} onChange={(event) => setAid({ m: Number(event.target.value) })} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-base">{Array.from({ length: 12 }, (_, n) => n * 5).map((n) => <option key={n} value={n}>{String(n).padStart(2, '0')}</option>)}</select>
              </label>
            </div>
          )}
          <ChoiceButtons label={ui.aidLabel} value={aid.size} onChange={(size) => setAid({ size: size as AidSize })} options={names(ui.aidSizes)} />
        </div>
      )}
    </div>
  );
};
