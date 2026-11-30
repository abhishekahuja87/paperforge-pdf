import { fileURLToPath } from 'node:url';
/**
 * Fails when a tool can print or download a sheet but does not offer the "Made with" credit.
 *
 * Rule: any component that calls printAs(), buildPdfFromSheets(), buildPaperPdf() or buildDocx() must render <PrintCreditToggle />
 * (src/components/common/PrintCredit.tsx), so the tick box exists and the print layout carries the line. The PDF builders add the
 * line to every downloaded page by themselves (they follow the visitor's choice), so a new tool only has to use them and add the toggle.
 * Tools that are meant to stay clean must be listed in NO_CREDIT below with the reason.
 *
 * Run by scripts/check-hub-coverage.mjs, or alone: node scripts/check-print-credit.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const root = fileURLToPath(new URL('../src/', import.meta.url)); // not .pathname: that gives /C:/ on Windows
const NO_CREDIT = {
  'components/common/CalcKit.tsx': 'calculator results printed as a plain record, not a sheet to hand out',
  'components/tools/hiring/JobDescriptionBuilder.tsx': 'a company posts this as its own job ad',
  'components/tools/pos/BillingSection.tsx': 'a shop bill that carries only the shop\'s own details',
  'components/tools/students/CitationGenerator.tsx': 'a reference list that goes into an assignment',
  'components/tools/utilities/GroupSettle.tsx': 'a settle-up note shared in a chat',
  'components/tools/worddocs/DocMaker.tsx': 'a Word file the person sends under their own name, meant to stay clean',
  'components/tools/worddocs/TemplateMaker.tsx': 'a Word template the person reuses as their own',
};
const USES = /\b(printAs|buildPdfFromSheets|buildPaperPdf|buildDocx)\(/;

const files = [];
const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (/\.tsx$/.test(e.name)) files.push(p); } };
walk(join(root, 'components'));

let failed = false;
for (const file of files) {
  const rel = file.slice(root.length).split(sep).join('/');
  const text = readFileSync(file, 'utf8');
  if (!USES.test(text) || rel in NO_CREDIT) continue;
  if (!text.includes('<PrintCreditToggle')) { console.log(`FAIL  ${rel}: prints or downloads a sheet but has no <PrintCreditToggle />. Add it next to the print button, or list the tool in NO_CREDIT in scripts/check-print-credit.mjs with a reason.`); failed = true; }
  if (/(buildPdfFromSheets|buildPaperPdf)\([^)]*,\s*null\s*\)/.test(text)) { console.log(`FAIL  ${rel}: passes null to a PDF builder, which removes the credit even when the visitor wants it.`); failed = true; }
}

const pdf = readFileSync(join(root, 'lib/paper/pdf.ts'), 'utf8');
if (!/credit === undefined \? pdfCredit\(\)/.test(pdf) || !(pdf.match(/drawCredit\(page/g) || []).length || (pdf.match(/drawCredit\(page/g) || []).length < 2) {
  console.log('FAIL  src/lib/paper/pdf.ts: both PDF builders must call drawCredit() for every page, and drawCredit must default to pdfCredit().'); failed = true;
}

if (failed) process.exit(1);
console.log('Print credit: every printable tool offers it.');
