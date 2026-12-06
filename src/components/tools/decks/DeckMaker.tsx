import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { AdvancedOptions } from '../../common/AdvancedOptions';
import { Download, Presentation } from 'lucide-react';
import { Link } from 'react-router-dom';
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
import { buildPptx } from '../../../lib/pptx/write';
import { LOOKS, themeOf } from '../../../lib/pptx/model';
import { buildDeck, MAX_SLIDES, type DeckInput } from '../../../lib/decks/outline';
import { hasBrackets, isoFrom } from '../../../lib/docs/kit';
import T from '../../../locales/packs/ppt.text.en.json';
import { ConfirmButton } from '../shared/ConfirmButton';
import { inputClass, useRegion } from '../workbooks/shared';
import { DeckPreview, SlideThumb } from './DeckPreview';
import { DeckPresenter } from './DeckPresenter';
import type { DeckSpec } from './deckSpec';

const c = T.common;
type State = Omit<DeckInput, 'region'>;

const fromStarter = (spec: DeckSpec, id: string): State => {
  const s = spec.starters[id]!;
  return { title: s.title, subtitle: s.subtitle, author: '', date: isoFrom(new Date(), 0), closing: s.closing, contact: s.contact, outline: s.outline, look: spec.look, font: LOOKS[spec.look]?.font ?? 'Calibri', agenda: spec.agenda, answers: spec.answers };
};

/** One page for every PowerPoint maker: pick a starting point, edit the text outline, check the slides, make the .pptx. */
export const DeckMaker: React.FC<{ spec: DeckSpec }> = ({ spec }) => {
  const ids = Object.keys(spec.starters);
  const [starterId, setStarterId] = useState(ids[0]!);
  const [state, setState] = useState<State>(() => fromStarter(spec, ids[0]!));
  const [region] = useRegion();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const justReset = useRef(false);
  const output = useResultFile();
  const set = <K extends keyof State>(k: K, v: State[K]) => setState((s) => ({ ...s, [k]: v }));
  const input: DeckInput = useMemo(() => ({ ...state, region }), [state, region]);
  const deferred = useDeferredValue(input);
  const built = useMemo(() => buildDeck(deferred), [deferred]);
  const version = JSON.stringify([state, region.date]);
  useEffect(() => { output.clear(); setMessage(''); setNotice(justReset.current); justReset.current = false; }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id: string) => { setStarterId(id); setState(fromStarter(spec, id)); };
  const brackets = hasBrackets([state.title, state.subtitle, state.closing, state.contact, state.outline]);
  const hasSlides = state.outline.trim() !== '' || state.title.trim() !== '';
  const make = async () => {
    setBusy(true); setMessage(''); output.clear();
    try {
      await new Promise((r) => setTimeout(r, 30));
      const blob = await buildPptx(buildDeck(input).deck);
      output.set(blob, generateFileName(spec.id, 'pptx'), { key: version, detail: formatBytes(blob.size) });
    } catch { setMessage(c.failed); }
    setBusy(false);
  };

  const slideCount = c.slides.replace('{n}', String(built.deck.slides.length));
  const lookName = c.looks.find((l) => l.value === state.look)?.label ?? state.look;

  return (
    <>
    {presenting && <DeckPresenter deck={built.deck} onClose={() => setPresenting(false)} />}
    <OfficeLayout
      options={(
        <>
          <MakerSection step={1} title={c.start} summary={spec.starters[starterId]!.label} openAlways openOnDesktop>
            <p className="mb-1 text-xs font-semibold text-slate-700">{c.starters}</p>
            <ChoiceButtons label={c.starters} value={starterId} onChange={choose} options={ids.map((id) => ({ value: id, label: spec.starters[id]!.label }))} />
            <p className="mt-1 text-[11px] text-slate-500">{spec.starters[starterId]!.hint} {c.startersNote}</p>
          </MakerSection>

          <MakerSection step={2} title={c.fields} summary={[state.title, state.author].filter((x) => x.trim()).join(' · ')} openOnDesktop>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {([['title', c.title], ['subtitle', c.subtitle], ['author', c.author], ['closing', c.closing], ['contact', c.contact]] as const).map(([k, label]) => (
                <label key={k} className="block text-xs font-semibold text-slate-700">{label}<input type="text" value={state[k]} maxLength={150} onChange={(e) => set(k, e.target.value)} className={inputClass} /></label>
              ))}
              <label className="block text-xs font-semibold text-slate-700">{c.date}<input type="date" value={state.date} onChange={(e) => set('date', e.target.value)} className={inputClass} /></label>
            </div>
          </MakerSection>

          <MakerSection step={3} title={c.outlineTitle} summary={slideCount} openAlways openOnDesktop>
            <div className="space-y-3">
              <p className="text-[11px] text-slate-500">{c.outlineIntro}</p>
              <textarea value={state.outline} rows={16} maxLength={20000} spellCheck onChange={(e) => set('outline', e.target.value)} className={`${inputClass} py-2 font-mono text-[13px] leading-5`} aria-label={c.outlineTitle} />
              <ul className="list-disc space-y-0.5 pl-5 text-[11px] text-slate-500">{[...c.outlineHelp, ...(spec.quiz ? c.quizHelp : [])].map((h) => <li key={h}>{h}</li>)}</ul>
            </div>
          </MakerSection>

          <MakerSection step={4} title={c.look} summary={`${lookName} · ${state.font}`} openOnDesktop>
            <div className="space-y-3">
              <div>
                <div role="radiogroup" aria-label={c.look} className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                  {c.looks.map((l) => {
                    const d = LOOKS[l.value]!, on = state.look === l.value;
                    return (
                      <button key={l.value} type="button" role="radio" aria-checked={on} onClick={() => setState((s) => ({ ...s, look: l.value, font: d.font }))} className={`flex flex-col gap-1.5 rounded-xl border p-1.5 text-left text-xs font-semibold ${on ? 'border-orange-600 bg-orange-50 text-orange-900 ring-1 ring-orange-600' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                        <SlideThumb theme={themeOf(l.value, '')} title={state.title.trim() || l.label} />
                        <span className="px-0.5">{l.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{c.designHint}</p>
              </div>
              <AdvancedOptions><div className="space-y-3">
              <div><p className="mb-1 text-xs font-semibold text-slate-700">{c.font}</p><ChoiceButtons label={c.font} value={state.font} onChange={(v) => set('font', v)} options={c.fonts} /></div>
              {!spec.quiz && (
                <label className="flex items-start gap-2 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={state.agenda} onChange={(e) => set('agenda', e.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-600" />
                  <span>{c.agenda}<span className="block text-[11px] font-normal text-slate-500">{c.agendaHint}</span></span>
                </label>
              )}
              {spec.quiz && <div><p className="mb-1 text-xs font-semibold text-slate-700">{c.answers}</p><ChoiceButtons label={c.answers} value={state.answers} onChange={(v) => set('answers', v as State['answers'])} options={c.answerOptions} /></div>}
              </div></AdvancedOptions>
            </div>
          </MakerSection>

          {brackets && <Note>{c.bracket}</Note>}
          {built.cut && <Note>{c.tooMany.replace('{max}', String(MAX_SLIDES))}</Note>}
          <ToolNotes folded items={[c.previewNote, c.notSaved, ...c.fileNotes]} />
        </>
      )}
      panel={(
        <OfficePanel status={slideCount} large={<DeckPreview deck={built.deck} oneColumn />} action={(
          <>
            <MainActionButton onClick={() => void make()} disabled={busy || !hasSlides} busy={busy} busyLabel={c.preparing}><Download className="h-5 w-5" aria-hidden="true" />{c.download}</MainActionButton>
            <button type="button" onClick={() => setPresenting(true)} disabled={!hasSlides || built.deck.slides.length === 0} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50"><Presentation className="h-5 w-5" aria-hidden="true" />{c.present}</button>
            <p className="text-center text-xs text-slate-600">{c.presentOwn} <Link to="/display-studio" className="font-semibold text-orange-800 underline">{c.presentOwnLink}</Link></p>
            {message && <Note>{message}</Note>}
            {output.result && <SaveResult href={output.result.url} name={output.result.name} label={c.ready} saveLabel={c.save} detail={output.result.detail} />}
            <div className="flex flex-wrap gap-2"><ConfirmButton label={c.startAgain} confirmLabel={c.startAgainConfirm} onConfirm={() => { justReset.current = true; setNotice(true); choose(starterId); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={busy} /></div>
            {notice && <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{c.startedAgain}</p>}
          </>
        )}>
          <div className={officePreviewBox}><DeckPreview deck={built.deck} oneColumn /></div>
        </OfficePanel>
      )}
    />
    </>
  );
};

export default DeckMaker;
