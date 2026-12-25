import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, FileText, Palette, Ruler, SlidersHorizontal, Tag } from 'lucide-react';

/**
 * Trial (2026-12-25): shows a maker's numbered sections one at a time on a computer, picked from a row of tabs or a
 * list of steps (see MakerStepNav), instead of one long column of open sections. Sections register themselves, so a
 * maker only wraps its grid in MakerStepsProvider. Phones and tablets keep the normal open-and-close sections.
 */
interface StepInfo { name: string; summary: React.ReactNode }
interface Steps {
  stepped: boolean;
  /** Trial "one step open": the sections stay as they are, but opening one closes the others. */
  single: boolean;
  active: number;
  setActive: (step: number) => void;
  steps: Array<[number, StepInfo]>;
  register: (step: number, info: StepInfo | null) => void;
}

const StepsContext = createContext<Steps | null>(null);
export const useMakerSteps = (): Steps | null => useContext(StepsContext);

export const useWide = (): boolean => {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const change = () => setWide(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  return wide;
};

export const MakerStepsProvider: React.FC<{ mode: 'off' | 'stepped' | 'single'; children: React.ReactNode }> = ({ mode, children }) => {
  const wide = useWide();
  const [active, setActive] = useState(1);
  const [registry, setRegistry] = useState<Map<number, StepInfo>>(() => new Map());
  const register = useCallback((step: number, info: StepInfo | null) => {
    setRegistry((before) => {
      const next = new Map(before);
      if (info) next.set(step, info); else next.delete(step);
      return next;
    });
  }, []);
  const value = useMemo<Steps>(() => ({
    stepped: mode === 'stepped' && wide,
    single: mode === 'single' && wide,
    active,
    setActive,
    steps: [...registry.entries()].sort((a, b) => a[0] - b[0]),
    register,
  }), [mode, wide, active, registry, register]);
  return <StepsContext.Provider value={value}>{children}</StepsContext.Provider>;
};

const badge = (on: boolean) => `flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${on ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-700'}`;

/** The step picker: a row of tabs above the options, or a list down the left with each step's current choice. */
const RAIL_ICONS = [FileText, SlidersHorizontal, Ruler, Palette, Tag];
/** "Choose the paper" to "Paper", "Pages, size and margins" to "Pages": short enough for the icon bar. */
const railName = (name: string): string => { const short = name.replace(/^Choose the /i, '').split(/,| and /)[0].trim(); return short.charAt(0).toUpperCase() + short.slice(1); };

export const MakerStepNav: React.FC<{ variant: 'tabs' | 'list' | 'rail'; className?: string }> = ({ variant, className = '' }) => {
  const ctx = useMakerSteps();
  if (!ctx?.stepped) return null;
  if (variant === 'rail') {
    return (
      <nav aria-label="Steps" className={`rounded-xl border border-slate-200 bg-white p-1 ${className}`}>
        <ul className="space-y-1">
          {ctx.steps.map(([step, info], index) => {
            const Icon = RAIL_ICONS[index] ?? FileText;
            const on = ctx.active === step;
            return (
              <li key={step}>
                <button type="button" aria-current={on ? 'step' : undefined} title={info.name} onClick={() => ctx.setActive(step)} className={`flex w-full flex-col items-center gap-1 rounded-lg px-1 py-2.5 text-center text-[11px] font-semibold leading-3 transition ${on ? 'bg-orange-50 text-orange-900 ring-1 ring-orange-200' : 'text-slate-600 hover:bg-slate-50'}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span><span className="sr-only">{step}. </span>{railName(info.name)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
  if (variant === 'tabs') {
    return (
      <nav aria-label="Steps" className={`rounded-xl border border-slate-200 bg-white p-1 ${className}`}>
        <ul className="flex gap-1">
          {ctx.steps.map(([step, info]) => (
            <li key={step} className="min-w-0 flex-1">
              <button type="button" aria-current={ctx.active === step ? 'step' : undefined} onClick={() => ctx.setActive(step)} className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-semibold transition ${ctx.active === step ? 'bg-orange-50 text-orange-900 ring-1 ring-orange-200' : 'text-slate-700 hover:bg-slate-50'}`}>
                <span aria-hidden="true" className={badge(ctx.active === step)}>{step}</span>
                <span className="min-w-0 leading-4">{info.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    );
  }
  return (
    <nav aria-label="Steps" className={`rounded-xl border border-slate-200 bg-white p-1.5 ${className}`}>
      <ol className="space-y-1">
        {ctx.steps.map(([step, info]) => (
          <li key={step}>
            <button type="button" aria-current={ctx.active === step ? 'step' : undefined} onClick={() => ctx.setActive(step)} className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition ${ctx.active === step ? 'bg-orange-50 ring-1 ring-orange-200' : 'hover:bg-slate-50'}`}>
              <span aria-hidden="true" className={badge(ctx.active === step)}>{step}</span>
              <span className="min-w-0">
                <span className={`block text-sm font-bold leading-5 ${ctx.active === step ? 'text-orange-900' : 'text-slate-900'}`}>{info.name}</span>
                {info.summary && <span className="mt-0.5 block text-xs leading-4 text-slate-500">{info.summary}</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
};

/** Back and Next under the open step, so people can walk through the steps without going back to the picker. */
export const MakerStepButtons: React.FC<{ step: number }> = ({ step }) => {
  const ctx = useMakerSteps();
  if (!ctx) return null;
  const index = ctx.steps.findIndex(([number]) => number === step);
  const before = ctx.steps[index - 1];
  const after = ctx.steps[index + 1];
  const button = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50';
  return (
    <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
      {before ? <button type="button" onClick={() => ctx.setActive(before[0])} className={button}><ArrowLeft className="h-4 w-4" aria-hidden="true" />{before[1].name}</button> : <span />}
      {after && <button type="button" onClick={() => ctx.setActive(after[0])} className={`${button} border-orange-300 text-orange-800`}>Next: {after[1].name}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>}
    </div>
  );
};
