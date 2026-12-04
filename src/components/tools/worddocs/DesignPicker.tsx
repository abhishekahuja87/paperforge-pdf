import React from 'react';
import { LAYOUTS, WORD_DESIGNS, lookOf, splitLook, tint, type CoverStyle } from '../../../lib/docs/designs';
import T from '../../../locales/packs/worddocs.text.en.json';

const c = T.common;
const layoutNames = c.layouts as Record<string, string>, colourNames = c.designs as Record<string, string>;

/** The name of a look for a closed step's summary, such as "Framed · Maroon and gold · Warm paper page". */
export const lookName = (look: string, withLayout = true): string => {
  const p = splitLook(look);
  return [withLayout ? layoutNames[p.layout] : '', colourNames[p.colours] ?? p.colours, p.paper ? c.paperPage : ''].filter(Boolean).join(' · ');
};

/** A small drawing of a title page in the chosen colours, so each layout can be judged before it is picked. */
const Sketch: React.FC<{ layout: CoverStyle; a: string; b: string }> = ({ layout, a, b }) => {
  const A = `#${a}`, B = `#${b}`, soft = `#${tint(a, 0.8)}`;
  const bar = (top: string, left: string, width: string, color: string, height = '3px') => <span style={{ position: 'absolute', top, left, width, height, background: color, borderRadius: 1 }} />;
  const body = (
    <>{bar('70%', '18%', '64%', soft, '2px')}{bar('78%', '18%', '50%', soft, '2px')}</>
  );
  const parts: Record<CoverStyle, React.ReactNode> = {
    centre: <>{bar('12%', '10%', '80%', B, '1px')}{bar('40%', '25%', '50%', A, '5px')}{bar('52%', '35%', '30%', soft, '2px')}{body}</>,
    band: <><span style={{ position: 'absolute', inset: '0 0 55% 0', background: A }} />{bar('28%', '12%', '50%', '#fff', '4px')}{body}</>,
    side: <>{bar('36%', '14%', '4px', B, '14px')}{bar('38%', '24%', '50%', A, '5px')}{bar('49%', '24%', '30%', soft, '2px')}{body}</>,
    line: <>{bar('30%', '12%', '76%', A, '1px')}{bar('38%', '12%', '55%', A, '5px')}{bar('50%', '12%', '76%', B, '1px')}{body}</>,
    poster: <><span style={{ position: 'absolute', inset: '0 0 38% 0', background: A, borderBottom: `3px solid ${B}` }} />{bar('40%', '12%', '55%', '#fff', '5px')}{body}</>,
    masthead: <>{bar('12%', '12%', '70%', A, '7px')}{bar('30%', '12%', '76%', B, '2px')}{bar('37%', '12%', '40%', soft, '2px')}{bar('43%', '12%', '30%', soft, '2px')}{bar('50%', '12%', '76%', B, '2px')}{body}</>,
    sidebar: <><span style={{ position: 'absolute', inset: '0 64% 0 0', background: A }} />{bar('62%', '6%', '24%', B, '1px')}{bar('40%', '44%', '46%', A, '5px')}{bar('52%', '44%', '30%', soft, '2px')}{bar('70%', '44%', '46%', soft, '2px')}</>,
    frame: <><span style={{ position: 'absolute', inset: '7%', border: `2px solid ${A}` }} />{bar('40%', '28%', '44%', A, '5px')}{bar('52%', '22%', '56%', B, '1px')}{bar('60%', '35%', '30%', soft, '2px')}</>,
  };
  return <span aria-hidden="true" className="relative block h-14 w-11 shrink-0 overflow-hidden rounded-sm border border-slate-200 bg-white shadow-sm">{parts[layout]}</span>;
};

const card = (on: boolean) => `flex min-h-11 items-center gap-2 rounded-xl border p-2 text-left text-[11px] font-semibold text-slate-700 ${on ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-300' : 'border-slate-200 bg-white hover:border-slate-300'}`;

/** Layout and colours for the Word makers, chosen apart: any layout with any colour scheme, and a warm paper page. Without `layouts` only the colours and the page are shown, for tools with a layout of their own. */
export const DesignPicker: React.FC<{ value: string; onChange: (look: string) => void; layouts?: boolean }> = ({ value, onChange, layouts = true }) => {
  const p = splitLook(value), scheme = WORD_DESIGNS.find((d) => d.id === p.colours) ?? WORD_DESIGNS[0]!;
  const set = (x: Partial<typeof p>) => onChange(lookOf({ ...p, ...x }));
  return (
    <div className="space-y-3">
      {layouts && (
        <div>
          <p className="mb-1 text-xs font-semibold text-slate-700">{c.layout}</p>
          <div role="radiogroup" aria-label={c.layout} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LAYOUTS.map((l) => (
              <button key={l} type="button" role="radio" aria-checked={l === p.layout} onClick={() => set({ layout: l })} className={card(l === p.layout)}>
                <Sketch layout={l} a={scheme.accent} b={scheme.accent2} /><span>{layoutNames[l]}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="mb-1 text-xs font-semibold text-slate-700">{c.colours}</p>
        <div role="radiogroup" aria-label={c.colours} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {WORD_DESIGNS.map((d) => (
            <button key={d.id} type="button" role="radio" aria-checked={d.id === p.colours} onClick={() => set({ colours: d.id })} className={card(d.id === p.colours)}>
              <span aria-hidden="true" className="flex h-6 w-9 shrink-0 overflow-hidden rounded-md border border-slate-200">
                <span className="w-1/2" style={{ background: `#${d.accent}` }} />
                <span className="w-1/4" style={{ background: `#${d.accent2}` }} />
                <span className="w-1/4" style={{ background: `#${tint(d.accent, 0.88)}` }} />
              </span>
              <span style={{ fontFamily: `${d.font}, sans-serif` }}>{colourNames[d.id] ?? d.id}</span>
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        <input type="checkbox" checked={p.paper} onChange={(e) => set({ paper: e.target.checked })} className="h-4 w-4 accent-orange-600" />{c.paperPage}
      </label>
      <p className="text-[11px] text-slate-500">{layouts ? c.designHint : c.coloursHint}</p>
    </div>
  );
};
