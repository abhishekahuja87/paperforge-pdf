import React, { useDeferredValue, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { generateFileName } from '../../lib/pdf/naming';
import { saveBlob } from '../../lib/images/canvas';
import { jsonStats, parseJson, relaxJson, sortKeysDeep } from '../../lib/devtools/jsonTree';
import { FileDropZone } from '../common/FileDropZone';
import { MakerSection } from '../common/MakerSection';
import { ToolNotes } from '../common/ToolNotes';
import { ShareFileButton } from '../common/ShareFileButton';
import { ChoiceButtons, fieldClass } from '../common/FieldKit';
import { Toggle } from '../common/PanelKit';
import { ConfirmButton } from './shared/ConfirmButton';
import { CopyMain, DevLayout, OutputBox, ResultPanel, panelSecond } from './devtools/DevLayout';

const SAMPLE_JSON = `{
  "name": "Sharma Stores",
  "founded": 1998,
  "active": true,
  "branches": [
    { "city": "Pune", "staff": 12, "open": ["Mon", "Tue", "Wed"] },
    { "city": "Delhi", "staff": 8, "open": ["Mon", "Sat"] }
  ],
  "settings": { "currency": "INR", "tax": { "gst": 18, "inclusive": false } }
}`;

const INDENTS: Record<string, string | number> = { '2': 2, '4': 4, tab: '\t', min: 0 };
const bytes = (text: string) => new Blob([text]).size;
const size = (count: number) => (count < 1024 ? `${count} B` : count < 1024 * 1024 ? `${(count / 1024).toFixed(1)} KB` : `${(count / 1024 / 1024).toFixed(2)} MB`);

/** Format, check and minify JSON as you type. The result, its size and any error with its line and column show on the right. Done in your browser. */
export const JsonFormatter: React.FC = () => {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [name, setName] = useState('');
  const [indent, setIndent] = useState('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [fileError, setFileError] = useState('');
  // Big inputs are formatted a moment after typing stops, so the text box never lags.
  const text = useDeferredValue(input);

  const result = useMemo(() => {
    if (!text.trim()) return { output: '', error: '', status: '' };
    const parsed = parseJson(text);
    if ('error' in parsed) {
      const where = parsed.error.line ? ` (line ${parsed.error.line}, column ${parsed.error.column})` : '';
      return { output: '', error: `Not valid JSON${where}: ${parsed.error.message}`, status: '' };
    }
    const value = sortKeys ? sortKeysDeep(parsed.value) : parsed.value;
    const output = JSON.stringify(value, null, INDENTS[indent]);
    const stats = jsonStats(parsed.value);
    return { output, error: '', status: `Valid JSON · ${stats.keys.toLocaleString('en-IN')} keys · ${stats.maxDepth} levels · ${size(bytes(text))} → ${size(bytes(output))}` };
  }, [text, indent, sortKeys]);

  const loadFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { setFileError('That file is over 50 MB. Open a smaller part of it.'); return; }
    try { setInput(await file.text()); setName(file.name); setFileError(''); } catch { setFileError('Could not read that file.'); }
  };
  const fileName = generateFileName(indent === 'min' ? 'minified-json' : 'formatted-json', 'json', { base: name || 'data' });
  const makeFile = () => (result.output ? new File([result.output], fileName, { type: 'application/json' }) : null);
  const relaxed = result.error ? relaxJson(input) : '';
  const canRelax = Boolean(relaxed && relaxed !== input && !('error' in parseJson(relaxed)));

  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Your JSON" summary={name || `${input.length.toLocaleString('en-IN')} characters`} openAlways openOnDesktop rememberAs="json-format-input">
          <div className="space-y-3">
            <FileDropZone accept=".json,application/json,text/plain" onFiles={(files) => { void loadFile(files[0]); }} onSample={() => { setInput(SAMPLE_JSON); setName(''); }} sampleLabel="Try the sample JSON" />
            {fileError && <p role="alert" className="text-xs text-rose-800">{fileError}</p>}
            <label className="block text-xs font-semibold text-slate-700">Or paste JSON
              <textarea value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} rows={16} placeholder={'{"name": "Example", "items": [1, 2, 3]}'} className={`${fieldClass} resize-y font-mono text-xs leading-relaxed`} />
              <span className="mt-1 flex justify-between font-normal text-slate-500"><span>{input.trim() ? '' : 'Paste JSON or choose a file to start.'}</span><span>{input.length.toLocaleString('en-IN')} characters</span></span>
            </label>
          </div>
        </MakerSection>
        <MakerSection step={2} title="Format" summary={`${indent === 'min' ? 'Minified' : indent === 'tab' ? 'Tabs' : `${indent} spaces`}${sortKeys ? ' · keys A to Z' : ''}`} openOnDesktop rememberAs="json-format-options">
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Indentation</p>
              <ChoiceButtons label="Indentation" value={indent} onChange={setIndent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tabs' }, { value: 'min', label: 'Minified (one line)' }]} />
            </div>
            <Toggle label="Sort keys A to Z" hint="Every object's keys in alphabetical order, at every level, so two files are easy to compare." checked={sortKeys} onChange={setSortKeys} />
          </div>
        </MakerSection>
        <ToolNotes folded items={[
          'Your JSON is formatted in this browser as you type. It is never uploaded and no code in it is run.',
          'JSON does not allow comments or a comma after the last item. If your text has them, the Fix button removes them.',
          'Very long numbers (more than 15 digits) can lose their last digits when JSON is read. Keep such IDs as text.',
        ]} />
      </>}
      panel={(
        <ResultPanel
          status={result.status}
          error={result.error ? <>{result.error}{canRelax && <button type="button" onClick={() => setInput(relaxed)} className="ml-2 font-semibold underline">Fix: remove comments and trailing commas</button>}</> : undefined}
          actions={<>
            <CopyMain text={result.output} />
            <button type="button" onClick={() => { const file = makeFile(); if (file) saveBlob(file, file.name); }} disabled={!result.output} className={`${panelSecond} flex-1`}><Download className="h-4 w-4" aria-hidden="true" />Save .json</button>
            <ShareFileButton getFile={makeFile} iconOnly title="Share the JSON file" />
          </>}
          extras={<ConfirmButton label="Start again" onConfirm={() => { setInput(SAMPLE_JSON); setName(''); setIndent('2'); setSortKeys(false); setFileError(''); }} disabled={input === SAMPLE_JSON && indent === '2' && !sortKeys} />}
        >
          <OutputBox value={result.output} label="Formatted JSON" placeholder={result.error ? 'Fix the problem above to see the formatted JSON.' : 'Formatted JSON will appear here.'} tall />
        </ResultPanel>
      )}
    />
  );
};
