import { fileURLToPath } from 'node:url';
/**
 * Fails when a finished or new tool does not look and work like the model tool, WhatsApp Chat to PDF.
 * Every point here is a mistake the owner had to report twice, so it is checked by the computer and not left to memory (AGENTS.md, "Mistakes that must not come back").
 *
 *  1. The preview or result panel has a Full screen button (`large` on MediaPanel, OfficePanel and ResultPanel, `fullView` on MakerPreview).
 *  2. Choosing a file is the start screen, never a numbered step in the middle of the options.
 *  3. The start screen has the shared StartGuide (how to get the file, the video, what you will get).
 *  4. One set of words: "Make the PDF", then "Your PDF is ready", then "Save PDF". Never "Save the sheet as a PDF".
 *  5. A larger view is the shared LargeView, with Close in the bar at the top. Never a picture that grows inside the page.
 *  6. Control sizes come from the scale: 40px tall, 8px corners, no text under 12px.
 *
 * FINISHED lists the folders that must always pass; add a tool when it is brought to the finished standard. New files must pass too.
 * An older tool that is only changed gets a warning, because it is brought to the standard as one piece of work.
 * Run by scripts/check-hub-coverage.mjs, or alone: node scripts/check-tool-consistency.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

const repo = fileURLToPath(new URL('../', import.meta.url)), tools = join(repo, 'src/components/tools');
const FINISHED = ['whatsapp/', 'omr/'];
const git = (...args) => { const out = spawnSync('git', args, { cwd: repo, encoding: 'utf8' }); return out.status === 0 ? out.stdout.split('\n').filter(Boolean) : []; };
const changed = new Set([...git('diff', '--name-only', 'origin/main...HEAD'), ...git('diff', '--name-only', 'HEAD')]);
const added = new Set([...git('diff', '--name-only', '--diff-filter=A', 'origin/main...HEAD'), ...git('ls-files', '--others', '--exclude-standard')]);

/** The opening tags of one component, with braces followed so that a > inside {...} does not end a tag. */
function tags(text, name) {
  const found = [];
  for (let at = text.indexOf(`<${name}`); at !== -1; at = text.indexOf(`<${name}`, at + 1)) {
    if (/\w/.test(text[at + name.length + 1] ?? '')) continue;
    let depth = 0, i = at;
    for (; i < text.length; i += 1) { const c = text[i]; if (c === '{') depth += 1; else if (c === '}') depth -= 1; else if (c === '>' && depth === 0) break; }
    found.push(text.slice(at, i + 1));
  }
  return found;
}

const files = []; const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.tsx')) files.push(p); } }; walk(tools);
let failed = false, warned = 0;
for (const file of files) {
  const rel = relative(tools, file).split(sep).join('/'), path = `src/components/tools/${rel}`;
  const must = FINISHED.some((f) => rel.startsWith(f)) || added.has(path);
  if (!must && !changed.has(path)) continue;
  const text = readFileSync(file, 'utf8'), found = [];
  for (const [panel, prop] of [['MediaPanel', 'large'], ['OfficePanel', 'large'], ['ResultPanel', 'large'], ['MakerPreview', 'fullView']]) if (tags(text, panel).some((tag) => !new RegExp(`\\s${prop}=`).test(tag))) found.push(`the panel has no Full screen button: give <${panel}> \`${prop}\`.`);
  if (/<MakerSection(?:(?!<\/MakerSection>)[\s\S])*<FileDropZone/.test(text)) found.push('the upload box sits inside a numbered step. Choosing a file is the start screen (MediaStartCard with FileDropZone and StartGuide); the steps come after it.');
  if (text.includes('<FileDropZone') && !text.includes('<StartGuide')) found.push('the start screen has no StartGuide (how to get the file, the video, what you will get).');
  if (/requestFullscreen|fixed inset-0/.test(text) || /col-span-2' : ''/.test(text) && /<canvas|<img|Picture/.test(text)) found.push('its own larger view. Use LargeView (common/LargeView.tsx): Close always stays in the bar at the top.');
  const size = /min-h-1[1-9]\b|\bpy-3\.5\b|text-\[1[01]px\]/.exec(text); if (size) found.push(`"${size[0]}" is not on the size scale. Controls are min-h-10 with rounded-lg, the smallest text is text-xs.`);
  for (const [, pack] of text.matchAll(/from '([^']+\.ui\.en\.json)'/g)) {
    const at = resolve(dirname(file), pack); if (!existsSync(at)) continue;
    const words = /"(?:Save|Download) [^"]+ as (?:an? )?(?:PDF|Excel|CSV|Word|\{)[^"]*"/i.exec(readFileSync(at, 'utf8')); if (words) found.push(`the button text ${words[0]}. Use the same words as every tool: "Make the PDF", "Your PDF is ready", "Save PDF".`);
  }
  for (const message of new Set(found)) { console.log(`${must ? 'FAIL' : 'warn'}  ${rel}: ${message}`); if (must) failed = true; else warned += 1; }
}
const shared = readFileSync(join(repo, 'src/components/common/MainActionButton.tsx'), 'utf8');
if (!/min-h-10/.test(shared) || !/rounded-lg/.test(shared)) { console.log('FAIL  common/MainActionButton.tsx: the main button is 40px tall with 8px corners on every tool.'); failed = true; }
if (failed) process.exit(1);
console.log(`Tool consistency check passed.${warned ? ` ${warned} warning(s) on older tools.` : ''}`);
