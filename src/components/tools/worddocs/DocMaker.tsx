import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { MainActionButton } from '../../common/MainActionButton';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { OfficeLayout, OfficePanel, officePreviewBox } from '../shared/OfficeLayout';
import { SaveResult } from '../../common/SaveResult';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import { buildDocx } from '../../../lib/docx/write';
import { plain, type DocImage } from '../../../lib/docx/model';
import { hasBrackets, resolveDate, type DocInput } from '../../../lib/docs/kit';
import T from '../../../locales/packs/worddocs.text.en.json';
import { ConfirmButton } from '../shared/ConfirmButton';
import { buttonClass, inputClass, useRegion } from '../workbooks/shared';
import { DesignPicker } from './DesignPicker';
import { DocLarge, DocPreview } from './DocPreview';
import { PhotoField } from './PhotoField';
import type { DocField, DocSpec, DocStarter } from './docSpec';

const c = T.common;
type Values = Record<string, string>;
type Lists = Record<string, Values[]>;

const resolve = (s: DocStarter): { values: Values; lists: Lists } => {
  const now = new Date();
  return { values: Object.fromEntries(Object.entries(s.values).map(([k, v]) => [k, resolveDate(v, now)])), lists: Object.fromEntries(Object.entries(s.lists).map(([k, rows]) => [k, rows.map((r) => Object.fromEntries(Object.entries(r).map(([a, b]) => [a, resolveDate(b, now)])))])) };
};

const Field: React.FC<{ f: DocField; value: string; onChange: (v: string) => void }> = ({ f, value, onChange }) => (
  <label className="block text-xs font-semibold text-slate-700">{f.label}
    {f.kind === 'textarea' ? <textarea value={value} rows={f.rows ?? 3} maxLength={f.max ?? 1000} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} className={`${inputClass} py-2`} />
      : f.kind === 'select' ? <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>{(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        : <input type={f.kind === 'date' ? 'date' : 'text'} value={value} maxLength={f.max ?? 100} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} className={inputClass} />}
    {f.hint && <span className="mt-0.5 block text-[11px] font-normal text-slate-500">{f.hint}</span>}
  </label>
);

/** One page for every Word document maker: pick a starting point, fill in the boxes, check the preview, make the .docx. */
export const DocMaker: React.FC<{ spec: DocSpec }> = ({ spec }) => {
  const starterIds = Object.keys(spec.starters);
  const [starterId, setStarterId] = useState(starterIds[0]!);
  const [state, setState] = useState(() => resolve(spec.starters[starterIds[0]!]!));
  const [look, setLook] = useState(spec.look ?? 'classic');
  const [photos, setPhotos] = useState<Record<string, DocImage>>({});
  const setPhoto = (key: string, img: DocImage | undefined) => setPhotos((p) => { if (p[key]) URL.revokeObjectURL(p[key]!.url); const n = { ...p }; if (img) n[key] = img; else delete n[key]; return n; });
  const [region] = useRegion();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState(false);
  const justReset = useRef(false);
  const output = useResultFile();
  const input: DocInput = useMemo(() => ({ values: state.values, lists: state.lists, look, region, photos }), [state, look, region, photos]);
  const deferred = useDeferredValue(input);
  const doc = useMemo(() => spec.build(deferred), [spec, deferred]);
  const version = JSON.stringify([state, look, region.date, region.paper, Object.entries(photos).map(([k, p]) => [k, p.url])]);
  useEffect(() => { output.clear(); setMessage(''); setNotice(justReset.current); justReset.current = false; }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const chooseStarter = (id: string) => { setStarterId(id); setState(resolve(spec.starters[id]!)); };
  const startAgain = () => { justReset.current = true; setLook(spec.look ?? 'classic'); Object.keys(photos).forEach((k) => setPhoto(k, undefined)); setNotice(true); chooseStarter(starterId); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const setValue = (key: string, v: string) => setState((s) => ({ ...s, values: { ...s.values, [key]: v } }));
  const setCell = (list: string, row: number, key: string, v: string) => setState((s) => ({ ...s, lists: { ...s.lists, [list]: (s.lists[list] ?? []).map((r, i) => (i === row ? { ...r, [key]: v } : r)) } }));
  const addRow = (list: string, max: number) => setState((s) => ((s.lists[list] ?? []).length >= max ? s : { ...s, lists: { ...s.lists, [list]: [...(s.lists[list] ?? []), {}] } }));
  const removeRow = (list: string, row: number) => setState((s) => ({ ...s, lists: { ...s.lists, [list]: (s.lists[list] ?? []).filter((_, i) => i !== row) } }));

  const texts = [...Object.values(state.values), ...Object.values(state.lists).flatMap((rows) => rows.flatMap((r) => Object.values(r)))];
  const brackets = hasBrackets(texts);
  const notes = spec.notes ? spec.notes(input) : [];
  const make = async () => {
    setBusy(true); setMessage(''); output.clear();
    try {
      await new Promise((r) => setTimeout(r, 30));
      const blob = await buildDocx(spec.build(input));
      output.set(blob, generateFileName(spec.id, 'docx'), { key: version, detail: formatBytes(blob.size) });
    } catch { setMessage(c.failed); }
    setBusy(false);
  };
  const empty = doc.blocks.map(plain).join('').trim() === '';

  const designName = (c.designs as Record<string, string>)[look] ?? look;
  const short = (values: string[]) => values.map((v) => v.trim().split('\n')[0]!).filter(Boolean).slice(0, 2).join(' · ');
  let step = 1;

  return (
    <OfficeLayout
      options={(
        <>
          <MakerSection step={step++} title={c.start} summary={`${spec.starters[starterId]!.label} · ${designName}`} openAlways openOnDesktop>
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-700">{c.starters}</p>
                <ChoiceButtons label={c.starters} value={starterId} onChange={chooseStarter} options={starterIds.map((id) => ({ value: id, label: spec.starters[id]!.label }))} />
                <p className="mt-1 text-[11px] text-slate-500">{spec.starters[starterId]!.hint} {c.startersNote}</p>
              </div>
              <DesignPicker label={c.design} hint={c.designHint} value={look} names={c.designs} onChange={setLook} />
            </div>
          </MakerSection>

          {spec.form.groups.map((g, index) => (
            <MakerSection key={g.title} step={step++} title={g.title} summary={short(g.fields.map((f) => state.values[f.key] ?? ''))} openAlways={index === 0} openOnDesktop>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {g.fields.map((f) => <div key={f.key} className={f.kind === 'textarea' || f.kind === 'photo' ? 'sm:col-span-2' : ''}>{f.kind === 'photo' ? <PhotoField label={f.label} hint={f.hint} ratio={f.ratio} image={photos[f.key]} onChange={(img) => setPhoto(f.key, img)} /> : <Field f={f} value={state.values[f.key] ?? ''} onChange={(v) => setValue(f.key, v)} />}</div>)}
              </div>
            </MakerSection>
          ))}

          {spec.form.lists.map((l) => {
            const rows = state.lists[l.key] ?? [];
            return (
              <MakerSection key={l.key} step={step++} title={l.title} summary={rows.length === 0 ? c.empty : short(rows.map((r) => Object.values(r)[0] ?? ''))} openOnDesktop>
                <div className="space-y-3">
                  {rows.length === 0 && <p className="text-xs text-slate-500">{c.empty}</p>}
                  {rows.map((row, i) => (
                    <div key={i} className="space-y-2 rounded-xl border border-slate-200 p-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {l.columns.map((f) => <div key={f.key} className={f.kind === 'textarea' ? 'sm:col-span-2' : ''}><Field f={f} value={row[f.key] ?? ''} onChange={(v) => setCell(l.key, i, f.key, v)} /></div>)}
                      </div>
                      <button type="button" onClick={() => removeRow(l.key, i)} className="text-xs font-semibold text-red-700 underline">{c.remove} ({c.entry} {i + 1})</button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addRow(l.key, l.max)} disabled={rows.length >= l.max} className={buttonClass}>{l.add}</button>
                </div>
              </MakerSection>
            );
          })}

          {notes.map((n) => <Note key={n}>{n}</Note>)}
          {brackets && <Note>{c.bracket}</Note>}
          <ToolNotes folded items={[c.previewNote, c.notSaved, ...c.fileNotes]} />
        </>
      )}
      panel={(
        <OfficePanel large={<DocLarge doc={doc} />} action={(
          <>
            <MainActionButton onClick={() => void make()} disabled={busy || empty} busy={busy} busyLabel={c.preparing}><Download className="h-5 w-5" aria-hidden="true" />{c.download}</MainActionButton>
            {message && <Note>{message}</Note>}
            {output.result && <SaveResult href={output.result.url} name={output.result.name} label={c.ready} saveLabel={c.save} detail={output.result.detail} />}
            <div className="flex flex-wrap gap-2"><ConfirmButton label={c.startAgain} confirmLabel={c.startAgainConfirm} onConfirm={startAgain} disabled={busy} /></div>
            {notice && <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{c.startedAgain}</p>}
          </>
        )}>
          <DocPreview doc={doc} box={officePreviewBox} />
        </OfficePanel>
      )}
    />
  );
};

export default DocMaker;
