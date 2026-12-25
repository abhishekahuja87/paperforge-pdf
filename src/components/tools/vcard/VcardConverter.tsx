import React, { useMemo, useRef, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { generateFileName } from '../../../lib/pdf/naming';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { FileDropZone } from '../../common/FileDropZone';
import { ChoiceButtons } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { Toggle } from '../../common/PanelKit';
import { ShareFileButton } from '../../common/ShareFileButton';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { UploadNote } from '../../common/UploadNote';
import { ConfirmButton } from '../shared/ConfirmButton';
import { DevLayout, ResultPanel, StartCard, panelMain, panelSecond } from '../devtools/DevLayout';
import { DataTable } from '../devtools/DataTable';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { VCardParser, type Contact } from '../../../lib/vcard/parser';
import { readVcf } from '../../../lib/vcard/read';
import { GROUP_LABELS, buildTable, defaultOptions, type FieldGroup, type TableOptions } from '../../../lib/vcard/table';
import { SHEET_ROWS, toCsvBlob, toXlsxBlob } from '../../../lib/vcard/export';

const formatSize = (bytes: number) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);

const ALL_GROUPS = Object.keys(GROUP_LABELS) as FieldGroup[];
const only = (...on: FieldGroup[]) => Object.fromEntries(ALL_GROUPS.map((group) => [group, on.includes(group)])) as Record<FieldGroup, boolean>;

/** What each Quick start sets. "Contacts for Excel" is the page's default, so it opens chosen. */
const PRESETS: Record<string, TableOptions> = {
  excel: { ...defaultOptions(), sort: true },
  phones: { groups: only('name', 'phones'), multiple: 'cell', cleanPhones: true, removeDuplicates: true, sort: true, protectPhones: false },
  emails: { groups: only('name', 'emails'), multiple: 'cell', cleanPhones: false, removeDuplicates: true, sort: true, protectPhones: false },
  import: { groups: only('name', 'work', 'phones', 'emails', 'urls', 'addresses', 'birthday', 'categories', 'note'), multiple: 'columns', cleanPhones: false, removeDuplicates: true, sort: false, protectPhones: false },
  backup: { groups: only('name', 'work', 'phones', 'emails', 'urls', 'addresses', 'birthday', 'categories', 'note'), multiple: 'columns', cleanPhones: false, removeDuplicates: false, sort: false, protectPhones: false },
};

/** A small made-up address book, so the page can be tried without a file of one's own. */
const SAMPLE_VCF = [
  'BEGIN:VCARD\nVERSION:3.0\nN:Verma;Asha;;;\nFN:Asha Verma\nORG:Sharma Stores\nTITLE:Manager\nTEL;TYPE=CELL:+91 98765 43210\nTEL;TYPE=WORK:020-2567 1234\nEMAIL:asha@example.com\nADR;TYPE=HOME:;;12 MG Road;Pune;MH;411001;India\nBDAY:1990-04-12\nEND:VCARD',
  'BEGIN:VCARD\nVERSION:3.0\nN:Kumar;Ravi;;;\nFN:Ravi Kumar\nTEL;TYPE=CELL:(+91) 91234-56789\nEMAIL:ravi.k@example.com\nEMAIL;TYPE=WORK:ravi@work.example.com\nCATEGORIES:Family\nEND:VCARD',
  'BEGIN:VCARD\nVERSION:3.0\nN:Iyer;Meena;;;\nFN:Meena Iyer\nORG:City Clinic\nTEL:080 4123 9876\nURL:https://example.com\nNOTE:Dentist, Tuesday clinic\nEND:VCARD',
  'BEGIN:VCARD\nVERSION:3.0\nN:Kumar;Ravi;;;\nFN:Ravi Kumar\nTEL;TYPE=CELL:(+91) 91234-56789\nEND:VCARD',
].join('\n');

/** vCard (.vcf) to Excel or CSV. Large files are read in pieces; nothing is uploaded. */
export const VcardConverter: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [files, setFiles] = useState<{ name: string; size: number; cards: number }[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [progress, setProgress] = useState<{ name: string; fraction: number } | null>(null);
  const [options, setOptions] = useState<TableOptions>(PRESETS.excel);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const parserRef = useRef(new VCardParser());
  const moreInput = useRef<HTMLInputElement>(null);

  const table = useMemo(() => buildTable(contacts, options), [contacts, options]);
  const withPhone = useMemo(() => contacts.filter((c) => c.phones.length > 0).length, [contacts]);
  const withEmail = useMemo(() => contacts.filter((c) => c.emails.length > 0).length, [contacts]);
  const setOption = <K extends keyof TableOptions>(key: K, value: TableOptions[K]) => setOptions((current) => ({ ...current, [key]: value }));
  const toggleGroup = (group: FieldGroup) => setOptions((current) => ({ ...current, groups: { ...current.groups, [group]: !current.groups[group] } }));
  const active = STARTERS.vcard.find((item) => JSON.stringify(PRESETS[item.id]) === JSON.stringify(options))?.id ?? '';

  const addFiles = async (picked: File[]) => {
    setMessage('');
    setBusy(true);
    const parser = parserRef.current;
    try {
      for (const file of picked) {
        const before = parser.contacts.length;
        setProgress({ name: file.name, fraction: 0 });
        await readVcf(file, parser, (fraction) => setProgress({ name: file.name, fraction }));
        setFiles((current) => [...current, { name: file.name, size: file.size, cards: parser.contacts.length - before }]);
      }
      setContacts([...parser.contacts]);
      setSkipped(parser.skipped);
      if (parser.contacts.length === 0) setMessage('No contacts were found. Check that the file is a .vcf (vCard) file.');
    } catch {
      setMessage('Could not read that file. If it is very large, close other tabs and try again, or split it into parts.');
    } finally {
      setProgress(null);
      setBusy(false);
    }
  };

  const startAgain = () => { parserRef.current = new VCardParser(); setContacts([]); setFiles([]); setSkipped(0); setMessage(''); setOptions(PRESETS.excel); };

  /** Builds the file once, for both Save and Share. */
  const build = async (kind: 'csv' | 'xlsx'): Promise<{ blob: Blob; name: string }> => {
    await new Promise((resolve) => { window.setTimeout(resolve, 0); });
    const blob = kind === 'csv' ? toCsvBlob(table, options.protectPhones) : await toXlsxBlob(table);
    return { blob, name: generateFileName('contacts', kind) };
  };
  const exportAs = async (kind: 'csv' | 'xlsx') => {
    setBusy(true);
    setMessage('');
    try {
      const made = await build(kind);
      saveBlob(made.blob, made.name);
    } catch {
      setMessage('Could not build the file. Try turning off some columns, or use CSV for very large lists.');
    } finally {
      setBusy(false);
    }
  };

  const progressBar = progress && (
    <div role="status">
      <p className="text-xs text-slate-700">Reading {progress.name}: {Math.round(progress.fraction * 100)}%</p>
      <div className="mt-1.5 h-2 overflow-hidden rounded bg-slate-100"><div className="h-full bg-orange-700" style={{ width: `${progress.fraction * 100}%` }} /></div>
    </div>
  );

  if (contacts.length === 0) {
    return (
      <StartCard>
        <FileDropZone accept=".vcf,.vcard,text/vcard,text/x-vcard" multiple onFiles={(picked) => void addFiles(picked)} disabled={busy} onSample={() => void addFiles([new File([SAMPLE_VCF], 'sample-contacts.vcf', { type: 'text/vcard' })])} sampleLabel="No file handy? Try a sample address book" />
        <p className="text-xs text-slate-500">One or several .vcf files, from a phone, Google, iCloud or Outlook. Large files are read in pieces, so a file of hundreds of megabytes will not freeze the page.</p>
        {progressBar}
        {message && <p role="alert" className="text-xs font-semibold text-red-700">{message}</p>}
        <UploadNote>Your contacts are read in this browser and never uploaded.</UploadNote>
      </StartCard>
    );
  }

  const columnsOn = ALL_GROUPS.filter((group) => options.groups[group]).length;
  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(STARTERS.vcard, active)} openAlways openOnDesktop rememberAs="vcard-start">
          <StarterChoices starters={STARTERS.vcard} active={active} onPick={(id) => setOptions(PRESETS[id] ?? PRESETS.excel)} />
        </MakerSection>
        <MakerSection step={2} title="Your contact files" summary={`${files.length} ${files.length === 1 ? 'file' : 'files'} · ${contacts.length.toLocaleString()} contacts`} openAlways openOnDesktop rememberAs="vcard-files">
          <ul className="space-y-1.5 text-xs text-slate-700">
            {files.map((file, i) => <li key={`${file.name}-${i}`} className="truncate">{file.name} · {formatSize(file.size)} · {file.cards.toLocaleString()} contacts</li>)}
          </ul>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            {[['Contacts', contacts.length], ['With a phone', withPhone], ['With an email', withEmail], ['Duplicates removed', table.duplicates]].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg bg-slate-50 px-2 py-2"><dd className="text-base font-bold text-slate-900">{Number(value).toLocaleString()}</dd><dt className="text-xs text-slate-500">{label}</dt></div>
            ))}
          </dl>
          {skipped > 0 && <p className="mt-2 text-xs text-slate-500">{skipped.toLocaleString()} empty cards (no name, company, phone or email) were left out.</p>}
          <div className="mt-3">
            <input ref={moreInput} type="file" accept=".vcf,.vcard,text/vcard,text/x-vcard" multiple className="sr-only" onChange={(event) => { const picked = [...(event.target.files ?? [])]; event.target.value = ''; if (picked.length) void addFiles(picked); }} />
            <button type="button" disabled={busy} onClick={() => moreInput.current?.click()} className={panelSecond}><Plus className="h-4 w-4" aria-hidden="true" />Add another file</button>
          </div>
          {progress && <div className="mt-3">{progressBar}</div>}
        </MakerSection>
        <MakerSection step={3} title="Columns" summary={`${columnsOn} of ${ALL_GROUPS.length} kinds · ${options.multiple === 'columns' ? 'separate columns' : 'one cell each'}`} openOnDesktop rememberAs="vcard-columns">
          <div className="grid gap-2 sm:grid-cols-3">
            {ALL_GROUPS.map((group) => <Toggle key={group} label={GROUP_LABELS[group]} checked={options.groups[group]} onChange={() => toggleGroup(group)} />)}
          </div>
          <div className="mt-3"><ChoiceButtons label="When a contact has several phones, emails or addresses" value={options.multiple} onChange={(value) => setOption('multiple', value as TableOptions['multiple'])} options={[{ value: 'columns', label: 'Separate columns' }, { value: 'cell', label: 'All in one cell' }]} /></div>
        </MakerSection>
        <MakerSection step={4} title="Clean-up" summary={[options.removeDuplicates && 'duplicates removed', options.cleanPhones && 'phones tidied', options.sort && 'sorted', options.protectPhones && 'Excel-safe phones'].filter(Boolean).join(' · ') || 'Nothing changed'} openOnDesktop rememberAs="vcard-cleanup">
          <div className="space-y-3">
            <Toggle label="Remove duplicates" checked={options.removeDuplicates} onChange={(value) => setOption('removeDuplicates', value)} hint="Drops a card whose name, phones and emails are all already on another card, and keeps the fullest one" />
            <Toggle label="Tidy phone numbers" checked={options.cleanPhones} onChange={(value) => setOption('cleanPhones', value)} hint="Removes spaces, dashes and brackets and keeps a leading +" />
            <Toggle label="Sort by last name" checked={options.sort} onChange={(value) => setOption('sort', value)} />
            <Toggle label="Keep + and leading zeros when a CSV is opened in Excel" checked={options.protectPhones} onChange={(value) => setOption('protectPhones', value)} hint='Writes phone numbers as ="+123". Useful only for CSV opened in Excel; leave off if the CSV goes to another system. An Excel (.xlsx) file does not need it.' />
          </div>
        </MakerSection>
        <ToolNotes folded items={[
          'Your contacts are read in this browser and never uploaded.',
          'Embedded photos are skipped to keep files small.',
          `Excel holds about one million rows per sheet, so a longer list is split across several sheets in the .xlsx file. CSV is always a single file.`,
          'The preview shows the first rows; the saved file has every contact.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live preview" status={`${table.rows.length.toLocaleString()} rows · ${table.headers.length} columns`} error={message || (table.headers.length === 0 ? 'Turn on at least one kind of column.' : undefined)}>
          {table.headers.length > 0 && <DataTable caption="The first rows of the contact list" columns={table.headers} rows={table.rows} maxRows={50} maxColumns={40} />}
          {table.rows.length > SHEET_ROWS && <p className="text-xs text-amber-800">The .xlsx file will be split across several sheets.</p>}
          <div className="flex gap-2">
            <button type="button" disabled={busy || table.headers.length === 0} onClick={() => void exportAs('xlsx')} className={panelMain}><Download className="h-4 w-4" aria-hidden="true" />{busy ? 'Working...' : 'Download Excel'}</button>
            <ShareFileButton iconOnly className={panelSecond} getFile={async () => { if (table.headers.length === 0) return null; const made = await build('xlsx'); return toFile(made.blob, made.name); }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={busy || table.headers.length === 0} onClick={() => void exportAs('csv')} className={panelSecond}><Download className="h-4 w-4" aria-hidden="true" />Download CSV</button>
            <span className="ml-auto"><ConfirmButton label="Start again" onConfirm={startAgain} disabled={busy} /></span>
          </div>
        </ResultPanel>
      )}
    />
  );
};

export default VcardConverter;
