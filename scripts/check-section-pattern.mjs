import { fileURLToPath } from 'node:url';
/**
 * Fails when a tool page breaks the "One look for every tool page" rules for numbered sections (see AGENTS.md).
 *
 * For every component that uses <MakerSection> and is new, or whose changed lines touch a section (git diff against main), or lives in STRICT below:
 *  1. At most 2 sections have openAlways (a phone shows only the one or two most important steps open).
 *  2. Every section after the first has openOnDesktop (a desktop shows every section open), unless its title says
 *     "optional", "more" or "extra" (an optional extra stays closed everywhere).
 *  3. Every section has a summary (the line shown while it is closed).
 *  4. The file offers a Quick start: the text "Quick start", "Pick a starter" or "starters" appears, so the page opens filled in.
 * Older tools are not forced to change until they are touched.
 *
 * Run by scripts/check-hub-coverage.mjs, or alone: node scripts/check-section-pattern.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const repo = fileURLToPath(new URL('../', import.meta.url));
const STRICT = ['components/tools/quick/'];
const NOT_A_TOOL = new Set(['components/common/MakerSection.tsx']);

/** Files that are new, or whose changed lines touch a MakerSection (a width class or a typo fix elsewhere does not count). */
const changed = new Set();
const sectionLines = (diff) => diff.split('\n').some((line) => /^[+-][^+-]/.test(line) && /MakerSection|openAlways|openOnDesktop|Quick start|starters/.test(line));
for (const base of ['origin/main...HEAD', 'HEAD']) {
  const names = spawnSync('git', ['diff', '--name-only', base], { cwd: repo, encoding: 'utf8' });
  if (names.status !== 0) continue;
  for (const f of names.stdout.split('\n').filter(Boolean)) {
    const diff = spawnSync('git', ['diff', '-U0', base, '--', f], { cwd: repo, encoding: 'utf8' });
    if (diff.status === 0 && sectionLines(diff.stdout)) changed.add(f);
  }
}
const fresh = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: repo, encoding: 'utf8' });
if (fresh.status === 0) fresh.stdout.split('\n').filter(Boolean).forEach((f) => changed.add(f));
const added = spawnSync('git', ['diff', '--name-only', '--diff-filter=A', 'origin/main...HEAD'], { cwd: repo, encoding: 'utf8' });
if (added.status === 0) added.stdout.split('\n').filter(Boolean).forEach((f) => changed.add(f));

const files = [];
const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (/\.tsx$/.test(e.name)) files.push(p); } };
walk(join(root, 'components'));

/** The text of every <MakerSection ...> opening tag, following braces so a `>` inside {...} does not end it early. */
function openingTags(text) {
  const tags = [];
  let at = text.indexOf('<MakerSection');
  while (at !== -1) {
    let depth = 0; let i = at + 13; let quote = '';
    for (; i < text.length; i += 1) {
      const c = text[i];
      if (quote) { if (c === quote && text[i - 1] !== '\\') quote = ''; continue; }
      if (depth === 0 && (c === '"' || c === "'")) { quote = c; continue; }
      if (c === '`') { quote = '`'; continue; }
      if (c === '{') depth += 1;
      else if (c === '}') depth -= 1;
      else if (c === '>' && depth === 0 && text[i - 1] !== '=') break;
    }
    tags.push(text.slice(at, i + 1));
    at = text.indexOf('<MakerSection', i);
  }
  return tags;
}

let failed = false;
const fail = (rel, message) => { console.log(`FAIL  ${rel}: ${message}`); failed = true; };
for (const file of files) {
  const rel = file.slice(root.length).split(sep).join('/');
  if (NOT_A_TOOL.has(rel)) continue;
  const text = readFileSync(file, 'utf8');
  if (!text.includes('<MakerSection')) continue;
  if (!STRICT.some((s) => rel.startsWith(s)) && !changed.has(`src/${rel}`)) continue;
  const tags = openingTags(text);
  const always = tags.filter((t) => /\bopenAlways\b/.test(t)).length;
  if (always > 2) fail(rel, `${always} sections have openAlways. On a phone only the one or two most important steps start open; give every other section openOnDesktop only.`);
  tags.forEach((tag, index) => {
    const title = (/title="([^"]*)"/.exec(tag) ?? [])[1] ?? '';
    const step = (/step=\{(\d+)\}/.exec(tag) ?? [])[1] ?? String(index + 1);
    if (!/\bsummary=/.test(tag)) fail(rel, `step ${step} "${title}" has no summary line. Build it from the current choices.`);
    const exempt = /optional|more|extra/i.test(title);
    if (index > 0 && !exempt && !/\bopenOnDesktop\b/.test(tag) && !/\bopenAlways\b/.test(tag)) fail(rel, `step ${step} "${title}" has no openOnDesktop. On a desktop every section is open. If it is an optional extra, put "optional" in its title.`);
  });
  if (!/Quick start|Pick a starter|starters/.test(text)) fail(rel, 'no Quick start. Every tool opens filled in with a ready-made starter as step 1, so people only change things (see VideoCompressor, PaperMaker, WorkoutPlanner).');
}
if (failed) process.exit(1);
console.log('Section pattern check passed.');
