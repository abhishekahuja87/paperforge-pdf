import React from 'react';
import { fieldClass } from '../../common/FieldKit';
import { LogoPicker } from './LogoPicker';
import type { Brand } from '../../../lib/paper/brand';

/** Your name or business and a logo for the top of every page. Kept in this browser and used on every printable sheet. */
export const BrandFields: React.FC<{ brand: Brand; onChange: (brand: Brand) => void; fits: boolean }> = ({ brand, onChange, fits }) => (
  <div className="space-y-3">
    <label className="block text-xs font-semibold text-slate-700">Your name or business (optional)
      <input type="text" maxLength={60} value={brand.name} placeholder="Sharma Stores" onChange={(event) => onChange({ ...brand, name: event.target.value })} className={fieldClass} />
    </label>
    <LogoPicker logo={brand.logo} onChange={(logo) => onChange({ ...brand, logo })} />
    <p className="text-[11px] text-slate-600">Printed small at the top of every page and remembered on this device for all your printable sheets. It never leaves your browser.</p>
    {!fits && (brand.name.trim() || brand.logo) && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">There is no room for it: make the margin at least 10 mm to show it.</p>}
  </div>
);
