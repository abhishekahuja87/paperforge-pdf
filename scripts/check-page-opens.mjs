/**
 * Opens tool pages again and again in a real Chrome and checks that each one opens as itself, using the built site in dist:
 *  normal  - a second visit, when the service worker (public/sw.js) answers
 *  full    - the browser has no room left to save a copy
 *  broken  - the browser's storage cannot be opened at all
 *  offline - the internet is off and the page was visited before
 *
 * Run after `pnpm run build`:  node scripts/check-page-opens.mjs whatsapp-chat-to-pdf merge-pdf
 * Without names it checks merge-pdf and whatsapp-chat-to-pdf. Write names without a slash (Git Bash rewrites a leading slash).
 * Needs Google Chrome; set CHROME_PATH when it is not in the usual place. Exit code 1 when a page does not open as itself.
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const pages = process.argv.slice(2).length ? process.argv.slice(2).map((name) => name.replace(/^\/+/, '')) : ['merge-pdf', 'whatsapp-chat-to-pdf'];
const chromePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((path) => path && existsSync(path));
if (!chromePath) { console.log('Google Chrome was not found. Set CHROME_PATH.'); process.exit(1); }
if (!existsSync(join(dist, 'sw.js'))) { console.log('dist is missing. Run pnpm run build first.'); process.exit(1); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
/** Put in front of the service worker so its storage fails the way a real browser's does. */
const FAULTS = {
  full: "Cache.prototype.put = () => Promise.reject(new DOMException('full', 'QuotaExceededError'));\n",
  broken: "CacheStorage.prototype.open = () => Promise.reject(new DOMException('broken', 'UnknownError'));\n",
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const titleOf = (name) => readFileSync([join(dist, `${name}.html`), join(dist, name, 'index.html')].find(existsSync) ?? join(dist, 'index.html'), 'utf8').match(/<title>([^<]*)/)?.[1];

async function check(mode) {
  const worker = (FAULTS[mode] ?? '') + readFileSync(join(dist, 'sw.js'), 'utf8');
  const server = createServer((request, response) => {
    const path = decodeURIComponent(request.url.split('?')[0]);
    if (path === '/sw.js') { response.writeHead(200, { 'content-type': 'text/javascript' }); response.end(worker); return; }
    const file = [path, `${path}.html`, `${path}/index.html`].map((name) => join(dist, name)).find((name) => existsSync(name) && statSync(name).isFile());
    if (!file) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const base = `http://localhost:${server.address().port}/`;
  const profile = mkdtempSync(join(tmpdir(), 'mdu-'));
  const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  process.on('exit', () => chrome.kill());
  const gone = new Promise((resolve) => chrome.on('exit', resolve));
  const problems = [];
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    let port = '';
    for (let tries = 0; tries < 100 && !port; tries += 1) {
      await wait(250);
      try { port = readFileSync(portFile, 'utf8').split('\n')[0]; } catch { /* Chrome is still writing it */ }
    }
    if (!port) throw new Error('Chrome did not start');
    const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((entry) => entry.type === 'page');
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve) => { socket.onopen = resolve; });
    const waiting = new Map();
    let id = 0;
    socket.onmessage = ({ data }) => { const message = JSON.parse(data); waiting.get(message.id)?.(message.result ?? message); };
    socket.onclose = () => { for (const answer of waiting.values()) answer({}); };
    const send = (method, params = {}) => new Promise((resolve) => { id += 1; waiting.set(id, resolve); socket.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
    /** Opens a page, waits until it is drawn and returns what is wrong with it, if anything. */
    const visit = async (name, needsWorker) => {
      const { errorText } = await send('Page.navigate', { url: base + name });
      if (errorText) return errorText;
      let seen = {};
      for (let tries = 0; tries < 80; tries += 1) {
        await wait(250);
        seen = await run("({ title: document.title, heading: document.querySelector('h1')?.textContent ?? '', worker: !!navigator.serviceWorker.controller })") ?? {};
        if (seen.heading && seen.title && (seen.worker || !needsWorker)) break;
      }
      await wait(1500);
      // On a cold, busy computer the 'Loading Tool' screen can still be there: give it up to 10 seconds. A page that stays empty fails.
      for (let tries = 0; tries < 40; tries += 1) {
        seen.heading = await run("document.querySelector('h1')?.textContent ?? ''");
        if (seen.heading) break;
        await wait(250);
      }
      if (needsWorker && !seen.worker) return 'the service worker did not start';
      if (seen.title?.replace(/&amp;/g, '&') !== titleOf(name)?.replace(/&amp;/g, '&')) return `opened "${seen.title}" instead`;
      if (!seen.heading || seen.heading === 'This page could not be loaded') return 'the page is empty or could not be loaded';
      return '';
    };
    await visit(pages[0], true);
    if (mode === 'offline') {
      for (const name of pages) await visit(name, true);
      server.close();
      server.closeAllConnections();
    }
    for (const name of [...pages, pages[0]]) { const problem = await visit(name, true); if (problem) problems.push(`${name}: ${problem}`); }
    void send('Browser.close'); // Chrome may be gone before it answers
    await Promise.race([gone, wait(3000)]);
  } finally {
    server.close();
    chrome.kill();
    await Promise.race([gone, wait(3000)]);
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system clears its temp folder */ }
  }
  return problems;
}

let failed = false;
const modes = ['normal', 'full', 'broken', 'offline'];
const results = [];
// Two pages take under 50 seconds; every page more gets 10 seconds of its own.
const seconds = Math.max(50, 30 + pages.length * 10);
const limited = (mode) => Promise.race([check(mode), wait(seconds * 1000).then(() => { throw new Error(`no answer for ${seconds} seconds`); })]).catch((error) => [`the check itself stopped: ${error.message}`]);
// Two at a time: four Chromes at once slow a busy computer down so much that good pages look broken.
for (let n = 0; n < modes.length; n += 2) results.push(...await Promise.all(modes.slice(n, n + 2).map(limited)));
modes.forEach((mode, n) => {
  if (results[n].length) failed = true;
  console.log(results[n].length ? `FAIL ${mode}: ${results[n].join('; ')}` : `ok   ${mode}: ${pages.join(', ')}`);
});
process.exit(failed ? 1 : 0);
