import { INK, box, clamp, fitText, flag, line, makePages, num, str, text, type Ctx } from './draw';
import { blank } from './simple';
import type { SheetDef } from './types';

/** Receipts on one page, so a book of 25 pages holds 100 numbered receipts. */
const PER_PAGE = 4;

/** A dashed line, for the tear-off edge between the counterfoil and the receipt. */
function dashed(c: Ctx, x: number, y1: number, y2: number): void {
  for (let y = y1; y < y2 - 1; y += 3) line(c, x, y, x, Math.min(y + 1.6, y2), c.weight * 0.9);
}

/** The receipt number as printed: an optional prefix, then the number with at least three digits. */
export const receiptNumber = (prefix: string, n: number): string => `${prefix}${String(n).padStart(3, '0')}`;

/**
 * Society maintenance receipt book: four numbered receipts on each page, each with a tear-off counterfoil the treasurer keeps.
 * Print it, cut the pages and bind them, or print on plain paper for one-off use.
 */
export const societyMaintenanceReceiptBook: SheetDef = {
  id: 'society-maintenance-receipt-book-printable', label: 'Maintenance receipt book', hint: 'Numbered receipts with a counterfoil', path: '/society-maintenance-receipt-book-printable', landscape: false,
  fields: [
    { type: 'text', key: 'prefix', label: 'Number prefix (optional)', placeholder: 'MR/26-27/', max: 14 },
    { type: 'number', key: 'start', label: 'First receipt number', min: 1, max: 99999, step: 1, unit: '' },
    { type: 'number', key: 'pages', label: 'Pages (4 receipts on each)', min: 1, max: 25, step: 1, unit: 'pages' },
    { type: 'text', key: 'period', label: 'Printed period (optional)', placeholder: 'April to June 2026', max: 40 },
    { type: 'text', key: 'amount', label: 'Printed amount in Rs. (optional)', placeholder: '2,500', max: 14 },
    { type: 'toggle', key: 'stub', label: 'Counterfoil on the left', hint: 'A tear-off stub with the number, date, flat and amount, which the treasurer keeps.' },
    { type: 'toggle', key: 'modes', label: 'Tick boxes for how it was paid', hint: 'Cash, cheque and UPI or bank transfer.' },
  ],
  defaults: { prefix: '', start: 1, pages: 1, period: '', amount: '', stub: true, modes: true },
  build: (v, common) => makePages(common, clamp(num(v, 'pages', 1), 1, 25), (c, page) => {
    const each = c.h / PER_PAGE;
    const stub = flag(v, 'stub');
    const modes = flag(v, 'modes');
    const prefix = str(v, 'prefix');
    const first = clamp(num(v, 'start', 1), 1, 99999);
    const period = str(v, 'period');
    const amount = str(v, 'amount');
    const name = c.heading.trim();
    for (let k = 0; k < PER_PAGE; k += 1) {
      const y = c.y + k * each; const x = c.x; const w = c.w;
      const number = receiptNumber(prefix, first + page * PER_PAGE + k);
      line(c, x, y + 1, x + w, y + 1, c.weight * 1.6); line(c, x, y + each - 3, x + w, y + each - 3, c.weight * 1.6);
      line(c, x, y + 1, x, y + each - 3, c.weight * 1.6); line(c, x + w, y + 1, x + w, y + each - 3, c.weight * 1.6);
      const sw = stub ? w * 0.24 : 0;
      if (stub) {
        dashed(c, x + sw, y + 1, y + each - 3);
        text(c, x + 2, y + 7, 8, 'COUNTERFOIL', true, 'start', INK);
        text(c, x + 2, y + 13, 9, `No. ${number}`, true, 'start', INK);
        blank(c, x + 2, y + 17, sw - 4, 'Date:');
        blank(c, x + 2, y + 26, sw - 4, 'Flat:');
        blank(c, x + 2, y + 35, sw - 4, 'Rs.:', amount);
        blank(c, x + 2, y + 44, sw - 4, 'Mode:');
        blank(c, x + 2, y + 53, sw - 4, 'Month:', period);
      }
      const x0 = x + sw + 3; const w0 = w - sw - 6;
      text(c, x0, y + 8, 12, 'MAINTENANCE RECEIPT', true, 'start', INK);
      if (name) fitText(c, x0 + w0 * 0.55, y + 5, w0 * 0.45, 5, name, 9, true, 'middle', INK);
      text(c, x0, y + 15, 10, `No. ${number}`, true, 'start', INK);
      blank(c, x0 + w0 * 0.6, y + 12, w0 * 0.4, 'Date:');
      blank(c, x0, y + 20, w0, 'Received with thanks from Shri / Smt.:');
      blank(c, x0, y + 29, w0 * 0.3, 'Flat no.:'); blank(c, x0 + w0 * 0.34, y + 29, w0 * 0.66, 'Towards maintenance for:', period);
      blank(c, x0, y + 38, w0, 'The sum of Rupees (in words):');
      if (modes) {
        let at = x0;
        [['Cash', 0.2], ['Cheque no.:', 0.36], ['UPI / bank ref.:', 0.44]].forEach(([label, share]) => {
          box(c, at, y + 47.5, 3.2);
          text(c, at + 4.6, y + 50.2, 8, String(label), true, 'start', INK);
          if (label !== 'Cash') line(c, at + 5 + String(label).length * 1.75, y + 50.5, at + w0 * Number(share) - 2, y + 50.5, c.weight * 0.9);
          at += w0 * Number(share);
        });
      }
      const base = y + each - 12;
      line(c, x0, base - 9, x0 + w0 * 0.34, base - 9, c.weight * 1.4); line(c, x0 + w0 * 0.34, base - 9, x0 + w0 * 0.34, base + 1, c.weight * 1.4);
      line(c, x0 + w0 * 0.34, base + 1, x0, base + 1, c.weight * 1.4); line(c, x0, base + 1, x0, base - 9, c.weight * 1.4);
      text(c, x0 + 2, base - 1.8, 10, 'Rs.', true, 'start', INK);
      if (amount) fitText(c, x0 + 9, base - 1.2, w0 * 0.34 - 11, 7, amount, 11, true);
      line(c, x0 + w0 * 0.62, base, x0 + w0, base, c.weight * 1.2);
      text(c, x0 + w0 * 0.81, base + 4.2, 8, 'Treasurer / Secretary', true, 'middle', INK);
      text(c, x0 + w0 * 0.81, base + 7.6, 7, 'Signature and stamp', false, 'middle', '#666666');
    }
  }),
};
