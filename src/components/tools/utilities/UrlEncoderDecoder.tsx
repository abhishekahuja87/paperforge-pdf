import React, { useMemo, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { ConfirmButton } from '../shared/ConfirmButton';
import { CopyMain, DevLayout, OutputBox, ResultPanel, panelSecond } from '../devtools/DevLayout';

const SAMPLE = 'https://example.com/search?q=masala chai & samosa&city=Pune';

/** Percent-encode or decode text and links as you type, with the query parameters of a link listed. Done in your browser. */
export const UrlEncoderDecoder: React.FC = () => {
  const [mode, setMode] = useState('encode');
  const [scope, setScope] = useState('full');
  const [input, setInput] = useState(SAMPLE);

  const { output, error } = useMemo(() => {
    try {
      if (mode === 'encode') return { output: scope === 'component' ? encodeURIComponent(input) : encodeURI(input), error: '' };
      return { output: scope === 'component' ? decodeURIComponent(input.replace(/\+/g, ' ')) : decodeURI(input), error: '' };
    } catch {
      return { output: '', error: 'This text is not valid percent-encoding, for example a % that is not followed by two hex digits.' };
    }
  }, [mode, scope, input]);

  const params = useMemo(() => {
    const target = mode === 'decode' ? output : input;
    try {
      const url = new URL(target.trim());
      return { host: url.host, path: url.pathname, rows: Array.from(url.searchParams.entries()) };
    } catch { return null; }
  }, [mode, input, output]);

  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="What to do" summary={`${mode === 'encode' ? 'Encode' : 'Decode'} · ${scope === 'full' ? 'a whole URL' : 'a value or query part'}`} openAlways openOnDesktop rememberAs="url-mode">
          <div className="space-y-3">
            <ChoiceButtons label="Direction" value={mode} onChange={setMode} options={[{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }]} />
            <ChoiceButtons label="What you are converting" value={scope} onChange={setScope} options={[{ value: 'full', label: 'A whole URL' }, { value: 'component', label: 'A value or query part' }]} />
            <p className="text-xs text-slate-500">{scope === 'full' ? 'Keeps / ? & = so the link still works, and encodes spaces and other characters.' : 'Also encodes / ? & = so the text is safe inside one query value. When decoding, + is read as a space.'}</p>
          </div>
        </MakerSection>
        <MakerSection step={2} title={mode === 'encode' ? 'Text to encode' : 'Encoded text to decode'} summary={`${input.length.toLocaleString('en-IN')} characters`} openAlways openOnDesktop rememberAs="url-input">
          <label className="block text-xs font-semibold text-slate-700">{mode === 'encode' ? 'Text or link' : 'Encoded text or link'}
            <textarea value={input} onChange={(event) => setInput(event.target.value)} rows={7} spellCheck={false} className={`${fieldClass} resize-y font-mono text-xs leading-relaxed`} />
          </label>
        </MakerSection>
        <ToolNotes folded items={[
          'Everything is converted in this browser. Nothing is uploaded.',
          'Encoding twice turns % into %25. If a link shows %2520, it was encoded twice: decode it once.',
        ]} />
      </>}
      panel={(
        <ResultPanel status={output ? `${input.length.toLocaleString('en-IN')} → ${output.length.toLocaleString('en-IN')} characters` : ''} error={error || undefined}>
          <OutputBox value={output} label="Result" placeholder="Type some text to see the result." />
          <div className="flex flex-wrap gap-2">
            <CopyMain text={output} />
            <button type="button" onClick={() => { setInput(output); setMode(mode === 'encode' ? 'decode' : 'encode'); }} disabled={!output} className={panelSecond} title="Use the result as the input and turn the direction round"><ArrowDownUp className="h-4 w-4" aria-hidden="true" />Swap</button>
          </div>
          {params && params.rows.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-700">Query parameters for <span className="break-all font-mono font-normal">{params.host}{params.path}</span></p>
              <table className="w-full table-fixed border-collapse text-xs">
                <thead><tr className="text-left text-slate-500"><th className="w-2/5 py-1 pr-2 font-semibold">Parameter</th><th className="py-1 font-semibold">Value</th></tr></thead>
                <tbody>{params.rows.map(([key, value], index) => <tr key={`${key}-${index}`} className="border-t border-slate-100"><td className="break-all py-1 pr-2 font-mono">{key}</td><td className="break-all py-1 font-mono">{value}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          <ConfirmButton label="Start again" onConfirm={() => { setInput(SAMPLE); setMode('encode'); setScope('full'); }} disabled={input === SAMPLE && mode === 'encode' && scope === 'full'} />
        </ResultPanel>
      )}
    />
  );
};

export default UrlEncoderDecoder;
