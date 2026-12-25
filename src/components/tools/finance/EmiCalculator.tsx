import React, { useMemo, useState } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { clearKept } from '../../../lib/persist/useKeptState';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ConfirmButton } from '../shared/ConfirmButton';
import { DevLayout, ResultPanel, panelMain } from '../devtools/DevLayout';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { InputGrid, NumberField, SelectField, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { fieldClass } from '../../common/FieldKit';
import { formatInr, parseAmount } from '../../../lib/finance/format';
import { NO_EXTRAS, adviseLoan, buildSchedule, durationText, hasExtras, monthLabel, parseExtras, yearlyRows, type ExtraInputs } from '../../../lib/finance/emiSchedule';
import EmiExtraPayments from './EmiExtraPayments';
import EmiAdvice from './EmiAdvice';
import EmiBalanceChart from './EmiBalanceChart';
import { Download } from 'lucide-react';
import { buildEmiSchedulePdf } from '../../../lib/finance/emiPdf';
import { generateFileName } from '../../../lib/pdf/naming';
import { pdfBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { toFile } from '../../../lib/share/shareFile';
import { ShareFileButton } from '../../common/ShareFileButton';

const noExtraInputs = (): ExtraInputs => ({ every: '', amount: '', start: '1', rows: [] });

const EmiCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [amount, setAmount] = useKeptState<string>('emi', 'amount', '2500000');
  const [rate, setRate] = useKeptState<string>('emi', 'rate', '8.5');
  const [tenure, setTenure] = useKeptState<string>('emi', 'tenure', '20');
  const [unit, setUnit] = useKeptState<string>('emi', 'unit', 'years');
  const [extraInputs, setExtraInputs] = useState<ExtraInputs>(noExtraInputs);
  const [view, setView] = useKeptState<'yearly' | 'monthly'>('emi', 'view', 'yearly');
  const [startMonth, setStartMonth] = useState('');

  const principal = parseAmount(amount);
  const annualRate = parseAmount(rate);
  const months = Math.round(parseAmount(tenure) * (unit === 'years' ? 12 : 1));
  const valid = principal > 0 && months > 0 && months <= 1200;
  const extras = useMemo(() => parseExtras(extraInputs), [extraInputs]);

  const plain = useMemo(() => (valid ? buildSchedule(principal, annualRate, months, NO_EXTRAS) : null), [valid, principal, annualRate, months]);
  const result = useMemo(() => (valid ? buildSchedule(principal, annualRate, months, extras) : null), [valid, principal, annualRate, months, extras]);
  const advice = useMemo(() => (valid && annualRate > 0 ? adviseLoan(principal, annualRate, months) : null), [valid, principal, annualRate, months]);
  const lateRows = result ? extras.oneTime.filter((item) => item.month > result.months) : [];
  const extraOn = hasExtras(extras);

  const makeSchedule = async (): Promise<{ blob: Blob; name: string } | null> => {
    if (!result) return null;
    const bytes = await buildEmiSchedulePdf({ schedule: result, principal, annualRate, startMonth });
    return { blob: pdfBlob(bytes), name: generateFileName('emi-schedule', 'pdf', { details: `${result.months}months` }) };
  };
  const saveSchedule = async () => {
    const made = await makeSchedule();
    if (made) saveBlob(made.blob, made.name);
  };

  const monthlyHead = extraOn ? ['Month', 'EMI', 'Principal', 'Interest', 'Extra payment', 'Balance'] : ['Month', 'EMI', 'Principal', 'Interest', 'Balance'];

  // Quick start: a ready loan of each common kind. It shows as chosen only while the four numbers still match.
  const starters = STARTERS.emi;
  const activeStarter = starters.find((item) => item.amount === amount && item.rate === rate && item.tenure === tenure && item.unit === unit)?.id ?? '';
  const pickStarter = (id: string) => { const item = starters.find((entry) => entry.id === id); if (item) { setAmount(item.amount); setRate(item.rate); setTenure(item.tenure); setUnit(item.unit); } };
  const untouched = activeStarter === 'home' && !extraOn && startMonth === '';

  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="emi-start">
          <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={2} title="Your loan" summary={valid ? `${formatInr(principal)} · ${rate}% · ${tenure} ${unit}` : 'Not added yet'} openAlways openOnDesktop rememberAs="emi-loan">
          <InputGrid>
            <NumberField label="Loan amount" prefix="₹" value={amount} onChange={setAmount} words />
            <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} />
            <NumberField label="Loan tenure" value={tenure} onChange={setTenure} />
            <SelectField label="Tenure in" value={unit} onChange={setUnit} options={[{ value: 'years', label: 'Years' }, { value: 'months', label: 'Months' }]} />
            <label className="block text-xs font-semibold text-slate-700">
              Month of the first EMI (optional)
              <input type="month" value={startMonth} onChange={(event) => setStartMonth(event.target.value)} className={fieldClass} />
              <span className="mt-1.5 block font-normal text-slate-500">Adds real month names to the monthly table.</span>
            </label>
          </InputGrid>
          {months > 1200 && <p role="alert" className="mt-2 text-xs text-rose-800">Choose a tenure of 100 years or less.</p>}
        </MakerSection>
        <MakerSection step={3} title="Extra payments (optional)" summary={extraOn ? 'Extra payments added' : 'None added'} rememberAs="emi-extra">
          {valid ? <EmiExtraPayments bare value={extraInputs} onChange={setExtraInputs} tenureMonths={months} /> : <p className="text-xs text-slate-500">Enter the loan first.</p>}
          {lateRows.length > 0 && <p role="status" className="mt-2 text-xs text-amber-800">{lateRows.length === 1 ? 'One extra payment is' : `${lateRows.length} extra payments are`} planned after the loan has already ended (month {lateRows.map((item) => item.month).join(', ')}), so it is left out.</p>}
        </MakerSection>
        {result && (
          <MakerSection step={4} title="Repayment table" summary={view === 'yearly' ? 'Year-wise' : 'Month-wise'} openOnDesktop rememberAs="emi-table">
            <EmiBalanceChart principal={principal} years={yearlyRows(result.rows)} />
            <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Choose the repayment table">
              {(['yearly', 'monthly'] as const).map((mode) => (
                <button key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)} className={`min-h-10 rounded-lg border px-4 text-xs font-semibold ${view === mode ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}>
                  {mode === 'yearly' ? 'Year-wise' : 'Month-wise'}
                </button>
              ))}
            </div>
            {view === 'yearly' ? (
              <SimpleTable
                caption="Year-wise loan repayment"
                head={extraOn ? ['Year', 'Principal paid', 'Interest paid', 'Of which extra', 'Balance'] : ['Year', 'Principal paid', 'Interest paid', 'Balance']}
                rows={yearlyRows(result.rows).map((row) => (extraOn
                  ? [String(row.year), formatInr(row.principal), formatInr(row.interest), formatInr(row.extra), formatInr(row.balance)]
                  : [String(row.year), formatInr(row.principal), formatInr(row.interest), formatInr(row.balance)]))}
              />
            ) : (
              <SimpleTable
                caption="Month-wise loan repayment"
                head={monthlyHead}
                rows={result.rows.map((row) => (extraOn
                  ? [monthLabel(startMonth, row.month), formatInr(row.emi), formatInr(row.principal), formatInr(row.interest), row.extra > 0 ? formatInr(row.extra) : '-', formatInr(row.balance)]
                  : [monthLabel(startMonth, row.month), formatInr(row.emi), formatInr(row.principal), formatInr(row.interest), formatInr(row.balance)]))}
              />
            )}
          </MakerSection>
        )}
        {advice && (
          <MakerSection step={5} title="Ways to pay less interest" summary="Shorter loans and small extra payments, compared" openOnDesktop rememberAs="emi-advice">
            <EmiAdvice bare advice={advice} tenureMonths={months} principal={principal} />
          </MakerSection>
        )}
        <ToolNotes folded items={[
          'Results are estimates for planning, not financial, tax or legal advice. Your lender may round the EMI or count interest a little differently.',
          'What you type and choose is saved in this browser only, so a refresh keeps it. Start again clears it.',
          'Everything is worked out in this browser. Nothing is sent anywhere.',
        ]} />
      </>}
      panel={(
        <ResultPanel title="Live result" status={result ? `${durationText(result.months)}` : undefined} error={months > 1200 ? 'Choose a tenure of 100 years or less.' : undefined}>
          {result && plain ? (
            <StatGrid>
              <Stat label="Monthly EMI" value={formatInr(result.emi)} tone="strong" />
              <Stat label="Total interest" value={formatInr(result.totalInterest)} />
              <Stat label="Total payment" value={formatInr(result.totalPaid)} />
              <Stat label="Interest as share of payment" value={`${((result.totalInterest / result.totalPaid) * 100).toFixed(1)}%`} />
              {extraOn && <Stat tone="good" label="Loan ends in" value={`${durationText(result.months)} (${durationText(plain.months - result.months)} earlier)`} />}
              {extraOn && <Stat tone="good" label="Interest saved by extra payments" value={formatInr(plain.totalInterest - result.totalInterest)} />}
              {extraOn && <Stat label="Extra money you pay in" value={formatInr(result.totalExtra)} />}
            </StatGrid>
          ) : <p className="text-xs text-slate-500">Enter a loan amount and tenure to see the EMI.</p>}
          {result && (
            <div className="flex gap-2 print:hidden">
              <button type="button" onClick={saveSchedule} className={panelMain}>
                <Download className="h-4 w-4" aria-hidden="true" /> Payment schedule (PDF)
              </button>
              <ShareFileButton label="Share schedule" getFile={async () => { const made = await makeSchedule(); return made ? toFile(made.blob, made.name) : null; }} />
            </div>
          )}
          <div className="flex justify-end"><ConfirmButton label="Start again" onConfirm={onStartAgain} disabled={untouched} /></div>
        </ResultPanel>
      )}
    />
  );
};

export const EmiCalculator: React.FC = () => {
  const [round, setRound] = useState(0);
  return <EmiCalculatorInner key={round} onStartAgain={() => { clearKept('emi'); setRound((n) => n + 1); }} />;
};
export default EmiCalculator;
