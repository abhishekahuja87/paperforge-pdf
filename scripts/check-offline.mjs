/**
 * Looks through the source for every place that can reach the network and compares it with the list below.
 * The result is written to src/content/offlineCheck.generated.ts and shown on /offline-website-version, with the date.
 *
 *   node scripts/check-offline.mjs          scans, prints the result and writes the file
 *   node scripts/check-offline.mjs --check  fails when the file is out of date, or when code that reaches the network
 *                                           is not listed here (so a new upload cannot slip in unnoticed)
 *
 * What it looks for: fetch, XMLHttpRequest, sendBeacon, WebSocket, EventSource, importScripts, an address that starts with
 * http passed to fetch, assigned to .src or imported, and script or link tags that point to another site.
 * What it does not do: it does not run the site or watch real traffic. The page tells people how to check that themselves
 * (switch the internet off, or open the browser's Network tab).
 *
 * When this fails: read the new code. If it keeps the person's file on the device, add it to LOCAL with a plain reason.
 * If it sends anything to another site, add it to OUTSIDE, say what is sent, and say what the offline version does about it.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = join(root, 'src', 'content', 'offlineCheck.generated.ts');

/** Network use that stays on this site or on the device. file -> what it does, in plain words. */
const LOCAL = {
  'public/sw.js': 'Keeps this site\'s own files on the device so pages open again without a connection.',
  'src/components/common/SaveResult.tsx': 'Turns the file the tool just made on your device into a shareable file. The address is created in your browser.',
  'src/components/tools/documentStudio/ExportPanel.tsx': 'Turns the file the tool just made on your device into a shareable file. The address is created in your browser.',
  'src/components/tools/PdfToImages.tsx': 'Reads the picture the tool just made on your device (a data address) into a file.',
  'src/lib/paper/outlineFont.ts': 'Loads a typeface file that is part of this site.',
  'src/lib/globe/morePlaces.ts': 'Loads the place lists that are part of this site.',
  'src/lib/images/samplePhoto.ts': 'Reads a sample photo that is bundled with the site, for the Try a sample photo button.',
  'src/lib/poster/images.ts': 'Reads the sample product photos that are bundled with the site.',
};

/** Network use that goes to another site. file -> what is sent, and what the offline version does about it. */
const OUTSIDE = {
  'index.html': {
    what: 'Loads Google Tag Manager (visit counts) and Google AdSense (ads). Neither receives your files or what you type into a tool.',
    offline: 'Left out.',
  },
  'src/pages/ContactPage.tsx': {
    what: 'Sends the name, email and message you type into the contact form to a form service. Nothing else is sent.',
    offline: 'Left out.',
  },
  'src/pages/OfflineVersionPage.tsx': {
    what: 'Sends the name, email, organisation and choices you type into the offline version request form to a form service. Nothing else is sent.',
    offline: 'Left out.',
  },
  'src/lib/globe/placePicture.ts': {
    what: 'Only when you tap the button in the Globe video maker, asks Wikipedia and Wikimedia Commons for a picture of the place you named. Only the place name is sent, though like any website they can also see your internet address.',
    offline: 'Left out; you add your own pictures.',
  },
};

const PATTERNS = [
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bnavigator\.sendBeacon\b/,
  /\bnew\s+WebSocket\b/,
  /\bnew\s+EventSource\b/,
  /\bimportScripts\s*\(/,
  /\.src\s*=\s*['"`]https?:/,
  /\bimport\s*\(\s*['"`]https?:/,
  /<script[^>]*\ssrc=["']https?:/,
  /<link[^>]*\shref=["']https?:[^>]*rel=["'](stylesheet|preload|modulepreload)/,
  /<link[^>]*rel=["'](stylesheet|preload|modulepreload)["'][^>]*href=["']https?:/,
  /[(\s]['"`]https?:\/\/[^'"`]*['"`]\s*\)?\s*;?\s*\/\/\s*network/,
  /j\.src\s*=\s*['"`]https?:/,
];

const SKIP_DIRS = new Set(['locales', 'assets', 'content', 'node_modules']);
const EXT = /\.(ts|tsx|html|js)$/;

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const info = statSync(full);
    if (info.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(full, out); }
    else if (EXT.test(name)) out.push(full);
  }
  return out;
};

const files = [...walk(join(root, 'src')), ...walk(join(root, 'standalone')), join(root, 'index.html'), join(root, 'public', 'sw.js')];
const found = new Map();
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (PATTERNS.some((pattern) => pattern.test(text))) found.set(relative(root, file).replaceAll('\\', '/'), true);
}

const problems = [];
for (const file of found.keys()) {
  if (!(file in LOCAL) && !(file in OUTSIDE)) problems.push(`${file} reaches the network but is not listed in scripts/check-offline.mjs`);
}
for (const file of [...Object.keys(LOCAL), ...Object.keys(OUTSIDE)]) {
  if (!found.has(file)) problems.push(`${file} is listed in scripts/check-offline.mjs but no longer reaches the network: remove it from the list`);
}

const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const result = {
  checkedOn: date,
  filesScanned: files.length,
  localOnly: Object.entries(LOCAL).map(([file, what]) => ({ file, what })),
  outside: Object.entries(OUTSIDE).map(([file, item]) => ({ file, ...item })),
};

const body = (data) => `/**\n * Written by scripts/check-offline.mjs. Do not edit by hand: run \`node scripts/check-offline.mjs\`.\n */\nexport const OFFLINE_CHECK = ${JSON.stringify(data, null, 2)} as const;\n`;
const sameWithoutDate = (a, b) => JSON.stringify({ ...a, checkedOn: '' }) === JSON.stringify({ ...b, checkedOn: '' });

if (problems.length > 0) {
  console.error(problems.map((line) => `check-offline: ${line}`).join('\n'));
  process.exit(1);
}

if (process.argv.includes('--check')) {
  let current = '';
  try { current = readFileSync(outFile, 'utf8'); } catch { /* missing */ }
  const match = /export const OFFLINE_CHECK = (\{[\s\S]*\}) as const;/.exec(current);
  let onDisk = null;
  try { onDisk = match ? JSON.parse(match[1]) : null; } catch { onDisk = null; }
  if (!onDisk || !sameWithoutDate(onDisk, result)) {
    console.error('check-offline: src/content/offlineCheck.generated.ts is out of date. Run: node scripts/check-offline.mjs');
    process.exit(1);
  }
  console.log(`check-offline: ${files.length} files scanned, ${found.size} reach the network, all listed. Result file is up to date.`);
} else {
  writeFileSync(outFile, body(result), 'utf8');
  console.log(`check-offline: ${files.length} files scanned on ${date}. ${Object.keys(LOCAL).length} local, ${Object.keys(OUTSIDE).length} to other sites. Wrote ${relative(root, outFile)}.`);
}
