import React, { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { SelectField, SimpleTable, Stat } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { CopyMain, DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { UNIT_CATEGORIES, convertUnit } from '../../../lib/utilities/units';
import { acceptNumber, useShared } from '../../../lib/shareState';

const shortLabel = (label: string) => label.match(/\(([^)]+)\)/)?.[1] ?? label;
const show = (value: number) => Number(value.toPrecision(10)).toLocaleString('en-IN', { maximumFractionDigits: 8 });

/** The page opens on the first Quick start (feet to centimetres). */
const FIRST = STARTERS.units[0]!.values;

const UnitConverterInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [categoryId, setCategoryId] = useState(FIRST.category);
  const category = UNIT_CATEGORIES.find((item) => item.id === categoryId) ?? UNIT_CATEGORIES[0];
  const [value, setValue] = useState(FIRST.value);
  useShared('Value', value, setValue, acceptNumber);
  const [from, setFrom] = useState(FIRST.from);
  const [to, setTo] = useState(FIRST.to);
  const quick = useValueStarters(STARTERS.units, { category: categoryId, from, to, value }, { category: setCategoryId, from: setFrom, to: setTo, value: setValue });

  const chooseCategory = (id: string) => {
    const next = UNIT_CATEGORIES.find((item) => item.id === id) ?? UNIT_CATEGORIES[0];
    setCategoryId(id);
    setFrom(next.units[0].id);
    setTo(next.units[1].id);
  };
  const swap = () => { setFrom(to); setTo(from); };

  const valid = value.trim() !== '' && Number.isFinite(Number(value));
  const result = useMemo(() => {
    if (!valid) return null;
    const converted = convertUnit(category, Number(value), from, to);
    return Number.isFinite(converted) ? converted : null;
  }, [category, value, from, to, valid]);

  const allRows = useMemo(() => {
    if (!valid) return [];
    return category.units.map((unit) => [unit.label, show(convertUnit(category, Number(value), from, unit.id))]);
  }, [category, value, from, valid]);

  const options = category.units.map((unit) => ({ value: unit.id, label: unit.label }));
  const toUnit = category.units.find((unit) => unit.id === to);
  const resultText = result === null ? '—' : `${show(result)} ${shortLabel(toUnit?.label ?? '')}`;

  const fromLabel = shortLabel(category.units.find((unit) => unit.id === from)?.label ?? '');

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="units-start" />
        <MakerSection step={2} title="Value and units" summary={`${category.label}: ${value || '0'} ${fromLabel} to ${shortLabel(toUnit?.label ?? '')}`} openAlways openOnDesktop rememberAs="units-value">
          <ChoiceButtons label="Unit type" value={categoryId} onChange={chooseCategory} options={UNIT_CATEGORIES.map((item) => ({ value: item.id, label: item.label }))} />
          <div className="mt-3 grid items-end gap-x-4 gap-y-3 sm:grid-cols-[1fr_1.4fr_auto_1.4fr]">
            <label className="block text-xs font-semibold text-slate-700">
              Value
              <input type="number" inputMode="decimal" step="any" value={value} onChange={(event) => setValue(event.target.value)} className={fieldClass} />
            </label>
            <SelectField label="From" value={from} onChange={setFrom} options={options} />
            <button type="button" onClick={swap} aria-label="Swap the two units" className="flex h-10 w-10 items-center justify-center justify-self-start rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 sm:justify-self-center">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <SelectField label="To" value={to} onChange={setTo} options={options} />
          </div>
        </MakerSection>
        {allRows.length > 0 && (
          <MakerSection step={3} title="The same value in every unit" summary={`${category.units.length} ${category.label.toLowerCase()} units`} openOnDesktop rememberAs="units-table">
            <SimpleTable caption={`${category.label}: the same value in every unit`} head={['Unit', `Value equal to ${value} ${fromLabel}`]} rows={allRows} />
          </MakerSection>
        )}
        <ToolNotes folded items={[
          'Data sizes use 1 KB = 1024 bytes, as most operating systems do.',
          'Local land units such as bigha, gaj, guntha and cent differ between states and are not included.',
          'Results are rounded to 10 significant figures.',
          'Nothing you type is saved or sent anywhere. Everything is worked out in this browser.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          <div aria-live="polite"><Stat label="Result" value={resultText} tone="strong" /></div>
          <div className="flex gap-2"><CopyMain text={result === null ? '' : resultText} label="Copy result" /></div>
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const UnitConverter = withStartAgain(null, UnitConverterInner);
export default UnitConverter;
