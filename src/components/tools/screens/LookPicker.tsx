import React from 'react';
import { LOOKS, type LookId } from '../../../lib/screens/timerLooks';

/** A small picture of each look, drawn so the person can choose by sight. */
const Thumb: React.FC<{ id: LookId }> = ({ id }) => {
  const arc = (colour: string, glow = false) => (
    <>
      <circle cx="32" cy="24" r="13" fill="none" stroke={id === 'clean' ? '#e7e5e4' : 'rgba(255,255,255,0.22)'} strokeWidth="4" />
      <circle cx="32" cy="24" r="13" fill="none" stroke={colour} strokeWidth="4" strokeLinecap="round" strokeDasharray="82" strokeDashoffset="26" transform="rotate(-90 32 24)" style={glow ? { filter: `drop-shadow(0 0 2px ${colour})` } : undefined} />
    </>
  );
  return (
    <svg viewBox="0 0 64 48" className="aspect-[4/3] h-auto w-full rounded-md" aria-hidden="true">
      {id === 'ring' && <><defs><linearGradient id="lk-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#22c55e" /><stop offset="1" stopColor="#064e3b" /></linearGradient></defs><rect width="64" height="48" fill="url(#lk-ring)" />{arc('#ffffff')}</>}
      {id === 'neon' && <><rect width="64" height="48" fill="#020617" />{arc('#4ade80', true)}</>}
      {id === 'clean' && <><rect width="64" height="48" fill="#ffffff" stroke="#d6d3d1" />{arc('#16a34a')}</>}
      {id === 'fill' && <><rect width="64" height="48" fill="#166534" /><rect y="22" width="64" height="26" fill="#22c55e" /><text x="32" y="30" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="sans-serif">0:40</text></>}
      {id === 'digits' && <><rect width="64" height="48" fill="#15803d" /><text x="32" y="31" textAnchor="middle" fontSize="17" fontWeight="800" fill="#fff" fontFamily="sans-serif">0:40</text></>}
    </svg>
  );
};

/** Choose how the full-screen timer looks. The choice marked with a tick is the one in use. */
export const LookPicker: React.FC<{ value: LookId; onChange: (value: LookId) => void }> = ({ value, onChange }) => (
  <div className="space-y-1">
    <p className="text-xs font-bold text-stone-700">Screen look</p>
    <div role="radiogroup" aria-label="Screen look" className="grid grid-cols-5 gap-1.5">
      {LOOKS.map((look) => (
        <button key={look.id} type="button" role="radio" aria-checked={value === look.id} onClick={() => onChange(look.id)} className={`flex min-w-0 flex-col items-center gap-0.5 rounded-lg border p-1 text-center text-[10px] leading-tight font-bold transition ${value === look.id ? 'border-orange-500 bg-orange-50 text-orange-900 ring-2 ring-orange-200' : 'border-stone-200 bg-white text-stone-700 hover:border-orange-300'}`}>
          <Thumb id={look.id} />
          {look.label}
        </button>
      ))}
    </div>
    <p className="text-[11px] text-stone-500">{LOOKS.find((look) => look.id === value)?.blurb}</p>
  </div>
);
