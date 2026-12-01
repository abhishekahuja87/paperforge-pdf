import React, { useMemo, useState } from 'react';
import { clearKept, useKeptState } from '../../../lib/persist/useKeptState';
import { RefreshCw } from 'lucide-react';
import { InputGrid, NumberField } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { ChoiceButtons } from '../../common/FieldKit';
import { Toggle } from '../../common/PanelKit';
import { loremParagraphs } from '../../../lib/utilities/dev';
import { englishParagraphs, randomCharacters, randomWords, type CharacterSets } from '../../../lib/utilities/randomText';
import { ConfirmButton } from '../shared/ConfirmButton';
import { CopyMain, DevLayout, OutputBox, ResultPanel, panelSecond } from '../devtools/DevLayout';

const clamp = (text: string, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(Number(text)) || min));
const SEPARATORS: Record<string, string> = { space: ' ', line: '\n', comma: ', ' };
const MODES = [{ value: 'lorem', label: 'Lorem ipsum' }, { value: 'english', label: 'Random sentences' }, { value: 'words', label: 'Random words' }, { value: 'characters', label: 'Random characters' }];

const LoremIpsumGeneratorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [mode, setMode] = useKeptState<string>('lorem', 'mode', 'lorem');
  const [paragraphs, setParagraphs] = useKeptState<string>('lorem', 'paragraphs', '3');
  const [sentences, setSentences] = useKeptState<string>('lorem', 'sentences', '4');
  const [startLorem, setStartLorem] = useKeptState<boolean>('lorem', 'startLorem', true);
  const [format, setFormat] = useKeptState<string>('lorem', 'format', 'text');
  const [wordCount, setWordCount] = useKeptState<string>('lorem', 'wordCount', '50');
  const [separator, setSeparator] = useKeptState<string>('lorem', 'separator', 'space');
  const [length, setLength] = useKeptState<string>('lorem', 'length', '32');
  const [sets, setSets] = useState<CharacterSets>({ lower: true, upper: true, digits: true, symbols: false });
  const [seed, setSeed] = useState(0);

  const text = useMemo(() => {
    void seed;
    if (mode === 'words') return randomWords(clamp(wordCount, 1, 1000)).join(SEPARATORS[separator] ?? ' ');
    if (mode === 'characters') return randomCharacters(clamp(length, 1, 2000), sets);
    const count = clamp(paragraphs, 1, 50);
    const per = clamp(sentences, 1, 20);
    const list = mode === 'english' ? englishParagraphs(count, per) : loremParagraphs(count, per, startLorem);
    return format === 'html' ? list.map((paragraph) => `<p>${paragraph}</p>`).join('\n') : list.join('\n\n');
  }, [mode, paragraphs, sentences, startLorem, format, wordCount, separator, length, sets, seed]);
  const words = text.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const paragraphMode = mode === 'lorem' || mode === 'english';
  const toggleSet = (key: keyof CharacterSets) => setSets((current) => ({ ...current, [key]: !current[key] }));
  const amount = paragraphMode ? `${clamp(paragraphs, 1, 50)} paragraphs × ${clamp(sentences, 1, 20)} sentences` : mode === 'words' ? `${clamp(wordCount, 1, 1000)} words` : `${clamp(length, 1, 2000)} characters`;
  const changed = mode !== 'lorem' || paragraphs !== '3' || sentences !== '4' || !startLorem || format !== 'text' || wordCount !== '50' || separator !== 'space' || length !== '32';

  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Type of text" summary={MODES.find((entry) => entry.value === mode)?.label} openAlways openOnDesktop rememberAs="lorem-type">
          <ChoiceButtons label="Type of text" value={mode} onChange={setMode} options={MODES} />
        </MakerSection>
        <MakerSection step={2} title="How much" summary={`${amount}${paragraphMode && format === 'html' ? ' · HTML' : ''}`} openAlways openOnDesktop rememberAs="lorem-amount">
          {paragraphMode && (
            <div className="space-y-3">
              <InputGrid>
                <NumberField label="Paragraphs (1 to 50)" value={paragraphs} onChange={setParagraphs} step="1" />
                <NumberField label="Sentences per paragraph (1 to 20)" value={sentences} onChange={setSentences} step="1" />
              </InputGrid>
              {mode === 'lorem' && <Toggle label="Start with “Lorem ipsum dolor sit amet”" checked={startLorem} onChange={setStartLorem} />}
              <ChoiceButtons label="Output format" value={format} onChange={setFormat} options={[{ value: 'text', label: 'Plain text' }, { value: 'html', label: 'HTML paragraphs' }]} />
            </div>
          )}
          {mode === 'words' && (
            <div className="space-y-3">
              <InputGrid><NumberField label="Number of words (1 to 1000)" value={wordCount} onChange={setWordCount} step="1" /></InputGrid>
              <ChoiceButtons label="Separator" value={separator} onChange={setSeparator} options={[{ value: 'space', label: 'Spaces' }, { value: 'line', label: 'New lines' }, { value: 'comma', label: 'Commas' }]} />
            </div>
          )}
          {mode === 'characters' && (
            <div className="space-y-3">
              <InputGrid><NumberField label="Length (1 to 2000)" value={length} onChange={setLength} step="1" /></InputGrid>
              <div className="grid gap-2 sm:grid-cols-4">
                {([['lower', 'a-z'], ['upper', 'A-Z'], ['digits', '0-9'], ['symbols', '!@#$']] as const).map(([key, label]) => <Toggle key={key} label={label} checked={sets[key]} onChange={() => toggleSet(key)} />)}
              </div>
            </div>
          )}
        </MakerSection>
        <ToolNotes folded items={[
          'The text is made in this browser. It is only for layouts, mock-ups and test data and has no meaning.',
          'Random characters are not secure. Use the password generator for passwords.',
          'Your choices are kept in this browser for next time.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Generated text" status={mode === 'characters' ? `${text.length} characters` : `${words} words`} error={text === '' && mode === 'characters' ? 'Tick at least one set of characters.' : undefined}>
          <OutputBox value={text} label="Generated text" mono={mode === 'characters'} tall />
          <div className="flex flex-wrap gap-2">
            <CopyMain text={text} />
            <button type="button" onClick={() => setSeed((current) => current + 1)} className={panelSecond}><RefreshCw className="h-4 w-4" aria-hidden="true" />New</button>
          </div>
          <ConfirmButton label="Start again" onConfirm={onStartAgain} disabled={!changed} />
        </ResultPanel>
      )}
    />
  );
};

/** Start again clears what was kept in this browser and rebuilds the tool from its first settings. */
export const LoremIpsumGenerator: React.FC = () => {
  const [round, setRound] = useState(0);
  return <LoremIpsumGeneratorInner key={round} onStartAgain={() => { clearKept('lorem'); setRound((n) => n + 1); }} />;
};
export default LoremIpsumGenerator;
