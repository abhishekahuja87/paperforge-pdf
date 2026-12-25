import React, { useMemo } from 'react';
import { useKeptState } from '../../../lib/persist/useKeptState';
import { InputGrid, NumberField, ResultActions, Stat, StatGrid } from '../../common/CalcKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { QuickStartStep, StartAgainRow, calcNotes, useValueStarters, withStartAgain } from '../finance/CalcShell';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { ChoiceButtons } from '../../common/FieldKit';
import { formatInrPaise, parseAmount } from '../../../lib/finance/format';

const DiscountCalculatorInner: React.FC<{ onStartAgain: () => void }> = ({ onStartAgain }) => {
  const [mode, setMode] = useKeptState<string>('discount', 'mode', 'price');
  const [price, setPrice] = useKeptState<string>('discount', 'price', '2499');
  const [discount, setDiscount] = useKeptState<string>('discount', 'discount', '30');
  const [extra, setExtra] = useKeptState<string>('discount', 'extra', '0');
  const [gst, setGst] = useKeptState<string>('discount', 'gst', '0');
  const [sale, setSale] = useKeptState<string>('discount', 'sale', '1749');

  const forward = useMemo(() => {
    const p = parseAmount(price);
    const d = parseAmount(discount);
    const e = parseAmount(extra);
    const g = parseAmount(gst);
    if (p <= 0 || d < 0 || d > 100 || e < 0 || e > 100 || g < 0) return null;
    const afterFirst = p * (1 - d / 100);
    const final = afterFirst * (1 - e / 100);
    const tax = (final * g) / 100;
    return { final, saved: p - final, effective: ((p - final) / p) * 100, afterFirst, tax, payable: final + tax };
  }, [price, discount, extra, gst]);

  const reverse = useMemo(() => {
    const s = parseAmount(sale);
    const d = parseAmount(discount);
    if (s <= 0 || d < 0 || d >= 100) return null;
    const original = s / (1 - d / 100);
    return { original, saved: original - s };
  }, [sale, discount]);

  const summary = mode === 'price' && forward
    ? `Original ${formatInrPaise(parseAmount(price))}, ${discount}% off${parseAmount(extra) > 0 ? ` and ${extra}% extra` : ''}: you pay ${formatInrPaise(forward.final)}${parseAmount(gst) > 0 ? ` (${formatInrPaise(forward.payable)} with ${gst}% GST)` : ''} and save ${formatInrPaise(forward.saved)}. mydailyutils.in`
    : reverse ? `A sale price of ${formatInrPaise(parseAmount(sale))} after ${discount}% off means an original price of ${formatInrPaise(reverse.original)}. mydailyutils.in` : '';

  const quick = useValueStarters(STARTERS.discount, { mode, price, discount, extra, gst, sale }, { mode: setMode, price: setPrice, discount: setDiscount, extra: setExtra, gst: setGst, sale: setSale });
  const isPrice = mode === 'price';

  return (
    <DevLayout
      options={<>
        <QuickStartStep starters={quick.starters} active={quick.active} onPick={quick.pick} rememberAs="discount-start" />
        <MakerSection step={2} title={isPrice ? 'Price and discount' : 'Sale price and discount'} summary={isPrice ? `${formatInrPaise(parseAmount(price))} · ${discount}% off${parseAmount(extra) > 0 ? ` + ${extra}%` : ''}${parseAmount(gst) > 0 ? ` · ${gst}% GST` : ''}` : `${formatInrPaise(parseAmount(sale))} after ${discount}% off`} openAlways openOnDesktop rememberAs="discount-numbers">
          <div className="mb-3"><ChoiceButtons label="What do you want to find?" value={mode} onChange={setMode} options={[{ value: 'price', label: 'Price after discount' }, { value: 'original', label: 'Original price from sale price' }]} /></div>
          {isPrice ? (
            <InputGrid>
              <NumberField label="Original price" prefix="₹" value={price} onChange={setPrice} words />
              <NumberField label="Discount" suffix="%" value={discount} onChange={setDiscount} />
              <NumberField label="Extra discount (optional)" suffix="%" value={extra} onChange={setExtra} hint="Applied after the first discount, e.g. a coupon" />
              <NumberField label="GST to add (optional)" suffix="%" value={gst} onChange={setGst} hint="Use if the price is shown before GST" />
            </InputGrid>
          ) : (
            <InputGrid>
              <NumberField label="Sale price you see" prefix="₹" value={sale} onChange={setSale} words />
              <NumberField label="Discount given" suffix="%" value={discount} onChange={setDiscount} hint="Must be below 100" />
            </InputGrid>
          )}
        </MakerSection>
        <ToolNotes folded items={calcNotes('Two discounts do not add up: 30% then 10% is 37% in total, not 40%, because the second applies to the reduced price.', 'GST is added after the discounts here; check how the seller shows it.')} />
      </>}
      panel={(
        <ResultPanel title="Live result">
          {isPrice ? (forward ? (
            <div className="space-y-3 [&>*]:mt-0">
              <StatGrid>
                <Stat label="You pay" value={formatInrPaise(forward.final)} tone="strong" />
                <Stat label="You save" value={formatInrPaise(forward.saved)} tone="good" />
                <Stat label="Effective discount" value={`${forward.effective.toFixed(2)}%`} />
                {parseAmount(extra) > 0 && <Stat label="After first discount" value={formatInrPaise(forward.afterFirst)} />}
                {parseAmount(gst) > 0 && <Stat label={`GST at ${gst}%`} value={formatInrPaise(forward.tax)} />}
                {parseAmount(gst) > 0 && <Stat label="Total with GST" value={formatInrPaise(forward.payable)} tone="strong" />}
              </StatGrid>
              <ResultActions summary={summary} />
            </div>
          ) : <p className="text-xs text-slate-500">Enter a price and percentages between 0 and 100.</p>) : (reverse ? (
            <div className="space-y-3 [&>*]:mt-0">
              <StatGrid>
                <Stat label="Original price was" value={formatInrPaise(reverse.original)} tone="strong" />
                <Stat label="Amount saved" value={formatInrPaise(reverse.saved)} tone="good" />
              </StatGrid>
              <ResultActions summary={summary} />
            </div>
          ) : <p className="text-xs text-slate-500">Enter a sale price and a discount below 100%.</p>)}
          <StartAgainRow onStartAgain={onStartAgain} disabled={quick.untouched} />
        </ResultPanel>
      )}
    />
  );
};

export const DiscountCalculator = withStartAgain('discount', DiscountCalculatorInner);
export default DiscountCalculator;
