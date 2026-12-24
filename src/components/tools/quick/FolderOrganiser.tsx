import React, { useMemo, useState } from 'react';
import { FolderOpen, Undo2 } from 'lucide-react';
import { Note } from '../../common/CalcKit';
import { AdvancedOptions } from '../../common/AdvancedOptions';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { MainActionButton } from '../../common/MainActionButton';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { inputClass } from '../../common/styles';
import { MediaLayout, MediaPanel } from '../media/MediaLayout';
import { saveBlob } from '../../../lib/images/canvas';
import { formatBytes } from '../../../lib/browserTools';
import { readTakenDate } from '../../../lib/quick/exif';
import { DEFAULT_RULES, fixClashes, planRenames, planSort, sortFiles, type FileInfo, type Planned, type RenameRules, type SortBy } from '../../../lib/quick/rename';
import { canPickFolder, fingerprint, listFiles, moveFile, namesIn, pickFolder, type DirHandleLike, type Entry } from '../../../lib/quick/fsAccess';

type Mode = 'rename' | 'sort' | 'duplicates';
type Starter = { id: string; label: string; hint: string; mode: Mode; sortBy: SortBy; rules: Partial<RenameRules> };
const STARTERS: Starter[] = [
  { id: 'photos', label: 'Number photos by date taken', hint: 'Renames photos to Photo-001, Photo-002 … in the order they were taken.', mode: 'rename', sortBy: 'month', rules: { number: 'replace', numberBase: 'Photo', order: 'taken', digits: 3, start: 1 } },
  { id: 'month', label: 'Sort into month folders', hint: 'Moves each file into a folder like 2026-12, by date taken or changed.', mode: 'sort', sortBy: 'month', rules: {} },
  { id: 'tidy', label: 'Tidy messy names', hint: 'Lower case, dashes instead of spaces, and no odd characters.', mode: 'rename', sortBy: 'month', rules: { caseMode: 'lower', spaces: 'dash', tidy: true, lowerExtension: true } },
  { id: 'dated', label: 'Put the date in front', hint: 'Adds 2026-12-24 at the start of every name, so they sort by date.', mode: 'rename', sortBy: 'month', rules: { date: 'prefix', dateFormat: 'ymd' } },
  { id: 'copies', label: 'Find copies', hint: 'Finds files with exactly the same content and moves the extra copies into a Duplicates folder.', mode: 'duplicates', sortBy: 'month', rules: {} },
];
const MODES = [{ value: 'rename', label: 'Rename files' }, { value: 'sort', label: 'Sort into folders' }, { value: 'duplicates', label: 'Find copies' }];
const SORTS = [{ value: 'month', label: 'By month (2026-12)' }, { value: 'year', label: 'By year' }, { value: 'type', label: 'By kind (Pictures, Videos…)' }];
const NUMBERING = [{ value: 'none', label: 'No numbers' }, { value: 'replace', label: 'Name and number' }, { value: 'prefix', label: 'Number first' }, { value: 'suffix', label: 'Number last' }];
const CASES = [{ value: 'keep', label: 'Keep' }, { value: 'lower', label: 'lower case' }, { value: 'upper', label: 'UPPER CASE' }, { value: 'title', label: 'Title Case' }, { value: 'sentence', label: 'Sentence case' }];
const SPACES = [{ value: 'keep', label: 'Keep spaces' }, { value: 'dash', label: 'Use -' }, { value: 'underscore', label: 'Use _' }, { value: 'remove', label: 'Remove' }];
const DATES = [{ value: 'none', label: 'No date' }, { value: 'prefix', label: 'Date first' }, { value: 'suffix', label: 'Date last' }];
const DATE_FORMATS = [{ value: 'ymd', label: '2026-12-24' }, { value: 'ymd-hm', label: '2026-12-24_1830' }, { value: 'dmy', label: '24-12-2026' }];
const ORDERS = [{ value: 'name', label: 'Name' }, { value: 'modified', label: 'Date changed' }, { value: 'taken', label: 'Date taken (photos)' }];
const MAX_SHOWN = 200;
const MAX_HASH_BYTES = 400 * 1048576;

interface Row extends FileInfo { entry: Entry }
interface Done { from: string; to: string; folder: string }

/** Rename many files by rules, sort them into folders, or find copies, in a folder you choose. Made on your device; every change is listed first and can be undone. */
const FolderOrganiser: React.FC = () => {
  const [dir, setDir] = useState<DirHandleLike | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [mode, setMode] = useState<Mode>('rename');
  const [rules, setRules] = useState<RenameRules>(DEFAULT_RULES);
  const [sortBy, setSortBy] = useState<SortBy>('month');
  const [fixing, setFixing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState<Done[]>([]);
  const [existing, setExisting] = useState<Record<string, Set<string>>>({});
  const [groups, setGroups] = useState<Row[][] | null>(null);
  const [scanNote, setScanNote] = useState('');
  const supported = canPickFolder();
  const patch = (change: Partial<RenameRules>) => { setRules((old) => ({ ...old, ...change })); setConfirming(false); };

  const load = async (handle: DirHandleLike) => {
    setLoading(true); setMessage(''); setDone([]); setGroups(null); setConfirming(false);
    try {
      const entries = await listFiles(handle);
      const next: Row[] = [];
      for (const entry of entries) next.push({ name: entry.file.name, size: entry.file.size, modified: entry.file.lastModified, taken: await readTakenDate(entry.file), entry });
      setRows(next);
      const folders: Record<string, Set<string>> = {};
      for (const folder of ['Pictures', 'Videos', 'Music', 'Documents', 'Archives', 'Other', 'Duplicates']) folders[folder] = new Set(await namesIn(handle, folder));
      setExisting(folders);
      if (!next.length) setMessage('There are no files directly inside this folder.');
    } catch { setMessage('That folder could not be read. Choose it again and allow access.'); }
    finally { setLoading(false); }
  };
  const choose = async () => { const handle = await pickFolder(); if (!handle) return; setDir(handle); await load(handle); };

  const renamePlan = useMemo((): Planned[] => {
    if (mode !== 'rename') return [];
    const base = planRenames(rows, rules, []);
    const unchanged = rows.map((row) => row.name);
    const plan = planRenames(rows, rules, unchanged.filter((name) => !base.some((item) => item.from === name && item.changed)));
    return fixing ? fixClashes(plan, unchanged.filter((name) => !base.some((item) => item.from === name && item.changed))) : plan;
  }, [rows, rules, mode, fixing]);
  const sortPlan = useMemo(() => (mode === 'sort' ? planSort(rows, sortBy, existing) : []), [rows, sortBy, mode, existing]);

  const renamed = renamePlan.filter((item) => item.changed && !item.problem);
  const blocked = renamePlan.filter((item) => item.problem);
  const countToDo = mode === 'rename' ? renamed.length : mode === 'sort' ? sortPlan.length : (groups ?? []).reduce((sum, group) => sum + group.length - 1, 0);

  const scan = async () => {
    setBusy(true); setMessage(''); setScanNote(''); setGroups(null);
    try {
      const bySize = new Map<number, Row[]>();
      rows.forEach((row) => { if (row.size > 0) bySize.set(row.size, [...(bySize.get(row.size) ?? []), row]); });
      const found: Row[][] = []; let skipped = 0;
      for (const same of bySize.values()) {
        if (same.length < 2) continue;
        if (same[0]!.size > MAX_HASH_BYTES) { skipped += same.length; continue; }
        const byPrint = new Map<string, Row[]>();
        for (const row of same) { const key = await fingerprint(row.entry.file); byPrint.set(key, [...(byPrint.get(key) ?? []), row]); }
        byPrint.forEach((list) => { if (list.length > 1) found.push(sortFiles(list, 'modified')); });
      }
      setGroups(found);
      if (skipped) setScanNote(`${skipped} very large files were not compared.`);
    } catch { setMessage('Could not compare the files. Try a smaller folder.'); } finally { setBusy(false); }
  };

  const apply = async () => {
    if (!dir) return;
    setBusy(true); setConfirming(false); setMessage('');
    const log: Done[] = []; let failed = 0;
    const jobs: Done[] = mode === 'rename' ? renamed.map((item) => ({ from: item.from, to: item.to, folder: '' }))
      : mode === 'sort' ? sortPlan.map((move) => ({ from: move.name, to: move.to, folder: move.folder }))
        : (groups ?? []).flatMap((group) => group.slice(1).map((row) => ({ from: row.name, to: row.name, folder: 'Duplicates' })));
    // Files are renamed in two steps when a new name is another file's old name, so swaps and shifts never collide.
    const direct = mode === 'rename' ? jobs.filter((job) => !jobs.some((other) => other !== job && other.from.toLowerCase() === job.to.toLowerCase())) : jobs;
    const later = jobs.filter((job) => !direct.includes(job));
    const attempt = async (job: Done) => { try { await moveFile(dir, job.from, job.to, job.folder); log.push(job); } catch (error) { failed += 1; setMessage(`Stopped on "${job.from}": ${(error as Error).message}. Everything before it is done and can be undone.`); throw error; } };
    try {
      for (const job of direct) await attempt(job);
      for (const job of later) await attempt(job);
    } catch { /* message already set */ }
    setDone(log); await load(dir);
    if (!failed) setMessage(`Done. ${log.length} file${log.length === 1 ? '' : 's'} changed.`);
    setBusy(false);
  };

  const undo = async () => {
    if (!dir) return;
    setBusy(true); setMessage('');
    let back = 0;
    try {
      for (const job of [...done].reverse()) {
        if (job.folder) { await moveFromFolder(dir, job); } else await moveFile(dir, job.to, job.from);
        back += 1;
      }
      setDone([]); setMessage(`Undone. ${back} file${back === 1 ? '' : 's'} put back.`);
    } catch (error) { setMessage(`Could not undo everything: ${(error as Error).message}`); }
    await load(dir); setBusy(false);
  };

  const saveList = () => {
    const quote = (text: string) => `"${text.replace(/"/g, '""')}"`;
    const lines = ['Before,After,Folder', ...done.map((job) => [quote(job.from), quote(job.to), quote(job.folder)].join(','))];
    saveBlob(new Blob([`\ufeff${lines.join('\n')}`], { type: 'text/csv' }), 'file-changes.csv');
  };

  const rowsShown = mode === 'rename' ? renamePlan.filter((item) => item.changed || item.problem) : [];
  const startId = STARTERS.find((item) => item.mode === mode && (mode !== 'sort' || item.sortBy === sortBy) && (mode !== 'rename' || (Object.keys(item.rules) as (keyof RenameRules)[]).length > 0 && (Object.keys({ ...DEFAULT_RULES, ...item.rules }) as (keyof RenameRules)[]).every((key) => rules[key] === ({ ...DEFAULT_RULES, ...item.rules })[key])) && (mode !== 'duplicates' || true))?.id ?? '';
  const pickStarter = (id: string) => { const found = STARTERS.find((item) => item.id === id); if (!found) return; setMode(found.mode); setSortBy(found.sortBy); setRules({ ...DEFAULT_RULES, ...found.rules }); setConfirming(false); };
  const ruleSummary = [rules.find && 'find and replace', rules.prefix && 'prefix', rules.suffix && 'suffix', rules.number !== 'none' && 'numbers', rules.date !== 'none' && 'date', rules.caseMode !== 'keep' && 'case', rules.spaces !== 'keep' && 'spaces'].filter(Boolean).join(', ') || 'No rules yet';

  return (
    <MediaLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={STARTERS.find((item) => item.id === startId)?.label ?? 'Your own rules'} openAlways openOnDesktop rememberAs="organiser-start">
          <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Pick a job</p>
            <ChoiceButtons label="Job" value={startId} onChange={pickStarter} options={STARTERS.map((item) => ({ value: item.id, label: item.label }))} />
            <p className="text-[11px] text-slate-500">{STARTERS.find((item) => item.id === startId)?.hint ?? 'You changed the rules. Pick a job again to go back to a ready-made one.'} You always see a list of changes first, and nothing happens until you press the button.</p></div>
        </MakerSection>
        <MakerSection step={2} title="Choose a folder" summary={dir ? `${dir.name} · ${rows.length} files` : 'No folder yet'} openAlways openOnDesktop rememberAs="organiser-1">
          <div className="space-y-3">
            {!supported && <Note>This tool needs folder access, which Chrome and Edge give on a computer. Open this page in one of them. Phones and Firefox and Safari cannot do it yet.</Note>}
            <button type="button" onClick={() => void choose()} disabled={!supported || loading || busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-40"><FolderOpen className="h-4 w-4" aria-hidden="true" />{dir ? 'Choose another folder' : 'Choose a folder'}</button>
            <p className="text-[11px] text-slate-500">Only the files directly inside the folder are used, not the folders in it. Your browser asks you to allow access. Nothing is uploaded and nothing is deleted or overwritten.</p>
            {loading && <p className="text-xs text-slate-600" role="status">Reading the folder…</p>}
          </div>
        </MakerSection>
        <MakerSection step={3} title="Fine-tune the rules" summary={MODES.find((item) => item.value === mode)?.label} openOnDesktop rememberAs="organiser-2">
          <div className="space-y-4">
            <ChoiceButtons label="What to do" value={mode} onChange={(value) => { setMode(value as Mode); setConfirming(false); }} options={MODES} />
            {mode === 'rename' && (
              <div className="space-y-4">
                <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Numbers</p>
                  <ChoiceButtons label="Numbers" value={rules.number} onChange={(value) => patch({ number: value as RenameRules['number'] })} options={NUMBERING} />
                  {rules.number !== 'none' && (
                    <div className="grid gap-3 sm:grid-cols-3">
                      {rules.number === 'replace' && <label className="block text-xs font-semibold text-slate-700 sm:col-span-3">New name<input type="text" maxLength={60} value={rules.numberBase} onChange={(event) => patch({ numberBase: event.target.value })} placeholder="Holiday" className={inputClass} /></label>}
                      <label className="block text-xs font-semibold text-slate-700">Start at<input type="number" min={0} max={99999} value={rules.start} onChange={(event) => patch({ start: Number(event.target.value) || 0 })} className={inputClass} /></label>
                      <label className="block text-xs font-semibold text-slate-700">Digits<input type="number" min={1} max={8} value={rules.digits} onChange={(event) => patch({ digits: Math.min(8, Math.max(1, Number(event.target.value) || 1)) })} className={inputClass} /></label>
                      <div className="space-y-1 sm:col-span-3"><p className="text-xs font-semibold text-slate-700">Number the files in this order</p><ChoiceButtons label="Order" value={rules.order} onChange={(value) => patch({ order: value as RenameRules['order'] })} options={ORDERS} /></div>
                    </div>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700">Add at the start<input type="text" maxLength={40} value={rules.prefix} onChange={(event) => patch({ prefix: event.target.value })} className={inputClass} /></label>
                  <label className="block text-xs font-semibold text-slate-700">Add at the end (before .jpg)<input type="text" maxLength={40} value={rules.suffix} onChange={(event) => patch({ suffix: event.target.value })} className={inputClass} /></label>
                  <label className="block text-xs font-semibold text-slate-700">Find<input type="text" maxLength={60} value={rules.find} onChange={(event) => patch({ find: event.target.value })} className={inputClass} /></label>
                  <label className="block text-xs font-semibold text-slate-700">Replace with<input type="text" maxLength={60} value={rules.replace} onChange={(event) => patch({ replace: event.target.value })} className={inputClass} /></label>
                </div>
                <AdvancedOptions showLabel="More choices" hideLabel="Fewer choices">
                  <div className="space-y-3">
                    <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Add the date</p><ChoiceButtons label="Date" value={rules.date} onChange={(value) => patch({ date: value as RenameRules['date'] })} options={DATES} />
                      {rules.date !== 'none' && <ChoiceButtons label="Date style" value={rules.dateFormat} onChange={(value) => patch({ dateFormat: value as RenameRules['dateFormat'] })} options={DATE_FORMATS} />}
                      {rules.date !== 'none' && <p className="text-[11px] text-slate-500">Photos use the date they were taken. Other files use the date they were last changed.</p>}</div>
                    <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Letters</p><ChoiceButtons label="Letters" value={rules.caseMode} onChange={(value) => patch({ caseMode: value as RenameRules['caseMode'] })} options={CASES} /></div>
                    <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Spaces</p><ChoiceButtons label="Spaces" value={rules.spaces} onChange={(value) => patch({ spaces: value as RenameRules['spaces'] })} options={SPACES} /></div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Toggle label="Match capital letters when finding" checked={rules.matchCase} onChange={(matchCase) => patch({ matchCase })} />
                      <Toggle label="Make .JPG into .jpg" checked={rules.lowerExtension} onChange={(lowerExtension) => patch({ lowerExtension })} />
                      <Toggle label="Remove characters names cannot hold" checked={rules.tidy} onChange={(tidy) => patch({ tidy })} />
                      <Toggle label="Add (2) when two names would be the same" checked={fixing} onChange={setFixing} hint="Otherwise those files are left alone" />
                    </div>
                  </div>
                </AdvancedOptions>
              </div>
            )}
            {mode === 'sort' && (
              <div className="space-y-1"><p className="text-xs font-semibold text-slate-700">Put each file in a folder</p>
                <ChoiceButtons label="Sort by" value={sortBy} onChange={(value) => { setSortBy(value as SortBy); setConfirming(false); }} options={SORTS} />
                <p className="text-[11px] text-slate-500">The folders are made inside the folder you chose. Photos use the date taken; other files use the date changed.</p></div>
            )}
            {mode === 'duplicates' && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">Finds files with exactly the same content, even if the names differ. The oldest of each set stays; the extra copies are moved into a folder called Duplicates, so you can look before deleting anything yourself.</p>
                <button type="button" onClick={() => void scan()} disabled={!dir || busy || !rows.length} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40">{busy ? 'Comparing…' : 'Look for copies'}</button>
                {scanNote && <p className="text-[11px] text-slate-500">{scanNote}</p>}
              </div>
            )}
          </div>
        </MakerSection>
        <ToolNotes folded items={['Files are read and changed on your computer through your browser. Nothing is uploaded, and the list of changes is kept only until you leave this page.', mode === 'rename' ? `Rules in use: ${ruleSummary}.` : '']} />
      </>}
      panel={(
        <MediaPanel title="Check the list first">
          {!dir ? <div className="flex min-h-32 items-center justify-center rounded-lg bg-slate-100 px-4 text-center text-xs text-slate-500">Choose a folder to see the changes here before anything happens.</div> : (
            <div className="space-y-2">
              {mode === 'rename' && (
                <>
                  <p className="text-xs font-semibold text-slate-800">{renamed.length} of {rows.length} files will be renamed{blocked.length ? `, ${blocked.length} left alone` : ''}.</p>
                  <ul className="max-h-[46vh] space-y-1.5 overflow-auto rounded-lg border border-slate-200 bg-white p-2 text-[11px]" aria-label="Names before and after">
                    {rowsShown.slice(0, MAX_SHOWN).map((item) => (
                      <li key={item.from} className={`break-all rounded px-1.5 py-1 ${item.problem ? 'bg-amber-50 text-amber-900' : 'text-slate-800'}`}>
                        <span className="text-slate-500">{item.from}</span><br />→ <span className="font-semibold">{item.to || '(empty name)'}</span>
                        {item.problem === 'clash' && <span className="block">Another file would get this name.</span>}
                        {item.problem === 'empty' && <span className="block">This would leave no name.</span>}
                        {item.problem === 'long' && <span className="block">This name is too long.</span>}
                      </li>
                    ))}
                    {!rowsShown.length && <li className="text-slate-500">Nothing to change yet. Add a rule on the left.</li>}
                  </ul>
                  {rowsShown.length > MAX_SHOWN && <p className="text-[11px] text-slate-500">Showing the first {MAX_SHOWN}. All {rowsShown.length} will be changed.</p>}
                </>
              )}
              {mode === 'sort' && (
                <>
                  <p className="text-xs font-semibold text-slate-800">{sortPlan.length} files will move into {new Set(sortPlan.map((move) => move.folder)).size} folders.</p>
                  <ul className="max-h-[46vh] space-y-1 overflow-auto rounded-lg border border-slate-200 bg-white p-2 text-[11px]" aria-label="Where files go">
                    {sortPlan.slice(0, MAX_SHOWN).map((move) => <li key={move.name} className="break-all text-slate-800"><span className="text-slate-500">{move.name}</span> → <span className="font-semibold">{move.folder}/{move.to}</span></li>)}
                  </ul>
                  {sortPlan.length > MAX_SHOWN && <p className="text-[11px] text-slate-500">Showing the first {MAX_SHOWN} of {sortPlan.length}.</p>}
                </>
              )}
              {mode === 'duplicates' && (groups === null ? <p className="text-xs text-slate-600">Press Look for copies on the left.</p> : (
                <>
                  <p className="text-xs font-semibold text-slate-800">{groups.length ? `${groups.length} sets of copies. ${countToDo} extra files can be moved.` : 'No copies found.'}</p>
                  <ul className="max-h-[46vh] space-y-2 overflow-auto rounded-lg border border-slate-200 bg-white p-2 text-[11px]">
                    {groups.slice(0, 60).map((group) => <li key={group[0]!.name} className="break-all"><span className="font-semibold text-slate-800">{group[0]!.name}</span> <span className="text-slate-500">({formatBytes(group[0]!.size)}) stays</span>{group.slice(1).map((row) => <span key={row.name} className="block text-slate-700">→ {row.name} moves to Duplicates</span>)}</li>)}
                  </ul>
                </>
              ))}
              {countToDo > 0 && !confirming && <MainActionButton onClick={() => setConfirming(true)} disabled={busy}>{mode === 'rename' ? `Rename ${countToDo} files` : mode === 'sort' ? `Move ${countToDo} files` : `Move ${countToDo} copies`}</MainActionButton>}
              {countToDo > 0 && confirming && (
                <div className="space-y-2 rounded-xl border border-orange-300 bg-orange-50 p-3">
                  <p className="text-xs font-semibold text-orange-900">This changes real files in “{dir.name}”. Nothing is overwritten or deleted, and you can undo it afterwards.</p>
                  <div className="flex gap-2"><button type="button" onClick={() => void apply()} disabled={busy} className="min-h-11 flex-1 rounded-xl bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-40">{busy ? 'Working…' : 'Yes, do it'}</button><button type="button" onClick={() => setConfirming(false)} disabled={busy} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800">Not yet</button></div>
                </div>
              )}
            </div>
          )}
          {message && <Note>{message}</Note>}
          {done.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void undo()} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40"><Undo2 className="h-4 w-4" aria-hidden="true" />Undo these {done.length} changes</button>
              <button type="button" onClick={saveList} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">Save the list (CSV)</button>
            </div>
          )}
        </MediaPanel>
      )}
    />
  );
};

/** Puts a file that was sorted into a folder back beside the others, with its old name. */
async function moveFromFolder(dir: DirHandleLike, job: Done): Promise<void> {
  const sub = await dir.getDirectoryHandle(job.folder);
  const exists = async () => { try { await dir.getFileHandle(job.from); return true; } catch { return false; } };
  if (await exists()) throw new Error(`"${job.from}" is already back in the folder`);
  const handle = await sub.getFileHandle(job.to);
  if (typeof handle.move === 'function') { try { await handle.move(dir, job.from); return; } catch { /* copy instead */ } }
  const target = await dir.getFileHandle(job.from, { create: true });
  const writable = await target.createWritable();
  await (await handle.getFile()).stream().pipeTo(writable);
  await sub.removeEntry(job.to);
}

export default FolderOrganiser;
