import React, { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { saveBlob } from '../../../lib/images/canvas';
import { uuidV4 } from '../../../lib/utilities/dev';
import { CopyMain, DevLayout, ResultPanel, panelSecond } from '../devtools/DevLayout';

/** Random version 4 UUIDs, one or many, in the format you need. Made with the browser's secure random numbers. */
export const UuidGenerator: React.FC = () => {
  const [count, setCount] = useState('5');
  const [upper, setUpper] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [braces, setBraces] = useState(false);
  const [quotes, setQuotes] = useState(false);
  const [list, setList] = useState<string[]>([]);
  const regenerate = useCallback(() => setList(Array.from({ length: Number(count) }, uuidV4)), [count]);
  useEffect(() => { regenerate(); }, [regenerate]);
  const shown = list.map((item) => {
    let value = hyphens ? item : item.replace(/-/g, '');
    if (upper) value = value.toUpperCase();
    if (braces) value = `{${value}}`;
    return quotes ? `"${value}",` : value;
  });
  const text = shown.join('\n');

  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="How many" summary={`${count} ${count === '1' ? 'UUID' : 'UUIDs'}`} openAlways openOnDesktop rememberAs="uuid-count">
          <ChoiceButtons label="How many" value={count} onChange={setCount} options={['1', '5', '10', '25', '100', '500'].map((value) => ({ value, label: value }))} />
        </MakerSection>
        <MakerSection step={2} title="Format" summary={[upper ? 'Uppercase' : 'lowercase', hyphens ? 'hyphens' : 'no hyphens', braces ? 'braces' : '', quotes ? 'quoted list' : ''].filter(Boolean).join(' · ')} openAlways openOnDesktop rememberAs="uuid-format">
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Uppercase" checked={upper} onChange={setUpper} />
            <Toggle label="Hyphens" hint="8-4-4-4-12, the usual way to write a UUID." checked={hyphens} onChange={setHyphens} />
            <Toggle label="Braces { }" hint="The way Windows and .NET often write a GUID." checked={braces} onChange={setBraces} />
            <Toggle label="Quoted list for code" hint={'Each one as "…", ready to paste into an array.'} checked={quotes} onChange={setQuotes} />
          </div>
        </MakerSection>
        <ToolNotes folded items={[
          'These are version 4 (random) UUIDs made with the browser’s secure random numbers. Nothing is stored or sent.',
          'The chance of two random UUIDs ever being the same is so small that it can be ignored in practice.',
        ]} />
      </>}
      panel={(
        <ResultPanel status={`${shown.length} ${shown.length === 1 ? 'UUID' : 'UUIDs'} · version 4`}>
          <ul className="max-h-[calc(100vh-18rem)] min-h-24 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-sm text-slate-900" aria-live="polite">
            {shown.map((item, index) => <li key={`${index}-${item}`} className="break-all">{item}</li>)}
          </ul>
          <div className="flex flex-wrap gap-2">
            <CopyMain text={text} label={shown.length > 1 ? 'Copy all' : 'Copy'} />
            <button type="button" onClick={regenerate} className={panelSecond}><RefreshCw className="h-4 w-4" aria-hidden="true" />New</button>
            <button type="button" onClick={() => saveBlob(new Blob([text], { type: 'text/plain' }), 'uuids.txt')} className={panelSecond} title="Save as a text file"><Download className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Save as .txt</span></button>
          </div>
        </ResultPanel>
      )}
    />
  );
};

export default UuidGenerator;
