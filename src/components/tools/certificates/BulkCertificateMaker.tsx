import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { SaveResult } from '../../common/SaveResult';
import { MakerSection } from '../../common/MakerSection';
import { optionsColumn } from '../../common/MakerColumns';
import { MakerPreview } from '../../common/MakerPreview';
import { ToolNotes } from '../../common/ToolNotes';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { choiceButton } from '../paper/StylePicker';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { useResultFile } from '../../../lib/useResultFile';
import ui from '../../../locales/packs/bulkcertificates.ui.en.json';
import starters from '../../../locales/packs/bulkcertificates.examples.en.json';
import '../shops/posterFonts.css';
import { drawWhole, FONT_LOADS, SIZE, parsePeople, type AccentId, type FontId, type CertificateLook, type CertificateWords, type DesignId, type PaperId } from '../../../lib/certificates/draw';
import { makeOnePdf, makeZip } from '../../../lib/certificates/make';
import { buttonClass, inputClass } from '../../common/styles';

const STORAGE_KEY = 'mdu_bulk_certificates_v1';
const MAX_PDF = 500, MAX_ZIP = 200;
type StarterId = 'participation' | 'achievement' | 'appreciation' | 'completion';
const STARTER_IDS: StarterId[] = ['participation', 'achievement', 'appreciation', 'completion'];
type OutputId = 'pdf' | 'zip';
interface Saved extends CertificateWords, CertificateLook { output: OutputId; font: FontId; showDate: boolean }

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return y && m && d ? new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const fromStarter = (id: StarterId): Partial<Saved> => { const s = starters[id]; return { design: s.design as DesignId, accent: s.accent as AccentId, title: s.title, preface: s.preface, reason: s.reason, signOneRole: s.signOneRole, signTwoRole: s.signTwoRole, organisation: s.organisation }; };
const DEFAULTS: Saved = { design: 'classic', accent: 'gold', paper: 'a4', output: 'pdf', font: 'auto', showDate: false, title: '', preface: '', reason: '', organisation: '', date: today(), signOneName: '', signOneRole: '', signTwoName: '', signTwoRole: '', ...fromStarter('participation') } as Saved;
const names = <T extends Record<string, string>>(map: T) => (Object.keys(map) as (keyof T & string)[]).map((value) => ({ value, label: map[value]! }));

/** Simple choice buttons in the shared look, for design, lettering, colour, paper and file type. */
const Choices: React.FC<{ label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }> = ({ label, value, options, onChange }) => (
  <div>
    <p className="mb-1.5 text-xs font-semibold text-slate-700">{label}</p>
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((option) => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)} className={choiceButton(value === option.value)}>{option.label}</button>)}
    </div>
  </div>
);

/** One certificate drawn on a canvas: in the live preview (panel width) and in the full-screen view (fits the screen height). */
const CertCanvas: React.FC<{ look: CertificateLook; words: CertificateWords; person: { name: string; reason: string }; tick: number; scale: number; fit?: string }> = ({ look, words, person, tick, scale, fit }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawWhole(ref.current, look, words, person, scale); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look, words, person.name, person.reason, tick, scale]);
  const { width, height } = SIZE[look.paper];
  const ratio = (width / height).toFixed(4);
  return <canvas ref={ref} role="img" aria-label={ui.previewLabel} className="mx-auto block h-auto bg-white" style={{ width: fit ? `min(100%, calc(${fit} * ${ratio}))` : '100%', aspectRatio: `${width} / ${height}`, boxShadow: '0 1px 6px rgba(15, 23, 42, 0.28)' }} />;
};

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null;
    if (raw && typeof raw.title === 'string') {
      // Settings saved before the date switch existed showed the date whenever one was filled in.
      const merged = { ...DEFAULTS, ...raw };
      return typeof raw.showDate === 'boolean' ? merged : { ...merged, showDate: Boolean(raw.date) };
    }
  } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

/** Make a certificate for every name in a list, as one PDF or as a zip with a PDF for each person. Everything happens on your device. */
export const BulkCertificateMaker: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const [list, setList] = useState('');
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [message, setMessage] = useState('');
  const [fontTick, setFontTick] = useState(0);
  const cancelled = useRef(false);
  const output = useResultFile();

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ } }, [saved]);
  useEffect(() => () => { cancelled.current = true; }, []);
  useEffect(() => { let live = true; void Promise.all(FONT_LOADS.map((font) => document.fonts.load(font, 'AaBb'))).catch(() => undefined).then(() => { if (live) setFontTick((tick) => tick + 1); }); return () => { live = false; }; }, []);

  const words: CertificateWords = useMemo(() => ({ title: saved.title, preface: saved.preface, reason: saved.reason, organisation: saved.organisation, date: saved.showDate && saved.date ? longDate(saved.date) : '', signOneName: saved.signOneName, signOneRole: saved.signOneRole, signTwoName: saved.signTwoName, signTwoRole: saved.signTwoRole }), [saved]);
  const look: CertificateLook = useMemo(() => ({ design: saved.design, accent: saved.accent, paper: saved.paper, font: saved.font }), [saved.design, saved.accent, saved.paper, saved.font]);
  const people = useMemo(() => parsePeople(list, saved.reason), [list, saved.reason]);
  const limit = saved.output === 'zip' ? MAX_ZIP : MAX_PDF;
  const shown = Math.min(index, Math.max(0, people.length - 1));
  const person = people[shown] ?? { name: 'Riya Sharma', reason: saved.reason };


  const change = (patch: Partial<Saved>) => { output.clear(); setMessage(''); setSaved((current) => ({ ...current, ...patch })); };
  const applyStarter = (id: StarterId) => change(fromStarter(id));
  const activeStarter = STARTER_IDS.find((id) => { const s = fromStarter(id) as Record<string, string>; return (['design', 'accent', 'title', 'preface', 'reason'] as const).every((field) => s[field] === saved[field]); }) ?? '';
  const field = (label: string, key: keyof Saved, placeholder = '', type = 'text', max = 90) => (
    <label className="block text-xs font-semibold text-slate-700">{label}
      <input type={type} value={saved[key] as string} maxLength={max} placeholder={placeholder} onChange={(event) => change({ [key]: event.target.value } as Partial<Saved>)} className={inputClass} /></label>
  );

  const makeFile = async () => {
    if (people.length === 0 || people.length > limit) return;
    cancelled.current = false; setBusy(true); setDone(0); setMessage(''); output.clear();
    try {
      const blob = await (saved.output === 'zip' ? makeZip : makeOnePdf)(people, look, words, setDone, () => cancelled.current);
      if (blob) output.set(blob, generateFileName('certificates', saved.output === 'zip' ? 'zip' : 'pdf'), { key: saved.output, detail: ui.readyDetail.replace('{n}', String(people.length)).replace('{size}', formatBytes(blob.size)) });
    } catch { setMessage(ui.failed); } finally { setBusy(false); }
  };
  const startAgain = () => { cancelled.current = true; setList(''); setIndex(0); output.clear(); setMessage(''); setSaved({ ...DEFAULTS, date: today() }); };

  const countText = people.length === 0 ? ui.countNone : people.length === 1 ? ui.countOne : ui.count.replace('{n}', String(people.length));
  const signSummary = [saved.signOneName, saved.signTwoName].filter((value) => value.trim()).join(', ') || (saved.showDate ? longDate(saved.date) : ui.optional);
  const designSummary = `${ui.designs[saved.design as keyof typeof ui.designs]} · ${ui.accents[saved.accent as keyof typeof ui.accents]} · ${ui.papers[saved.paper as keyof typeof ui.papers]}`;
  const makeDisabled = people.length === 0 || people.length > limit;

  return (
    <section className="mx-auto min-w-0">
      {/* Same layout as the printable makers: numbered sections on the left, the certificate preview sticky on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title={ui.start} summary={`${activeStarter ? starters[activeStarter].label : saved.title} · ${countText}`} openAlways openOnDesktop rememberAs="cert-start">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={ui.starters}>
                  {STARTER_IDS.map((id) => <button key={id} type="button" aria-pressed={activeStarter === id} onClick={() => applyStarter(id)} className={choiceButton(activeStarter === id)}>{starters[id].label}</button>)}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{activeStarter ? starters[activeStarter].hint : ui.startersHint}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700">{ui.names}</p>
                <p className="text-[11px] text-slate-500">{ui.namesHint}</p>
                <textarea value={list} onChange={(event) => { output.clear(); setList(event.target.value); }} rows={6} disabled={busy} placeholder={ui.namesPlaceholder} aria-label={ui.names}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200" />
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => { output.clear(); setList(starters.sampleNames.join('\n')); setIndex(0); }} disabled={busy} className={buttonClass}>{ui.useSample}</button>
                  {list && <button type="button" onClick={() => { output.clear(); setList(''); setIndex(0); }} disabled={busy} className={buttonClass}>{ui.clearNames}</button>}
                  <p className="text-xs font-semibold text-slate-800">{countText}</p>
                </div>
                {people.length > limit && <Note>{ui.tooMany.replace('{max}', String(MAX_PDF)).replace('{zipMax}', String(MAX_ZIP))}</Note>}
              </div>
            </div>
          </MakerSection>

          <MakerSection step={2} title={ui.wording} summary={saved.title || ui.optional} openOnDesktop rememberAs="cert-wording">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              {field(ui.organisation, 'organisation', ui.organisationPlaceholder, 'text', 70)}
              {field(ui.title, 'title', '', 'text', 50)}
              {field(ui.preface, 'preface', '', 'text', 80)}
              <div>{field(ui.reason, 'reason', '', 'text', 120)}<p className="mt-1 text-[11px] text-slate-500">{ui.reasonHint}</p></div>
            </div>
          </MakerSection>

          <MakerSection step={3} title={ui.signatures} summary={signSummary} openOnDesktop rememberAs="cert-sign">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">{field(ui.signOneName, 'signOneName', '', 'text', 40)}{field(ui.signOneRole, 'signOneRole', '', 'text', 40)}{field(ui.signTwoName, 'signTwoName', '', 'text', 40)}{field(ui.signTwoRole, 'signTwoRole', '', 'text', 40)}</div>
              <p className="text-[11px] text-slate-500">{ui.signHint}</p>
              <Toggle label={ui.showDate} hint={saved.showDate ? undefined : ui.dateHint} checked={saved.showDate} onChange={(value) => change({ showDate: value, date: value && !saved.date ? today() : saved.date })} />
              {saved.showDate && field(ui.date, 'date', '', 'date', 12)}
            </div>
          </MakerSection>

          <MakerSection step={4} title={ui.designPaper} summary={designSummary} openOnDesktop rememberAs="cert-design">
            <div className="grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <Choices label={ui.design} value={saved.design} onChange={(value) => change({ design: value as DesignId })} options={names(ui.designs)} />
              <div><Choices label={ui.font} value={saved.font} onChange={(value) => change({ font: value as FontId })} options={names(ui.fonts)} /><p className="mt-1 text-[11px] text-slate-500">{ui.fontHint}</p></div>
              <Choices label={ui.accent} value={saved.accent} onChange={(value) => change({ accent: value as AccentId })} options={names(ui.accents)} />
              <Choices label={ui.paper} value={saved.paper} onChange={(value) => change({ paper: value as PaperId })} options={names(ui.papers)} />
              <div><ChoiceButtons label={ui.output} value={saved.output} onChange={(value) => change({ output: value as OutputId })} options={names(ui.outputs)} /><p className="mt-1 text-[11px] text-slate-500">{ui.outputHint}</p></div>
            </div>
          </MakerSection>

          <ToolNotes folded items={[ui.notSaved, ui.notSelectable, ui.outputHint]} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${ui.papers[saved.paper as keyof typeof ui.papers]} · ${people.length === 0 ? ui.sampleName : person.name}`}
            page={{ index: shown, count: people.length, onChange: setIndex }}
            actions={(
              <div className="space-y-2">
                {busy && <><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round((done / Math.max(1, people.length)) * 100)}%` }} /></div><p className="text-xs text-slate-700">{ui.making.replace('{done}', String(done)).replace('{total}', String(people.length))} {ui.keepOpen}</p></>}
                {busy
                  ? <button type="button" onClick={() => { cancelled.current = true; }} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">{ui.cancel}</button>
                  : <button type="button" onClick={() => void makeFile()} disabled={makeDisabled} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-3 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-60"><FileText className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{ui.make}</span>{people.length > 1 && <span className="shrink-0 rounded-full bg-white/20 px-1.5 text-[11px] font-semibold">{people.length}</span>}</button>}
                {makeDisabled && !busy && people.length === 0 && <p className="text-[11px] text-slate-500">{ui.addNamesFirst}</p>}
                {output.result && <SaveResult href={output.result.url} name={output.result.name} label={ui.ready} saveLabel={output.result.key === 'zip' ? ui.saveZip : ui.savePdf} detail={output.result.detail} />}
              </div>
            )}
            fullView={<CertCanvas look={look} words={words} person={person} tick={fontTick} scale={0.6} fit="calc(100vh - 4.5rem)" />}
            extras={<><ClearSavedButton compact onClear={startAgain} />{message && <p role="alert" className="w-full text-xs font-semibold text-red-700">{message}</p>}</>}
          >
            <CertCanvas look={look} words={words} person={person} tick={fontTick} scale={0.28} />
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default BulkCertificateMaker;
