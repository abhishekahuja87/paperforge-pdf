/**
 * Builds the one-file offline sample of the Image resizer and writes it to dist/downloads/image-resizer-offline.html,
 * the file the /offline-website-version page offers. Run after `vite build` (pnpm run build does this).
 *
 * It runs a second Vite build (vite.standalone.config.ts), then puts the script and the style sheet inside the HTML so the
 * result is a single file that opens by double-click. It stops with an error, and does not leave a half-made file, when:
 *  - the build does not produce exactly one script and one style sheet,
 *  - the file would still point at another file or site to load something (a script, link or image address).
 */
import { build } from 'vite';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'dist-standalone');
const target = join(root, 'dist', 'downloads', 'image-resizer-offline.html');

await build({ root, configFile: join(root, 'vite.standalone.config.ts'), logLevel: 'warn' });

const walk = (dir, found = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, found);
    else found.push(full);
  }
  return found;
};
const files = walk(outDir);
const htmlPath = files.find((file) => file.endsWith('image-resizer.html'));
const scripts = files.filter((file) => file.endsWith('.js'));
const styles = files.filter((file) => file.endsWith('.css'));
const others = files.filter((file) => file !== htmlPath && !scripts.includes(file) && !styles.includes(file));
if (!htmlPath || scripts.length !== 1 || styles.length !== 1 || others.length > 0) {
  console.error(`build-sample: expected one HTML file, one script and one style sheet, found html=${htmlPath ?? 'none'}, ${scripts.length} script(s), ${styles.length} style sheet(s), other files: ${others.map((file) => file.slice(outDir.length + 1)).join(', ') || 'none'}`);
  process.exit(1);
}

let html = readFileSync(htmlPath, 'utf8');
const script = readFileSync(scripts[0], 'utf8').replaceAll('</script', '<\\/script');
const style = readFileSync(styles[0], 'utf8').replaceAll('</style', '<\\/style');
html = html
  .replace(/<script\b[^>]*\bsrc="\/assets\/[^"]*"[^>]*><\/script>\s*/g, '')
  .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="\/assets\/[^"]*"[^>]*>\s*/g, '')
  .replace('</head>', () => `<style>${style}</style>\n</head>`)
  .replace('</body>', () => `<script type="module">${script}</script>\n</body>`);

const leftovers = html.match(/<(script|link|img|iframe)\b[^>]*\s(src|href)="(?!https:\/\/www\.mydailyutils\.in\/)[^"]+"[^>]*>/g)?? [];
if (leftovers.length > 0) {
  console.error(`build-sample: the file still loads something from elsewhere:\n${leftovers.join('\n')}`);
  process.exit(1);
}

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, html, 'utf8');
console.log(`build-sample: wrote dist/downloads/image-resizer-offline.html (${(html.length / 1024).toFixed(0)} KB, one file)`);
