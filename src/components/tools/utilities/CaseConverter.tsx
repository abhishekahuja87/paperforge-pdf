import React, { useState } from 'react';
import { MakerSection } from '../../common/MakerSection';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { ChoiceButtons, CopyButton, fieldClass } from '../../common/FieldKit';
import { cleanupText, convertCase, type CaseStyle, type CleanupOp } from '../../../lib/utilities/text';

const STYLES: { value: CaseStyle; label: string }[] = [
  { value: 'upper', label: 'UPPERCASE' }, { value: 'lower', label: 'lowercase' }, { value: 'title', label: 'Title Case' }, { value: 'sentence', label: 'Sentence case' },
  { value: 'camel', label: 'camelCase' }, { value: 'pascal', label: 'PascalCase' }, { value: 'snake', label: 'snake_case' }, { value: 'kebab', label: 'kebab-case' },
  { value: 'slug', label: 'URL slug' }, { value: 'constant', label: 'CONSTANT_CASE' }, { value: 'dot', label: 'dot.case' },
  { value: 'toggle', label: 'tOGGLE cASE' }, { value: 'alternating', label: 'aLtErNaTiNg' },
];
const CLEANUPS: { value: CleanupOp; label: string }[] = [
  { value: 'trimSpaces', label: 'Remove extra spaces' }, { value: 'removeBreaks', label: 'Remove line breaks' },
  { value: 'sortLines', label: 'Sort lines A-Z' }, { value: 'dedupeLines', label: 'Remove duplicate lines' }, { value: 'reverseLines', label: 'Reverse line order' },
];

export const CaseConverter: React.FC = () => {
  const [text, setText] = useState('');
  const [style, setStyle] = useState<CaseStyle>('title');
  const output = convertCase(text, style);
  const apply = (op: CleanupOp) => setText((current) => cleanupText(current, op));
  return (
    // Same layout as the developer tools: the text and the case style on the left, the converted text on the right.
    <DevLayout
      options={<>
      <MakerSection step={1} title="Your text" summary={text ? `${text.length} characters` : 'Empty'} openAlways rememberAs="case-text">
      <label className="block text-xs font-semibold text-slate-700">
        Your text
        <textarea value={text} onChange={(event) => setText(event.target.value)} rows={6} placeholder="Type or paste your text here" className={`${fieldClass} resize-y font-normal`} />
      </label>
      <div className="mt-4 border-t border-slate-100 pt-3">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Clean up the input text</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {CLEANUPS.map((item) => (
            <button key={item.value} type="button" onClick={() => apply(item.value)} disabled={!text} className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{item.label}</button>
          ))}
        </div>
      </div>
      </MakerSection>
      <MakerSection step={2} title="Case style" summary={STYLES.find((item) => item.value === style)?.label} openAlways rememberAs="case-style">
      <ChoiceButtons label="Case style" value={style} onChange={(value) => setStyle(value as CaseStyle)} options={STYLES} />
      </MakerSection>
      </>}
      panel={
      <ResultPanel>
      <label className="block text-xs font-semibold text-slate-700">
        Result
        <textarea readOnly value={output} rows={10} className={`${fieldClass} resize-y bg-slate-50 font-normal`} />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton text={output} label="Copy result" />
        <button type="button" onClick={() => setText(output)} disabled={!text} className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Use result as input</button>
      </div>
      </ResultPanel>
      }
    />
  );
};

export default CaseConverter;
