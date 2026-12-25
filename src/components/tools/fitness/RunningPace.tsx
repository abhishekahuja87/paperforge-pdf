import React, { useMemo } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, ResultActions, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { ChoiceButtons } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { parseAmount } from '../../../lib/finance/format';
import { RACES, formatClock, fromKm, paceSeconds, riegel, speed, splits, toKm, toSeconds, type DistanceUnit } from '../../../lib/fitness/running';

type Mode = 'pace' | 'time' | 'distance';
const MODES: Array<{ id: Mode; label: string }> = [{ id: 'pace', label: 'Find my pace' }, { id: 'time', label: 'Find my finish time' }, { id: 'distance', label: 'Find the distance' }];

const num = (text: string): number => Math.max(0, parseAmount(text));

const RunningPaceInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [mode, setMode] = useKeptState<Mode>('pace', 'mode', 'pace');
  const [unit, setUnit] = useKeptState<DistanceUnit>('pace', 'unit', 'km');
  const [distance, setDistance] = useKeptState<string>('pace', 'distance', '5');
  const [h, setH] = useKeptState<string>('pace', 'h', '0');
  const [m, setM] = useKeptState<string>('pace', 'm', '30');
  const [s, setS] = useKeptState<string>('pace', 's', '0');
  const [pm, setPm] = useKeptState<string>('pace', 'pm', '6');
  const [ps, setPs] = useKeptState<string>('pace', 'ps', '0');

  const result = useMemo(() => {
    const total = toSeconds(num(h), num(m), num(s));
    const paceSec = num(pm) * 60 + num(ps);
    let km = toKm(num(distance), unit);
    let seconds = total;
    if (mode === 'time') { if (km <= 0 || paceSec <= 0) return null; seconds = paceSec * fromKm(km, unit); }
    else if (mode === 'distance') { if (total <= 0 || paceSec <= 0) return null; km = toKm(total / paceSec, unit); seconds = total; }
    else if (km <= 0 || total <= 0) return null;
    return { km, seconds, pace: paceSeconds(seconds, km, unit), speed: speed(seconds, km, unit) };
  }, [mode, unit, distance, h, m, s, pm, ps]);

  const predictions = useMemo(() => (result && result.km >= 1.5 && result.km <= 50 ? RACES.map((race) => ({ race, seconds: riegel(result.seconds, result.km, race.km) })) : []), [result]);
  const summary = result ? `${formatClock(result.seconds)} for ${fromKm(result.km, unit).toFixed(2)} ${unit}: pace ${formatClock(result.pace)} per ${unit}, ${result.speed.toFixed(2)} ${unit}/h. mydailyutils.in` : '';
  const timeInputs = (
    <>
      <NumberField label="Hours" value={h} onChange={setH} step="1" />
      <NumberField label="Minutes" value={m} onChange={setM} step="1" />
      <NumberField label="Seconds" value={s} onChange={setS} step="1" />
    </>
  );

  const quick = useValueStarters(STARTERS.pace, { mode, unit, distance, h, m, s, pm, ps }, { mode: (v) => setMode(v as Mode), unit: (v) => setUnit(v as DistanceUnit), distance: setDistance, h: setH, m: setM, s: setS, pm: setPm, ps: setPs });
  const pad = (n: string) => n.padStart(2, '0');
  const inputSummary = [
    mode !== 'distance' ? `${distance} ${unit}` : '',
    mode !== 'time' ? `${num(h) ? `${h}:${pad(m)}` : m}:${pad(s)} time` : '',
    mode !== 'pace' ? `${pm}:${pad(ps)} per ${unit}` : '',
  ].filter(Boolean).join(' · ');

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="pace-start" />
        <MakerSection step={2} title="Your run" summary={`${MODES.find((entry) => entry.id === mode)?.label} · ${inputSummary}`} openAlways openOnDesktop rememberAs="pace-run">
          <div className="space-y-3">
            <ChoiceButtons label="What to work out" value={mode} onChange={(v) => setMode(v as Mode)} options={MODES.map((entry) => ({ value: entry.id, label: entry.label }))} />
            <ChoiceButtons label="Unit" value={unit} onChange={(v) => setUnit(v as DistanceUnit)} options={[{ value: 'km', label: 'Kilometres' }, { value: 'mi', label: 'Miles' }]} />
            {mode !== 'distance' && (
              <div>
                <NumberField label={`Distance (${unit})`} value={distance} onChange={setDistance} />
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Common distances">
                  {RACES.map((race) => <button key={race.id} type="button" onClick={() => setDistance(String(Math.round(fromKm(race.km, unit) * 100) / 100))} className="min-h-10 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">{race.label}</button>)}
                </div>
              </div>
            )}
            {mode !== 'time' && <div><p className="text-xs font-semibold text-slate-700">Time</p><InputGrid>{timeInputs}</InputGrid></div>}
            {mode !== 'pace' && <div><p className="text-xs font-semibold text-slate-700">Pace per {unit}</p><InputGrid><NumberField label="Minutes" value={pm} onChange={setPm} step="1" /><NumberField label="Seconds" value={ps} onChange={setPs} step="1" /></InputGrid></div>}
          </div>
        </MakerSection>
        <MakerSection step={3} title="Race predictions and splits" summary={result ? `${predictions.length} races · ${Math.min(60, splits(result.seconds, result.km, unit).length)} splits` : 'Not added yet'} openOnDesktop rememberAs="pace-tables">
          {result ? (
            <div className="space-y-3 [&>*]:mt-0">
              {predictions.length > 0 && (
                <SimpleTable caption="Race times predicted from this run" head={['Race', 'Predicted time', `Pace per ${unit}`]}
                  rows={predictions.map(({ race, seconds }) => [race.label, formatClock(seconds), formatClock(paceSeconds(seconds, race.km, unit))])} />
              )}
              <SimpleTable caption={`Split times at an even pace, per ${unit}`} head={[unit === 'km' ? 'Kilometre' : 'Mile', 'Time so far']}
                rows={splits(result.seconds, result.km, unit).slice(0, 60).map((split) => [split.label, formatClock(split.elapsed)])} />
            </div>
          ) : <p className="text-xs text-slate-500">Fill in step 2 to see the tables.</p>}
        </MakerSection>
        <ToolNotes folded items={calcNotes('Predicted times use the Riegel formula. They assume you train for the longer distance, so treat them as a guide and not a promise.').filter((line) => !line.startsWith('Results are estimates for planning'))} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          {result ? (
            <div className="space-y-3 [&>*]:mt-0">
              <StatGrid>
                <Stat label={`Pace per ${unit}`} value={formatClock(result.pace)} tone="strong" />
                <Stat label="Finish time" value={formatClock(result.seconds)} />
                <Stat label="Distance" value={`${fromKm(result.km, unit).toFixed(2)} ${unit}`} />
                <Stat label="Speed" value={`${result.speed.toFixed(2)} ${unit}/h`} />
              </StatGrid>
              <ResultActions summary={summary} />
            </div>
          ) : <p role="status" className="text-xs text-slate-500">Fill in step 2 to see your pace, speed and split times.</p>}
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const RunningPace = withStartAgain('pace', RunningPaceInner);
export default RunningPace;
