import React, { useMemo, useState } from 'react';
import { InputGrid, NumberField, ResultActions, SelectField, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { parseAmount } from '../../../lib/finance/format';
import { BARS, PERCENT_ROWS, brzycki, epley, estimateOneRepMax, formatWeight, plateLoad, type WeightUnit } from '../../../lib/fitness/strength';

const plateText = (perSide: Array<[number, number]>, unit: WeightUnit): string => (perSide.length ? perSide.map(([plate, count]) => `${count} × ${formatWeight(plate)} ${unit}`).join(' + ') : 'Just the bar');

const OneRepMaxInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [weight, setWeight] = useState('80');
  const [reps, setReps] = useState('6');
  const [barId, setBarId] = useState('olympic');
  const [target, setTarget] = useState('100');

  const bar = (BARS[unit].find((entry) => entry.id === barId) ?? BARS[unit][0]).weight;
  const result = useMemo(() => {
    const w = parseAmount(weight);
    const r = Math.round(parseAmount(reps));
    if (w <= 0 || r < 1 || r > 30) return null;
    const one = estimateOneRepMax(w, r);
    return { one, epley: epley(w, r), brzycki: r < 37 ? brzycki(w, r) : one, rows: PERCENT_ROWS.map((row) => ({ ...row, load: one * row.percent / 100 })) };
  }, [weight, reps]);

  const loadFor = (value: number) => plateLoad(value, bar, unit);
  const targetLoad = useMemo(() => {
    const t = parseAmount(target);
    return t > 0 ? plateLoad(t, bar, unit) : null;
  }, [target, bar, unit]);

  const chooseUnit = (value: string) => { setUnit(value as WeightUnit); setBarId('olympic'); };
  const quick = useValueStarters(STARTERS.onerepmax, { unit, weight, reps, target }, { unit: chooseUnit, weight: setWeight, reps: setReps, target: setTarget });
  const summary = result ? `Estimated one-rep max ${formatWeight(result.one)} ${unit} from ${weight} ${unit} for ${reps} reps. mydailyutils.in` : '';
  const barLabel = BARS[unit].find((entry) => entry.id === barId)?.label ?? '';

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="orm-start" />
        <MakerSection step={2} title="Your set" summary={`${weight} ${unit} × ${reps} reps`} openAlways openOnDesktop rememberAs="orm-set">
          <div className="space-y-3">
            <ChoiceButtons label="Unit" value={unit} onChange={chooseUnit} options={[{ value: 'kg', label: 'Kilograms' }, { value: 'lb', label: 'Pounds' }]} />
            <InputGrid>
              <NumberField label="Weight you lifted" suffix={unit} value={weight} onChange={setWeight} />
              <NumberField label="Reps you did" value={reps} onChange={setReps} step="1" hint="Most accurate for 2 to 10 reps" />
            </InputGrid>
          </div>
        </MakerSection>
        <MakerSection step={3} title="Plate calculator" summary={`${target} ${unit} · ${barLabel}`} openOnDesktop rememberAs="orm-plates">
          <InputGrid>
            <NumberField label="Weight on the bar" suffix={unit} value={target} onChange={setTarget} />
            <SelectField label="Bar" value={barId} onChange={setBarId} options={BARS[unit].map((entry) => ({ value: entry.id, label: entry.label }))} />
          </InputGrid>
          {targetLoad && (
            <div className="mt-3 rounded-lg bg-slate-50 p-3" role="status">
              <p className="text-sm font-bold text-slate-900">Each side: {plateText(targetLoad.perSide, unit)}</p>
              <p className="mt-1 text-xs text-slate-600">
                {targetLoad.short > 0 ? `The bar will weigh ${formatWeight(targetLoad.loaded)} ${unit}, which is ${formatWeight(targetLoad.short)} ${unit} under your target, because the plates below do not add up to it. ` : `Total ${formatWeight(targetLoad.loaded)} ${unit} with the bar. `}
                Plates used: {unit === 'kg' ? '25, 20, 15, 10, 5, 2.5 and 1.25 kg' : '45, 35, 25, 10, 5 and 2.5 lb'}. Put the heaviest plates closest to you and use collars.
              </p>
            </div>
          )}
        </MakerSection>
        <MakerSection step={4} title="Training weights table" summary={`${PERCENT_ROWS.length} rows from ${PERCENT_ROWS[0]?.percent}% down`} openOnDesktop rememberAs="orm-table">
          {result ? (
            <SimpleTable
              caption="Training weights from your one-rep max"
              head={['Share of max', 'Weight', 'Usual reps', 'Plates each side']}
              rows={result.rows.map((row) => { const load = loadFor(row.load); return [`${row.percent}%`, `${formatWeight(load.loaded)} ${unit}`, row.reps, plateText(load.perSide, unit)]; })}
            />
          ) : <p className="text-xs text-slate-500">Enter your set in step 2 to fill the table.</p>}
        </MakerSection>
        <ToolNotes folded items={[
          'Your one-rep max is an estimate. Never test a true one-rep max alone or without a spotter or safety arms, and warm up first.',
          'The reps column is a rough guide. It differs between people and between lifts, and it is usually lower for leg and back lifts than for arm lifts.',
          'Nothing you type is saved or sent anywhere. Everything is worked out in this browser.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          {result ? (
            <div className="space-y-3 [&>*]:mt-0">
              <StatGrid>
                <Stat label="Estimated one-rep max" value={`${formatWeight(result.one)} ${unit}`} tone="strong" />
                <Stat label="Epley formula" value={`${formatWeight(result.epley)} ${unit}`} />
                <Stat label="Brzycki formula" value={`${formatWeight(result.brzycki)} ${unit}`} />
              </StatGrid>
              {targetLoad && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><span className="font-semibold">{target} {unit} on the bar:</span> {plateText(targetLoad.perSide, unit)} each side</p>}
              <ResultActions summary={summary} />
            </div>
          ) : <p role="status" className="text-xs text-slate-500">Enter the weight and between 1 and 30 reps to see your estimate.</p>}
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched && barId === 'olympic'} />
        </ResultPanel>
      )}
    />
  );
};

export const OneRepMax = withStartAgain(null, OneRepMaxInner);
export default OneRepMax;
