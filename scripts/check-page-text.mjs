/**
 * Checks that every tool page has text of its own, not only text copied from sibling pages.
 * Run it after `vite build --ssr src/prerender/shellData.ts --outDir dist-ssr` (the same step `pnpm run build:static` runs):
 *   node scripts/check-page-text.mjs
 * It reads the same page text that is written into the pre-rendered HTML, so what it measures is what Google sees.
 *
 * A "repeated" block is a step, FAQ answer or article paragraph whose wording appears on three or more tool pages.
 * Such blocks are fine for the privacy and "is it free" answers, but a page must also say something only it can say:
 * the real sections, columns or slides of that tool. The check fails when a page has fewer than MIN_OWN words of its own.
 * It also compares every pair of tool pages: two pages whose wording overlaps by MAX_SIMILAR or more look like the same page
 * to Google, which then indexes one and leaves the other as "Crawled - currently not indexed". Pairs from WARN_SIMILAR up are listed.
 * Exit code 1 means at least one page needs a section written for it (see AGENTS.md, "Pages that say something of their own").
 */
import { readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MIN_OWN = 200;
/** Share of 4-word phrases two pages have in common (0 to 1). */
const MAX_SIMILAR = 0.75;
const WARN_SIMILAR = 0.6;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ssrDir = process.env.PRERENDER_SSR_DIR ?? join(root, 'dist-ssr');

const files = await readdir(ssrDir);
const entry = files.find((name) => /^shellData\.(m?js)$/.test(name));
if (!entry) { console.error(`shellData build output not found in ${ssrDir}. Run: vite build --ssr src/prerender/shellData.ts --outDir dist-ssr`); process.exit(2); }
const { getShellPages } = await import(pathToFileURL(join(ssrDir, entry)).href);

const normal = (text) => text.toLowerCase().replace(/\W+/g, ' ').trim();
const count = (text) => (text ? text.split(' ').length : 0);
const tools = getShellPages().filter((page) => page.kind === 'tool');
const units = (page) => [
  ...page.steps.map((step) => step.description),
  ...page.faqs.map((faq) => faq.answer),
  ...page.article.flatMap((section) => section.paragraphs),
].map(normal).filter(Boolean);

const seen = new Map();
for (const page of tools) for (const unit of units(page)) seen.set(unit, (seen.get(unit) ?? 0) + 1);

const rows = tools.map((page) => {
  let own = 0;
  let all = 0;
  for (const unit of units(page)) { const words = count(unit); all += words; if ((seen.get(unit) ?? 0) < 3) own += words; }
  return { path: page.path, own, all };
}).sort((a, b) => a.own - b.own);

const pageText = (page) => [page.title, page.description ?? '', ...page.steps.map((step) => step.description), ...page.faqs.map((faq) => `${faq.question} ${faq.answer}`), ...page.article.flatMap((section) => [section.heading, ...section.paragraphs])].join(' ');
const phrases = tools.map((page) => {
  const words = normal(pageText(page)).split(' ');
  const set = new Set();
  for (let i = 0; i + 4 <= words.length; i += 1) set.add(words.slice(i, i + 4).join(' '));
  return set;
});
const pairs = [];
for (let a = 0; a < tools.length; a += 1) {
  for (let b = a + 1; b < tools.length; b += 1) {
    const [small, large] = phrases[a].size < phrases[b].size ? [phrases[a], phrases[b]] : [phrases[b], phrases[a]];
    let shared = 0;
    for (const phrase of small) if (large.has(phrase)) shared += 1;
    const similar = shared / (phrases[a].size + phrases[b].size - shared);
    if (similar >= WARN_SIMILAR) pairs.push({ similar, a: tools[a].path, b: tools[b].path });
  }
}
pairs.sort((x, y) => y.similar - x.similar);
const tooSimilar = pairs.filter((pair) => pair.similar >= MAX_SIMILAR);
if (pairs.length > 0) {
  console.log(`\n${pairs.length} pair(s) of pages share ${Math.round(WARN_SIMILAR * 100)}% or more of their wording (limit ${Math.round(MAX_SIMILAR * 100)}%). Closest:`);
  for (const pair of pairs.slice(0, 8)) console.log(`  ${Math.round(pair.similar * 100)}%  ${pair.a}  ${pair.b}`);
}

const short = rows.filter((row) => row.own < MIN_OWN);
console.log(`${tools.length} tool pages checked. Fewest words of their own: ${rows.slice(0, 5).map((row) => `${row.path} ${row.own}`).join(', ')}`);
if (short.length > 0) {
  console.log(`\n${short.length} page(s) have fewer than ${MIN_OWN} words that no other page repeats:`);
  for (const row of short) console.log(`  ${row.own} of ${row.all}  ${row.path}`);
  process.exit(1);
}
console.log(`Every tool page has at least ${MIN_OWN} words of its own.`);
if (tooSimilar.length > 0) {
  console.log(`\n${tooSimilar.length} pair(s) of pages are too alike. Give each a section only it can say (see AGENTS.md), or merge them:`);
  for (const pair of tooSimilar) console.log(`  ${Math.round(pair.similar * 100)}%  ${pair.a}  ${pair.b}`);
  process.exit(1);
}
