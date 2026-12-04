import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Download, ImagePlus } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { MainActionButton } from '../../common/MainActionButton';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { SaveResult } from '../../common/SaveResult';
import { PrintCreditToggle } from '../../common/PrintCredit';
import { OfficeLayout, OfficePanel, officePreviewBox } from '../shared/OfficeLayout';
import { ConfirmButton } from '../shared/ConfirmButton';
import { buttonClass, inputClass, useRegion } from '../workbooks/shared';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfCredit } from '../../../lib/pdf/printCredit';
import { useResultFile } from '../../../lib/useResultFile';
import { buildDocx } from '../../../lib/docx/write';
import { loadPhoto } from '../../../lib/docs/photo';
import { isoFrom } from '../../../lib/docs/kit';
import { buildTrip, dayDate, money, shortDate, tripTotal, type TripBooking, type TripDay, type TripMoney } from '../../../lib/docs/trip';
import { joinSummary } from '../../../lib/ui/summary';
import T from '../../../locales/packs/worddocs.trip.text.en.json';
import W from '../../../locales/packs/worddocs.text.en.json';
import { DesignPicker } from './DesignPicker';
import { DocLarge, DocPreview } from './DocPreview';

const u = T.ui;
type StarterId = keyof typeof T.starters;
const STARTERS = Object.keys(T.starters) as StarterId[];
const MAX_DAYS = 14;
const EMPTY_DAY: TripDay = { place: '', stay: '', travel: '', todo: '', eat: '', notes: '' };
interface State { starter: StarterId; name: string; from: string; start: string; travellers: string; days: TripDay[]; packing: string; budget: TripMoney[]; currency: string; bookings: TripBooking[]; emergency: string; writeLines: boolean; design: string }

const fresh = (id: StarterId, currency: string): State => {
  const s = T.starters[id];
  return {
    starter: id, name: s.name, from: s.from, start: isoFrom(new Date(), 14), travellers: s.travellers, days: s.days.map((d) => ({ ...d })), packing: s.packing,
    budget: id === 'blank' ? [] : T.budgetStarter.map((r) => ({ ...r })), currency, bookings: id === 'blank' ? [] : T.bookingStarter.map((r) => ({ ...r })), emergency: T.emergency, writeLines: id === 'blank', design: 'terracotta',
  };
};


/** A day-by-day trip planner in Word, with dated day badges, photos, a packing checklist, a budget and bookings. */
export const TripPlannerDoc: React.FC = () => {
  const [region] = useRegion();
  const [state, setState] = useState<State>(() => fresh('goa', region.symbol || '₹'));
  const [dayOpen, setDayOpen] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [notice, setNotice] = useState(false);
  const justReset = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const output = useResultFile();
  const set = <K extends keyof State>(k: K, v: State[K]) => setState((s) => ({ ...s, [k]: v }));
  const setDay = (n: number, patch: Partial<TripDay>) => setState((s) => ({ ...s, days: s.days.map((d, i) => (i === n ? { ...d, ...patch } : d)) }));
  const setCount = (n: number) => setState((s) => {
    s.days.slice(n).forEach((d) => { if (d.photo) URL.revokeObjectURL(d.photo.url); });
    return { ...s, days: Array.from({ length: n }, (_, i) => s.days[i] ?? { ...EMPTY_DAY }) };
  });
  useEffect(() => { if (dayOpen >= state.days.length) setDayOpen(state.days.length - 1); }, [state.days.length, dayOpen]);

  const input = useMemo(() => ({ ...state, region, credit: null as string | null }), [state, region]);
  const deferred = useDeferredValue(input);
  const doc = useMemo(() => buildTrip(deferred), [deferred]);
  const version = JSON.stringify([state.name, state.from, state.start, state.travellers, state.days.map((d) => ({ ...d, photo: d.photo?.url })), state.packing, state.budget, state.currency, state.bookings, state.emergency, state.writeLines, state.design, region.date, region.paper, region.lakh]);
  useEffect(() => { output.clear(); setMessage(''); setNotice(justReset.current); justReset.current = false; }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const make = async () => {
    setBusy(true); setMessage(''); output.clear();
    try {
      await new Promise((r) => setTimeout(r, 30));
      const blob = await buildDocx(buildTrip({ ...input, credit: pdfCredit() }));
      output.set(blob, generateFileName('trip-planner', 'docx'), { key: version, detail: formatBytes(blob.size) });
    } catch { setMessage(u.failed); }
    setBusy(false);
  };
  const choose = (id: StarterId) => { state.days.forEach((d) => { if (d.photo) URL.revokeObjectURL(d.photo.url); }); setState(fresh(id, state.currency)); setDayOpen(0); };
  const startAgain = () => { justReset.current = true; setNotice(true); choose('blank'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError('');
    try { const img = await loadPhoto(file); const old = state.days[dayOpen]?.photo; if (old) URL.revokeObjectURL(old.url); setDay(dayOpen, { photo: img }); } catch { setPhotoError(u.photoFailed); }
  };
  const removePhoto = () => { const old = state.days[dayOpen]?.photo; if (old) URL.revokeObjectURL(old.url); setDay(dayOpen, { photo: undefined }); };

  const day = state.days[dayOpen] ?? EMPTY_DAY;
  const count = state.days.length;
  const total = tripTotal(state.budget);
  const people = Math.floor(Number(state.travellers) || 0);
  const packCount = state.packing.split('\n').filter((l) => l.trim()).length;
  const designName = (W.common.designs as Record<string, string>)[state.design] ?? state.design;
  const dateOf = (n: number) => { const d = dayDate(state.start, n); return d ? shortDate(d, region) : ''; };
  const end = dayDate(state.start, count - 1);
  const field = (label: string, value: string, onChange: (v: string) => void, o: { max?: number; type?: string; hint?: string } = {}) => (
    <label className="block text-xs font-semibold text-slate-700">{label}
      <input type={o.type ?? 'text'} value={value} maxLength={o.max ?? 100} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      {o.hint && <span className="mt-0.5 block text-[11px] font-normal text-slate-500">{o.hint}</span>}
    </label>
  );
  const area = (label: string, value: string, onChange: (v: string) => void, rows = 3, hint?: string) => (
    <label className="block text-xs font-semibold text-slate-700">{label}
      <textarea value={value} rows={rows} maxLength={1200} onChange={(e) => onChange(e.target.value)} className={`${inputClass} py-2`} />
      {hint && <span className="mt-0.5 block text-[11px] font-normal text-slate-500">{hint}</span>}
    </label>
  );

  return (
    <OfficeLayout
      options={(
        <>
          <MakerSection step={1} title={u.trip} summary={joinSummary(state.name, state.start && dateOf(0), u.status.replace('{days}', String(count)).replace('{nights}', String(Math.max(0, count - 1))))} openAlways openOnDesktop>
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-700">{u.starter}</p>
                <ChoiceButtons label={u.starter} value={state.starter} onChange={(v) => choose(v as StarterId)} options={STARTERS.map((id) => ({ value: id, label: T.starters[id].label }))} />
                <p className="mt-1 text-[11px] text-slate-500">{u.starterHint}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {field(u.name, state.name, (v) => set('name', v), { max: 60 })}
                {field(u.from, state.from, (v) => set('from', v), { max: 40 })}
                {field(u.start, state.start, (v) => set('start', v), { type: 'date', hint: end && count > 1 ? u.factEnd.replace('{date}', shortDate(end, region)) : undefined })}
                <label className="block text-xs font-semibold text-slate-700">{u.days}
                  <select value={count} onChange={(e) => setCount(Number(e.target.value))} className={inputClass}>{Array.from({ length: MAX_DAYS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
                </label>
                {field(u.travellers, state.travellers, (v) => set('travellers', v), { max: 3, type: 'text' })}
              </div>
            </div>
          </MakerSection>

          <MakerSection step={2} title={u.dayByDay} summary={state.days.map((d) => d.place.trim()).filter(Boolean).slice(0, 3).join(' · ') || u.notAddedYet} openAlways openOnDesktop>
            <div className="space-y-3">
              <div role="tablist" aria-label={u.dayPick} className="flex flex-wrap gap-1.5">
                {state.days.map((d, n) => (
                  <button key={n} type="button" role="tab" aria-selected={n === dayOpen} onClick={() => setDayOpen(n)} className={`min-h-10 rounded-lg border px-2.5 text-left text-[11px] font-semibold leading-tight ${n === dayOpen ? 'border-orange-500 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                    {u.dayTab.replace('{n}', String(n + 1))}{dateOf(n) && <span className="block font-normal text-slate-500">{dateOf(n)}</span>}
                    {d.photo && <span className="sr-only"> (photo)</span>}
                  </button>
                ))}
              </div>
              <div role="tabpanel" aria-label={u.dayTab.replace('{n}', String(dayOpen + 1))} className="space-y-3 rounded-xl border border-slate-200 p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {field(u.place, day.place, (v) => setDay(dayOpen, { place: v }), { max: 80 })}
                  <div>
                    {field(u.stay, day.stay, (v) => setDay(dayOpen, { stay: v }), { max: 80 })}
                    {dayOpen > 0 && !day.stay.trim() && state.days[dayOpen - 1]!.stay.trim() && <button type="button" onClick={() => setDay(dayOpen, { stay: state.days[dayOpen - 1]!.stay })} className="mt-1 text-[11px] font-semibold text-orange-700 underline">{u.copyPrev}</button>}
                  </div>
                  {field(u.travel, day.travel, (v) => setDay(dayOpen, { travel: v }), { max: 120 })}
                  {field(u.eat, day.eat, (v) => setDay(dayOpen, { eat: v }), { max: 120 })}
                </div>
                {area(u.todo, day.todo, (v) => setDay(dayOpen, { todo: v }), 4, u.todoHint)}
                {field(u.notes, day.notes, (v) => setDay(dayOpen, { notes: v }), { max: 160 })}
                <div className="flex flex-wrap items-center gap-3">
                  {day.photo && <img src={day.photo.url} alt="" className="h-16 w-20 rounded-md object-cover" />}
                  <input ref={fileInput} type="file" accept="image/*" className="sr-only" aria-label={u.photo} onChange={(e) => { void addPhoto(e.target.files?.[0]); e.target.value = ''; }} />
                  <button type="button" onClick={() => fileInput.current?.click()} className={buttonClass}><ImagePlus className="h-4 w-4" aria-hidden="true" />{day.photo ? u.photoChange : u.photoAdd}</button>
                  {day.photo && <button type="button" onClick={removePhoto} className="text-xs font-semibold text-red-700 underline">{u.photoRemove}</button>}
                </div>
                <p className="text-[11px] text-slate-500">{u.photoHint}</p>
                {photoError && <Note>{photoError}</Note>}
              </div>
            </div>
          </MakerSection>

          <MakerSection step={3} title={u.look} summary={joinSummary(designName, state.writeLines && u.writeLines)} openOnDesktop>
            <div className="space-y-3">
              <DesignPicker label={u.design} hint={u.designHint} value={state.design} names={W.common.designs} onChange={(id) => set('design', id)} />
              <label className="flex items-start gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={state.writeLines} onChange={(e) => set('writeLines', e.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-600" />
                <span>{u.writeLines}<span className="block text-[11px] font-normal text-slate-500">{u.writeLinesHint}</span></span>
              </label>
            </div>
          </MakerSection>

          <MakerSection step={4} title={u.packing} summary={packCount ? u.packingSummary.replace('{n}', String(packCount)) : u.notAddedYet} openOnDesktop>
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-700">{u.packingStarters}</p>
                <div className="flex flex-wrap gap-2">{Object.entries(T.packingLists).map(([k, list]) => (
                  <button key={k} type="button" className={buttonClass} onClick={() => setState((s) => { const have = new Set(s.packing.split('\n').map((l) => l.trim().toLowerCase())); const add = list.split('\n').filter((l) => !have.has(l.toLowerCase())); return { ...s, packing: [s.packing.trim(), ...add].filter(Boolean).join('\n') }; })}>+ {k}</button>
                ))}</div>
              </div>
              {area(u.packingList, state.packing, (v) => set('packing', v), 6)}
            </div>
          </MakerSection>

          <MakerSection step={5} title={u.budget} summary={state.budget.length ? u.budgetSummary.replace('{total}', money(total, state.currency, region)) : u.notAddedYet} openOnDesktop>
            <div className="space-y-3">
              {state.budget.map((r, n) => (
                <div key={n} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-end gap-2">
                  {field(u.budgetItem, r.item, (v) => set('budget', state.budget.map((x, i) => (i === n ? { ...x, item: v } : x))), { max: 40 })}
                  <label className="block text-xs font-semibold text-slate-700">{u.budgetAmount}<input inputMode="decimal" value={r.amount} maxLength={12} onChange={(e) => set('budget', state.budget.map((x, i) => (i === n ? { ...x, amount: e.target.value } : x)))} className={inputClass} /></label>
                  <button type="button" onClick={() => set('budget', state.budget.filter((_, i) => i !== n))} className="mb-3 text-xs font-semibold text-red-700 underline">{u.remove}</button>
                </div>
              ))}
              <div className="flex flex-wrap items-end gap-3">
                <button type="button" disabled={state.budget.length >= 12} onClick={() => set('budget', [...state.budget, { item: '', amount: '' }])} className={buttonClass}>{u.budgetAdd}</button>
                <div className="w-28">{field(u.currency, state.currency, (v) => set('currency', v), { max: 4 })}</div>
              </div>
              {state.budget.length > 0 && <p className="text-xs font-semibold text-slate-800">{T.doc.total}: {money(total, state.currency, region)}{people > 1 && ` · ${u.factPerPerson.replace('{amount}', money(total / people, state.currency, region))}`}</p>}
            </div>
          </MakerSection>

          <MakerSection step={6} title={u.bookings} summary={state.bookings.filter((b) => b.what.trim()).map((b) => b.what.trim()).slice(0, 3).join(' · ') || u.notAddedYet}>
            <div className="space-y-3">
              {state.bookings.map((b, n) => (
                <div key={n} className="space-y-2 rounded-xl border border-slate-200 p-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {field(u.bookingWhat, b.what, (v) => set('bookings', state.bookings.map((x, i) => (i === n ? { ...x, what: v } : x))), { max: 50 })}
                    {field(u.bookingRef, b.ref, (v) => set('bookings', state.bookings.map((x, i) => (i === n ? { ...x, ref: v } : x))), { max: 40 })}
                    {field(u.bookingPhone, b.phone, (v) => set('bookings', state.bookings.map((x, i) => (i === n ? { ...x, phone: v } : x))), { max: 20 })}
                  </div>
                  <button type="button" onClick={() => set('bookings', state.bookings.filter((_, i) => i !== n))} className="text-xs font-semibold text-red-700 underline">{u.remove}</button>
                </div>
              ))}
              <button type="button" disabled={state.bookings.length >= 10} onClick={() => set('bookings', [...state.bookings, { what: '', ref: '', phone: '' }])} className={buttonClass}>{u.bookingAdd}</button>
              {field(u.emergency, state.emergency, (v) => set('emergency', v), { max: 120, hint: u.emergencyHint })}
            </div>
          </MakerSection>

          <ToolNotes folded items={[u.notes5, u.notes3, u.notes4, u.notes1, u.notes2]} />
        </>
      )}
      panel={(
        <OfficePanel status={u.status.replace('{days}', String(count)).replace('{nights}', String(Math.max(0, count - 1)))} large={<DocLarge doc={doc} />} action={(
          <>
            <MainActionButton onClick={() => void make()} disabled={busy} busy={busy} busyLabel={u.preparing}><Download className="h-5 w-5" aria-hidden="true" />{u.make}</MainActionButton>
            <PrintCreditToggle compact />
            {message && <Note>{message}</Note>}
            {output.result && <SaveResult href={output.result.url} name={output.result.name} label={u.ready} saveLabel={u.save} detail={output.result.detail} />}
            <div className="flex flex-wrap gap-2"><ConfirmButton label={u.startAgain} confirmLabel={u.startAgainConfirm} onConfirm={startAgain} disabled={busy} /></div>
            {notice && <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{u.startedAgain}</p>}
          </>
        )}>
          <DocPreview doc={doc} box={officePreviewBox} />
        </OfficePanel>
      )}
    />
  );
};

export default TripPlannerDoc;
