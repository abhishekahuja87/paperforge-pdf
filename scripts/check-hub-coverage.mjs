import { fileURLToPath } from 'node:url';
/**
 * Prints what is missing when tools are added: run `node scripts/check-hub-coverage.mjs` before opening a PR that adds or
 * changes a tool. It only reads source files (no build, no install), and it reports; it never changes anything.
 *
 * Checks, per topic in COLLECTIONS (src/config/homeSections.ts):
 *  1. every tool has a row in the topic page's task table (src/content/hubExtras.ts)
 *  2. every tool has search phrases in src/config/searchTerms.ts (tools with none rely only on their title and keywords)
 *  3. every topic page description in src/content/hubs.ts is at most 160 characters (it becomes the meta description)
 *  4. every hero tile in src/config/heroTiles.ts has a blurb
 *  5. a branch that changes pages, components or styles also adds a What's new entry (compared with origin/main; skipped without git)
 * Exit code is 1 when check 1, 3 or 4 fails. Checks 2 and 5 are advice only; 5 is printed last so it is not missed.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sections = read('src/config/homeSections.ts');
const extras = read('src/content/hubExtras.ts');
const hubs = read('src/content/hubs.ts');
const terms = read('src/config/searchTerms.ts');
const tiles = read('src/config/heroTiles.ts');

const collections = [...sections.slice(sections.indexOf('export const COLLECTIONS')).matchAll(/\{ id: '(\w+)', icon: '[\w-]+', tools: \[(.*?)\] \}/gs)]
  .map((match) => ({ id: match[1], tools: [...match[2].matchAll(/'([\w-]+)'/g)].map((tool) => tool[1]) }));

const hubPathOf = {};
for (const match of hubs.matchAll(/path: ['"]([^'"]+)['"],\s*collection: ['"](\w+)['"]/g)) hubPathOf[match[2]] = match[1];

let failed = false;
const say = (line) => console.log(line);

for (const collection of collections) {
  const path = hubPathOf[collection.id];
  if (!path) { say(`FAIL  topic "${collection.id}" has no page in hubs.ts`); failed = true; continue; }
  const start = extras.search(new RegExp(`["']${path}["']: \\{`));
  const end = start < 0 ? -1 : extras.indexOf('situations', start);
  const table = start < 0 ? '' : extras.slice(start, end);
  const noRow = collection.tools.filter((id) => !table.includes(`"${id}"`) && !table.includes(`'${id}'`));
  if (noRow.length) { say(`FAIL  ${path}: no task-table row for ${noRow.join(', ')}`); failed = true; }
  const noTerms = collection.tools.filter((id) => !new RegExp(`['"]${id}['"]:\\s*\\[`).test(terms));
  if (noTerms.length) say(`note  ${path}: no search phrases yet for ${noTerms.length} tool(s): ${noTerms.join(', ')}`);
}

for (const match of hubs.matchAll(/path: ['"]([^'"]+)['"][\s\S]*?\n    description: (['"])(.*)\2,\n/g)) {
  if (match[3].length > 160) { say(`FAIL  ${match[1]}: description is ${match[3].length} characters (max 160)`); failed = true; }
}

for (const tile of tiles.matchAll(/\{ collection: '(\w+)', label: '[^']*'(, blurb: '[^']+')?/g)) {
  if (!tile[2]) { say(`FAIL  hero tile "${tile[1]}" has no blurb`); failed = true; }
}

// fileURLToPath, not URL.pathname: on Windows the pathname starts with /C:/ and the script would not start.
const credit = spawnSync(process.execPath, [fileURLToPath(new URL('./check-print-credit.mjs', import.meta.url))], { encoding: 'utf8' });
say(credit.stdout.trim());
if (credit.status !== 0) failed = true;

const sectionRun = spawnSync(process.execPath, [fileURLToPath(new URL('./check-section-pattern.mjs', import.meta.url))], { encoding: 'utf8' });
say(sectionRun.stdout.trim());
if (sectionRun.status !== 0) failed = true;

// Same start screen, panel, words and sizes as the model tool (WhatsApp Chat to PDF).
const sameRun = spawnSync(process.execPath, [fileURLToPath(new URL('./check-tool-consistency.mjs', import.meta.url))], { encoding: 'utf8' });
say(sameRun.stdout.trim());
if (sameRun.status !== 0) failed = true;

// A tool video needs its phone film, the wide video when there is one, and its pictures; the video files themselves stay out of the project.
{
  const videos = read('src/config/toolVideos.ts');
  for (const [, path, body] of videos.matchAll(/^ {2}'(\/[^']+)': \{([\s\S]*?)^ {2}\},/gm)) {
    const field = (key) => body.match(new RegExp(`${key}: '([^']+)'`))?.[1];
    const quick = body.match(/quick: \{[^}]*\}/)?.[0];
    const wide = body.replace(quick ?? '', '').match(/youtubeId: '([^']*)'/)?.[1];
    if (!/^[\w-]{11}$/.test(field('youtubeShortId') ?? '') || (wide !== undefined && !/^[\w-]{11}$/.test(wide))) { say(`FAIL: the video of ${path} needs a youtubeShortId, and a youtubeId when there is a wide video (11 characters each).`); failed = true; }
    if (quick && !/youtubeId: '[\w-]{11}'/.test(quick)) { say(`FAIL: the quick film of ${path} needs a youtubeId (11 characters).`); failed = true; }
    for (const ending of ['-thumb.jpg', '-card.jpg', ...(quick ? ['-quick-card.jpg'] : [])]) if (!existsSync(new URL(`../public/videos/${field('name')}${ending}`, import.meta.url))) { say(`FAIL: public/videos/${field('name')}${ending} is missing.`); failed = true; }
  }
  // A short film of one option (quickFor) needs its id and its own picture too.
  for (const [, name, films] of videos.matchAll(/name: '([^']+)',(?:(?!^ {2}\},)[\s\S])*?quickFor: \{([\s\S]*?)^ {4}\},/gm)) for (const [, option, film] of films.matchAll(/^ {6}'?([\w-]+)'?: \{([^}]*)\}/gm)) {
    if (!/youtubeId: '[\w-]{11}'/.test(film) || !existsSync(new URL(`../public/videos/${name}-${option}-card.jpg`, import.meta.url))) { say(`FAIL: the ${option} film of ${name} needs a youtubeId (11 characters) and public/videos/${name}-${option}-card.jpg.`); failed = true; }
  }
  // Every tool with videos shows them in the shared tile at the top of the tool.
  const tools = new URL('../src/components/tools/', import.meta.url);
  const tiles = readdirSync(tools, { recursive: true }).filter((file) => String(file).endsWith('.tsx') && read(`src/components/tools/${String(file).replaceAll('\\', '/')}`).includes('<VideoTile')).length;
  // The display tools share one tile, in DisplayHub.
  const display = read('src/config/displayTools.ts'), paths = [...videos.matchAll(/^ {2}'\/([^']+)': \{/gm)].map(([, id]) => id), shared = paths.filter((id) => display.includes(`{ id: '${id}', question:`));
  if (shared.length && !read('src/components/tools/display/DisplayHub.tsx').includes('<VideoTile')) { say('FAIL: DisplayHub.tsx does not show <VideoTile />.'); failed = true; }
  const listed = paths.length - Math.max(0, shared.length - 1);
  if (tiles < listed) { say(`FAIL: ${listed} tools have videos but only ${tiles} show <VideoTile /> at the top.`); failed = true; }
  const folder = new URL('../public/videos/', import.meta.url);
  const files = existsSync(folder) ? readdirSync(folder).filter((file) => !file.endsWith('.jpg')) : [];
  if (files.length) { say(`FAIL: public/videos holds only pictures; videos play from YouTube. Move out: ${files.join(', ')}`); failed = true; }
}

// Every page open to Google says when it was checked and names its sources (toolSources.ts); court pages get theirs from courtSources.ts.
{
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const checks = read('src/config/toolSources.ts'), courts = read('src/config/courtPages.ts');
  const open = [...read('src/config/googlePages.ts').split('OPEN_TOPICS')[0].matchAll(/^ {2}'(\/[^']+)': '/gm)].map((match) => match[1]);
  const missing = open.filter((path) => !checks.includes(`'${path}':`) && !courts.includes(`'${path}'`));
  if (missing.length) { say(`FAIL: add the checked date and the sources in src/config/toolSources.ts for: ${missing.join(', ')}`); failed = true; }
  const dates = [...`${checks}${read('src/lib/sports/courtSources.ts')}`.matchAll(/(?:DAY|CHECKED_DATE|checked:) ?=? ?'(\d{4}-\d{2}-\d{2})'/g)].map((match) => match[1]);
  if (dates.some((day) => day > today)) { say('FAIL: a checked date in toolSources.ts or courtSources.ts is after today.'); failed = true; }
  const old = dates.filter((day) => new Date(today) - new Date(day) > 120 * 86400000);
  if (old.length) say(`NOTE: sources last checked on ${[...new Set(old)].join(', ')} are more than four months old. Run node scripts/check-sources.mjs.`);
}

// What's new dates must never be in the future (the page would show tomorrow's date). Today is taken in India time.
{
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const entries = read('src/config/updateEntries.ts');
  const future = [...new Set([...entries.matchAll(/date: '(\d{4}-\d{2}-\d{2})'/g)].map((match) => match[1]).filter((day) => day > today))];
  if (future.length) { say(`FAIL: updateEntries.ts has dates after today (${today}): ${future.join(', ')}. Use today's real date.`); failed = true; }
}

say(failed ? '\nSome checks failed.' : '\nAll required checks passed.');

// A change people can see needs a What's new entry in the same branch, design changes included. Advice only: a pure clean-up needs none.
{
  const root = fileURLToPath(new URL('..', import.meta.url));
  const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  const base = git('merge-base', 'origin/main', 'HEAD');
  if (base.status === 0) {
    const since = base.stdout.trim();
    const changed = git('diff', '--name-only', since).stdout.split('\n');
    const visible = changed.filter((file) => /^src\/(pages|components|index\.css|config\/theme\.json)/.test(file));
    const added = /^\+\s+date: '/m.test(git('diff', since, '--', 'src/config/updateEntries.ts').stdout);
    if (visible.length && !added) say(`REMINDER: ${visible.length} page or component files changed but src/config/updateEntries.ts has no new entry. Add one if people can see the change.`);
  }
}

process.exit(failed ? 1 : 0);
