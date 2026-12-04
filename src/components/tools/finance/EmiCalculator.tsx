import React, { useMemo, useState } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { KEPT_NOTE, withKept } from '../../../components/common/KeptTool';
import { CalcFooter, InputGrid, NumberField, SelectField, SimpleTable, Stat, StatGrid } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { MainActionButton } from '../../common/MainActionButton';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { joinSummary } from '../../../lib/ui/summary';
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

const EmiCalculatorInner: React.FC<{ clearSaved?: React.ReactNode }> = ({ clearSaved }) => {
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
  const table = (tall: boolean) => (result && (view === 'yearly' ? (
    <SimpleTable
      tall={tall}
      caption="Year-wise loan repayment"
      head={extraOn ? ['Year', 'Principal paid', 'Interest paid', 'Of which extra', 'Balance'] : ['Year', 'Principal paid', 'Interest paid', 'Balance']}
      rows={yearlyRows(result.rows).map((row) => (extraOn
        ? [String(row.year), formatInr(row.principal), formatInr(row.interest), formatInr(row.extra), formatInr(row.balance)]
        : [String(row.year), formatInr(row.principal), formatInr(row.interest), formatInr(row.balance)]))}
    />
  ) : (
    <SimpleTable
      tall={tall}
      caption="Month-wise loan repayment"
      head={monthlyHead}
      rows={result.rows.map((row) => (extraOn
        ? [monthLabel(startMonth, row.month), formatInr(row.emi), formatInr(row.principal), formatInr(row.interest), row.extra > 0 ? formatInr(row.extra) : '-', formatInr(row.balance)]
        : [monthLabel(startMonth, row.month), formatInr(row.emi), formatInr(row.principal), formatInr(row.interest), formatInr(row.balance)]))}
    />
  )));
  const stats = result && plain && (
    <StatGrid>
      <Stat label="Monthly EMI" value={formatInr(result.emi)} tone="strong" />
      <Stat label="Total interest" value={formatInr(result.totalInterest)} />
      <Stat label="Total payment" value={formatInr(result.totalPaid)} />
      <Stat label="Interest as share of payment" value={`${((result.totalInterest / result.totalPaid) * 100).toFixed(1)}%`} />
      {extraOn && <Stat tone="good" label="Loan ends in" value={`${durationText(result.months)} (${durationText(plain.months - result.months)} earlier)`} />}
      {extraOn && <Stat tone="good" label="Interest saved by extra payments" value={formatInr(plain.totalInterest - result.totalInterest)} />}
      {extraOn && <Stat label="Extra money you pay in" value={formatInr(result.totalExtra)} />}
    </StatGrid>
  );
  const extraSummary = extraOn
    ? joinSummary(extras.repeat && `${formatInr(extras.repeat.amount)} every ${extras.repeat.every === 1 ? 'month' : `${extras.repeat.every} months`}`, extras.oneTime.length > 0 && `${extras.oneTime.length} one-time`)
    : 'Not added yet';

  // Same layout as the developer and student tools: numbered sections on the left, the EMI and the schedule file in a
  // sticky panel on the right. On a phone the loan comes first and only Your loan starts open.
  return (
    <DevLayout
      options={(
        <>
          <MakerSection step={1} title="Your loan" summary={joinSummary(principal > 0 && formatInr(principal), rate && `${rate}%`, tenure && `${tenure} ${unit === 'years' ? 'years' : 'months'}`)} openAlways openOnDesktop rememberAs="emi-loan">
            <InputGrid>
              <NumberField label="Loan amount" prefix="₹" value={amount} onChange={setAmount} words />
              <NumberField label="Interest rate (per year)" suffix="%" value={rate} onChange={setRate} />
              <NumberField label="Loan tenure" value={tenure} onChange={setTenure} />
              <SelectField label="Tenure in" value={unit} onChange={setUnit} options={[{ value: 'years', label: 'Years' }, { value: 'months', label: 'Months' }]} />
              <label className="block text-xs font-semibold text-slate-700">
                Month of the first EMI (optional)
                <input type="month" value={startMonth} onChange={(event) => setStartMonth(event.target.value)} className={fieldClass} />
                <span className="mt-1 block font-normal text-slate-500">Adds real month names to the monthly table.</span>
              </label>
            </InputGrid>
            {months > 1200 && <p role="alert" className="mt-2 text-xs text-rose-800">Choose a tenure of 100 years or less.</p>}
          </MakerSection>
          {valid && (
            <MakerSection step={2} title="Extra payments (optional)" summary={extraSummary} openOnDesktop rememberAs="emi-extra">
              <EmiExtraPayments value={extraInputs} onChange={setExtraInputs} tenureMonths={months} bare />
              {lateRows.length > 0 && <p role="status" className="mt-2 text-xs text-amber-800">{lateRows.length === 1 ? 'One extra payment is' : `${lateRows.length} extra payments are`} planned after the loan has already ended (month {lateRows.map((item) => item.month).join(', ')}), so {lateRows.length === 1 ? 'it is' : 'they are'} not counted.</p>}
            </MakerSection>
          )}
          {result && plain && (
            <MakerSection step={3} title="Repayment year by year" summary={view === 'yearly' ? 'Year-wise' : 'Month-wise'} openOnDesktop rememberAs="emi-table">
              <EmiBalanceChart principal={principal} years={yearlyRows(result.rows)} />
              <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Choose the repayment table">
                {(['yearly', 'monthly'] as const).map((mode) => (
                  <button key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)} className={`min-h-10 rounded-lg border px-4 py-2 text-xs font-bold ${view === mode ? 'border-orange-700 bg-orange-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                    {mode === 'yearly' ? 'Year-wise' : 'Month-wise'}
                  </button>
                ))}
              </div>
              {table(false)}
            </MakerSection>
          )}
          {result && plain && advice && (
            <MakerSection step={4} title="Ways to pay less interest" summary="Shorter time · Extra payments · Borrow less · Lower rate" openOnDesktop rememberAs="emi-advice">
              <EmiAdvice advice={advice} tenureMonths={months} principal={principal} bare />
            </MakerSection>
          )}
          <ToolNotes folded items={[KEPT_NOTE]} />
        </>
      )}
      panel={(
        <ResultPanel
          large={result && plain ? <div className="rounded-xl bg-white p-3">{stats}{table(true)}</div> : undefined}
          largeTitle={view === 'yearly' ? 'Year-wise loan repayment' : 'Month-wise loan repayment'}
          actions={result && plain ? (
            <>
              <MainActionButton onClick={() => void saveSchedule()}><Download className="h-5 w-5" aria-hidden="true" />Save payment schedule (PDF)</MainActionButton>
              <ShareFileButton label="Share schedule" getFile={async () => { const made = await makeSchedule(); return made ? toFile(made.blob, made.name) : null; }} />
            </>
          ) : undefined}
          extras={<>{clearSaved && <div className="flex flex-wrap gap-2 print:hidden">{clearSaved}</div>}<CalcFooter /></>}
        >
          {stats || <p className="text-xs text-slate-500">Enter a loan amount and tenure to see the EMI.</p>}
        </ResultPanel>
      )}
    />
  );
};

export const EmiCalculator = withKept('emi', EmiCalculatorInner, { inPanel: true });
export default EmiCalculator;
