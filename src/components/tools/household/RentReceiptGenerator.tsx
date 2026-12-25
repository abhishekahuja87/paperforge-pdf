import React, { useEffect, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { SelectField } from '../../common/CalcKit';
import { Printer } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { MainActionButton } from '../../common/MainActionButton';
import { ToolNotes } from '../../common/ToolNotes';
import { PrintPortal } from '../../common/PrintPortal';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { fieldClass } from '../../common/FieldKit';
import { CURRENCIES, formatMoney } from '../../../lib/freelancers/currency';
import { HRA_PAN_LIMIT, MAX_RECEIPT_MONTHS, financialYear, formatDay, isPanShape, monthSpan, rentMonths, rupeesInWords, type RentMonth } from '../../../lib/household/rent';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { printAs } from '../../../lib/pdf/printName';

interface Details { tenant: string; landlord: string; pan: string; address: string }

const STORAGE_KEY = 'rent-receipt-details';
const PER_PAGE = 3;
/** Largest monthly rent accepted; anything above is almost certainly a typing mistake. */
const MAX_RENT = 1e9;

const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const loadDetails = (): Details | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Details) : null;
  } catch {
    return null;
  }
};
const saveDetails = (value: Details | null) => {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* Storage can be blocked; the receipts still work without it. */
  }
};

const Field: React.FC<{ label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; hint?: string }> = ({ label, value, onChange, type = 'text', placeholder, hint }) => (
  <label className="block text-xs font-semibold text-slate-700">
    {label}
    <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={fieldClass} />
    {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
  </label>
);

export const RentReceiptGenerator: React.FC = () => {
  const [details, setDetails] = useState<Details>({ tenant: '', landlord: '', pan: '', address: '' });
  const [remember, setRemember] = useState(false);
  const [rent, setRent] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [start, setStart] = useState(thisMonth);
  const [end, setEnd] = useState(thisMonth);
  const [payDay, setPayDay] = useState('1');
  const [mode, setMode] = useState('Bank transfer');
  const [stamp, setStamp] = useState(false);
  const [reference, setReference] = useState('');
  const [revFrom, setRevFrom] = useState('');
  const [revRent, setRevRent] = useState('');

  useEffect(() => {
    const saved = loadDetails();
    if (saved) { setDetails(saved); setRemember(true); }
  }, []);
  useEffect(() => { if (remember) saveDetails(details); }, [remember, details]);

  const setD = (key: keyof Details) => (value: string) => setDetails((current) => ({ ...current, [key]: value }));
  const typed = Number(rent.replace(/,/g, ''));
  const amount = Number.isFinite(typed) && typed > 0 && typed <= MAX_RENT ? typed : 0;
  const amountInvalid = rent.trim() !== '' && amount === 0;
  const span = monthSpan(start, end);
  const months = rentMonths(start, end, Number(payDay));
  const pages: typeof months[] = [];
  for (let i = 0; i < months.length; i += PER_PAGE) pages.push(months.slice(i, i + PER_PAGE));
  const revisedTyped = Number(revRent.replace(/,/g, ''));
  const revised = Number.isFinite(revisedTyped) && revisedTyped > 0 && revisedTyped <= MAX_RENT ? revisedTyped : 0;
  /** The rent for one month: the new rent from the month the rent changed, the usual rent before it. */
  const rentFor = (month: RentMonth) => (revFrom && revised > 0 && month.from.slice(0, 7) >= revFrom ? revised : amount);
  const total = months.reduce((sum, month) => sum + rentFor(month), 0);
  const pan = details.pan.trim().toUpperCase();
  const annual = Math.max(amount, revised) * 12;
  const today = new Date();

  const receipts = (
    <>
        {pages.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">Choose the months to see the receipts.</p>}
      {pages.map((page, pageIndex) => (
        <div key={pageIndex} className="rent-page">
          {page.map((month) => (
            <article key={month.index} className="rent-receipt mb-3 rounded-lg border border-dashed border-slate-400 bg-white p-4 text-xs text-slate-900 print:mb-[3mm] print:h-[88mm] print:break-inside-avoid">
              <header className="flex items-start justify-between gap-3 border-b border-slate-300 pb-2">
                <div>
                  <h2 className="text-base font-bold uppercase tracking-wide">Rent receipt</h2>
                  <p className="text-[11px] text-slate-600">Receipt no. {month.index} for {month.label}</p>
                </div>
                <p className="text-right text-[11px] text-slate-600">Date: {formatDay(month.paidOn)}</p>
              </header>
              <p className="mt-3 leading-relaxed">
                Received with thanks from <strong>{details.tenant || 'Tenant name'}</strong> the sum of <strong>{formatMoney(rentFor(month), currency)}</strong>
                {currency === 'INR' && rentFor(month) > 0 && <> ({rupeesInWords(rentFor(month))})</>} as rent for the period <strong>{formatDay(month.from)}</strong> to <strong>{formatDay(month.to)}</strong>
                {details.address ? <> for the property at {details.address}</> : null}, paid by {mode.toLowerCase()}{reference.trim() ? ` (reference ${reference.trim()})` : ''}.
              </p>
              <footer className="mt-4 flex items-end justify-between gap-3">
                <div className="text-[11px] text-slate-600">
                  {stamp && <div className="mb-1 flex h-12 w-16 items-center justify-center border border-slate-400 text-[9px] text-slate-400">Revenue stamp</div>}
                  {pan && <p>Landlord PAN: {pan}</p>}
                </div>
                <div className="min-w-40 text-center">
                  <div className="h-10 border-b border-slate-500" />
                  <p className="mt-1 font-semibold">{details.landlord || 'Landlord name'}</p>
                  <p className="text-[10px] text-slate-500">Landlord's signature</p>
                </div>
              </footer>
            </article>
          ))}
        </div>
      ))}
    </>
  );
  const panel = (
    <ResultPanel title="Live preview" status={months.length > 0 && amount > 0 ? `${months.length} ${months.length === 1 ? 'receipt' : 'receipts'}` : undefined}
      extras={(
        <div className="space-y-2">
          <MainActionButton disabled={months.length === 0 || amount <= 0} onClick={() => printAs('rent-receipt', { base: details.tenant, details: `${start}-to-${end}` })}><Printer className="h-5 w-5" aria-hidden="true" />Print or save as PDF ({months.length} {months.length === 1 ? 'receipt' : 'receipts'})</MainActionButton>
          <PrintCreditToggle defaultOn={false} />
        </div>
      )}>
      <div className="max-h-[calc(100vh-22rem)] space-y-4 overflow-y-auto pr-1">{receipts}</div>
    </ResultPanel>
  );

  const starters = STARTERS.rent;
  const fyNow = financialYear(today, 0);
  const spanOf = (span: string) => (span === 'fy' ? fyNow : { start: thisMonth(), end: thisMonth() });
  const activeStarter = starters.find((s) => { const range = spanOf(s.span); return range.start === start && range.end === end && s.mode === mode && s.stamp === stamp; })?.id ?? '';
  const pickStarter = (id: string) => { const s = starters.find((item) => item.id === id); if (!s) return; const range = spanOf(s.span); setStart(range.start); setEnd(range.end); setMode(s.mode); setStamp(s.stamp); };
  return (
    <>
            <style>{`@media print { body * { visibility: hidden !important; } #rent-print, #rent-print * { visibility: visible !important; } #rent-print { position: absolute; left: 0; top: 0; width: 100% !important; } .rent-page { break-after: page; page-break-after: always; } .rent-page:last-child { break-after: auto; page-break-after: auto; } @page { size: A4; margin: 8mm; } }`}</style>
      <PrintPortal id="rent-print">{receipts}</PrintPortal>
      <DevLayout
        options={<>
          <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="rent-start">
            <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
          </MakerSection>
          <MakerSection step={2} title="Tenant, landlord and property" summary={joinSummary(details.tenant, details.landlord) || 'Not added yet'} openAlways openOnDesktop rememberAs="rent-who">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tenant name" value={details.tenant} onChange={setD('tenant')} placeholder="Who pays the rent" />
              <Field label="Landlord name" value={details.landlord} onChange={setD('landlord')} placeholder="Who receives the rent" />
              <Field label="Landlord PAN (needed if yearly rent is over Rs 1 lakh)" value={details.pan} onChange={setD('pan')} placeholder="ABCDE1234F" />
              <Field label="Rented property address" value={details.address} onChange={setD('address')} placeholder="Flat, building, area, city" />
            </div>
            {pan && !isPanShape(pan) && <p role="alert" className="mt-2 text-xs text-rose-800">A PAN has five letters, four digits and one letter, for example ABCDE1234F.</p>}
            {currency === 'INR' && amount > 0 && annual > HRA_PAN_LIMIT && !isPanShape(pan) && <p role="status" className="mt-2 text-xs text-amber-800">Yearly rent is about {formatMoney(annual, 'INR', 0)}. For an HRA claim above Rs 1 lakh a year, employers usually ask for the landlord's PAN, so add it above.</p>}
          </MakerSection>
          <MakerSection step={3} title="Rent and payment" summary={joinSummary(amount > 0 ? formatMoney(amount, currency, 0) : '', mode) || 'Not added yet'} openOnDesktop rememberAs="rent-amount">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Monthly rent" value={rent} onChange={setRent} placeholder="15000" />
              <SelectField label="Currency" value={currency} onChange={setCurrency} options={CURRENCIES.map((item) => ({ value: item.code, label: `${item.code} - ${item.name}` }))} />
              <SelectField label="How it was paid" value={mode} onChange={setMode} options={['Bank transfer', 'UPI', 'Cheque', 'Cash'].map((item) => ({ value: item, label: item }))} />
              <Field label="Day of the month it was paid (1 to 28)" value={payDay} onChange={setPayDay} />
              <div className="sm:col-span-2"><Field label="Payment reference (optional)" value={reference} onChange={setReference} placeholder="UPI ref, cheque no. or transaction ID" hint="Printed on each receipt, so it matches your bank statement." /></div>
            </div>
            {amountInvalid && <p role="alert" className="mt-2 text-xs text-rose-800">Enter the monthly rent as a positive number, for example 15000.</p>}
          </MakerSection>
          <MakerSection step={4} title="Months" summary={months.length > 0 ? `${months.length} ${months.length === 1 ? 'month' : 'months'}: ${start} to ${end}` : 'Choose the months'} openOnDesktop rememberAs="rent-months">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="First month" type="month" value={start} onChange={setStart} />
              <Field label="Last month" type="month" value={end} onChange={setEnd} />
              <Field label="Rent changes from (optional)" type="month" value={revFrom} onChange={setRevFrom} hint="For a rent increase part-way through the period." />
              <Field label="Rent after the change" value={revRent} onChange={setRevRent} placeholder="16500" />
            </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">Quick months:</span>
              {[0, 1].map((back) => { const fy = financialYear(today, back); return <button key={back} type="button" onClick={() => { setStart(fy.start); setEnd(fy.end); }} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">{back === 0 ? 'This' : 'Last'} financial year ({fy.label})</button>; })}
            </div>
            {span > MAX_RECEIPT_MONTHS && <p role="alert" className="mt-2 text-xs text-rose-800">That range is {span} months. Receipts are made for the first {MAX_RECEIPT_MONTHS}; make a second set for the rest.</p>}
            {span === 0 && <p role="alert" className="mt-2 text-xs text-rose-800">Choose a last month that is the same as or after the first month.</p>}
            {revFrom && revRent.trim() !== '' && revised === 0 && <p role="alert" className="mt-2 text-xs text-rose-800">Enter the new monthly rent as a positive number, for example 16500.</p>}
            {amount > 0 && months.length > 0 && <p role="status" className="mt-2 text-xs text-slate-700">{months.length} {months.length === 1 ? 'receipt' : 'receipts'}, rent paid in total <strong>{formatMoney(total, currency, 0)}</strong>{revFrom && revised > 0 ? ' (with the change of rent)' : ''}. Keep this total handy for your HRA claim.</p>}
          </MakerSection>
          <MakerSection step={5} title="Extras" summary={joinSummary(stamp ? 'Revenue stamp box' : '', remember ? 'Details remembered' : '') || 'None'} openOnDesktop rememberAs="rent-extras">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={stamp} onChange={(event) => setStamp(event.target.checked)} />
              Leave a small box on each receipt for a revenue stamp
            </label>
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={remember} onChange={(event) => { setRemember(event.target.checked); if (!event.target.checked) saveDetails(null); }} />
              Remember the names, PAN and address in this browser (not on a shared computer)
            </label>
          </MakerSection>
          <ToolNotes folded items={['In the print window choose "Save as PDF", set margins to Default and turn off "Headers and footers". Print them, then have the landlord sign each one.', 'Use this only for rent that was actually paid. The landlord should sign each receipt, and your employer may also ask for the rent agreement and bank proof. Rules about PAN, revenue stamps and HRA change, so check the current Income Tax guidance or ask your accountant.', 'Results are estimates for planning, not financial, tax or legal advice.']} />
        </>}
        panel={panel}
      />
    </>
  );
};

export default RentReceiptGenerator;
