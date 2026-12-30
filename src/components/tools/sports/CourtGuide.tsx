import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SelectField } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerActions, MakerPreview, actionButton, joinedIconButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { ShareFileButton } from '../../common/ShareFileButton';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { toFile } from '../../../lib/share/shareFile';
import { CHECKED_ON, SOURCES, SPORTS, findSport } from '../../../lib/sports/courtData';
import { spaceNeeded } from '../../../lib/sports/fit';
import { formatLength } from '../../../lib/sports/units';
import { buildSheetPages, pagesToPdf, pagesToPng } from '../../../lib/sports/sheet';
import type { MarkingText } from '../../../lib/sports/marking';
import { labelNames } from '../../../lib/sports/annotate';
import { downloadBlob } from '../../../lib/browserTools';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import text from '../../../locales/packs/sports.courts.en.json';
import CourtDiagram from './CourtDiagram';
import CourtFit from './CourtFit';
import CourtSetOut from './CourtSetOut';
import { courtPageFor } from '../../../config/courtPages';

type SportText = {
  name: string; summary: string; variants: Record<string, string>; facts: Record<string, string>; marks: Record<string, string>;
  margins: Record<string, string>; parts: Record<string, string>; refs?: { net?: string }; howToPlay: string[]; rules: string[]; notes: string[];
};
const sportsText = text.sports as unknown as Record<string, SportText>;
const ui = text.ui;
const marking = text.marking as unknown as MarkingText;

type Saving = '' | 'png' | 'pdf';
const fill = (line: string, values: Record<string, string | number>) => line.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

/** `fixedSport` is used by the one-sport pages (for example kho kho court size): that sport is shown, with no sport list and no Fit my space tab. */
const CourtGuide: React.FC<{ fixedSport?: string }> = ({ fixedSport }) => {
  const navigate = useNavigate();
  const wanted = (useLocation().state as { variant?: string } | null)?.variant;
  const first = findSport(fixedSport ?? SPORTS[0].id);
  const firstVariant = first.variants.find((v) => v.id === wanted) ?? first.variants[0];
  const [sportId, setSportId] = useState(first.id);
  const [variantId, setVariantId] = useState(firstVariant.id);
  const [marginId, setMarginId] = useState(firstVariant.margins[0].id);

  const [saving, setSaving] = useState<Saving>('');
  const [failed, setFailed] = useState(false);

  const sport = findSport(sportId);
  const variant = sport.variants.find((v) => v.id === variantId) ?? sport.variants[0];
  const margin = variant.margins.find((m) => m.id === marginId) ?? variant.margins[0];
  const copy = sportsText[sport.id];
  const annotate = useMemo(() => ({ captions: { endA: ui.fromEndA, endB: ui.fromEndB, sideA: ui.fromSideA, sideB: ui.fromSideB }, names: labelNames(copy.marks, copy.parts, ui, copy.refs) }), [copy]);

  const pick = (nextSport: string, nextVariant?: string) => {
    // A sport with its own page opens that page, so the address matches what is shown.
    const own = courtPageFor(nextSport);
    if (own && nextSport !== fixedSport) { navigate(own.path, { state: { variant: nextVariant } }); return; }
    const s = findSport(nextSport);
    const v = s.variants.find((x) => x.id === nextVariant) ?? s.variants[0];
    setSportId(s.id); setVariantId(v.id); setMarginId(v.margins[0].id);
  };

  const base = `${sport.id}-${variant.id}-court-size`;
  /** The saved sheet, built once for Save and Share. */
  const build = async (kind: 'png' | 'pdf'): Promise<Blob> => {
    const pages = buildSheetPages(variant, margin, { title: copy.name, version: copy.variants[variant.id], ui, facts: copy.facts, marks: copy.marks, margin: copy.margins[margin.id], notes: copy.notes, parts: copy.parts, refs: copy.refs, marking });
    return kind === 'png' ? pagesToPng(pages) : pdfBlob(await pagesToPdf(pages, `${copy.name}: ${copy.variants[variant.id]}`));
  };
  const save = async (kind: 'png' | 'pdf') => {
    setSaving(kind); setFailed(false);
    try {
      downloadBlob(await build(kind), `${base}.${kind}`);
    } catch {
      setFailed(true);
    } finally {
      setSaving('');
    }
  };

  const [needLong, needShort] = spaceNeeded(variant, margin, 0);
  const diagonal = Math.hypot(variant.length, variant.width);
  const sourceIds = Array.from(new Set([...variant.sources, ...variant.margins.map((m) => m.source)]));

  const sportStarters = SPORTS.map((s) => {
    const v = s.variants[0]!; const m = v.margins[0]!; const [l, w] = spaceNeeded(v, m, 0);
    return { id: s.id, label: sportsText[s.id].name, hint: fill(ui.quickHint, { size: `${formatLength(v.length)} x ${formatLength(v.width)}`, space: `${formatLength(l)} x ${formatLength(w)}` }) };
  });
  const courtSize = `${formatLength(variant.length)} x ${formatLength(variant.width)}`;
  const label = `${copy.name}: ${copy.variants[variant.id]}`;
  const markCount = variant.facts.length + (variant.round ? 0 : variant.marks.length + 1);

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={optionsColumn}>
          <MakerSection step={1} title={ui.quickStart} summary={starterSummary(sportStarters, sport.id)} openAlways openOnDesktop rememberAs="court-start">
            <StarterChoices starters={sportStarters} active={sport.id} onPick={(id) => pick(id)} />
          </MakerSection>
          <MakerSection step={2} title={ui.stepVersion} summary={[copy.variants[variant.id], courtSize].join(' · ')} openAlways openOnDesktop rememberAs="court-version">
            <div className="space-y-3">
              {(sport.variants.length > 1 || variant.margins.length > 1) && (
                <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  {sport.variants.length > 1 && <SelectField label={ui.variant} value={variant.id} onChange={(v) => pick(sportId, v)} options={sport.variants.map((v) => ({ value: v.id, label: copy.variants[v.id] }))} />}
                  {variant.margins.length > 1 && <SelectField label={ui.runoff} value={margin.id} onChange={setMarginId} options={variant.margins.map((m) => ({ value: m.id, label: copy.margins[m.id] }))} />}
                </div>
              )}
              <p className="text-xs text-slate-600">{copy.summary}</p>
              <p className="text-xs text-slate-500">{copy.margins[margin.id]}</p>
            </div>
          </MakerSection>
          <MakerSection step={3} title={ui.stepMeasure} summary={fill(ui.summaryMarks, { n: markCount })} openOnDesktop rememberAs="court-measure">
            <p className="text-xs font-semibold text-slate-700">{ui.facts}</p>
            <p className="text-xs text-slate-500">{ui.metresFeet}</p>
            <dl className="mt-1.5 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
              {variant.facts.map((f) => (
                <div key={f.id} className="flex flex-wrap justify-between gap-x-4 px-3 py-2"><dt className="text-slate-700">{copy.facts[f.id]}</dt><dd className="font-semibold text-slate-900">{formatLength(f.m)}</dd></div>
              ))}
            </dl>
            {!variant.round && (
              <>
                <p className="mt-3 text-xs font-semibold text-slate-700">{ui.marking}</p>
                <p className="text-xs text-slate-500">{ui.markingIntro}</p>
                <dl className="mt-1.5 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
                  <div className="flex flex-wrap justify-between gap-x-4 px-3 py-2"><dt className="text-slate-700">{ui.diagonal}</dt><dd className="font-semibold text-slate-900">{formatLength(diagonal)}</dd></div>
                  {variant.marks.map((m, i) => (
                    <div key={m.id} className="flex flex-wrap justify-between gap-x-4 px-3 py-2">
                      <dt className="text-slate-700"><span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-stone-800 text-xs font-bold text-white">{i + 1}</span>{copy.marks[m.id]} <span className="text-slate-500">({m.from === 'end' ? ui.fromEnd : ui.fromSide})</span></dt>
                      <dd className="font-semibold text-slate-900">{formatLength(m.m)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </MakerSection>
          <MakerSection step={4} title={ui.stepRules} summary={fill(ui.summaryRules, { n: copy.rules.length, s: sourceIds.length })} openOnDesktop rememberAs="court-rules">
            <p className="text-xs font-semibold text-slate-700">{ui.howToTitle.replace('{sport}', copy.name)}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-700">{copy.howToPlay.map((line) => <li key={line}>{line}</li>)}</ul>
            <p className="mt-3 text-xs font-semibold text-slate-700">{ui.rulesTitle.replace('{sport}', copy.name)}</p>
            <p className="text-xs text-slate-500">{ui.rulesLead}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-700">{copy.rules.map((line) => <li key={line}>{line}</li>)}</ul>
            <p className="mt-3 text-xs font-semibold text-slate-700">{ui.notes}</p>
            <p className="text-xs text-slate-500">{ui.notesLead}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-700">{copy.notes.map((line) => <li key={line}>{line}</li>)}</ul>
            <p className="mt-3 text-xs font-semibold text-slate-700">{ui.sources}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs">
              {sourceIds.map((id) => <li key={id} className="text-slate-700">{!SOURCES[id].url ? SOURCES[id].name : <a href={SOURCES[id].url} target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">{SOURCES[id].name}</a>}</li>)}
            </ul>
            <p className="mt-1.5 text-xs text-slate-500">{ui.checked} {CHECKED_ON}.</p>
          </MakerSection>
          <MakerSection step={5} title={ui.stepMarkOut} summary={fill(ui.summaryMarkOut, { n: variant.marks.length })} openOnDesktop rememberAs="court-markout">
            <CourtSetOut variant={variant} margin={margin} marking={marking} marks={copy.marks} label={`${copy.name}: ${marking.heading}`} clearCaption={ui.clearCaption} hint={ui.setOutHint} annotate={annotate} />
          </MakerSection>
          {!fixedSport && (
            <MakerSection step={6} title={ui.stepFit} summary={ui.summaryFitEmpty} openOnDesktop rememberAs="court-fit">
              <CourtFit onOpen={(s, v) => pick(s, v)} />
            </MakerSection>
          )}
          <ToolNotes folded items={[ui.disclaimer, ui.drawingNote, ui.saveHint, 'The drawing and the saved files are made in this browser. Nothing is sent anywhere.']} />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={courtSize}
            fullView={<CourtDiagram fit maxHeight="calc(100vh - 6rem)" variant={variant} margin={margin} label={label} clearCaption={ui.clearCaption} annotate={annotate} />}
            actions={(
              <MakerActions
                onDownload={() => void save('pdf')}
                busy={saving === 'pdf'}
                mainLabel={ui.savePdf}
                share={<ShareFileButton iconOnly className={joinedIconButton} getFile={async () => toFile(await build('pdf'), `${base}.pdf`)} />}
              />
            )}
            extras={<button type="button" disabled={saving !== ''} onClick={() => void save('png')} className={actionButton}><Download className="h-4 w-4" aria-hidden="true" />{saving === 'png' ? ui.preparing : ui.saveImage}</button>}
          >
            <CourtDiagram fit maxHeight="calc(100vh - 24rem)" variant={variant} margin={margin} label={label} clearCaption={ui.clearCaption} annotate={annotate} />
            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
              <div className="flex flex-wrap justify-between gap-x-4 px-3 py-2"><dt className="text-slate-600">{ui.courtSize}</dt><dd className="font-bold text-slate-900">{courtSize}</dd></div>
              <div className="flex flex-wrap justify-between gap-x-4 px-3 py-2"><dt className="text-slate-600">{ui.spaceNeeded}</dt><dd className="font-semibold text-slate-900">{formatLength(needLong)} x {formatLength(needShort)}</dd></div>
              {variant.clearHeight ? <div className="flex flex-wrap justify-between gap-x-4 px-3 py-2"><dt className="text-slate-600">{ui.height}</dt><dd className="font-semibold text-slate-900">{formatLength(variant.clearHeight)} {ui.high}</dd></div> : null}
            </dl>
            {failed && <p role="alert" className="text-xs text-rose-700">{ui.saveFailed}</p>}
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default CourtGuide;
