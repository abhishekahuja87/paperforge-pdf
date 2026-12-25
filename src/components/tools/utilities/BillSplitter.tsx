import React, { useMemo, useState } from 'react';
import { InputGrid, NumberField, ResultActions, SelectField, Stat, StatGrid } from '../../common/CalcKit';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { clearGroupSettle, useGroupSettle } from './GroupSettle';
import { parseAmount } from '../../../lib/finance/format';
import { splitBill } from '../../../lib/utilities/more';
import { formatMoney } from '../../../lib/settle/settle';
import { ShareLinkBar } from '../../common/ShareLinkBar';


/** Plain number with the optional sign typed by the visitor; amounts here are in whole units, so scale to hundredths. */
const money = (value: number, sign: string) => formatMoney(Math.round(value * 100), sign);


const BillSplitterInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [mode, setMode] = useState<'equal' | 'group'>('equal');
  const group = useGroupSettle();
  const [total, setTotal] = useState('2450');
  const [tip, setTip] = useState('10');
  const [people, setPeople] = useState('4');
  const [round, setRound] = useState('0');
  const [sign, setSign] = useState('');
  const result = useMemo(() => {
    const t = parseAmount(total);
    const n = Math.floor(parseAmount(people));
    if (t <= 0 || n < 1 || n > 1000) return null;
    const base = splitBill(t, parseAmount(tip), n);
    const step = Number(round);
    const each = step > 0 ? Math.ceil(base.perPerson / step) * step : base.perPerson;
    return { ...base, each, collected: each * n, extra: each * n - base.grand, n };
  }, [total, tip, people, round]);
  const summary = result ? `Bill ${money(parseAmount(total), sign)} plus ${tip}% tip = ${money(result.grand, sign)}; ${result.n} people pay ${money(result.each, sign)} each. mydailyutils.in` : '';
  const quick = useValueStarters(STARTERS.bill, { mode, total, tip, people, round }, { mode: (v: string) => setMode(v === 'group' ? 'group' : 'equal'), total: setTotal, tip: setTip, people: setPeople, round: setRound });
  const isGroup = mode === 'group';
  const changed = !quick.untouched || sign !== '' || group.hasData || group.names.join() !== 'Asha,Ben,Chen';
  const modeChoice = (
    <div className="mb-3"><ChoiceButtons label="How to split" value={mode} onChange={(v) => setMode(v === 'group' ? 'group' : 'equal')} options={[{ value: 'equal', label: 'Equal split' }, { value: 'group', label: 'Group settle-up (uneven)' }]} /></div>
  );

  return (
    <>
      <DevLayout
        options={<>
          <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="bill-start" />
          {isGroup ? (<>
            <MakerSection step={2} title="What was paid, and who shared it" summary={`${group.expenseCount} ${group.expenseCount === 1 ? 'expense' : 'expenses'} · ${group.total}`} openAlways openOnDesktop rememberAs="bill-expenses">
              {modeChoice}
              {group.expenses}
            </MakerSection>
            <MakerSection step={3} title="Who is in the group" summary={group.names.join(', ')} openOnDesktop rememberAs="bill-people">
              {group.people}
            </MakerSection>
            {group.balances && (
              <MakerSection step={4} title="What each person paid and owes" summary={`${group.names.length} people`} openOnDesktop rememberAs="bill-balances">
                {group.balances}
              </MakerSection>
            )}
          </>) : (
            <MakerSection step={2} title="The bill" summary={`${money(parseAmount(total), sign)} · ${tip}% tip · ${people} people`} openAlways openOnDesktop rememberAs="bill-equal">
              {modeChoice}
              <InputGrid>
                <NumberField label="Bill amount" value={total} onChange={setTotal} />
                <NumberField label="Tip or service charge" suffix="%" value={tip} onChange={setTip} hint="Set 0 if service charge is already on the bill" />
                <NumberField label="Number of people" value={people} onChange={setPeople} step="1" />
                <SelectField label="Round each share up to" value={round} onChange={setRound} options={[
                  { value: '0', label: 'Exact amount' }, { value: '1', label: 'Next whole number' }, { value: '5', label: 'Next multiple of 5' }, { value: '10', label: 'Next multiple of 10' },
                ]} />
                <label className="block text-xs font-semibold text-slate-700">Currency sign (optional)
                  <input value={sign} onChange={(event) => setSign(event.target.value)} maxLength={6} placeholder="Leave empty for plain numbers" className={fieldClass} />
                </label>
              </InputGrid>
            </MakerSection>
          )}
          <ToolNotes folded items={[
            'Equal split: everyone pays the same share. If people ordered or paid for different things, use Group settle-up.',
            'Group settle-up works out the fewest payments that make everyone even. Unequal shares let one person take a bigger portion of an expense.',
            'The group (names and expenses) is kept in this browser only, so you can come back to it during a trip. Start again clears it.',
            'Everything is worked out in this browser. Nothing is sent anywhere.',
          ]} />
        </>}
        panel={(
          <ResultPanel title={isGroup ? 'Who pays whom' : 'Live result'}>
            {isGroup ? group.panel : result ? (
              <div className="space-y-3 [&>*]:mt-0">
                <StatGrid>
                  <Stat label="Each person pays" value={money(result.each, sign)} tone="strong" />
                  <Stat label="Tip / service charge" value={money(result.tip, sign)} />
                  <Stat label="Total with tip" value={money(result.grand, sign)} tone="good" />
                  {result.extra > 0.004 && <Stat label="Extra collected by rounding" value={money(result.extra, sign)} />}
                </StatGrid>
                <ResultActions summary={summary} />
              </div>
            ) : <p className="text-xs text-slate-500">Enter a bill amount and 1 to 1000 people.</p>}
            <StartAgainRow onStartAgain={() => { clearGroupSettle(); onStartAgain(); }} disabled={!changed} />
          </ResultPanel>
        )}
      />
      {!isGroup && <ShareLinkBar />}
    </>
  );
};

export const BillSplitter = withStartAgain(null, BillSplitterInner);
export default BillSplitter;
