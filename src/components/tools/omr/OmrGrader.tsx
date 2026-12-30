import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Printer, ScanLine } from 'lucide-react';
import { CameraButton } from '../../common/CameraButton';
import { Note } from '../../common/CalcKit';
import { ClearSavedButton } from '../../common/ClearSavedButton';
import { ChoiceButtons, NumberField, fieldClass } from '../../common/FieldKit';
import { FileDropZone } from '../../common/FileDropZone';
import { VideoTile } from '../../common/HowToVideo';
import { JobSwitch, useJobTop } from '../../common/JobSwitch';
import { MainActionButton } from '../../common/MainActionButton';
import { MakerSection } from '../../common/MakerSection';
import { Toggle } from '../../common/PanelKit';
import { SaveResult } from '../../common/SaveResult';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { CanvasCopy } from '../../common/LargeView';
import { MediaLayout, MediaPanel, MediaStartCard, mediaSecond } from '../media/MediaLayout';
import { formatBytes } from '../../../lib/browserTools';
import { generateFileName } from '../../../lib/pdf/naming';
import { toCsv, toXlsx } from '../../../lib/pdftable/write';
import type { Cell } from '../../../lib/pdftable/grid';
import { PrivateFields } from '../../../lib/shareState';
import { joinSummary, labelOf } from '../../../lib/ui/summary';
import { useResultFile } from '../../../lib/useResultFile';
import { lettersFor, MAX_DIGITS, MAX_QUESTIONS, sheetLayout, type SheetLayout, type SheetShape } from '../../../lib/omr/layout';
import { drawSheet, makeSheetPdf, type SheetText } from '../../../lib/omr/sheet';
import { decide, emptyScan, rollFrom, scanSheet, type Mark, type SensitivityId } from '../../../lib/omr/scan';
import { gradeSheet, questionResults, ranksOf, parseKey, type Graded } from '../../../lib/omr/grade';
import { parseRoster, rollGuesses, sameRoll, type Student } from '../../../lib/omr/roster';
import { eachPicture, isPdf, isPhoto, type SheetPicture } from '../../../lib/omr/pages';
import { makeSamplePhotos } from '../../../lib/omr/sample';
import { AnswerButtons, RowPicture, usePicture, type Entry } from './SheetPictures';
import { SheetView } from './SheetView';
import { SampleResults } from './SampleResults';
import { PdfFileBar } from '../../common/PdfFileBar';
import { StartGuide } from '../../common/StartGuide';
import ui from '../../../locales/packs/omrgrader.ui.en.json';
import starters from '../../../locales/packs/omrgrader.examples.en.json';
import '../shops/posterFonts.css';

const STORAGE_KEY = 'mdu_omr_grader_v1';
const MAX_SHEETS = 200, PICTURE_SIZE = 1500, MAX_COPIES = 200, SHEETS_TO_CHECK = 10;
type StarterId = keyof typeof starters;
const STARTERS = (Object.keys(starters) as StarterId[]).map((id) => ({ id, label: starters[id].label, hint: starters[id].hint }));
type OutputId = 'xlsx' | 'csv';
type Options = SheetShape['options'];
/** The two jobs of the tool. Only the steps of the chosen one are shown. */
type JobId = 'print' | 'mark';
const JOBS = [{ id: 'print', icon: Printer, ...ui.jobs.print }, { id: 'mark', icon: ScanLine, ...ui.jobs.mark }] as const;
interface Saved { questions: number; options: Options; digits: number; title: string; exam: string; copies: number; perRight: number; perWrong: number; sensitivity: SensitivityId; includeAnswers: boolean; output: OutputId; key: string }
const DEFAULTS: Saved = { questions: 20, options: 4, digits: 3, title: ui.sheetTitleDefault, exam: '', copies: 1, perRight: 1, perWrong: 0, sensitivity: 'normal', includeAnswers: true, output: 'xlsx', key: '' };
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, Number.isFinite(value) ? value : low));
const fill = (text: string, values: Record<string, string | number>) => Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, String(value)), text);

const shapeText = (text: string, shape: SheetShape) => fill(text, { questions: shape.questions, options: labelOf(ui.optionChoices, shape.options), digits: shape.digits });

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null;
    if (raw && typeof raw.questions === 'number') return { ...DEFAULTS, ...raw, questions: clamp(raw.questions, 1, MAX_QUESTIONS), digits: clamp(Number(raw.digits), 2, MAX_DIGITS), copies: clamp(Number(raw.copies), 1, MAX_COPIES), options: raw.options === 5 || raw.options === 2 ? raw.options : 4, key: typeof raw.key === 'string' ? raw.key : '' };
  } catch { /* nothing saved or storage blocked */ }
  return DEFAULTS;
}

/** Reads one picture: finds the sheet, reads every circle, and keeps a smaller copy to show the marking on. */
async function readPicture({ name, canvas }: SheetPicture, layout: SheetLayout, id: number): Promise<Entry> {
  const scan = scanSheet(canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height), layout, 'normal');
  let picture: Blob | null = null; const k = Math.min(1, PICTURE_SIZE / Math.max(canvas.width, canvas.height));
  if (scan.found) {
    const small = document.createElement('canvas'); small.width = Math.round(canvas.width * k); small.height = Math.round(canvas.height * k);
    small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height);
    picture = await new Promise<Blob | null>((resolve) => small.toBlob(resolve, 'image/jpeg', 0.7)); small.width = 1;
  }
  canvas.width = 1; canvas.height = 1;
  return { id, name, scan, picture, pictureScale: k, roll: null, fixes: {} };
}

/** A number that may have a decimal part, kept as typed until it is a number in range. */
const MarkField: React.FC<{ label: string; value: number; max: number; onChange: (value: number) => void }> = ({ label, value, max, onChange }) => {
  const [text, setText] = useState(String(value)), [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setText(String(value)); }, [value, focused]);
  return (
    <label className="block text-xs font-semibold text-slate-700">{label}
      <input type="text" inputMode="decimal" maxLength={6} value={text} className={fieldClass} onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); setText(String(value)); }}
        onChange={(event) => { setText(event.target.value); const number = Number(event.target.value.replace(',', '.')); if (event.target.value.trim() !== '' && number >= 0 && number <= max) onChange(number); }} />
    </label>
  );
};

interface Row { entry: Entry; marks: Mark[]; doubts: number[]; roll: string; rollProblem: '' | 'fix' | 'same' | 'unknown'; student: Student | undefined; graded: Graded | null }

/** The roll number in Please check: taken when the field is left or Enter is pressed, because the sheet leaves the list as soon as its number is right. */
const RollField: React.FC<{ roll: string; onRoll: (roll: string) => void }> = ({ roll, onRoll }) => {
  const [text, setText] = useState(roll);
  useEffect(() => setText(roll), [roll]);
  const done = () => { if (text.trim() !== roll) onRoll(text.trim()); };
  return <label className="block text-xs font-semibold text-slate-700">{ui.rollLabel}<input type="text" inputMode="numeric" maxLength={MAX_DIGITS} value={text} onChange={(event) => setText(event.target.value)} onBlur={done} onKeyDown={(event) => { if (event.key === 'Enter') done(); }} className={`${fieldClass} max-w-[10rem]`} /></label>;
};

/** Everything on one sheet that a person should look at, each with the piece of the photo it is about. */
const CheckSheet: React.FC<{ row: Row; options: number; absent: Student[]; onOpen: () => void; onRoll: (roll: string) => void; onFix: (question: number, value: number) => void; onAllFine: () => void }> = ({ row, options, absent, onOpen, onRoll, onFix, onAllFine }) => {
  const { entry, doubts, roll, rollProblem, marks } = row, bitmap = usePicture(doubts.length ? entry.picture : null), guesses = rollProblem === 'fix' ? rollGuesses(roll, absent) : rollProblem === 'unknown' && absent.length <= 4 ? absent : [];
  return (
    <li className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs font-bold text-slate-900">{joinSummary(roll, row.student?.name, entry.name)}</p>
        <span className="flex flex-wrap gap-2"><button type="button" onClick={onOpen} className={mediaSecond}>{ui.wholeSheet}</button>
        {(doubts.length > 1 || doubts.some((q) => marks[q]!.multiple)) && <button type="button" onClick={onAllFine} className={mediaSecond}>{ui.checkDone}</button>}</span>
      </div>
      {rollProblem && (
        <div className="space-y-2">
          <RollField roll={roll} onRoll={onRoll} />
          <p className="text-xs font-semibold text-red-700">{rollProblem === 'fix' ? ui.rollFix : rollProblem === 'same' ? ui.rollSame : ui.rollUnknown}</p>
          {guesses.length > 0 && <div className="space-y-1.5"><p className="text-xs text-slate-600">{ui.rollGuess}</p><div className="flex flex-wrap gap-2">{guesses.map((s) => <button key={s.roll} type="button" onClick={() => onRoll(s.roll)} className={mediaSecond}>{s.roll} {s.name}</button>)}</div></div>}
        </div>
      )}
      {doubts.map((q) => (
        <div key={q} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <RowPicture bitmap={bitmap} entry={entry} question={q} label={fill(ui.checkQuestion, { n: q + 1 })} />
          <AnswerButtons label={fill(ui.answer, { n: q + 1 })} options={options} mark={marks[q]!} blank={ui.left} onPick={(value) => onFix(q, value)} />
          {marks[q]!.multiple && <span className="text-xs text-slate-600">{ui.two}</span>}
        </div>
      ))}
    </li>
  );
};

/** Print answer sheets, then add photos or a scanned PDF of the filled ones and get the name, roll number and marks of every student. Everything happens on the device. */
const OmrTool: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  // The sample brings its own key and class list; the person's own come back when their first file is added.
  const [sample, setSample] = useState<{ key: string; roster: string } | null>(null);
  const [ownRoster, setOwnRoster] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [reading, setReading] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [making, setMaking] = useState(0);
  const [fontTick, setFontTick] = useState(0);
  const preview = useRef<HTMLCanvasElement>(null);
  /** Each reading run has a number; raising it stops the run before. */
  const run = useRef(0);
  const makingRun = useRef(0);
  const more = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const sheetPdf = useResultFile();
  const results = useResultFile();
  // Not saved: the tool always opens on Print, so a visitor never lands in the second part without seeing the first.
  const [job, showJob] = useState<JobId>('print');
  const { top, goToTop } = useJobTop();
  const setJob = (next: JobId) => { showJob(next); goToTop(); };
  const keyText = sample?.key ?? saved.key, rosterText = sample?.roster ?? ownRoster;

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ } }, [saved]);
  useEffect(() => () => { run.current += 1; makingRun.current += 1; }, []);
  useEffect(() => { let live = true; void Promise.all(['400 30px Poppins', '500 30px Poppins', '600 30px Poppins', '700 30px Poppins'].map((font) => document.fonts.load(font, 'AaBb1'))).catch(() => undefined).then(() => { if (live) setFontTick((tick) => tick + 1); }); return () => { live = false; }; }, []);
  // The marks live only in this page, so ask before it is closed with marks that were not saved to a file.
  const unsaved = entries.length > 0 && !sample && !results.result;
  useEffect(() => {
    if (!unsaved) return undefined;
    const ask = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', ask); return () => window.removeEventListener('beforeunload', ask);
  }, [unsaved]);

  const layout = useMemo(() => sheetLayout({ questions: saved.questions, options: saved.options, digits: saved.digits }), [saved.questions, saved.options, saved.digits]);
  const sheetText: SheetText = useMemo(() => ({ title: saved.title.trim() || ui.sheetTitleDefault, exam: saved.exam.trim(), labels: ui.sheet }), [saved.title, saved.exam]);
  const key = useMemo(() => parseKey(keyText, layout.questions, layout.options), [keyText, layout]);
  const keyCount = key.filter((o) => o >= 0).length;
  const roster = useMemo(() => parseRoster(rosterText, layout.digits), [rosterText, layout.digits]);

  useEffect(() => {
    const canvas = preview.current; if (!canvas || job !== 'print') return;
    const source = drawSheet(layout, sheetText, undefined, 6); canvas.width = source.width; canvas.height = source.height; canvas.getContext('2d')!.drawImage(source, 0, 0);
  }, [layout, sheetText, fontTick, job]);

  const rows: Row[] = useMemo(() => {
    const names = new Map(roster.students.map((s) => [s.roll, s]));
    const list = entries.filter((e) => e.scan.found).map((entry) => {
      const marks = entry.scan.answerScores.map((scores, q): Mark => {
        const read = decide(scores, saved.sensitivity), fixed = entry.fixes[q];
        if (fixed === undefined) return entry.scan.answerSure[q] ? read : { ...read, doubt: true };
        return { scores, chosen: fixed >= 0 ? fixed : -1, multiple: fixed === -2, doubt: false };
      });
      const roll = entry.roll ?? sameRollUnlessUnclear(rollFrom(entry.scan.rollScores, saved.sensitivity));
      const rollUnsure = entry.roll === null && (entry.scan.rollSure.includes(false) || entry.scan.rollScores.some((column) => decide(column, saved.sensitivity).doubt));
      const graded = keyCount > 0 ? gradeSheet(marks, key, { perRight: saved.perRight, perWrong: saved.perWrong }) : null;
      return { entry, marks, roll, rollUnsure, graded, doubts: marks.flatMap((m, q) => (m.doubt && (keyCount === 0 || key[q]! >= 0) ? [q] : [])), student: names.get(sameRoll(roll)) };
    });
    const seen = new Map<string, number>(); list.forEach((r) => { if (r.roll) seen.set(sameRoll(r.roll), (seen.get(sameRoll(r.roll)) ?? 0) + 1); });
    return list.map((r) => ({ ...r, rollProblem: !r.roll || r.roll.includes('?') || r.rollUnsure ? 'fix' : (seen.get(sameRoll(r.roll)) ?? 0) > 1 ? 'same' : names.size > 0 && !r.student ? 'unknown' : '' }));
  }, [entries, saved.sensitivity, saved.perRight, saved.perWrong, key, keyCount, roster]);
  const failed = entries.filter((e) => !e.scan.found);
  const absent = useMemo(() => { const here = new Set(rows.map((r) => sameRoll(r.roll))); return rows.length ? roster.students.filter((s) => !here.has(s.roll)) : []; }, [rows, roster]);
  const toCheck = rows.filter((r) => r.doubts.length > 0 || r.rollProblem), checkCount = toCheck.reduce((sum, r) => sum + r.doubts.length + (r.rollProblem ? 1 : 0), 0);
  const graded = rows.filter((r) => r.graded), average = graded.length ? Math.round((graded.reduce((sum, r) => sum + r.graded!.score, 0) / graded.length) * 10) / 10 : 0, highest = Math.max(...graded.map((r) => r.graded!.score));
  const sorted = [...rows].sort((a, b) => a.roll.localeCompare(b.roll, undefined, { numeric: true }));

  const ranks = new Map(graded.map((r, n) => [r.entry.id, ranksOf(graded.map((x) => x.graded!.score))[n]!]));
  const questions = keyCount > 0 ? questionResults(graded.map((r) => r.marks), key, layout.options) : [];
  /** The questions most students missed, the hardest first. */
  const hardest = [...questions].filter((q) => q.percent < 100).sort((a, b) => a.percent - b.percent || a.question - b.question);

  const change = (patch: Partial<Saved>, reshape = false) => {
    results.clear(); setMessage('');
    if (reshape || 'title' in patch || 'exam' in patch || 'copies' in patch) sheetPdf.clear();
    if (reshape) { run.current += 1; setReading(null); setEntries([]); setOpenId(null); if (sample) { setSample(null); setFiles([]); } }
    setSaved((current) => ({ ...current, ...patch }));
  };
  const pickStarter = (id: string) => { const s = starters[id as StarterId]; change({ questions: s.questions, options: s.options as Options, digits: s.digits, perRight: s.perRight, perWrong: s.perWrong }, true); };
  const activeStarter = STARTERS.find(({ id }) => { const s = starters[id]; return s.questions === saved.questions && s.options === saved.options && s.digits === saved.digits && s.perRight === saved.perRight && s.perWrong === saved.perWrong; })?.id ?? '';

  const readFiles = async (list: File[], withLayout: SheetLayout, already: number, note = '') => {
    const mine = run.current += 1, live = () => run.current === mine; let done = 0, total = list.length, count = already;
    let switchTo: SheetShape | undefined;
    results.clear(); setMessage(note); setReading({ done, total });
    for (const file of list) {
      try {
        await eachPicture(file, (pages) => { total += pages - 1; }, async (picture) => {
          if (!live()) return false;
          if (count >= MAX_SHEETS) { setMessage(fill(ui.tooMany, { max: MAX_SHEETS })); return false; }
          setReading({ done, total });
          const entry = await readPicture(picture, withLayout, nextId.current++); if (!live()) return false;
          // The first sheet was printed with other settings: use its settings for all of them instead of failing one by one.
          if (count === 0 && !note && entry.scan.reason === 'layout') { switchTo = entry.scan.shape; return false; }
          setEntries((current) => [...current, entry]); done += 1; count += 1;
          await new Promise((resolve) => setTimeout(resolve, 0)); return live();
        });
      } catch { if (live()) { const id = nextId.current++; done += 1; setEntries((current) => [...current, { id, name: file.name, scan: emptyScan('file', withLayout), picture: null, pictureScale: 1, roll: null, fixes: {} }]); } }
      if (!live()) return;
      if (switchTo) { const shape = switchTo; setSaved((current) => ({ ...current, ...shape })); sheetPdf.clear(); await readFiles(list, sheetLayout(shape), 0, shapeText(ui.switched, shape)); return; }
    }
    if (live()) setReading(null);
  };
  const addFiles = (list: File[]) => {
    const good = list.filter((f) => isPhoto(f) || isPdf(f)); if (!good.length) return;
    // While a run is going, its files start again together with the new ones, so nothing is lost.
    const fresh = sample !== null || reading !== null, all = sample ? good : [...files, ...good];
    if (fresh) { setSample(null); setEntries([]); setOpenId(null); }
    setFiles(all); void readFiles(fresh ? all : good, layout, fresh ? 0 : entries.length);
  };
  const readAgain = (shape?: SheetShape) => {
    if (shape) setSaved((current) => ({ ...current, ...shape }));
    sheetPdf.clear(); setEntries([]); setOpenId(null); void readFiles(files, shape ? sheetLayout(shape) : layout, 0);
  };
  const trySample = async () => {
    const made = await makeSamplePhotos(layout, sheetText);
    setSample({ key: made.key, roster: made.roster }); setEntries([]); setOpenId(null); setFiles(made.files); void readFiles(made.files, layout, 0);
  };
  const patchEntry = (id: number, patch: (entry: Entry) => Partial<Entry>) => { results.clear(); setEntries((current) => current.map((e) => (e.id === id ? { ...e, ...patch(e) } : e))); };
  const fix = (id: number, q: number, value: number) => patchEntry(id, (e) => ({ fixes: { ...e.fixes, [q]: value } }));
  const remove = (id: number) => { results.clear(); setEntries((current) => current.filter((e) => e.id !== id)); };

  const savePdf = async () => {
    const mine = makingRun.current += 1; setMaking(1); sheetPdf.clear();
    try { const blob = await makeSheetPdf(layout, sheetText, saved.copies, (done) => setMaking(done + 1), () => makingRun.current !== mine); if (blob) sheetPdf.set(blob, generateFileName('answer-sheet', 'pdf'), { key: 'pdf', detail: formatBytes(blob.size) }); } catch { setMessage(ui.pdfFailed); } finally { setMaking(0); }
  };
  const saveResults = async () => {
    const hasNames = roster.students.length > 0, letters = lettersFor(layout.options), marked = keyCount > 0;
    const head: Cell[] = [ui.columns.roll, ...(hasNames ? [ui.columns.name] : []), ...(marked ? [ui.columns.score, ui.columns.total, ui.columns.percent, ui.columns.rank, ui.columns.right, ui.columns.wrong, ui.columns.blank, ui.columns.multiple] : []), ui.columns.check, ui.columns.photo];
    if (saved.includeAnswers) for (let q = 1; q <= layout.questions; q += 1) head.push(`Q${q}`);
    const asCell = (roll: string): Cell => (/^\d+$/.test(roll) ? Number(roll) : roll);
    const body: Cell[][] = sorted.map((r) => {
      const line: Cell[] = [asCell(r.roll)]; if (hasNames) line.push(r.student?.name ?? '');
      if (marked) line.push(r.graded!.score, r.graded!.total, r.graded!.percent, ranks.get(r.entry.id)!, r.graded!.right, r.graded!.wrong, r.graded!.blank, r.graded!.multiple);
      line.push(r.doubts.length + (r.rollProblem ? 1 : 0) || '', r.entry.name);
      if (saved.includeAnswers) r.marks.forEach((m) => line.push(m.multiple ? '*' : m.chosen >= 0 ? letters[m.chosen]! : '-'));
      return line;
    });
    absent.forEach((s) => body.push([asCell(s.roll), s.name, ui.columns.absent]));
    const sheets = [{ name: 'Marks', rows: [head, ...body] }];
    // A CSV file is one table, so the question results are only in Excel.
    if (questions.length && saved.output === 'xlsx') sheets.push({ name: ui.questionsTitle, rows: [[ui.question, ui.columns.answer, ui.columns.percentRight, ui.columns.right, ui.columns.wrong, ui.columns.blank, ui.columns.multiple, ...[...letters].map((letter) => fill(ui.columns.picked, { letter }))], ...questions.map((q): Cell[] => [q.question, letters[key[q.question - 1]!]!, q.percent, q.right, q.wrong, q.blank, q.multiple, ...q.picked])] });
    if (failed.length) sheets.push({ name: ui.columns.notRead, rows: [[ui.columns.notRead], ...failed.map((e): Cell[] => [e.name])] });
    const blob = saved.output === 'xlsx' ? await toXlsx(sheets) : toCsv(sheets);
    results.set(blob, generateFileName('omr-marks', saved.output), { key: saved.output, detail: formatBytes(blob.size) });
  };
  /** Change in the file bar: back to choosing files. The key, the settings and the person's own class list stay. */
  const changeFiles = () => { run.current += 1; setReading(null); setSample(null); setOpenId(null); setEntries([]); setFiles([]); setMessage(''); results.clear(); };
  const startAgain = () => { setOpenId(null); run.current += 1; makingRun.current += 1; try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage blocked */ } setSaved(DEFAULTS); showJob('print'); setSample(null); setOwnRoster(''); setEntries([]); setFiles([]); sheetPdf.clear(); results.clear(); };

  const setKey = (text: string) => { results.clear(); if (sample) setSample({ ...sample, key: text }); else setSaved((current) => ({ ...current, key: text })); };
  const setRoster = (text: string) => { results.clear(); if (sample) setSample({ ...sample, roster: text }); else setOwnRoster(text); };
  const letters = lettersFor(layout.options);
  const area = `${fieldClass} mt-0 py-2.5`;
  const otherShape = failed.find((e) => e.scan.reason === 'layout')?.scan.shape;
  const type = saved.output === 'xlsx' ? 'excel' : 'csv', openAt = sorted.findIndex((r) => r.entry.id === openId), open = sorted[openAt];
  /** Marks of every student. `full`: all the numbers, for the Full screen view. */
  const table = (full: boolean) => {
    const hasNames = roster.students.length > 0, cell = full ? 'px-3 py-2' : 'px-3 py-1', right = `${cell} text-right`;
    const mark = (r: Row) => (r.rollProblem || r.doubts.length > 0) && <span className="font-bold text-red-700" title={ui.checkTitle}> !</span>;
    return (
      <table className={`w-full text-left text-xs ${full ? '' : 'table-fixed'}`}>
        <thead className="sticky top-0 bg-slate-50 text-slate-700"><tr>{(full || !hasNames) && <th scope="col" className={cell}>{ui.rollLabel}</th>}{hasNames && <th scope="col" className={cell}>{ui.name}</th>}<th scope="col" className={`${right} w-20`}>{ui.marks}</th>
          {full && [ui.columns.percent, ui.columns.rank, ui.columns.right, ui.columns.wrong, ui.columns.blank, ui.columns.multiple].map((head) => <th key={head} scope="col" className={right}>{head}</th>)}{!full && <th scope="col" className="w-20 px-3 py-1"><span className="sr-only">{ui.sheetWord}</span></th>}</tr></thead>
        <tbody className="divide-y divide-slate-100 tabular-nums text-slate-900">
          {sorted.map((r) => (
            <tr key={r.entry.id}>{(full || !hasNames) && <td className={`truncate ${cell}`}>{r.roll || '?'}{mark(r)}</td>}{hasNames && <td className={`truncate ${cell}`}>{full ? r.student?.name : <><span className="block truncate font-semibold">{r.student?.name ?? '?'}{mark(r)}</span><span className="block text-slate-600">{r.roll}</span></>}</td>}<td className={`${right} font-semibold`}>{r.graded ? `${r.graded.score} / ${r.graded.total}` : '–'}</td>
              {full && (r.graded ? [`${r.graded.percent}%`, ranks.get(r.entry.id), r.graded.right, r.graded.wrong, r.graded.blank, r.graded.multiple] : ['–', '–', '–', '–', '–', '–']).map((value, n) => <td key={n} className={right}>{value}</td>)}
              {!full && <td className="px-2 py-1 text-right"><button type="button" onClick={() => setOpenId(r.entry.id)} aria-label={fill(ui.sheetOf, { name: r.student?.name || r.roll })} className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100">{ui.viewSheet}</button></td>}</tr>
          ))}
          {absent.map((s) => <tr key={`a${s.roll}`} className="text-slate-500">{full && <td className={`truncate ${cell}`}>{s.roll}</td>}<td className={`truncate ${cell}`}>{full ? s.name : <><span className="block truncate font-semibold">{s.name}</span><span className="block">{s.roll}</span></>}</td><td className={right}>{ui.absent}</td><td colSpan={full ? 6 : 1} /></tr>)}
        </tbody>
      </table>
    );
  };

  /** How the class did on each question, the hardest first, for the Full screen view. */
  const questionTable = questions.length > 0 && (
    <section className="overflow-x-auto rounded-xl bg-white">
      <h3 className="px-3 pt-3 text-sm font-bold text-slate-900">{ui.questionsTitle}</h3>
      <p className="px-3 pb-2 text-xs text-slate-600">{ui.questionsHint}</p>
      <table className="w-full text-left text-xs tabular-nums text-slate-900">
        <thead className="bg-slate-50 text-slate-700"><tr>{[ui.question, ui.columns.answer, ui.columns.percentRight, ...[...letters].map((letter) => fill(ui.columns.picked, { letter })), ui.columns.blank, ui.columns.multiple].map((head, n) => <th key={head} scope="col" className={`px-3 py-2 ${n > 1 ? 'text-right' : ''}`}>{head}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {[...questions].sort((a, b) => a.percent - b.percent || a.question - b.question).map((q) => (
            <tr key={q.question}><td className="px-3 py-2 font-semibold">{q.question}</td><td className="px-3 py-2">{letters[key[q.question - 1]!]}</td><td className={`px-3 py-2 text-right font-semibold ${q.percent < 50 ? 'text-red-700' : ''}`}>{q.percent}%</td>
              {q.picked.map((count, o) => <td key={o} className={`px-3 py-2 text-right ${o === key[q.question - 1] ? 'font-bold text-emerald-800' : ''}`}>{count}</td>)}<td className="px-3 py-2 text-right">{q.blank}</td><td className="px-3 py-2 text-right">{q.multiple}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );

  return (
    <div className="space-y-2.5">
    <div ref={top} className="scroll-mt-20"><JobSwitch question={ui.jobLabel} jobs={JOBS} value={job} onChange={setJob} openNow={ui.jobOpen} openThis={ui.jobOther} /></div>
    {(job === 'print' || files.length === 0) && <VideoTile />}
    {job === 'mark' && files.length === 0 ? (
      <MediaStartCard>
        <FileDropZone accept="image/*,application/pdf" formatsLabel={ui.formats} multiple showSample={false} onFiles={addFiles} onSample={() => void trySample()} sampleLabel={ui.sample} />
        <CameraButton onPhoto={(file) => addFiles([file])} />
        {message && <Note>{message}</Note>}
        <StartGuide showVideo={false} steps={{ title: ui.helpTitle, rows: ui.photoSteps, notes: ui.helpNotes }}><SampleResults /></StartGuide>
      </MediaStartCard>
    ) : (
    <MediaLayout
      panelFirst={job === 'mark'}
      options={<>
      {job === 'print' && <>
      <MakerSection step={1} title={ui.start} summary={starterSummary(STARTERS, activeStarter)} openAlways openOnDesktop rememberAs="omr-start">
        <StarterChoices starters={STARTERS} active={activeStarter} onPick={pickStarter} ownHint={ui.startersHint} />
      </MakerSection>

      <MakerSection step={2} title={ui.printTitle} summary={joinSummary(fill(ui.summaryMoreSheet, { q: saved.questions, o: labelOf(ui.optionChoices, saved.options) }), saved.exam)} openOnDesktop rememberAs="omr-print">
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-700">{ui.sheetTitle}<input type="text" maxLength={40} value={saved.title} onChange={(event) => change({ title: event.target.value })} className={fieldClass} /></label>
            <label className="block text-xs font-semibold text-slate-700">{ui.exam}<input type="text" maxLength={60} value={saved.exam} placeholder={ui.examPlaceholder} onChange={(event) => change({ exam: event.target.value })} className={fieldClass} /></label>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
            <NumberField label={ui.questions} value={saved.questions} min={1} max={MAX_QUESTIONS} onChange={(questions) => change({ questions }, true)} />
            <NumberField label={ui.digits} value={saved.digits} min={2} max={MAX_DIGITS} onChange={(digits) => change({ digits }, true)} />
            <NumberField label={ui.copies} value={saved.copies} min={1} max={MAX_COPIES} onChange={(copies) => change({ copies })} />
          </div>
          <div><p className="mb-1.5 text-xs font-semibold text-slate-700">{ui.options}</p><ChoiceButtons label={ui.options} value={String(saved.options)} onChange={(value) => change({ options: Number(value) as Options }, true)} options={['4', '5', '2'].map((value) => ({ value, label: labelOf(ui.optionChoices, value) }))} /></div>
        </div>
      </MakerSection>

      </>}
      {job === 'mark' && <>
      <PdfFileBar name={sample ? ui.sampleClass : joinSummary(fill(ui.readCount, { count: rows.length }), failed.length > 0 && fill(ui.failedCount, { count: failed.length }))} size={files.reduce((sum, file) => sum + file.size, 0)} onChange={changeFiles}
        actions={!sample && <><input ref={more} type="file" accept="image/*,application/pdf" multiple className="hidden" aria-label={ui.addMore} onChange={(event) => { const list = [...(event.target.files ?? [])]; event.target.value = ''; addFiles(list); }} /><button type="button" onClick={() => more.current?.click()} className={mediaSecond}>{ui.addMore}</button></>} />
      {message && <Note>{message}</Note>}
      {files.length > 0 && entries.length === 0 && !reading && <Note>{ui.sheetChanged} <button type="button" onClick={() => readAgain()} className="font-bold underline">{ui.readAgain}</button></Note>}
          {otherShape && !reading && <Note>{shapeText(ui.failLayout, otherShape)} <button type="button" onClick={() => readAgain(otherShape)} className="font-bold underline">{ui.useLayout}</button></Note>}
          {failed.length > 0 && (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:max-h-[50vh] lg:overflow-y-auto xl:grid-cols-2">
              {failed.map((entry) => (
                <li key={entry.id} className="space-y-1.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                  <div className="flex items-center justify-between gap-2"><p className="min-w-0 truncate font-bold">{entry.name}</p><button type="button" onClick={() => remove(entry.id)} className={mediaSecond}>{ui.remove}</button></div>
                  <p>{entry.scan.reason === 'layout' && entry.scan.shape ? shapeText(ui.failLayout, entry.scan.shape) : entry.scan.reason === 'circles' ? ui.failCircles : entry.scan.reason === 'file' ? (/\.pdf$/i.test(entry.name) ? ui.failedPdf : ui.failed) : ui.failMarkers}</p>
                </li>
              ))}
            </ul>
          )}
      <MakerSection step={1} title={ui.keyTitle} summary={fill(ui.keySummary, { count: keyCount, total: layout.questions, right: saved.perRight, wrong: saved.perWrong })} openAlways openOnDesktop rememberAs="omr-key">
        <div className="space-y-3">
          <p className="text-xs text-slate-500">{saved.options === 2 ? ui.keyHintTf : ui.keyHint} {fill(ui.keyFor, { sheet: fill(ui.summaryMoreSheet, { q: saved.questions, o: labelOf(ui.optionChoices, saved.options) }) })}</p>
          <textarea value={keyText} onChange={(event) => setKey(event.target.value)} rows={2} spellCheck={false} autoCapitalize="characters" aria-label={ui.keyTitle} placeholder={saved.options === 2 ? 'TFFTTFTFFT' : ui.keyPlaceholder} className={`${area} font-mono uppercase`} />
          <p className="text-xs font-semibold text-slate-800">{fill(ui.keyCount, { count: keyCount, total: layout.questions })}{keyCount > 0 && keyCount < layout.questions && <span className="font-normal text-slate-500"> · {ui.keyMissing}</span>}</p>
          {keyCount > 0 && <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-slate-600">{Array.from({ length: Math.ceil(layout.questions / 5) }, (_, n) => <li key={n}><span className="text-slate-500">{n * 5 + 1}–{Math.min(layout.questions, n * 5 + 5)}</span> <b className="font-mono text-slate-900">{key.slice(n * 5, n * 5 + 5).map((o) => (o >= 0 ? letters[o] : '·')).join('')}</b></li>)}</ol>}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            <MarkField label={ui.perRight} value={saved.perRight} max={100} onChange={(perRight) => change({ perRight })} />
            <MarkField label={ui.perWrong} value={saved.perWrong} max={100} onChange={(perWrong) => change({ perWrong })} />
          </div>
          <p className="text-xs text-slate-500">{ui.perWrongHint}</p>
        </div>
      </MakerSection>

      <MakerSection step={2} title={ui.classTitle} summary={roster.students.length ? fill(ui.classCount, { count: roster.students.length }) : ui.notAddedYet} openOnDesktop rememberAs="omr-class">
        <div className="space-y-3">
          <p className="text-xs text-slate-500">{ui.classHint}</p>
          <textarea value={rosterText} onChange={(event) => setRoster(event.target.value)} rows={4} spellCheck={false} aria-label={ui.classTitle} placeholder={ui.classPlaceholder} className={area} />
          {rosterText.trim() !== '' && <p className="text-xs font-semibold text-slate-800">{fill(ui.classCount, { count: roster.students.length })}{roster.numbered && <span className="font-normal text-slate-500"> · {ui.classNumbered}</span>}</p>}
          {roster.skipped > 0 && <Note>{fill(ui.classSkipped, { count: roster.skipped })}</Note>}
        </div>
      </MakerSection>

      <MakerSection step={3} title={ui.checkTitle} summary={checkCount ? fill(ui.checkCount, { count: checkCount }) : rows.length ? ui.allChecked : ui.checkEmpty} openOnDesktop rememberAs="omr-check">
        <div className="space-y-3">
          <p className="text-xs text-slate-500">{toCheck.length ? ui.checkHint : rows.length ? ui.allChecked : ui.checkNone}</p>
          {toCheck.length > 0 && (
            <ul className="space-y-3">
              {toCheck.slice(0, SHEETS_TO_CHECK).map((row) => (
                <CheckSheet key={row.entry.id} row={row} options={layout.options} absent={absent} onOpen={() => setOpenId(row.entry.id)} onRoll={(roll) => patchEntry(row.entry.id, () => ({ roll }))} onFix={(q, value) => fix(row.entry.id, q, value)}
                  onAllFine={() => patchEntry(row.entry.id, (e) => ({ fixes: { ...e.fixes, ...Object.fromEntries(row.doubts.map((q) => [q, row.marks[q]!.multiple ? -2 : row.marks[q]!.chosen])) } }))} />
              ))}
            </ul>
          )}
          {toCheck.length > SHEETS_TO_CHECK && <p className="text-xs text-slate-600">{fill(ui.checkMore, { count: toCheck.length - SHEETS_TO_CHECK })}</p>}
        </div>
      </MakerSection>

      <MakerSection step={4} title={ui.more} summary={fill(ui.summaryMore, { dark: labelOf(ui.sensitivities, saved.sensitivity), file: labelOf(ui.outputs, saved.output) })} openOnDesktop rememberAs="omr-more">
        <div className="space-y-3">
          <div><p className="mb-1.5 text-xs font-semibold text-slate-700">{ui.sensitivity}</p><ChoiceButtons label={ui.sensitivity} value={saved.sensitivity} onChange={(value) => change({ sensitivity: value as SensitivityId })} options={(['normal', 'light', 'dark'] as const).map((value) => ({ value, label: ui.sensitivities[value] }))} /><p className="mt-1.5 text-xs text-slate-500">{ui.sensitivityHint}</p></div>
          <div><p className="mb-1.5 text-xs font-semibold text-slate-700">{ui.output}</p><ChoiceButtons label={ui.output} value={saved.output} onChange={(value) => change({ output: value as OutputId })} options={(['xlsx', 'csv'] as const).map((value) => ({ value, label: ui.outputs[value] }))} /></div>
          <Toggle label={ui.includeAnswers} checked={saved.includeAnswers} onChange={(value) => change({ includeAnswers: value })} />
        </div>
      </MakerSection>
      </>}
      <ToolNotes folded items={job === 'print' ? ui.notesPrint : ui.notes} />
      </>}
      panel={job === 'print' ? (
        <MediaPanel status={<span className="font-semibold tabular-nums">{saved.copies > 1 ? fill(ui.sheetCount, { count: saved.copies }) : ui.paper}</span>} largeTitle={ui.previewLabel} large={<CanvasCopy source={preview} label={ui.previewLabel} />}>
          <div role="region" aria-label={ui.previewLabel} tabIndex={0} className={`h-[50vh] overflow-y-auto overscroll-contain rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${sheetPdf.result ? 'lg:h-[calc(100vh-20rem)]' : 'lg:h-[calc(100vh-17rem)]'}`}><canvas ref={preview} aria-hidden="true" className="block h-auto w-full rounded border border-slate-200 bg-white" /></div>
          {message && <Note>{message}</Note>}
          {!sheetPdf.result && <MainActionButton onClick={() => void savePdf()} disabled={making > 0}>{making > 0 ? fill(ui.makingPdf, { done: Math.min(making, saved.copies), total: saved.copies }) : ui.makePdf}</MainActionButton>}
          {sheetPdf.result && <SaveResult href={sheetPdf.result.url} name={sheetPdf.result.name} label={ui.pdfReady} saveLabel={ui.savePdf} detail={sheetPdf.result.detail} />}
          <div className="flex gap-2"><button type="button" onClick={() => setJob('mark')} className={`${mediaSecond} flex-1`}>{ui.goMark}</button><ClearSavedButton compact slim onClear={startAgain} /></div>
        </MediaPanel>
      ) : (
        <MediaPanel title={ui.panelTitle} status={rows.length > 0 ? <span className="font-semibold tabular-nums">{fill(ui.readCount, { count: rows.length })}</span> : undefined} largeTitle={ui.panelTitle} large={rows.length > 0 ? <div className="space-y-3"><div className="overflow-x-auto rounded-xl bg-white">{table(true)}</div>{questionTable}</div> : undefined}>
          {rows.length === 0 && !reading && <p className="text-xs text-slate-600">{ui.noResults}</p>}
          {reading && (<div className="space-y-1"><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-orange-700" style={{ width: `${Math.round((reading.done / Math.max(1, reading.total)) * 100)}%` }} /></div><div className="flex items-center justify-between gap-2"><p role="status" className="text-xs text-slate-700">{fill(ui.reading, { done: Math.min(reading.total, reading.done + 1), total: reading.total })}</p><button type="button" onClick={() => { run.current += 1; setReading(null); }} className={mediaSecond}>{ui.stop}</button></div></div>)}
          {rows.length > 0 && keyCount === 0 && <Note>{ui.noKey}</Note>}
          {rows.length > 0 && (
            <dl className="grid grid-cols-3 gap-2 text-center">
              {([[ui.statAverage, graded.length ? average : '–'], [ui.statHighest, graded.length ? highest : '–'], [ui.statAbsent, roster.students.length ? absent.length : '–']] as const).map(([label, value]) => <div key={label} className="rounded-lg border border-slate-200 px-1 py-2"><dt className="text-xs text-slate-600">{label}</dt><dd className="text-sm font-bold tabular-nums text-slate-900">{value}</dd></div>)}
            </dl>
          )}
          {failed.length > 0 && <p role="status" className="text-xs font-semibold text-red-700">{fill(ui.notRead, { count: failed.length })}</p>}
          {rows.length > 0 && <p role="status" className={`text-xs font-semibold ${checkCount ? 'text-red-700' : 'text-emerald-800'}`}>{checkCount ? fill(ui.toCheck, { count: checkCount }) : ui.allChecked}</p>}
          {rows.length > 0 && <div className={`max-h-[36vh] overflow-y-auto rounded-lg border border-slate-200 ${results.result ? 'lg:max-h-[calc(100vh-29rem)]' : 'lg:max-h-[calc(100vh-26rem)]'}`}>{table(false)}</div>}
          {graded.length > 1 && hardest.length > 0 && <p className="text-xs text-slate-700"><b>{ui.hardest}</b> {hardest.slice(0, 3).map((q) => q.question).join(', ')}. {ui.hardestMore}</p>}
          {!results.result && <MainActionButton onClick={() => void saveResults()} disabled={rows.length === 0 || !!reading}>{ui.makeFile[type]}</MainActionButton>}
          {results.result && <SaveResult href={results.result.url} name={results.result.name} label={ui.fileReady[type]} saveLabel={ui.saveFile[type]} detail={results.result.detail} />}
          <div className="flex gap-2"><button type="button" onClick={() => setJob('print')} className={`${mediaSecond} flex-1`}>{ui.goPrint}</button><ClearSavedButton compact slim onClear={startAgain} /></div>
        </MediaPanel>
      )}
    />)}
    {open && <SheetView entry={open.entry} marks={open.marks} roll={open.roll} name={open.student?.name} graded={open.graded} answerKey={key} options={layout.options} onClose={() => setOpenId(null)}
      onRoll={(roll) => patchEntry(open.entry.id, () => ({ roll }))} onFix={(q, value) => fix(open.entry.id, q, value)} onRemove={() => { setOpenId(null); remove(open.entry.id); }}
      onPrevious={openAt > 0 ? () => setOpenId(sorted[openAt - 1]!.entry.id) : undefined} onNext={openAt < sorted.length - 1 ? () => setOpenId(sorted[openAt + 1]!.entry.id) : undefined} />}
    </div>
  );
};

/** A clear roll number loses its leading zeros; one with an unread digit keeps its length, so the gap is seen. */
function sameRollUnlessUnclear(roll: string): string { return roll.includes('?') ? roll : sameRoll(roll); }

/** Names and roll numbers are private, so none of these fields may be remembered or put in a link. */
export const OmrGrader: React.FC = () => <PrivateFields><OmrTool /></PrivateFields>;

export default OmrGrader;
