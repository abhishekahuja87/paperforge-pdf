/**
 * Opens every outside link that a page names as a source (src/config/toolSources.ts and src/lib/sports/courtSources.ts)
 * and lists the ones that no longer answer. Needs the internet, so it is not part of the build.
 * Run it before changing a "checked" date and about every three months:  node scripts/check-sources.mjs
 * A site may refuse a script and still open for people (401, 403, or a certificate Node does not know): open those by hand.
 */
import { readFileSync } from 'node:fs';

const links = new Map();
for (const file of ['src/config/toolSources.ts', 'src/lib/sports/courtSources.ts']) {
  for (const [, name, url] of readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').matchAll(/name: '([^']+)', url: '([^']+)'/g)) links.set(url, name);
}
const results = await Promise.all([...links].map(async ([url, name]) => {
  try {
    const answer = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', 'accept-language': 'en' }, signal: AbortSignal.timeout(40000) });
    await answer.body?.cancel();
    return { url, name, state: answer.ok ? 'ok' : [401, 403, 429].includes(answer.status) ? 'by hand' : 'gone', why: answer.status };
  } catch (error) {
    const why = error.cause?.code ?? error.message;
    return { url, name, state: /CERT|ISSUER|SIGNATURE|abort|timeout/i.test(why) ? 'by hand' : 'gone', why };
  }
}));
for (const state of ['gone', 'by hand']) for (const r of results.filter((item) => item.state === state)) console.log(`${state.toUpperCase()} (${r.why}) ${r.name}\n  ${r.url}`);
const gone = results.filter((r) => r.state === 'gone').length;
console.log(`${results.length} source links: ${results.filter((r) => r.state === 'ok').length} open, ${results.length - gone - results.filter((r) => r.state === 'ok').length} to open by hand, ${gone} gone.`);
process.exitCode = gone ? 1 : 0;
