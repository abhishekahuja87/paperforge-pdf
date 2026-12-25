import React, { useEffect, useState } from 'react';
import { Check, Clipboard } from 'lucide-react';
import { copyText } from '../../lib/browserTools';
import { acceptDate, useShared } from '../../lib/shareState';

export const fieldClass = 'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900';

export const CopyButton: React.FC<{ text: string; label?: string; disabled?: boolean }> = ({ text, label = 'Copy', disabled }) => {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copy = async () => {
    try {
      await copyText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    window.setTimeout(() => setState('idle'), 2000);
  };
  return (
    <button
      type="button"
      onClick={copy}
      disabled={disabled || !text}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {state === 'copied' ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Clipboard className="h-3.5 w-3.5" aria-hidden="true" />}
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy blocked: select and copy manually' : label}
    </button>
  );
};

export const DateField: React.FC<{ label: string; value: string; onChange: (value: string) => void; shareKey?: string }> = ({ label, value, onChange, shareKey }) => {
  useShared(label, value, onChange, acceptDate, shareKey);
  return (
    <label className="block text-xs font-semibold text-slate-700">
      {label}
      <input type="date" value={value} onChange={(event) => onChange(event.target.value)} className={fieldClass} />
    </label>
  );
};

import { compactLabel, compactRow, compactSelect, useCompact } from './compact';

export const ChoiceButtons: React.FC<{ label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }> = ({ label, value, onChange, options }) => {
  useShared(label, value, onChange, (text) => options.some((option) => option.value === text));
  const compact = useCompact();
  if (compact) return (
    <label className={compactRow}><span className={compactLabel}>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={compactSelect}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
  return (
  <div role="group" aria-label={label} className="flex flex-wrap gap-2">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}
        className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold transition ${value === option.value ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
      >
        {option.label}
      </button>
    ))}
  </div>
  );
};

/**
 * A whole-number field that can be edited on a phone. The text is kept while it is typed, so a backspace can leave it empty or
 * part-way (such as "20" on the way to "2027"); the value is passed on as soon as it is inside min and max, and on leaving the
 * field it is set to the nearest allowed number.
 */
export const NumberField: React.FC<{ label: string; value: number; min: number; max: number; onChange: (value: number) => void; className?: string }> = ({ label, value, min, max, onChange, className = fieldClass }) => {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setText(String(value)); }, [value, focused]);
  return (
    <label className="block text-xs font-semibold text-slate-700">{label}
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={text}
        onFocus={() => setFocused(true)}
        onChange={(event) => {
          const digits = event.target.value.replace(/[^0-9]/g, '').slice(0, String(max).length);
          setText(digits);
          const number = Number(digits);
          if (digits !== '' && number >= min && number <= max) onChange(number);
        }}
        onBlur={() => {
          setFocused(false);
          const number = Number(text);
          const next = text === '' || !Number.isFinite(number) ? value : Math.min(max, Math.max(min, number));
          setText(String(next));
          if (next !== value) onChange(next);
        }}
        className={className}
      />
    </label>
  );
};
